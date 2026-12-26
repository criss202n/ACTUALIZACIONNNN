import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const IMG_OUT = 'public/assets/images';
const PREP_OUT = '.playwright-cli/svg_upgrade_prep';
fs.mkdirSync(PREP_OUT, { recursive: true });

// 1. Export the 5 960x720 comic scene WebPs
const SCENES = [
  ['src/assets/images/scene_school_memory_1798244215140.jpg', 'scene_school_memory.webp'],
  ['src/assets/images/scene_insta_sofa_1798244215222.jpg', 'scene_insta_sofa.webp'],
  ['src/assets/images/scene_insta_sunset_balcony_1798244215042.jpg', 'scene_insta_sunset_balcony.webp'],
  ['src/assets/images/scene_insta_rainy_window_1798244215598.jpg', 'scene_insta_rainy_window.webp'],
  ['src/assets/images/scene_home_kitchen_1798244217193.jpg', 'scene_home_kitchen.webp'],
];

for (const [src, dst] of SCENES) {
  await sharp(src)
    .resize(960, 720, { fit: 'cover', kernel: 'lanczos3' })
    .webp({ quality: 90 })
    .toFile(path.join(IMG_OUT, dst));
  console.log('Saved scene', path.join(IMG_OUT, dst));
}

// 2. Inspect sheet dimensions and slice cells
const sheetPath = 'src/assets/images/fede_facial_overlays_sheet_1798244216630.jpg';
const sheetMeta = await sharp(sheetPath).metadata();
console.log('Sheet:', sheetMeta.width, 'x', sheetMeta.height);

const W = sheetMeta.width;
const H = sheetMeta.height;
const colW = Math.floor(W / 3);
const rowH = Math.floor(H / 3);

// Exact cells from our 3x3 generated sheet:
// Row 0 Col 0 -> trimmed
// Row 0 Col 1 -> full
// Row 0 Col 2 -> goatee
// Row 2 Col 0 -> mustache
// Row 1 Col 1 -> scruffy
// Row 2 Col 2 -> glasses
const CELLS = {
  trimmed:  { left: 0,         top: 0,         width: colW,     height: rowH },
  full:     { left: colW,      top: 0,         width: colW,     height: rowH + 45 },
  goatee:   { left: colW * 2,  top: 0,         width: W - colW * 2, height: rowH },
  scruffy:  { left: colW,      top: rowH + 62, height: rowH - 62, width: colW },
  mustache: { left: 0,         top: rowH * 2,  width: colW,     height: H - rowH * 2 },
  glasses:  { left: colW * 2,  top: rowH * 2,  width: W - colW * 2, height: H - rowH * 2 },
};

function getAlphaBBox(rgba, w, h, alphaMin = 25) {
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] >= alphaMin) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, minY, maxX, maxY, bw: maxX - minX + 1, bh: maxY - minY + 1 };
}

function removeWhiteAllRegions(rgba, w, h, mode) {
  const n = w * h;
  const bg = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);

    if (mode === 'glasses') {
      if (luma >= 242 && sat <= 14) {
        rgba[o + 3] = 0;
        bg[i] = 1;
      } else if (luma >= 195 && b > r + 6) {
        rgba[o] = 215; rgba[o + 1] = 240; rgba[o + 2] = 255;
        rgba[o + 3] = Math.round(Math.min(115, Math.max(32, (248 - luma) * 2.4)));
      } else if (luma >= 195 && sat <= 18) {
        rgba[o + 3] = Math.max(0, Math.round(((242 - luma) / 47) * 180));
        if (rgba[o + 3] === 0) bg[i] = 1;
      }
    } else if (mode === 'scruffy') {
      if (luma >= 238 && sat <= 16) {
        rgba[o + 3] = 0;
        bg[i] = 1;
      } else if (luma > 132) {
        // Soft natural 5-o'clock shadow tint instead of solid skin fill
        const darkness = Math.max(0, 185 - luma);
        if (darkness <= 10) {
          rgba[o + 3] = 0;
          bg[i] = 1;
        } else {
          rgba[o] = 44; rgba[o + 1] = 28; rgba[o + 2] = 19;
          rgba[o + 3] = Math.min(72, Math.round(darkness * 1.3));
        }
      } else {
        // Stubble hairs + very soft chin line
        rgba[o] = 36; rgba[o + 1] = 22; rgba[o + 2] = 15;
        rgba[o + 3] = Math.min(155, Math.round((150 - luma) * 1.55));
      }
    } else {
      if (luma >= 235 && sat <= 20) {
        rgba[o + 3] = 0;
        bg[i] = 1;
      } else if (luma >= 175 && sat <= 24) {
        rgba[o + 3] = Math.max(0, Math.round(((235 - luma) / 60) * 255));
        if (rgba[o + 3] === 0) bg[i] = 1;
      }
    }
  }

  const seen = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (seen[i] || rgba[i * 4 + 3] < 20) continue;
    const comp = [i];
    seen[i] = 1;
    for (let q = 0; q < comp.length; q++) {
      const c = comp[q], x = c % w, y = (c - x) / w;
      for (const nb of [c - 1, c + 1, c - w, c + w]) {
        const nx = nb % w, ny = (nb - nx) / w;
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && Math.abs(nx - x) + Math.abs(ny - y) === 1 && !seen[nb] && rgba[nb * 4 + 3] >= 20) {
          seen[nb] = 1;
          comp.push(nb);
        }
      }
    }
    if (comp.length < (mode === 'scruffy' ? 4 : 30)) {
      for (const p of comp) rgba[p * 4 + 3] = 0;
    }
  }
}

