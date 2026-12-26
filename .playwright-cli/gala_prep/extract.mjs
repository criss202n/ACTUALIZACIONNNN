import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const STAGES = [
  { key: 'inicio', file: 'fede_inicio_body_reunion_outfit.webp', ref: 'fede_inicio_body_smart_jacket.webp', head: 'fede_inicio_head_quiff.webp', shoes: 'fede_inicio_shoes_urban_boots.webp', watch: 'fede_inicio_watch.webp', jpg: 'gala_body_inicio_1798242578935.jpg', ox: 17, w: 360, h: 700 },
  { key: 'relleno', file: 'fede_relleno_body_reunion_outfit.webp', ref: 'fede_relleno_body_smart_jacket.webp', head: 'fede_relleno_head_quiff.webp', shoes: 'fede_relleno_shoes_urban_boots.webp', watch: 'fede_relleno_watch.webp', jpg: 'gala_body_relleno_1798242578486.jpg', ox: 34, w: 325, h: 700 },
  { key: 'intermedio', file: 'fede_intermedio_body_reunion_outfit.webp', ref: 'fede_intermedio_body_smart_jacket.webp', head: 'fede_intermedio_head_quiff.webp', shoes: 'fede_intermedio_shoes_urban_boots.webp', watch: 'fede_intermedio_watch.webp', jpg: 'gala_body_intermedio_1798242578014.jpg', ox: 52, w: 290, h: 700 },
  { key: 'glowup', file: 'fede_glowup_body_reunion_outfit.webp', ref: 'fede_glowup_body_smart_jacket.webp', head: 'fede_glowup_head_quiff.webp', shoes: 'fede_glowup_shoes_urban_boots.webp', watch: 'fede_glowup_watch.webp', jpg: 'gala_body_glowup_1798242576159.jpg', ox: 52, w: 290, h: 700 },
];

const SRC_DIR = 'src/assets/images';
const IMG_DIR = 'public/assets/images';
const OUT_PREP = '.playwright-cli/gala_prep';
fs.mkdirSync(OUT_PREP, { recursive: true });

function getBBox(rgba, w, h, alphaMin = 20) {
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = rgba[(y * w + x) * 4 + 3];
      if (a >= alphaMin) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, minY, maxX, maxY, cx: (minX + maxX) / 2, bw: maxX - minX + 1, bh: maxY - minY + 1 };
}

function getSliceCenter(rgba, w, h, y0, y1, alphaMin = 40) {
  let minX = w, maxX = -1;
  for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] >= alphaMin) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }
  if (maxX < minX) return null;
  return { minX, maxX, cx: (minX + maxX) / 2, span: maxX - minX + 1 };
}

