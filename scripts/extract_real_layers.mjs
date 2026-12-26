import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const W = 756;
const H = 1344;
const OUT_ROOT = 'public/assets/images/finale_comic_layers';
const PREVIEW_DIR = '.playwright-cli/cal/real_check';
fs.mkdirSync(PREVIEW_DIR, { recursive: true });

// Load RGBA buffer resized with exact fill to 756x1344
async function loadRGBA(filePath) {
  const { data } = await sharp(filePath)
    .resize(W, H, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return new Uint8Array(data);
}

// Save RGBA Uint8Array as WebP (effort 4, crisp quality)
async function saveWebP(buf, outPath, quality = 90) {
  await sharp(Buffer.from(buf), { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality, alphaQuality: 95, effort: 4 })
    .toFile(outPath);
}

async function savePNG(buf, outPath) {
  await sharp(Buffer.from(buf), { raw: { width: W, height: H, channels: 4 } })
    .png()
    .toFile(outPath);
}

function emptyRGBA() {
  return new Uint8Array(W * H * 4);
}

function luma(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function distRGB(a, b, idx) {
  return Math.hypot(a[idx] - b[idx], a[idx + 1] - b[idx + 1], a[idx + 2] - b[idx + 2]);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Simple separable box blur on a Float32Array alpha mask
function blurMask(mask, radius = 2) {
  const tmp = new Float32Array(W * H);
  const out = new Float32Array(W * H);
  const r = Math.max(1, radius);
  for (let y = 0; y < H; y++) {
    let sum = 0;
    const row = y * W;
    for (let x = -r; x <= r; x++) {
      sum += mask[row + Math.max(0, Math.min(W - 1, x))];
    }
    for (let x = 0; x < W; x++) {
      tmp[row + x] = sum / (2 * r + 1);
      const xOut = Math.max(0, Math.min(W - 1, x - r));
      const xIn = Math.max(0, Math.min(W - 1, x + r + 1));
      sum += mask[row + xIn] - mask[row + xOut];
    }
  }
  for (let x = 0; x < W; x++) {
    let sum = 0;
    for (let y = -r; y <= r; y++) {
      sum += tmp[Math.max(0, Math.min(H - 1, y)) * W + x];
    }
    for (let y = 0; y < H; y++) {
      out[y * W + x] = sum / (2 * r + 1);
      const yOut = Math.max(0, Math.min(H - 1, y - r));
      const yIn = Math.max(0, Math.min(H - 1, y + r + 1));
      sum += tmp[yIn * W + x] - tmp[yOut * W + x];
    }
  }
  return out;
}

// Point-in-polygon check (ray casting)
function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > py) !== (yj > py)) &&
      (px < (xj - xi) * (py - yi) / (yj - yi + 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

// Build a soft feathered polygon mask
function polyMask(poly, feather = 4) {
  const m = new Float32Array(W * H);
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for (const [x, y] of poly) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  minX = Math.max(0, Math.floor(minX) - 2);
  maxX = Math.min(W - 1, Math.ceil(maxX) + 2);
  minY = Math.max(0, Math.floor(minY) - 2);
  maxY = Math.min(H - 1, Math.ceil(maxY) + 2);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (pointInPoly(x, y, poly)) m[y * W + x] = 1;
    }
  }
  return feather > 0 ? blurMask(m, feather) : m;
}

// Build a soft elliptical mask
function ellipseMask(cx, cy, rx, ry, feather = 6) {
  const m = new Float32Array(W * H);
  for (let y = Math.max(0, Math.floor(cy - ry - feather)); y <= Math.min(H - 1, Math.ceil(cy + ry + feather)); y++) {
    for (let x = Math.max(0, Math.floor(cx - rx - feather)); x <= Math.min(W - 1, Math.ceil(cx + rx + feather)); x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d <= 1.0) m[y * W + x] = 1;
    }
  }
  return feather > 0 ? blurMask(m, feather) : m;
}