const rawExtracted = {};
for (const [key, crop] of Object.entries(CELLS)) {
  const buf = await sharp(sheetPath).extract(crop).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.from(buf.data);
  let cw = buf.info.width, ch = buf.info.height;

  if (key === 'goatee') {
    for (let y = 0; y < Math.floor(ch * 0.72); y++) {
      for (let x = 0; x < Math.floor(cw * 0.24); x++) rgba[(y * cw + x) * 4 + 3] = 0;
      for (let x = Math.floor(cw * 0.76); x < cw; x++) rgba[(y * cw + x) * 4 + 3] = 0;
    }
  }

  removeWhiteAllRegions(rgba, cw, ch, key);
  if (key === 'goatee') {
    const pre = getAlphaBBox(rgba, cw, ch);
    const keepL = pre.minX + Math.round(pre.bw * 0.16);
    const keepR = pre.maxX - Math.round(pre.bw * 0.16);
    for (let y = 0; y < Math.floor(pre.minY + pre.bh * 0.72); y++) {
      for (let x = 0; x < cw; x++) {
        if (x < keepL || x > keepR) rgba[(y * cw + x) * 4 + 3] = 0;
      }
    }
  }

  const bbox = getAlphaBBox(rgba, cw, ch, key === 'scruffy' ? 12 : 25);
  const tight = await sharp(rgba, { raw: { width: cw, height: ch, channels: 4 } })
    .extract({ left: bbox.minX, top: bbox.minY, width: bbox.bw, height: bbox.bh })
    .png()
    .toBuffer();
  rawExtracted[key] = { buf: tight, w: bbox.bw, h: bbox.bh };
  await sharp(tight).toFile(path.join(PREP_OUT, `piece_${key}.png`));
  console.log('Piece', key, bbox.bw + 'x' + bbox.bh);
}

// 3. Stage-specific pixel calibration matching FEDE_FACE_SPECS / jawlines
const STAGES = [
  {
    key: 'inicio', prefix: 'inicio', W: 360, H: 700,
    head: 'fede_inicio_head_quiff.webp', body: 'fede_inicio_body_clean_tee.webp',
    ex: 179.5, ey: 70.2, glassesW: 66,
    mx: 179.5, jawW: 65, topY: 85, chinY: 120.5,
    mustacheW: 36, mustacheY: 90.5,
    goateeW: 40, goateeTopY: 91, goateeBotY: 122,
  },
  {
    key: 'relleno', prefix: 'relleno', W: 325, H: 700,
    head: 'fede_relleno_head_quiff.webp', body: 'fede_relleno_body_clean_tee.webp',
    ex: 162.0, ey: 68.4, glassesW: 64,
    mx: 162.0, jawW: 56, topY: 84, chinY: 118,
    mustacheW: 35, mustacheY: 89.5,
    goateeW: 35, goateeTopY: 89.5, goateeBotY: 119.5,
  },
  {
    key: 'intermedio', prefix: 'intermedio', W: 290, H: 700,
    head: 'fede_intermedio_head_quiff.webp', body: 'fede_intermedio_body_clean_tee.webp',
    ex: 145.5, ey: 65.2, glassesW: 60,
    mx: 145.5, jawW: 52, topY: 81, chinY: 114,
    mustacheW: 33, mustacheY: 85.5,
    goateeW: 33, goateeTopY: 85.5, goateeBotY: 115,
  },
  {
    key: 'glow_up', prefix: 'glowup', W: 290, H: 700,
    head: 'fede_glowup_head_quiff.webp', body: 'fede_glowup_body_clean_tee.webp',
    ex: 145.0, ey: 67.1, glassesW: 60,
    mx: 145.0, jawW: 51, topY: 83, chinY: 116.5,
    mustacheW: 34, mustacheY: 87.5,
    goateeW: 33, goateeTopY: 87.5, goateeBotY: 117.5,
  },
];