function floodRemoveWhite(rgba, w, h) {
  const n = w * h;
  const bg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0, tail = 0;

  const isNearWhite = (idx) => {
    const o = idx * 4;
    const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
    const hi = Math.max(r, g, b);
    const lo = Math.min(r, g, b);
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    return luma >= 228 && (hi - lo) <= 22 && lo >= 216;
  };

  const push = (x, y) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (bg[idx]) return;
    if (isNearWhite(idx)) {
      bg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    push(x - 1, y);
    push(x + 1, y);
    push(x, y - 1);
    push(x, y + 1);
  }

  // Zero alpha on flood-filled background
  for (let i = 0; i < n; i++) {
    if (bg[i]) rgba[i * 4 + 3] = 0;
  }

  // Gentle 2-pass anti-aliased fringe cleanup strictly adjacent to removed bg
  for (let pass = 0; pass < 2; pass++) {
    const changed = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (bg[idx]) continue;
        const o = idx * 4;
        const a = rgba[o + 3];
        if (a === 0) continue;
        // Must touch a bg pixel
        let touchesBg = bg[idx - 1] || bg[idx + 1] || bg[idx - w] || bg[idx + w];
        if (!touchesBg) continue;
        const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        if (luma >= 205 && sat <= 28) {
          changed.push([idx, 0]);
        } else if (luma >= 150 && sat <= 25 && pass === 0) {
          // Softly feather gray anti-alias fringe to remove white halo
          const newAlpha = Math.max(0, Math.min(255, Math.round(((225 - luma) / 75) * 255)));
          if (newAlpha < a) changed.push([idx, newAlpha]);
        }
      }
    }
    for (const [idx, na] of changed) {
      rgba[idx * 4 + 3] = na;
      if (na === 0) bg[idx] = 1;
    }
  }

  // Remove any tiny floating alpha specks (area < 40 px) outside main body
  const seen = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (seen[i] || rgba[i * 4 + 3] < 20) continue;
    const comp = [];
    let qh = 0;
    seen[i] = 1;
    comp.push(i);
    while (qh < comp.length) {
      const cur = comp[qh++];
      const x = cur % w;
      const y = (cur - x) / w;
      const nbrs = [];
      if (x > 0) nbrs.push(cur - 1);
      if (x < w - 1) nbrs.push(cur + 1);
      if (y > 0) nbrs.push(cur - w);
      if (y < h - 1) nbrs.push(cur + w);
      for (const nb of nbrs) {
        if (!seen[nb] && rgba[nb * 4 + 3] >= 20) {
          seen[nb] = 1;
          comp.push(nb);
        }
      }
    }
    if (comp.length < 150) {
      for (const p of comp) rgba[p * 4 + 3] = 0;
    }
  }

  // Also check if there are enclosed bright pure-white regions LOWER than torso/hips
  // (e.g. gap between calves or between hand & thigh) — DO NOT touch chest shirt!
  // We report them instead of blindly deleting so we can inspect safely.
  const holes = [];
  const wSeen = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (wSeen[i] || bg[i] || rgba[i * 4 + 3] < 200) continue;
    const o = i * 4;
    const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
    if (r >= 246 && g >= 246 && b >= 246) {
      const comp = [];
      let qh = 0;
      let minX = w, minY = h, maxX = -1, maxY = -1;
      wSeen[i] = 1;
      comp.push(i);
      while (qh < comp.length) {
        const cur = comp[qh++];
        const x = cur % w;
        const y = (cur - x) / w;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        const nbrs = [];
        if (x > 0) nbrs.push(cur - 1);
        if (x < w - 1) nbrs.push(cur + 1);
        if (y > 0) nbrs.push(cur - w);
        if (y < h - 1) nbrs.push(cur + w);
        for (const nb of nbrs) {
          if (!wSeen[nb] && !bg[nb] && rgba[nb * 4 + 3] >= 200) {
            const no = nb * 4;
            if (rgba[no] >= 242 && rgba[no + 1] >= 242 && rgba[no + 2] >= 242) {
              wSeen[nb] = 1;
              comp.push(nb);
            }
          }
        }
      }
      if (comp.length >= 60) {
        holes.push({ area: comp.length, bbox: [minX, minY, maxX, maxY], comp });
      }
    }
  }
  return holes;
}

const composites = [];
const panelW = 290, panelH = 700;
const stageStrip = [];