// Extract opaque/feathered layer directly from edit image inside region mask
function extractRegionOpaque(editBuf, regionMask, featherGamma = 1.0) {
  const out = emptyRGBA();
  for (let p = 0; p < W * H; p++) {
    const a = Math.pow(Math.max(0, Math.min(1, regionMask[p])), featherGamma);
    if (a < 0.01) continue;
    const i = p * 4;
    out[i] = editBuf[i];
    out[i + 1] = editBuf[i + 1];
    out[i + 2] = editBuf[i + 2];
    out[i + 3] = Math.round(a * 255);
  }
  return out;
}

// Extract diff-gated layer (only pixels that changed vs base inside region mask)
function extractRegionDiff(editBuf, baseBuf, regionMask, lo = 24, hi = 52, options = {}) {
  const raw = new Float32Array(W * H);
  const darkOnly = Boolean(options.darkOnly);
  const extraAlpha = options.alphaScale ?? 1.0;
  for (let p = 0; p < W * H; p++) {
    const rm = regionMask[p];
    if (rm < 0.02) continue;
    const i = p * 4;
    let metric = distRGB(editBuf, baseBuf, i);
    if (darkOnly) {
      const dl = luma(baseBuf[i], baseBuf[i + 1], baseBuf[i + 2]) - luma(editBuf[i], editBuf[i + 1], editBuf[i + 2]);
      metric = Math.max(0, dl * 1.6);
    }
    const dm = smoothstep(lo, hi, metric);
    raw[p] = rm * dm;
  }
  const smoothed = options.blur ? blurMask(raw, options.blur) : raw;
  const out = emptyRGBA();
  for (let p = 0; p < W * H; p++) {
    const a = Math.min(1, smoothed[p] * extraAlpha);
    if (a < 0.02) continue;
    const i = p * 4;
    out[i] = editBuf[i];
    out[i + 1] = editBuf[i + 1];
    out[i + 2] = editBuf[i + 2];
    out[i + 3] = Math.round(a * 255);
  }
  return out;
}

// Recolor an outfit buffer (e.g. fit clean blue tee -> worn olive-gray stained tee)
function tintToStainedTee(cleanBuf, heavyStainedBuf) {
  const out = emptyRGBA();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const a = cleanBuf[i + 3];
      if (a < 10) continue;
      const r = cleanBuf[i], g = cleanBuf[i + 1], b = cleanBuf[i + 2];
      // Detect sky-blue shirt pixels vs skin/arms/dark ink
      const isBlueShirt = b > r + 18 && b > g - 6 && luma(r, g, b) > 55;
      if (isBlueShirt) {
        // Shift sky-blue shirt to worn muted olive-gray
        const lum = luma(r, g, b);
        let nr = lum * 0.90;
        let ng = lum * 0.93;
        let nb = lum * 0.80;
        // Add subtle organic coffee/grease stains matching heavy stained tee vibe
        const s1 = Math.exp(-(((x - 165) ** 2) / 900 + ((y - 905) ** 2) / 650));
        const s2 = Math.exp(-(((x - 245) ** 2) / 1400 + ((y - 1035) ** 2) / 900));
        const s3 = Math.exp(-(((x - 195) ** 2) / 420 + ((y - 980) ** 2) / 360));
        const s4 = Math.exp(-(((x - 292) ** 2) / 500 + ((y - 945) ** 2) / 420));
        const stain = Math.min(0.62, s1 * 0.48 + s2 * 0.50 + s3 * 0.42 + s4 * 0.36);
        nr = nr * (1 - stain) + 102 * stain;
        ng = ng * (1 - stain) + 78 * stain;
        nb = nb * (1 - stain) + 52 * stain;
        out[i] = Math.round(nr);
        out[i + 1] = Math.round(ng);
        out[i + 2] = Math.round(nb);
      } else {
        out[i] = r;
        out[i + 1] = g;
        out[i + 2] = b;
      }
      out[i + 3] = a;
    }
  }
  return out;
}