const VARIANTS = ['scruffy', 'trimmed', 'full', 'goatee', 'mustache', 'glasses'];
const sheetTiles = [];

for (const st of STAGES) {
  for (const v of VARIANTS) {
    const piece = rawExtracted[v];
    let targetW, targetH, left, top;

    if (v === 'glasses') {
      targetW = st.glassesW;
      targetH = Math.round((piece.h / piece.w) * targetW);
      left = Math.round(st.ex - targetW / 2);
      top = Math.round(st.ey - targetH / 2 + 1);
    } else if (v === 'mustache') {
      targetW = st.mustacheW;
      targetH = Math.round((piece.h / piece.w) * targetW);
      left = Math.round(st.mx - targetW / 2);
      top = Math.round(st.mustacheY);
    } else if (v === 'goatee') {
      targetW = st.goateeW;
      targetH = Math.round(st.goateeBotY - st.goateeTopY);
      left = Math.round(st.mx - targetW / 2);
      top = Math.round(st.goateeTopY);
    } else if (v === 'full') {
      targetW = st.jawW + 2;
      targetH = Math.round((st.chinY - st.topY) + 6);
      left = Math.round(st.mx - targetW / 2);
      top = Math.round(st.topY - 2);
    } else {
      targetW = st.jawW + 1;
      targetH = Math.round((st.chinY - st.topY) + 2);
      left = Math.round(st.mx - targetW / 2);
      top = Math.round(st.topY - 1);
    }

    const resized = await sharp(piece.buf).resize(targetW, targetH, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer();
    const outName = v === 'glasses' ? `fede_${st.prefix}_glasses.webp` : `fede_${st.prefix}_beard_${v}.webp`;
    const outPath = path.join(IMG_OUT, outName);

    await sharp({ create: { width: st.W, height: st.H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: resized, left, top }])
      .webp({ quality: 92, alphaQuality: 100 })
      .toFile(outPath);

    // Build zoomed head preview tile (150x155)
    const fitLayer = (p) => sharp(p).resize(st.W, st.H, { fit: 'fill' }).png().toBuffer();
    const [bBuf, hBuf, fBuf] = await Promise.all([
      fitLayer(path.join(IMG_OUT, st.body)),
      fitLayer(path.join(IMG_OUT, st.head)),
      fitLayer(outPath),
    ]);
    const cropLeft = Math.max(0, Math.round(st.mx - 70));
    const headTileFull = await sharp({ create: { width: st.W, height: st.H, channels: 4, background: { r: 226, g: 232, b: 240, alpha: 1 } } })
      .composite([{ input: bBuf }, { input: hBuf }, { input: fBuf }])
      .png()
      .toBuffer();
    const headTile = await sharp(headTileFull)
      .extract({ left: cropLeft, top: 0, width: Math.min(140, st.W - cropLeft), height: 145 })
      .resize(150, 155, { fit: 'contain', background: { r: 226, g: 232, b: 240, alpha: 1 } })
      .png()
      .toBuffer();

    sheetTiles.push(headTile);
  }
}

// Assemble 4 rows (stages) x 6 cols (variants) contact sheet
await sharp({ create: { width: 6 * 155 + 10, height: 4 * 160 + 10, channels: 4, background: { r: 15, g: 23, b: 42, alpha: 1 } } })
  .composite(
    sheetTiles.map((buf, idx) => {
      const r = Math.floor(idx / 6);
      const c = idx % 6;
      return { input: buf, left: 5 + c * 155, top: 5 + r * 160 };
    })
  )
  .png()
  .toFile(path.join(PREP_OUT, 'check_facial_all.png'));

console.log('Wrote check_facial_all.png');