for (const st of STAGES) {
  const refPath = path.join(IMG_DIR, st.ref);
  const srcPath = path.join(SRC_DIR, st.jpg);
  const outPath = path.join(IMG_DIR, st.file);

  const srcMeta = await sharp(srcPath).metadata();
  const refRaw = await sharp(refPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const refBox = getBBox(refRaw.data, refRaw.info.width, refRaw.info.height);
  const refNeck = getSliceCenter(refRaw.data, refRaw.info.width, refRaw.info.height, refBox.minY + 1, refBox.minY + 10);
  const refAnkle = getSliceCenter(refRaw.data, refRaw.info.width, refRaw.info.height, refBox.maxY - 10, refBox.maxY - 1);

  // Resize full 9:16 jpg to 394x700 and crop exact stage slice
  const fullBuf = await sharp(srcPath)
    .resize(394, 700, { fit: 'fill', kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Crop ox..ox+w
  const rgba = Buffer.alloc(st.w * st.h * 4);
  for (let y = 0; y < st.h; y++) {
    for (let x = 0; x < st.w; x++) {
      const sx = x + st.ox;
      if (sx < 0 || sx >= 394) {
        rgba[(y * st.w + x) * 4 + 3] = 0;
        continue;
      }
      const so = (y * 394 + sx) * 4;
      const do_ = (y * st.w + x) * 4;
      rgba[do_] = fullBuf.data[so];
      rgba[do_ + 1] = fullBuf.data[so + 1];
      rgba[do_ + 2] = fullBuf.data[so + 2];
      rgba[do_ + 3] = 255;
    }
  }

  const whiteRegions = floodRemoveWhite(rgba, st.w, st.h);

  // Clear known enclosed arm-torso white background gaps (never touches shirt/cuffs)
  const extraGapSeeds = {
    relleno: [[81, 315], [242, 315]],
    intermedio: [[213, 315]],
  };
  if (extraGapSeeds[st.key]) {
    const n = st.w * st.h;
    const cleared = new Uint8Array(n);
    const q = [];
    const okBg = (idx) => {
      const o = idx * 4;
      const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      return rgba[o + 3] > 0 && luma >= 205 && sat <= 28;
    };
    for (const [sx, sy] of extraGapSeeds[st.key]) {
      const sidx = sy * st.w + sx;
      if (okBg(sidx)) { cleared[sidx] = 1; q.push(sidx); }
    }
    for (let qi = 0; qi < q.length; qi++) {
      const cur = q[qi];
      rgba[cur * 4 + 3] = 0;
      const x = cur % st.w, y = (cur - x) / st.w;
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (nx < 0 || nx >= st.w || ny < 0 || ny >= st.h) continue;
        const ni = ny * st.w + nx;
        if (!cleared[ni] && okBg(ni)) { cleared[ni] = 1; q.push(ni); }
      }
    }
    // Gentle 1-pass anti-alias feather along newly opened gap edges
    for (let y = 1; y < st.h - 1; y++) {
      for (let x = 1; x < st.w - 1; x++) {
        const idx = y * st.w + x;
        if (cleared[idx] || rgba[idx * 4 + 3] === 0) continue;
        if (!(cleared[idx - 1] || cleared[idx + 1] || cleared[idx - st.w] || cleared[idx + st.w])) continue;
        const o = idx * 4;
        const luma = 0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2];
        const sat = Math.max(rgba[o], rgba[o + 1], rgba[o + 2]) - Math.min(rgba[o], rgba[o + 1], rgba[o + 2]);
        if (luma >= 200 && sat <= 28) rgba[o + 3] = 0;
        else if (luma >= 145 && sat <= 26) rgba[o + 3] = Math.min(rgba[o + 3], Math.max(0, Math.round(((215 - luma) / 70) * 255)));
      }
    }
    console.log(`[${st.key}] cleared ${q.length} arm-torso gap pixels`);
  }

  // Measure extracted bounding box before alignment
  const curBox = getBBox(rgba, st.w, st.h);
  const curNeck = getSliceCenter(rgba, st.w, st.h, curBox.minY + 1, curBox.minY + 10);
  const curAnkle = getSliceCenter(rgba, st.w, st.h, curBox.maxY - 10, curBox.maxY - 1);

  // Compute safe integer alignment shift: match neck top Y & overall/neck center X
  const dy = Math.round(refBox.minY - curBox.minY);
  const dx = Math.round((refNeck?.cx ?? refBox.cx) - (curNeck?.cx ?? curBox.cx));

  // Scale Y slightly if body height delta > 4px so ankles also match shoes cleanly
  const scaleY = (curBox.bh > 0 && Math.abs(refBox.bh - curBox.bh) > 4) ? refBox.bh / curBox.bh : 1;

  console.log(`[${st.key}] src=${srcMeta.width}x${srcMeta.height} | ref=${JSON.stringify({ y: [refBox.minY, refBox.maxY], cx: Math.round(refBox.cx), neck: refNeck })} | cur=${JSON.stringify({ y: [curBox.minY, curBox.maxY], cx: Math.round(curBox.cx), neck: curNeck })} | shift=(dx:${dx}, dy:${dy}, scaleY:${scaleY.toFixed(4)})`);
  console.log(`[${st.key}] bright white enclosed regions (>=60px):`, whiteRegions.map(r => ({ area: r.area, bbox: r.bbox })));

  // Save raw cutout (before clearing interior gaps so we can visually inspect white regions)
  let aligned = Buffer.alloc(st.w * st.h * 4);
  if (scaleY === 1) {
    for (let y = 0; y < st.h; y++) {
      const sy = y - dy;
      if (sy < 0 || sy >= st.h) continue;
      for (let x = 0; x < st.w; x++) {
        const sx = x - dx;
        if (sx < 0 || sx >= st.w) continue;
        const so = (sy * st.w + sx) * 4;
        const do_ = (y * st.w + x) * 4;
        aligned[do_] = rgba[so];
        aligned[do_ + 1] = rgba[so + 1];
        aligned[do_ + 2] = rgba[so + 2];
        aligned[do_ + 3] = rgba[so + 3];
      }
    }
  } else {
    const newH = Math.round(st.h * scaleY);
    const tmp = await sharp(rgba, { raw: { width: st.w, height: st.h, channels: 4 } })
      .resize(st.w, newH, { fit: 'fill', kernel: 'lanczos3' })
      .raw()
      .toBuffer();
    const scaledMinY = Math.round(curBox.minY * scaleY);
    const sdy = refBox.minY - scaledMinY;
    for (let y = 0; y < st.h; y++) {
      const sy = y - sdy;
      if (sy < 0 || sy >= newH) continue;
      for (let x = 0; x < st.w; x++) {
        const sx = x - dx;
        if (sx < 0 || sx >= st.w) continue;
        const so = (sy * st.w + sx) * 4;
        const do_ = (y * st.w + x) * 4;
        aligned[do_] = tmp[so];
        aligned[do_ + 1] = tmp[so + 1];
        aligned[do_ + 2] = tmp[so + 2];
        aligned[do_ + 3] = tmp[so + 3];
      }
    }
  }

  await sharp(aligned, { raw: { width: st.w, height: st.h, channels: 4 } })
    .webp({ quality: 92, alphaQuality: 100 })
    .toFile(outPath);

  const afterBox = getBBox(aligned, st.w, st.h);
  console.log(`[${st.key}] saved ${outPath} bbox=(${afterBox.minX},${afterBox.minY})..(${afterBox.maxX},${afterBox.maxY})`);

  const loadFit = async (p) => sharp(p).resize(st.w, st.h, { fit: 'fill' }).png().toBuffer();
  const [shoesBuf, headBuf, watchBuf, refBuf, galaBuf] = await Promise.all([
    loadFit(path.join(IMG_DIR, st.shoes)),
    loadFit(path.join(IMG_DIR, st.head)),
    loadFit(path.join(IMG_DIR, st.watch)),
    loadFit(refPath),
    loadFit(outPath),
  ]);

  // Compose preview panel on sky blue background: [smart_jacket | reunion_outfit]
  const refFull = await sharp({ create: { width: st.w, height: st.h, channels: 4, background: { r: 56, g: 189, b: 248, alpha: 1 } } })
    .composite([
      { input: shoesBuf },
      { input: refBuf },
      { input: headBuf },
      { input: watchBuf },
    ])
    .png()
    .toBuffer();
  const refComp = await sharp(refFull)
    .resize(260, 505, { fit: 'contain', background: { r: 56, g: 189, b: 248, alpha: 1 } })
    .png()
    .toBuffer();

  const galaFull = await sharp({ create: { width: st.w, height: st.h, channels: 4, background: { r: 56, g: 189, b: 248, alpha: 1 } } })
    .composite([
      { input: shoesBuf },
      { input: galaBuf },
      { input: headBuf },
      { input: watchBuf },
    ])
    .png()
    .toBuffer();
  const galaComp = await sharp(galaFull)
    .resize(260, 505, { fit: 'contain', background: { r: 56, g: 189, b: 248, alpha: 1 } })
    .png()
    .toBuffer();

  stageStrip.push(refComp, galaComp);
}

// Assemble 4 rows x 2 cols (ref | gala) into check_all.png
const cols = 4, rows = 2; // Wait: 4 stages top=ref, bottom=gala -> easier to compare side-by-side!
const sheet = await sharp({ create: { width: 260 * 4 + 30, height: 505 * 2 + 30, channels: 4, background: { r: 15, g: 23, b: 42, alpha: 1 } } })
  .composite(
    STAGES.flatMap((_, idx) => [
      { input: stageStrip[idx * 2], left: 10 + idx * 265, top: 10 },
      { input: stageStrip[idx * 2 + 1], left: 10 + idx * 265, top: 525 },
    ])
  )
  .png()
  .toFile(path.join(OUT_PREP, 'check_all.png'));

console.log('Contact sheet written to', path.join(OUT_PREP, 'check_all.png'), sheet.width, 'x', sheet.height);