// Create jacket overlay from real comic gala blazer (only removes burgundy pocket square + tiny button dots, keeps clean blazer lapels!)
function adaptGalaToJacket(galaBuf) {
  const out = new Uint8Array(galaBuf);
  // Remove burgundy pocket square cleanly (match dark maroon/burgundy pixels on chest pocket)
  for (let y = 805; y < 935; y++) {
    for (let x = 270; x < 355; x++) {
      const i = (y * W + x) * 4;
      const r = out[i], g = out[i + 1], b = out[i + 2];
      if (r > g + 14 && r > b + 10 && r < 170) {
        out[i] = 56; out[i + 1] = 61; out[i + 2] = 68;
      }
    }
  }
  // Remove tiny vertical shirt button dots (strictly inside open white shirt V-zone y: 780..985)
  for (let y = 780; y < 985; y++) {
    for (let x = 236; x < 268; x++) {
      const i = (y * W + x) * 4;
      const r = out[i], g = out[i + 1], b = out[i + 2];
      const lum = luma(r, g, b);
      // Only brighten small neutral gray/black button dots surrounded by white shirt
      if (lum < 120 && out[i + 3] > 200) {
        const up = ((y - 6) * W + x) * 4;
        const dn = ((y + 6) * W + x) * 4;
        if (luma(out[up], out[up + 1], out[up + 2]) > 200 && luma(out[dn], out[dn + 1], out[dn + 2]) > 200) {
          out[i] = 236; out[i + 1] = 238; out[i + 2] = 242;
        }
      }
    }
  }
  return out;
}

// Rescale + translate an RGBA layer buffer cleanly using sharp
async function transformLayer(srcBuf, sx, sy, tx, ty) {
  const nw = Math.round(W * sx);
  const nh = Math.round(H * sy);
  const resized = await sharp(Buffer.from(srcBuf), { raw: { width: W, height: H, channels: 4 } })
    .resize(nw, nh, { fit: 'fill' })
    .raw()
    .toBuffer();
  const out = emptyRGBA();
  for (let y = 0; y < H; y++) {
    const syIdx = Math.round(y - ty);
    if (syIdx < 0 || syIdx >= nh) continue;
    for (let x = 0; x < W; x++) {
      const sxIdx = Math.round(x - tx);
      if (sxIdx < 0 || sxIdx >= nw) continue;
      const si = (syIdx * nw + sxIdx) * 4;
      const a = resized[si + 3];
      if (a < 8) continue;
      const di = (y * W + x) * 4;
      out[di] = resized[si];
      out[di + 1] = resized[si + 1];
      out[di + 2] = resized[si + 2];
      out[di + 3] = a;
    }
  }
  return out;
}

// Build composite preview buffer for QA inspection
function composite(baseBuf, ...layers) {
  const out = new Uint8Array(baseBuf);
  for (const lay of layers) {
    if (!lay) continue;
    for (let p = 0; p < W * H; p++) {
      const i = p * 4;
      const sa = lay[i + 3] / 255;
      if (sa <= 0.004) continue;
      out[i] = Math.round(lay[i] * sa + out[i] * (1 - sa));
      out[i + 1] = Math.round(lay[i + 1] * sa + out[i + 1] * (1 - sa));
      out[i + 2] = Math.round(lay[i + 2] * sa + out[i + 2] * (1 - sa));
      out[i + 3] = 255;
    }
  }
  return out;
}

async function run() {
  console.log('Loading real comic base & edit images...');
  // NOTE: heavy_e1..e4 share exact pixel grid (MAE 2.78).
  // We keep each base.webp untouched for clean Fede face/shirt/quiff,
  // and calibrate polygons to exact 756x1344 coordinates of the edits!
  const hBase = await loadRGBA(`${OUT_ROOT}/17_selfie_heavy/base.webp`);
  const h1 = await loadRGBA('src/assets/images/heavy_e1_stained_buzz_full_g_1798239797115.jpg'); // stained + buzz + full + glasses
  const h2 = await loadRGBA('src/assets/images/heavy_e2_clean_long_scruffy_1798239796464.jpg'); // clean + long + scruffy
  const h3 = await loadRGBA('src/assets/images/heavy_e3_jacket_crop_trimmed_1798239798256.jpg'); // jacket + crop + trimmed
  const h4 = await loadRGBA('src/assets/images/heavy_e4_gala_fade_goatee_1798239798621.jpg'); // gala + fade + goatee

  const fBase = await loadRGBA(`${OUT_ROOT}/17_selfie/base.webp`);
  const f1 = await loadRGBA('src/assets/images/fit_e1_gala_fade_trimmed_g_1798239800710.jpg'); // gala + fade + trimmed + glasses
  const f2 = await loadRGBA('src/assets/images/fit_e2_clean_curtains_full_1798239800567.jpg'); // clean + curtains + full

  // =========================================================================
  // 1. HEAVY (17_selfie_heavy) — Exact calibrated polygons (756x1344)
  // =========================================================================
  console.log('Extracting 17_selfie_heavy real comic layers...');
  const hDir = `${OUT_ROOT}/17_selfie_heavy`;

  // Torso/outfit polygon: covers shoulders, sleeves, collar, forearms down to hem (stops cleanly BEFORE Cami & hands!)
  const heavyOutfitPoly = [
    [138, 690], [180, 680], [268, 704], [344, 676],
    [396, 700], [430, 770], [442, 920], [448, 1080], [445, 1185], [408, 1210],
    [360, 1225], [220, 1235], [75, 1215], [32, 1190], [0, 1165],
    [0, 815], [38, 748], [92, 712]
  ];
  // Gala jacket extends slightly lower over belt buckle
  const heavyGalaPoly = [
    [132, 682], [180, 676], [268, 702], [346, 668],
    [400, 698], [436, 770], [446, 920], [450, 1105], [444, 1215], [400, 1245],
    [340, 1265], [210, 1268], [80, 1248], [30, 1215], [0, 1195],
    [0, 815], [38, 748], [92, 710]
  ];
  const heavyOutfitMask = polyMask(heavyOutfitPoly, 4);
  const heavyGalaMask = polyMask(heavyGalaPoly, 4);

  // Exclude bare neck V-zone slightly only? No, each real comic shirt/blazer has its OWN collar + neck shadow!
  const hOutfitStained = extractRegionOpaque(h1, heavyOutfitMask);
  const hOutfitClean = extractRegionOpaque(h2, heavyOutfitMask);
  const hOutfitJacket = extractRegionOpaque(h3, heavyOutfitMask);
  const hOutfitGala = extractRegionOpaque(h4, heavyGalaMask);

  // Hair polygons (strictly above eyebrows/cheek level, opaque so zero base quiff peeks out!)
  // Short hair hull (buzz / fade / textured crop) — includes tight skin fade side edges!
  const heavyHairShortPoly = [
    [152, 566], [156, 488], [188, 444], [242, 426], [308, 434], [346, 470],
    [354, 540], [344, 568], [332, 558], [322, 514], [292, 504], [250, 506],
    [206, 512], [180, 534], [174, 568]
  ];
  // Taller hair hull for fade / textured crop (top quiff reaches slightly higher!)
  const heavyHairTallPoly = [
    [146, 568], [148, 478], [180, 422], [238, 400], [312, 412], [356, 456],
    [364, 540], [348, 568], [334, 556], [322, 512], [292, 500], [250, 502],
    [204, 508], [178, 534], [172, 568]
  ];
  // Long wavy hair hull — wraps down gently past ears & upper neck
  const heavyHairLongPoly = [
    [118, 668], [116, 580], [134, 496], [178, 434], [242, 414], [314, 422],
    [362, 466], [378, 540], [372, 620], [348, 672], [326, 650], [334, 594],
    [332, 530], [306, 504], [258, 502], [202, 510], [176, 542], [170, 610], [164, 664]
  ];
  // Curtains variant: trimmed cleanly at ear-bottom level from real comic long hair
  const heavyHairCurtainsPoly = [
    [122, 608], [130, 510], [176, 434], [242, 414], [314, 422],
    [362, 466], [372, 548], [356, 604], [334, 596], [330, 532],
    [306, 504], [258, 502], [202, 510], [176, 542], [164, 598]
  ];

  const hHairBuzz = extractRegionOpaque(h1, polyMask(heavyHairShortPoly, 5));
  const hHairLong = extractRegionOpaque(h2, polyMask(heavyHairLongPoly, 5));
  const hHairCrop = extractRegionOpaque(h3, polyMask(heavyHairTallPoly, 5));
  const hHairFade = extractRegionOpaque(h4, polyMask(heavyHairTallPoly, 5));
  const hHairCurtains = extractRegionOpaque(h2, polyMask(heavyHairCurtainsPoly, 5));

  // Beards — strictly BELOW glasses bottom rim so zero frame ghost ever leaks!
  const heavyBeardFullMask = polyMask([
    [168, 608], [202, 610], [220, 622], [248, 624], [296, 618], [326, 606],
    [340, 612], [338, 668], [308, 706], [260, 718], [208, 706], [170, 672]
  ], 4);
  const heavyGoateeMask = polyMask([
    [220, 614], [314, 614], [320, 690], [296, 706], [244, 706], [218, 686]
  ], 3);
  const heavyMustacheMask = polyMask([
    [224, 614], [312, 614], [312, 644], [224, 644]
  ], 2);

  // Exclude bright teeth/lips inside mouth from beard extraction? Keep subtle diff so smile stays crisp!
  const hBeardFull = extractRegionDiff(h1, hBase, heavyBeardFullMask, 28, 70, { darkOnly: true, blur: 1, alphaScale: 1.18 });
  const hBeardScruffy = extractRegionDiff(h2, hBase, heavyBeardFullMask, 16, 48, { darkOnly: true, blur: 1, alphaScale: 0.72 });
  const hBeardTrimmed = extractRegionDiff(h3, hBase, heavyBeardFullMask, 22, 58, { darkOnly: true, blur: 1, alphaScale: 1.12 });
  const hBeardGoatee = extractRegionDiff(h4, hBase, heavyGoateeMask, 24, 62, { darkOnly: true, blur: 1, alphaScale: 1.18 });
  const hBeardMustache = extractRegionDiff(h4, hBase, heavyMustacheMask, 24, 62, { darkOnly: true, blur: 1, alphaScale: 1.18 });

  // Glasses — matte-black frame strictly across eyes, 100% transparent lenses!
  const heavyGlassesMask = polyMask([
    [164, 542], [354, 542], [356, 614], [164, 614]
  ], 2);
  const hGlasses = extractRegionDiff(h1, hBase, heavyGlassesMask, 58, 128, { darkOnly: true, blur: 0, alphaScale: 1.25 });

  // Save ALL 18 real comic overlays for 17_selfie_heavy (keeping base.webp intact!)
  await saveWebP(hOutfitStained, `${hDir}/outfit_stained.webp`);
  await saveWebP(hOutfitClean, `${hDir}/outfit_clean.webp`);
  await saveWebP(hOutfitJacket, `${hDir}/outfit_jacket.webp`);
  await saveWebP(hOutfitGala, `${hDir}/outfit_gala.webp`);
  await saveWebP(hHairBuzz, `${hDir}/hair_buzz.webp`);
  await saveWebP(hHairLong, `${hDir}/hair_long.webp`);
  await saveWebP(hHairCurtains, `${hDir}/hair_curtains.webp`);
  await saveWebP(hHairTextured(hHairCrop), `${hDir}/hair_textured_crop.webp`);
  await saveWebP(hHairFade, `${hDir}/hair_fade.webp`);
  // Remaining 3 hair aliases use clean real comic hair (no ugly SVG!)
  await saveWebP(hHairFade, `${hDir}/hair_combed.webp`);
  await saveWebP(hHairFade, `${hDir}/hair_side_part.webp`);
  await saveWebP(hHairFade, `${hDir}/hair_slick_back.webp`);
  await saveWebP(hBeardFull, `${hDir}/beard_full.webp`);
  await saveWebP(hBeardScruffy, `${hDir}/beard_scruffy.webp`);
  await saveWebP(hBeardTrimmed, `${hDir}/beard_trimmed.webp`);
  await saveWebP(hBeardGoatee, `${hDir}/beard_goatee.webp`);
  await saveWebP(hBeardMustache, `${hDir}/beard_mustache.webp`);
  await saveWebP(hGlasses, `${hDir}/glasses.webp`);

  function hHairTextured(buf) { return buf; }

  // =========================================================================
  // 2. FIT (17_selfie) — Exact calibrated polygons (756x1344)
  // =========================================================================
  console.log('Extracting 17_selfie real comic layers...');
  const fDir = `${OUT_ROOT}/17_selfie`;

  const fitOutfitPoly = [
    [136, 718], [186, 712], [244, 738], [302, 712], [352, 732],
    [390, 815], [408, 975], [412, 1135], [404, 1218], [362, 1240],
    [220, 1248], [80, 1235], [22, 1205], [0, 1185],
    [0, 855], [46, 780], [92, 742]
  ];
  const fitGalaPoly = [
    [132, 712], [184, 706], [244, 734], [302, 706], [356, 728],
    [394, 815], [412, 985], [416, 1175], [406, 1255], [358, 1280],
    [210, 1285], [75, 1265], [20, 1230], [0, 1205],
    [0, 855], [46, 780], [92, 740]
  ];
  const fitOutfitMask = polyMask(fitOutfitPoly, 4);
  const fitGalaMask = polyMask(fitGalaPoly, 4);

  const fOutfitGala = extractRegionOpaque(f1, fitGalaMask);
  const fOutfitClean = extractRegionOpaque(f2, fitOutfitMask);
  const fOutfitStained = tintToStainedTee(fOutfitClean, hOutfitStained);
  const fOutfitJacket = adaptGalaToJacket(fOutfitGala);

  // Fit hair hulls
  const fitHairFadePoly = [
    [146, 610], [150, 526], [182, 488], [238, 476], [296, 486], [326, 522],
    [328, 606], [312, 602], [296, 558], [268, 550], [230, 550], [190, 560], [166, 588]
  ];
  const fitHairCurtainsPoly = [
    [122, 636], [126, 540], [172, 484], [240, 474], [308, 484], [344, 534],
    [342, 628], [320, 620], [308, 574], [278, 552], [236, 550], [188, 560], [162, 594], [148, 632]
  ];
  const fHairFade = extractRegionOpaque(f1, polyMask(fitHairFadePoly, 5));
  const fHairCurtains = extractRegionOpaque(f2, polyMask(fitHairCurtainsPoly, 5));

  // Cross-map real comic heavy hairstyles (buzz, long, textured_crop) cleanly onto Fit Fede's head!
  const fHairBuzz = await transformLayer(hHairBuzz, 0.90, 0.90, 10, 88);
  const fHairLong = await transformLayer(hHairLong, 0.90, 0.90, 10, 82);
  const fHairCrop = await transformLayer(hHairCrop, 0.90, 0.90, 10, 88);

  // Fit beards — strictly BELOW glasses bottom rim so zero frame ghost ever leaks!
  const fitBeardFullMask = polyMask([
    [166, 642], [196, 644], [214, 650], [244, 652], [276, 648], [302, 642],
    [316, 646], [312, 700], [284, 734], [242, 744], [202, 734], [170, 702]
  ], 4);
  const fitGoateeMask = polyMask([
    [206, 644], [282, 644], [288, 728], [268, 740], [220, 740], [202, 720]
  ], 3);
  const fitMustacheMask = polyMask([
    [208, 646], [282, 646], [282, 674], [208, 674]
  ], 2);

  const fBeardTrimmed = extractRegionDiff(f1, fBase, fitBeardFullMask, 24, 60, { darkOnly: true, blur: 1, alphaScale: 1.12 });
  const fBeardFull = extractRegionDiff(f2, fBase, fitBeardFullMask, 28, 72, { darkOnly: true, blur: 1, alphaScale: 1.18 });
  const fBeardScruffy = extractRegionDiff(f1, fBase, fitBeardFullMask, 16, 48, { darkOnly: true, blur: 1, alphaScale: 0.62 });
  const fBeardGoatee = extractRegionDiff(f2, fBase, fitGoateeMask, 26, 66, { darkOnly: true, blur: 1, alphaScale: 1.15 });
  const fBeardMustache = extractRegionDiff(f2, fBase, fitMustacheMask, 26, 66, { darkOnly: true, blur: 1, alphaScale: 1.15 });

  // Fit glasses — exact matte-black frames, transparent lenses!
  const fitGlassesMask = polyMask([
    [160, 578], [322, 578], [324, 646], [160, 646]
  ], 2);
  const fGlasses = extractRegionDiff(f1, fBase, fitGlassesMask, 58, 128, { darkOnly: true, blur: 0, alphaScale: 1.25 });

  // Save ALL 18 real comic overlays for 17_selfie
  await saveWebP(fOutfitStained, `${fDir}/outfit_stained.webp`);
  await saveWebP(fOutfitClean, `${fDir}/outfit_clean.webp`);
  await saveWebP(fOutfitJacket, `${fDir}/outfit_jacket.webp`);
  await saveWebP(fOutfitGala, `${fDir}/outfit_gala.webp`);
  await saveWebP(fHairBuzz, `${fDir}/hair_buzz.webp`);
  await saveWebP(fHairFade, `${fDir}/hair_fade.webp`);
  await saveWebP(fHairCurtains, `${fDir}/hair_curtains.webp`);
  await saveWebP(fHairLong, `${fDir}/hair_long.webp`);
  await saveWebP(fHairCrop, `${fDir}/hair_textured_crop.webp`);
  await saveWebP(fHairFade, `${fDir}/hair_combed.webp`);
  await saveWebP(fHairFade, `${fDir}/hair_side_part.webp`);
  await saveWebP(fHairFade, `${fDir}/hair_slick_back.webp`);
  await saveWebP(fBeardScruffy, `${fDir}/beard_scruffy.webp`);
  await saveWebP(fBeardTrimmed, `${fDir}/beard_trimmed.webp`);
  await saveWebP(fBeardFull, `${fDir}/beard_full.webp`);
  await saveWebP(fBeardGoatee, `${fDir}/beard_goatee.webp`);
  await saveWebP(fBeardMustache, `${fDir}/beard_mustache.webp`);
  await saveWebP(fGlasses, `${fDir}/glasses.webp`);

  // Build QA contact sheets (4 combos side-by-side per variant!)
  const heavyCombos = [
    composite(hBase, hOutfitStained, hHairLong, hBeardFull, hGlasses),
    composite(hBase, hOutfitClean, hHairBuzz, hBeardScruffy),
    composite(hBase, hOutfitJacket, hHairCrop, hBeardTrimmed),
    composite(hBase, hOutfitGala, hHairFade, hBeardGoatee, hGlasses),
  ];
  const fitCombos = [
    composite(fBase, fOutfitStained, fHairLong, fBeardFull, fGlasses),
    composite(fBase, fOutfitClean, fHairCurtains, fBeardFull),
    composite(fBase, fOutfitJacket, fHairCrop, fBeardScruffy),
    composite(fBase, fOutfitGala, fHairFade, fBeardTrimmed, fGlasses),
  ];

  async function saveStrip(combos, outFile) {
    const tw = 378, th = 672;
    const bufs = await Promise.all(
      combos.map(c => sharp(Buffer.from(c), { raw: { width: W, height: H, channels: 4 } }).resize(tw, th).png().toBuffer())
    );
    await sharp({ create: { width: tw * combos.length, height: th, channels: 4, background: { r: 10, g: 14, b: 24, alpha: 1 } } })
      .composite(bufs.map((input, idx) => ({ input, left: idx * tw, top: 0 })))
      .png()
      .toFile(outFile);
  }

  await saveStrip(heavyCombos, `${PREVIEW_DIR}/heavy_strip.png`);
  await saveStrip(fitCombos, `${PREVIEW_DIR}/fit_strip.png`);

  // Also save manifest.json
  const manifest = { generatedAt: new Date().toISOString(), folders: {} };
  for (const folder of ['17_selfie', '17_selfie_heavy']) {
    const dir = path.join(OUT_ROOT, folder);
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.webp')).sort();
    manifest.folders[folder] = [];
    for (const filename of files) {
      const full = path.join(dir, filename);
      const meta = await sharp(full).metadata();
      const stats = fs.statSync(full);
      let transparentRatio = 0;
      if (meta.hasAlpha) {
        const { data } = await sharp(full).raw().toBuffer({ resolveWithObject: true });
        let t = 0; const total = meta.width * meta.height;
        for (let i = 3; i < data.length; i += 4) if (data[i] === 0) t++;
        transparentRatio = Math.round((t / total) * 1000) / 10;
      }
      manifest.folders[folder].push({
        filename,
        width: meta.width,
        height: meta.height,
        format: meta.format,
        hasAlpha: Boolean(meta.hasAlpha),
        transparentPct: transparentRatio,
        bytes: stats.size
      });
    }
  }
  fs.writeFileSync(path.join(OUT_ROOT, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('ALL 38 REAL COMIC LAYERS EXTRACTED & QA STRIPS SAVED!');
}

run().catch((err) => { console.error(err); process.exit(1); });
