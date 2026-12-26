/* ============================================================================
   6. RENDERERS SVG (FEDE, NPCs PRESENTES Y ESCENARIOS)
   ============================================================================ */
function deriveBodyArchetype(phys) {
  if (!phys) return 'heavy';
  const fat = Number.isFinite(phys.bodyFat) ? phys.bodyFat : 95;
  const mus = Number.isFinite(phys.muscleMass) ? phys.muscleMass : 0;
  const str = Number.isFinite(phys.strength) ? phys.strength : 28;

  if (fat > 78) {
    if (str >= 44 && mus >= 30) return 'stocky_strong';
    return 'heavy';
  }
  if (fat > 58) {
    if (mus >= 42 && str >= 48) return 'macizo';
    return 'relleno';
  }
  if (fat > 45) {
    if (mus >= 38 && str >= 42) return 'athletic';
    if (mus >= 24) return 'en_forma';
    return 'relleno';
  }
  if (mus >= 50 && str >= 52) return 'muscular';
  if (mus >= 36) return 'athletic';
  if (mus >= 20) return 'lean_defined';
  return 'slender';
}

const BODY_ARCHETYPE_LABELS = {
  heavy: 'PESADO (INICIO)',
  stocky_strong: 'ROBUSTO Y FUERTE',
  relleno: 'RELLENO (EN TRANSICIÓN)',
  macizo: 'MACIZO Y FUERTE',
  en_forma: 'EN FORMA',
  athletic: 'ATLÉTICO',
  lean_defined: 'DEFINIDO',
  slender: 'DELGADO',
  muscular: 'MUSCULOSO DEFINIDO'
};

function getBodyArchetypeLabel(phys) {
  const key = deriveBodyArchetype(phys);
  return BODY_ARCHETYPE_LABELS[key] || String(key).toUpperCase();
}

const FEDE_STAGE_META = {
  inicio: { prefix: 'inicio', W: 360, H: 700, nativeHair: 'long' },
  relleno: { prefix: 'relleno', W: 325, H: 700, nativeHair: 'fade' },
  intermedio: { prefix: 'intermedio', W: 290, H: 700, nativeHair: 'fade' },
  glow_up: { prefix: 'glowup', W: 290, H: 700, nativeHair: 'quiff' }
};

const FEDE_FACE_SPECS = {
  inicio: {
    lx: 163.4, ly: 69.5, rx: 195.6, ry: 69.5,
    mx: 179.5, my: 97.0,
    chinY: 118.5, deepChinY: 122.0,
    jawL: 147, jawR: 211, cheekY: 84, jawY: 103,
    templeL: 141, templeR: 218,
    foreheadY: 43, browY: 50,
    lw: 11.5, lh: 7.8, strokeW: 2.1
  },
  relleno: {
    lx: 146.5, ly: 67.4, rx: 177.6, ry: 67.4,
    mx: 162.0, my: 96.8,
    chinY: 117.1, deepChinY: 120.8,
    jawL: 133.8, jawR: 189.1, cheekY: 81.8, jawY: 101.0,
    templeL: 126.3, templeR: 196.6,
    foreheadY: 41.1, browY: 48.6,
    lw: 11.1, lh: 7.6, strokeW: 2.0
  },
  intermedio: {
    lx: 131.0, ly: 64.6, rx: 160.2, ry: 64.6,
    mx: 145.5, my: 92.0,
    chinY: 111.0, deepChinY: 114.5,
    jawL: 119, jawR: 171, cheekY: 78, jawY: 96,
    templeL: 112, templeR: 178,
    foreheadY: 40, browY: 47,
    lw: 10.4, lh: 7.1, strokeW: 1.9
  },
  glow_up: {
    lx: 130.3, ly: 66.7, rx: 159.5, ry: 66.6,
    mx: 145.0, my: 94.0,
    chinY: 114.0, deepChinY: 117.5,
    jawL: 119, jawR: 170, cheekY: 79, jawY: 98,
    templeL: 112, templeR: 178,
    foreheadY: 42, browY: 47,
    lw: 10.4, lh: 7.1, strokeW: 1.9
  }
};

const FEDE_STAGE_LABELS = {
  inicio: 'Inicio',
  relleno: 'Relleno (En transición)',
  intermedio: 'En forma',
  glow_up: 'Glow Up'
};

function getFedeBodyProgressScore(phys = INITIAL_PHYSIQUE, stats = null, app = null) {
  const p = phys || INITIAL_PHYSIQUE;
  const bodyFat = p.bodyFat ?? 95;

  const fatLossPts = clampVal(((95 - bodyFat) / 55) * 50, 0, 50);
  const strPts = clampVal((((p.strength ?? 28) - 28) / 35) * 11, 0, 11);
  const musPts = clampVal(((p.muscleMass ?? 0) / 55) * 11, 0, 11);
  const endPts = clampVal((((p.endurance ?? 14) - 14) / 35) * 8, 0, 8);
  const posPts = clampVal((((p.postureScore ?? 12) - 12) / 48) * 5, 0, 5);

  const st = stats || (typeof gameState !== 'undefined' && gameState && p === gameState.physique ? gameState.stats : null);
  let carePts = 0;
  if (st) {
    carePts += clampVal((((st.higiene ?? 18) - 18) / 55) * 5, 0, 5);
    carePts += clampVal((((st.constancia ?? 14) - 14) / 55) * 5, 0, 5);
    carePts += clampVal((((st.confianza ?? 16) - 16) / 55) * 5, 0, 5);
  } else if (app) {
    if (app.skinState === 'clean' || app.skinState === 'glow') carePts += 6;
    if (app.shoulderPosture === 'upright') carePts += 5;
  }

  return Math.round(fatLossPts + strPts + musPts + endPts + posPts + carePts);
}

function getFedeBodyBuildMeta(app = (typeof gameState !== 'undefined' ? gameState?.appearance : null), phys = (typeof gameState !== 'undefined' ? gameState?.physique : null)) {
  const p = phys || (typeof INITIAL_PHYSIQUE !== 'undefined' ? INITIAL_PHYSIQUE : { bodyFat: 95, muscleMass: 0, strength: 28, endurance: 14, postureScore: 12 });
  const a = app || (typeof INITIAL_APPEARANCE !== 'undefined' ? INITIAL_APPEARANCE : {});
  const bodyFat = p.bodyFat ?? 95;
  const mus = p.muscleMass ?? 0;
  const str = p.strength ?? 28;
  const score = getFedeBodyProgressScore(p, null, a);

  if ((bodyFat <= 48 && mus >= 45 && score >= 65) || (bodyFat <= 52 && mus >= 52 && str >= 48 && score >= 60)) {
    const scaleX = mus >= 60 ? 1.04 : (mus >= 54 ? 1.02 : 1);
    return { stage: 'glow_up', build: 'glow_up', scaleX: Number(scaleX.toFixed(3)), label: FEDE_STAGE_LABELS.glow_up };
  }
  if (bodyFat <= 76 && score >= 32) {
    if (bodyFat > 58 || mus < 20) {
      // Sprites ilustrados propios de la etapa Relleno (325x700)
      const ratio = Math.max(0, Math.min(1, (bodyFat - 58) / 18));
      const scaleX = 0.97 + ratio * 0.06;
      return { stage: 'relleno', build: 'relleno', scaleX: Number(scaleX.toFixed(3)), label: FEDE_STAGE_LABELS.relleno };
    }
    const ratio = Math.max(0, Math.min(1, (bodyFat - 46) / 12));
    const scaleX = 1 + ratio * 0.03;
    return { stage: 'intermedio', build: 'intermedio', scaleX: Number(scaleX.toFixed(3)), label: FEDE_STAGE_LABELS.intermedio };
  }
  const ratio = Math.max(0, Math.min(1, (bodyFat - 76) / 19));
  const scaleX = 0.95 + ratio * 0.07;
  return { stage: 'inicio', build: 'inicio', scaleX: Number(scaleX.toFixed(3)), label: FEDE_STAGE_LABELS.inicio };
}

function getFedeVisualStage(app = (typeof gameState !== 'undefined' ? gameState?.appearance : null), phys = (typeof gameState !== 'undefined' ? gameState?.physique : null)) {
  return getFedeBodyBuildMeta(app, phys).stage;
}

function resolveFedeClothingKey(app) {
  const c = app && app.clothingState ? String(app.clothingState) : 'stained_tee';
  if (c === 'reunion_outfit' || c === 'gala_suit') return 'reunion_outfit';
  if (c === 'smart_jacket') return 'smart_jacket';
  if (c === 'casual_shirt') return 'casual_shirt';
  if (c === 'clean_tee') return 'clean_tee';
  return 'stained_tee';
}

function resolveFedeShoeKey(app) {
  const sh = app && app.shoeState ? String(app.shoeState) : 'worn_sneakers';
  if (sh === 'urban_boots') return 'urban_boots';
  if (sh === 'clean_sneakers') return 'clean_sneakers';
  return 'worn_sneakers';
}

function resolveFedeHairKey(app, stage) {
  const h = app && app.hairState ? String(app.hairState) : '';
  if (h === 'hippie_long' || h === 'messy_greasy') return 'long';
  if (h === 'fade') return 'fade';
  if (h === 'textured_crop') return 'textured_crop';
  if (h === 'quiff' || h === 'styled') return 'quiff';
  if (h === 'side_part') return 'side_part';
  if (h === 'curtains') return 'curtains';
  if (h === 'buzz') return 'buzz';
  if (h === 'slick_back') return 'slick_back';
  if (h === 'combed') return 'combed';
  return (FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio).nativeHair;
}

const FEDE_SLEEP_EYE_SPECS = {
  inicio: { skinTop: '#E5AE8F', skinBot: '#F3BF9D', rx: 10.2, ry: 5.8, dy: 0.4, lashW: 7.8, lineY: 1.0, mouthCover: false },
  relleno: { skinTop: '#D39168', skinBot: '#E2A074', rx: 9.4, ry: 4.8, dy: -0.6, lashW: 7.4, lineY: 0.8, mouthCover: false },
  intermedio: { skinTop: '#D29067', skinBot: '#E2A074', rx: 9.0, ry: 4.6, dy: -0.3, lashW: 7.0, lineY: 0.7, mouthCover: false },
  glow_up: { skinTop: '#EEBE96', skinBot: '#FCD1A4', rx: 8.8, ry: 4.3, dy: -0.2, lashW: 6.8, lineY: 0.7, mouthCover: false }
};

const FEDE_BEARD_FILES = new Set(['scruffy', 'trimmed', 'full', 'goatee', 'mustache']);

function getFedeFacialLayerUrls(stage, app, opts = {}) {
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const beardKey = app && app.beardState ? String(app.beardState).toLowerCase() : 'clean';
  const includeBeard = opts.includeBeard !== undefined ? !!opts.includeBeard : true;
  const includeGlasses = opts.includeGlasses !== undefined ? !!opts.includeGlasses : !opts.sleeping;
  const hasBeard = includeBeard && FEDE_BEARD_FILES.has(beardKey);
  const hasGlasses = includeGlasses && (app && app.glasses !== undefined ? !!app.glasses : true);
  return {
    beardKey,
    beardUrl: hasBeard ? `/assets/images/fede_${meta.prefix}_beard_${beardKey}.webp` : '',
    glassesUrl: hasGlasses ? `/assets/images/fede_${meta.prefix}_glasses.webp` : ''
  };
}

function renderFedeFacialSvgImages(stage, app, opts = {}) {
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const { beardUrl, glassesUrl } = getFedeFacialLayerUrls(stage, app, opts);
  return `${beardUrl ? `<image href="${beardUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>` : ''}${glassesUrl ? `<image href="${glassesUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>` : ''}`;
}

function renderComicHandSVG(cx, cy, skin, opts = {}) {
  const mode = opts.mode || 'grip';
  const angle = Number(opts.angle || 0);
  const scale = Number(opts.scale || 1);
  const flip = opts.flip ? -1 : 1;
  const ink = '#111827';
  const base = (skin && skin.base) || '#F3BF9D';
  const shade = (skin && skin.shade) || '#E5AE8F';
  const hi = (skin && skin.hi) || '#FAD4B8';

  if (mode === 'type') {
    return `<g transform="translate(${cx} ${cy}) rotate(${angle}) scale(${scale * flip} ${scale})" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-11 2 C-12 -5, -4 -9, 5 -7 C11 -5, 13 1, 11 5 C6 7, -4 7, -11 2 Z" fill="${base}"/>
      <path d="M-9 1 C-4 -2, 3 -2, 8 1 C5 5, -3 5, -9 1 Z" fill="${shade}" stroke="none" opacity="0.55"/>
      <path d="M-7 -4 Q-4 -7 0 -5 M0 -6 Q3 -8 6 -5 M5 -4 Q9 -5 10 -1" fill="none" stroke="${hi}" stroke-width="1.4" opacity="0.75"/>
      <path d="M-6 5 L-5 0 M-1 6 L0 0 M4 6 L5 1 M9 4 L9 0" stroke="${ink}" stroke-width="1.4"/>
      <path d="M-12 2 C-15 3, -15 7, -10 7 C-7 7, -6 5, -7 3" fill="${base}"/>
    </g>`;
  }

  if (mode === 'dab') {
    return `<g transform="translate(${cx} ${cy}) rotate(${angle}) scale(${scale * flip} ${scale})" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-9 6 C-11 -2, -7 -10, 0 -10 C6 -10, 10 -4, 9 4 C8 8, -4 9, -9 6 Z" fill="${base}"/>
      <path d="M-7 5 C-2 7, 5 6, 7 3 C6 0, -2 1, -7 5 Z" fill="${shade}" stroke="none" opacity="0.5"/>
      <path d="M-4 -9 L-3 -1 M1 -10 L1 -1 M5 -8 L5 0" stroke="${ink}" stroke-width="1.3"/>
      <path d="M8 -1 C12 -2, 13 3, 9 5" fill="${base}"/>
    </g>`;
  }

  return `<g transform="translate(${cx} ${cy}) rotate(${angle}) scale(${scale * flip} ${scale})" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="-10" y="-7.5" width="20" height="15" rx="6.2" fill="${base}"/>
    <path d="M-8 3 C-3 6, 5 6, 8 2 C8 5, 4 7, -4 7 C-7 7, -8 5, -8 3 Z" fill="${shade}" stroke="none" opacity="0.72"/>
    <path d="M-6 -4.5 Q0 -6 6 -4.5" fill="none" stroke="${hi}" stroke-width="1.6" opacity="0.75"/>
    <path d="M-5 -6.5 V5.5 M0 -7 V6 M5 -6.5 V5.5" stroke="${ink}" stroke-width="1.35"/>
    <path d="M-10 -2 C-13 -4, -13 2, -9 4 C-6 5, -4 3, -5 1" fill="${shade}"/>
  </g>`;
}

function renderFedeFaceOverlaySVG(stage, app, opts = {}) {
  const s = FEDE_FACE_SPECS[stage] || FEDE_FACE_SPECS.inicio;
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const isSleeping = !!opts.sleeping;
  const isKissing = !!opts.kissing;
  const closedEyes = isSleeping || isKissing;
  const beard = app && app.beardState ? String(app.beardState) : 'clean';
  const skinState = app && app.skinState ? String(app.skinState) : 'clean';
  const expr = isSleeping ? 'sleeping' : (isKissing ? 'happy' : (app && app.expression ? String(app.expression) : 'neutral'));

  const safeStage = String(stage || 'inicio').replace(/[^a-z0-9_]/gi, '');
  const uid = `fd_${safeStage}_${isSleeping ? 'slp' : (isKissing ? 'kiss' : expr)}`;
  let defsSVG = '';
  let skinSVG = '';
  let exprSVG = '';
  let sleepEyesSVG = '';

  // 1) Subtle cel skin effects (oily shine / blemishes / healthy blush)
  if (skinState === 'greasy_acne') {
    skinSVG = `
      <ellipse cx="${s.mx - 6}" cy="${s.foreheadY}" rx="5" ry="2.2" fill="#fff7ed" opacity="0.26"/>
      <ellipse cx="${s.mx}" cy="${s.my - 11}" rx="2.6" ry="2" fill="#fff7ed" opacity="0.30"/>
      <circle cx="${s.jawL + 7}" cy="${s.cheekY + 4}" r="1.25" fill="#b45349" opacity="0.68"/>
      <circle cx="${s.jawL + 10}" cy="${s.cheekY + 7.5}" r="0.95" fill="#991b1b" opacity="0.58"/>
      <circle cx="${s.jawR - 7.5}" cy="${s.cheekY + 5}" r="1.2" fill="#b45349" opacity="0.66"/>
      <circle cx="${s.mx + 8}" cy="${s.foreheadY + 2}" r="1.05" fill="#b45349" opacity="0.54"/>`;
  } else if (skinState === 'oily') {
    skinSVG = `
      <ellipse cx="${s.mx}" cy="${s.foreheadY}" rx="6.5" ry="2.2" fill="#fffbeb" opacity="0.24"/>
      <ellipse cx="${s.mx}" cy="${s.my - 11}" rx="2.3" ry="1.9" fill="#fffbeb" opacity="0.26"/>`;
  } else if (skinState === 'glow') {
    defsSVG += `<radialGradient id="${uid}_glow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fda4af" stop-opacity="0.30"/><stop offset="100%" stop-color="#fda4af" stop-opacity="0"/></radialGradient>`;
    skinSVG = `
      <ellipse cx="${s.jawL + 9}" cy="${s.cheekY + 1}" rx="8.5" ry="4.5" fill="url(#${uid}_glow)"/>
      <ellipse cx="${s.jawR - 9}" cy="${s.cheekY + 1}" rx="8.5" ry="4.5" fill="url(#${uid}_glow)"/>`;
  }

  // 2) Smooth feathered closed eyelids (sleeping or kiss)
  if (closedEyes) {
    const e = FEDE_SLEEP_EYE_SPECS[stage] || FEDE_SLEEP_EYE_SPECS.inicio;
    const eyL = s.ly + e.dy;
    const eyR = s.ry + e.dy;
    defsSVG += `
      <linearGradient id="${uid}_lid" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${e.skinTop}"/>
        <stop offset="62%" stop-color="${e.skinBot}"/>
        <stop offset="100%" stop-color="${e.skinBot}"/>
      </linearGradient>
      <radialGradient id="${uid}_blush" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fb7185" stop-opacity="${isKissing ? '0.32' : '0.18'}"/>
        <stop offset="100%" stop-color="#fb7185" stop-opacity="0"/>
      </radialGradient>`;
    sleepEyesSVG = `
      <g class="fede-sleep-eyelids">
        <ellipse cx="${s.lx}" cy="${eyL}" rx="${e.rx + 1.2}" ry="${e.ry + 0.6}" fill="url(#${uid}_lid)"/>
        <ellipse cx="${s.rx}" cy="${eyR}" rx="${e.rx + 1.2}" ry="${e.ry + 0.6}" fill="url(#${uid}_lid)"/>
        <path d="M ${s.lx - e.lashW} ${eyL + e.lineY - 0.8} Q ${s.lx} ${eyL + e.lineY + 3.4} ${s.lx + e.lashW} ${eyL + e.lineY - 0.8}" fill="none" stroke="#1f140f" stroke-width="${s.strokeW + 0.15}" stroke-linecap="round"/>
        <path d="M ${s.rx - e.lashW} ${eyR + e.lineY - 0.8} Q ${s.rx} ${eyR + e.lineY + 3.4} ${s.rx + e.lashW} ${eyR + e.lineY - 0.8}" fill="none" stroke="#1f140f" stroke-width="${s.strokeW + 0.15}" stroke-linecap="round"/>
        <path d="M ${s.lx - e.lashW * 0.6} ${eyL + e.lineY + 2.8} Q ${s.lx} ${eyL + e.lineY + 4.4} ${s.lx + e.lashW * 0.6} ${eyL + e.lineY + 2.8}" fill="none" stroke="#8b5a44" stroke-width="0.9" opacity="0.34" stroke-linecap="round"/>
        <path d="M ${s.rx - e.lashW * 0.6} ${eyR + e.lineY + 2.8} Q ${s.rx} ${eyR + e.lineY + 4.4} ${s.rx + e.lashW * 0.6} ${eyR + e.lineY + 2.8}" fill="none" stroke="#8b5a44" stroke-width="0.9" opacity="0.34" stroke-linecap="round"/>
        <ellipse cx="${s.jawL + 9.5}" cy="${s.cheekY + 2.2}" rx="${isKissing ? '8.5' : '7.0'}" ry="${isKissing ? '4.5' : '3.4'}" fill="url(#${uid}_blush)"/>
        <ellipse cx="${s.jawR - 9.5}" cy="${s.cheekY + 2.2}" rx="${isKissing ? '8.5' : '7.0'}" ry="${isKissing ? '4.5' : '3.4'}" fill="url(#${uid}_blush)"/>
      </g>`;
  } else if (expr === 'tired') {
    exprSVG = `
      <path d="M ${s.lx - 8} ${s.ly + 6} Q ${s.lx} ${s.ly + 8.5} ${s.lx + 7} ${s.ly + 5.8}" fill="none" stroke="#7c4a46" stroke-width="1.2" opacity="0.46" stroke-linecap="round"/>
      <path d="M ${s.rx - 7} ${s.ry + 5.8} Q ${s.rx} ${s.ry + 8.5} ${s.rx + 8} ${s.ry + 6}" fill="none" stroke="#7c4a46" stroke-width="1.2" opacity="0.46" stroke-linecap="round"/>`;
  } else if (expr === 'confident') {
    exprSVG = `
      <path d="M ${s.lx - 9} ${s.browY - 2} Q ${s.lx} ${s.browY - 4.2} ${s.lx + 7} ${s.browY - 1.5}" fill="none" stroke="#291c15" stroke-width="1.35" opacity="0.48" stroke-linecap="round"/>`;
  } else if (expr === 'happy') {
    defsSVG += `<radialGradient id="${uid}_happy" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fb7185" stop-opacity="0.26"/><stop offset="100%" stop-color="#fb7185" stop-opacity="0"/></radialGradient>`;
    exprSVG = `
      <ellipse cx="${s.jawL + 8.5}" cy="${s.cheekY + 2}" rx="7.5" ry="3.8" fill="url(#${uid}_happy)"/>
      <ellipse cx="${s.jawR - 8.5}" cy="${s.cheekY + 2}" rx="7.5" ry="3.8" fill="url(#${uid}_happy)"/>`;
  }

  const innerContent = `${defsSVG ? `<defs>${defsSVG}</defs>` : ''}${skinSVG}${sleepEyesSVG}${exprSVG}`;
  if (!skinSVG && !sleepEyesSVG && !exprSVG) return '';
  if (opts.inlineGroup) return `<g class="fede-face-inline">${innerContent}</g>`;
  return `<svg class="fede-layer-face" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${meta.W} ${meta.H}" aria-hidden="true">${innerContent}</svg>`;
}

function renderFedeOutfitAccentSVG() {
  return '';
}

function renderFedeSVG(app, pose = 'idle', phys = (typeof gameState !== 'undefined' && gameState ? gameState.physique : null)) {
  const buildMeta = getFedeBodyBuildMeta(app, phys);
  const stage = buildMeta.stage;
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const rawClothing = app && app.clothingState ? String(app.clothingState) : 'stained_tee';
  const clothingKey = resolveFedeClothingKey(app);
  const shoeKey = resolveFedeShoeKey(app);
  const hairKey = resolveFedeHairKey(app, stage);
  const hasWatch = !!(app && app.accessory === 'watch');
  const shoeUrl = `/assets/images/fede_${meta.prefix}_shoes_${shoeKey}.webp`;
  const bodyVer = (stage === 'relleno' && (clothingKey === 'stained_tee' || clothingKey === 'clean_tee')) ? '?v=2' : '';
  const bodyUrl = `/assets/images/fede_${meta.prefix}_body_${clothingKey}.webp${bodyVer}`;
  const headUrl = `/assets/images/fede_${meta.prefix}_head_${hairKey}.webp`;
  const watchUrl = `/assets/images/fede_${meta.prefix}_watch.webp`;
  const { beardUrl, glassesUrl } = getFedeFacialLayerUrls(stage, app);
  const watchHTML = hasWatch
    ? `<img class="fede-layer-watch" src="${watchUrl}" alt="" aria-hidden="true" referrerpolicy="no-referrer" />`
    : '';
  const beardHTML = beardUrl
    ? `<img class="fede-layer-beard" src="${beardUrl}" alt="" aria-hidden="true" referrerpolicy="no-referrer" />`
    : '';
  const glassesHTML = glassesUrl
    ? `<img class="fede-layer-glasses" src="${glassesUrl}" alt="" aria-hidden="true" referrerpolicy="no-referrer" />`
    : '';
  const galaAccentSvg = renderFedeOutfitAccentSVG(stage, app);
  const faceSvg = renderFedeFaceOverlaySVG(stage, app);

  const stageLabel = buildMeta.label || FEDE_STAGE_LABELS[stage] || 'Inicio';
  const safePose = String(pose || 'idle').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'idle';
  const exprKey = app && app.expression ? String(app.expression).replace(/[^a-z0-9_-]/gi, '').toLowerCase() : 'neutral';
  const skinKey = app && app.skinState ? String(app.skinState).replace(/[^a-z0-9_-]/gi, '').toLowerCase() : 'clean';

  return `<div class="fede-sprite-wrap fede-stage-${stage} fede-build-${buildMeta.build} fede-pose-${safePose} fede-expr-${exprKey} fede-skin-${skinKey}" data-fede-stage="${stage}" data-fede-build="${buildMeta.build}" data-fede-outfit="${rawClothing}" data-fede-shoes="${shoeKey}" data-fede-accessory="${hasWatch ? 'watch' : 'none'}" data-fede-hair="${hairKey}" data-fede-glasses="${app?.glasses ? '1' : '0'}" data-fede-beard="${app?.beardState || 'clean'}" data-fede-skin="${skinKey}"><div class="fede-sprite-canvas" style="aspect-ratio:${meta.W}/${meta.H}; --fede-scale-x:${buildMeta.scaleX};"><img class="fede-layer-shoes" src="${shoeUrl}" alt="" aria-hidden="true" referrerpolicy="no-referrer" /><img class="fede-layer-body" src="${bodyUrl}" alt="Fede (${stageLabel})" referrerpolicy="no-referrer" />${galaAccentSvg}<img class="fede-layer-head" src="${headUrl}" alt="" aria-hidden="true" referrerpolicy="no-referrer" />${watchHTML}${beardHTML}${glassesHTML}${faceSvg}</div></div>`;
}


const NPC_FULLBODY_SPRITES = {
  cami: '/assets/images/sprite_cami.webp',
  gonza: '/assets/images/sprite_gonza.webp',
  lucas: '/assets/images/sprite_lucas.webp',
  marcos: '/assets/images/sprite_marcos.webp',
  barbero: '/assets/images/sprite_barbero.webp',
  coach: '/assets/images/sprite_coach.webp',
  santi: '/assets/images/sprite_santi.webp'
};

function renderNPCEscapeLabel(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
  }[ch]));
}

function renderNPCSVG(npcId) {
  const npc = (typeof NPCS_DB !== 'undefined' && NPCS_DB[npcId])
    ? NPCS_DB[npcId]
    : ((typeof EXTRA_RELATIONSHIP_CONTACTS !== 'undefined' && EXTRA_RELATIONSHIP_CONTACTS[npcId])
      ? EXTRA_RELATIONSHIP_CONTACTS[npcId]
      : ((typeof NPCS_DB !== 'undefined' && NPCS_DB.gonza) || {}));

  const id = String(npcId || 'gonza').toLowerCase();
  const label = renderNPCEscapeLabel(npc.name || id);
  const spriteUrl = NPC_FULLBODY_SPRITES[id];
  if (spriteUrl) {
    return `<img class="npc-fullbody-img npc-fullbody-${id}" src="${spriteUrl}" alt="${label}" referrerpolicy="no-referrer" />`;
  }
  const portraitUrl = typeof getNpcPortraitUrl === 'function' ? getNpcPortraitUrl(id) : '';
  if (portraitUrl) {
    return `<img class="npc-ava-img" src="${portraitUrl}" alt="${label}" referrerpolicy="no-referrer" />`;
  }

  const shirt = typeof npc.shirt === 'string' && /^#[0-9a-f]{3,8}$/i.test(npc.shirt) ? npc.shirt : '#64748b';
  const hair = typeof npc.hair === 'string' && /^#[0-9a-f]{3,8}$/i.test(npc.hair) ? npc.hair : '#1e293b';
  return `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 200" width="96" height="160" role="img" aria-label="${label}">
    <ellipse cx="60" cy="188" rx="30" ry="6" fill="#0f172a" opacity="0.18"/>
    <path d="M34 102 Q60 90 86 102 L92 178 Q60 186 28 178 Z" fill="${shirt}" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="60" cy="58" r="26" fill="#e2b494" stroke="#111827" stroke-width="3"/>
    <path d="M34 54 Q36 26 60 26 Q84 26 86 54 Q73 42 60 44 Q47 42 34 54 Z" fill="${hair}" stroke="#111827" stroke-width="3"/>
    <circle cx="51" cy="58" r="2.8" fill="#111827"/>
    <circle cx="69" cy="58" r="2.8" fill="#111827"/>
    <path d="M52 70 Q60 76 68 70" fill="none" stroke="#111827" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;
}

let lastStageNpcHTML = null;

function renderNPCsInStage() {
  const layer = document.getElementById('npc-layer');
  if (!layer) return;
  const ids = getPresentNPCs(gameState);
  let nextHTML = '';
  if (ids.length) {
    const canInteract = gameState.phase === 'FREE_TIME' && gameState.day < 30;
    const npcMotionClass = gameState.phase === 'ACTION' ? 'anim-action-bounce' : 'anim-idle';
    nextHTML = ids.map((id, idx) => {
      const npc = typeof getRelationshipContactMeta === 'function'
        ? getRelationshipContactMeta(id)
        : (NPCS_DB[id] || EXTRA_RELATIONSHIP_CONTACTS?.[id]);
      if (!npc) return '';
      const sideClass = idx === 0 ? 'left-npc' : 'right-npc';
      const lockClass = canInteract ? '' : 'npc-locked';
      const safeId = String(id).toLowerCase().replace(/[^a-z0-9_-]/g, '');
      // Desfasamos mínimamente cada personaje para que no respiren al unísono.
      const motionDelay = -((idx * 0.43) % 1.3).toFixed(2);
      const clickAttr = canInteract ? `onclick="openNPCInteraction('${id}')" title="Conversar con ${npc.name}"` : '';
      return `
        <div class="npc-slot ${sideClass} ${lockClass}" ${clickAttr}>
          <span class="npc-tag">${npc.name}</span>
          <div class="npc-motion npc-${safeId} ${npcMotionClass}" style="--npc-delay:${motionDelay}s">
            <div class="npc-sway">
              ${renderNPCSVG(id)}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }
  if (nextHTML !== lastStageNpcHTML) {
    layer.innerHTML = nextHTML;
    lastStageNpcHTML = nextHTML;
  }
}

function renderSkySVG(x, y, width, height, slot) {
  const palettes = {
    Mañana: { top: '#f59e0b', bottom: '#bfdbfe', sun: '#fff7ed' },
    Tarde: { top: '#38bdf8', bottom: '#dbeafe', sun: '#fde047' },
    Noche: { top: '#0f172a', bottom: '#1e3a8a', sun: '#fef3c7' }
  };
  const palette = palettes[slot] || palettes.Tarde;
  const safeSlot = String(slot || 'Tarde').toLowerCase().replace(/[^a-z0-9]/g, '');
  const gradientId = `sky_${safeSlot}_${Math.round(x)}_${Math.round(y)}_${Math.round(width)}_${Math.round(height)}`;
  const radius = Math.max(4, Math.min(width, height) * 0.11);
  const sunX = x + width * 0.76;
  const sunY = y + height * 0.28;
  const skyFill = `url(#${gradientId})`;
  const nightElements = slot === 'Noche'
    ? `<g fill="#fff7cc" opacity=".92">
        ${[[0.17,0.2],[0.37,0.43],[0.58,0.15],[0.88,0.5],[0.28,0.76],[0.67,0.8]].map(([px, py]) =>
          `<circle cx="${x + width * px}" cy="${y + height * py}" r="${Math.max(0.8, Math.min(width, height) * 0.018)}"/>`
        ).join('')}
      </g>
      <circle cx="${sunX}" cy="${sunY}" r="${radius}" fill="${palette.sun}"/>
      `
    : `<circle cx="${sunX}" cy="${sunY}" r="${radius}" fill="${palette.sun}" stroke="#f59e0b" stroke-width="${Math.max(1, radius * 0.12)}"/>`;

  return `
    <defs>
      <linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${palette.top}"/>
        <stop offset="100%" stop-color="${palette.bottom}"/>
      </linearGradient>
    </defs>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${skyFill}"/>
    ${nightElements}
  `;
}

function renderScenarioSVG(sceneId, roomState) {
  const currentSlot = TIME_SLOTS[getTimeSlotIndex()] || 'Tarde';
  if (sceneId === 'bedroom') {
    const safeRoom = roomState || {};
    const decors = Array.isArray(safeRoom.decorations) ? safeRoom.decorations : [];
    const slots = (safeRoom.slots && typeof safeRoom.slots === 'object') ? safeRoom.slots : INITIAL_ROOM_SLOTS;
    const windowOpen = safeRoom.windowState === 'open';
    const hasWarmLamp = slots.ambient_lamp === 'warm_cozy' || safeRoom.lightingState === 'warm_cozy';
    const hasDeskLamp = slots.desk_lamp === 'desk_lamp';
    const isWarm = hasWarmLamp || hasDeskLamp;

    const flyCount = Math.max(0, Math.min(6, Number(safeRoom.fliesLevel ?? ((safeRoom.trashLevel || 0) * 2))));
    const flyPositions = [[72,246],[183,260],[226,240],[119,230],[286,251],[155,245]];
    const fliesSVG = flyPositions.slice(0, flyCount).map((pos, i) => `
      <g transform="translate(${pos[0]} ${pos[1]})"><g class="fly-loop fly-${['a','b','c','d','e','f'][i]}">
        <ellipse class="fly-wing" cx="-5" cy="-3" rx="5" ry="2.8" fill="#e2e8f0" stroke="#111827" stroke-width=".8"/>
        <ellipse class="fly-wing" cx="5" cy="-3" rx="5" ry="2.8" fill="#e2e8f0" stroke="#111827" stroke-width=".8"/>
        <ellipse cx="0" cy="0" rx="5" ry="3.5" fill="#111827"/><circle cx="4" cy="-1" r="1.3" fill="#ef4444"/>
      </g></g>`).join('');
    const odorSVG = Number(safeRoom.odorLevel || 0) > 0 ? `
      <g class="smell-wisp" fill="none" stroke="#a3a3a3" stroke-width="3" stroke-linecap="round"><path d="M48 246 Q38 235 49 225 Q59 215 49 205"/><path d="M61 244 Q53 233 63 222 Q72 212 64 203"/></g>
      ${safeRoom.odorLevel >= 4 ? `<g class="smell-wisp" fill="none" stroke="#a3a3a3" stroke-width="3" stroke-linecap="round"><path d="M204 250 Q194 239 204 228 Q214 217 205 207"/></g>` : ''}
    ` : '';

    const timeKey = currentSlot === 'Noche' ? 'night' : (currentSlot === 'Tarde' ? 'afternoon' : 'morning');
    const isTidy = Number(safeRoom.roomCleanliness || 0) >= 2 && safeRoom.bedState !== 'messy' && Number(safeRoom.trashLevel || 0) <= 0;
    let bedroomImg = '/assets/images/scene_bedroom_empty_cave.webp';
    let bedroomStateClass = 'scene-room-cave';
    let bedroomLabel = 'Habitación de Fede (modo cueva)';
    if (isTidy && !windowOpen) {
      bedroomImg = '/assets/images/scene_bedroom_empty_closed.webp';
      bedroomStateClass = 'scene-room-closed';
      bedroomLabel = 'Habitación ordenada (ventana cerrada)';
    } else if (isTidy && windowOpen) {
      bedroomImg = '/assets/images/scene_bedroom_empty_open.webp';
      bedroomStateClass = 'scene-room-open';
      bedroomLabel = 'Habitación ordenada (ventana abierta)';
    }

    const orderedSlots = [...ROOM_SLOTS].sort((a, b) => a.z - b.z);
    const slotLayersHTML = orderedSlots.map(slotMeta => {
      const val = slots[slotMeta.id];
      if (!val) return '';
      const item = getRoomItemByIdOrVal(val);
      if (!item || !item.sprite) return '';
      const isLitItem = val === 'warm_cozy' || val === 'desk_lamp';
      return `<img src="${item.sprite}" alt="${item.name}" class="scene-room-slot-img scene-slot-${slotMeta.id}${isLitItem ? ' is-lit-prop' : ''}" referrerpolicy="no-referrer" />`;
    }).join('');

    const warmOverlay = isWarm
      ? `<div class="scene-warm-glow ${hasWarmLamp ? 'has-ambient' : ''} ${hasDeskLamp ? 'has-desk' : ''}" aria-hidden="true"></div>`
      : '';

    return `
    <div class="scene-bg-photo scene-time-${timeKey} ${bedroomStateClass} ${hasWarmLamp ? 'scene-has-warm-lamp' : ''}" aria-label="${bedroomLabel}">
      <img src="${bedroomImg}" alt="${bedroomLabel}" class="scene-bg-img" referrerpolicy="no-referrer" />
      ${slotLayersHTML}
      <div class="scene-time-tint"></div>
      ${warmOverlay}
      <svg class="scene-bg-overlay-svg" viewBox="0 0 360 360" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        ${odorSVG}${fliesSVG}
      </svg>
    </div>`;
  }

  if (sceneId === 'bathroom') {
    const timeKey = currentSlot === 'Noche' ? 'night' : (currentSlot === 'Tarde' ? 'afternoon' : 'morning');
    return `
    <div class="scene-bg-photo scene-time-${timeKey}" aria-label="Baño de Fede">
      <img src="/assets/images/scene_bathroom.webp" alt="Baño de Fede" class="scene-bg-img" referrerpolicy="no-referrer" />
      <div class="scene-time-tint"></div>
    </div>`;
  }

  if (sceneId === 'barber') {
    const timeKey = currentSlot === 'Noche' ? 'night' : (currentSlot === 'Tarde' ? 'afternoon' : 'morning');
    return `
    <div class="scene-bg-photo scene-time-${timeKey}" aria-label="Barbería de Don Tito">
      <img src="/assets/images/scene_barber.webp" alt="Barbería de Don Tito" class="scene-bg-img" referrerpolicy="no-referrer" />
      <div class="scene-time-tint"></div>
    </div>`;
  }

  if (sceneId === 'gym' || sceneId === 'park') {
    const isGym = sceneId === 'gym';
    const timeKey = currentSlot === 'Noche' ? 'night' : (currentSlot === 'Tarde' ? 'afternoon' : 'morning');
    return `
    <div class="scene-bg-photo scene-time-${timeKey}" aria-label="${isGym ? 'Gimnasio Hierro & Pulmón' : 'Parque Central'}">
      <img src="/assets/images/${isGym ? 'scene_gym.webp' : 'scene_park.webp'}" alt="${isGym ? 'Gimnasio del barrio' : 'Parque central del barrio'}" class="scene-bg-img" referrerpolicy="no-referrer" />
      <div class="scene-time-tint"></div>
    </div>`;
  }

  if (sceneId === 'soccer_court') {
    const timeKey = currentSlot === 'Noche' ? 'night' : (currentSlot === 'Tarde' ? 'afternoon' : 'morning');
    return `
    <div class="scene-bg-photo scene-time-${timeKey}" aria-label="Canchita del Barrio">
      <img src="/assets/images/scene_soccer_court.webp" alt="Canchita del Barrio" class="scene-bg-img" referrerpolicy="no-referrer" />
      <div class="scene-time-tint"></div>
    </div>`;
  }

  if (sceneId === 'pharmacy') {
    const timeKey = currentSlot === 'Noche' ? 'night' : (currentSlot === 'Tarde' ? 'afternoon' : 'morning');
    return `
    <div class="scene-bg-photo scene-time-${timeKey}" aria-label="Farmacia & Cuidado">
      <img src="/assets/images/scene_pharmacy.webp" alt="Farmacia y cuidado personal" class="scene-bg-img" referrerpolicy="no-referrer" />
      <div class="scene-time-tint"></div>
    </div>`;
  }

  if (sceneId === 'supplements') {
    const timeKey = currentSlot === 'Noche' ? 'night' : (currentSlot === 'Tarde' ? 'afternoon' : 'morning');
    return `
    <div class="scene-bg-photo scene-time-${timeKey}" aria-label="Bazar y Suplementos">
      <img src="/assets/images/scene_supplements.webp" alt="Bazar y suplementos" class="scene-bg-img" referrerpolicy="no-referrer" />
      <div class="scene-time-tint"></div>
    </div>`;
  }

  if (sceneId === 'clothing') {
    const timeKey = currentSlot === 'Noche' ? 'night' : (currentSlot === 'Tarde' ? 'afternoon' : 'morning');
    return `
    <div class="scene-bg-photo scene-time-${timeKey}" aria-label="Tienda de Indumentaria">
      <img src="/assets/images/scene_clothing.webp" alt="Tienda de indumentaria" class="scene-bg-img" referrerpolicy="no-referrer" />
      <div class="scene-time-tint"></div>
    </div>`;
  }

  if (sceneId === 'mall') {
    const timeKey = currentSlot === 'Noche' ? 'night' : (currentSlot === 'Tarde' ? 'afternoon' : 'morning');
    return `
    <div class="scene-bg-photo scene-time-${timeKey}" aria-label="Centro Comercial">
      <img src="/assets/images/scene_mall.webp" alt="Centro comercial" class="scene-bg-img" referrerpolicy="no-referrer" />
      <div class="scene-time-tint"></div>
    </div>`;
  }

  if (sceneId === 'store') {
    const timeKey = currentSlot === 'Noche' ? 'night' : (currentSlot === 'Tarde' ? 'afternoon' : 'morning');
    return `
    <div class="scene-bg-photo scene-time-${timeKey}" aria-label="Supermercado del Barrio">
      <img src="/assets/images/scene_store.webp" alt="Supermercado del Barrio" class="scene-bg-img" referrerpolicy="no-referrer" />
      <div class="scene-time-tint"></div>
    </div>`;
  }

  if (sceneId === 'cafe' || sceneId === 'school_memory') {
    const isMem = sceneId === 'school_memory';
    const timeKey = currentSlot === 'Noche' ? 'night' : (currentSlot === 'Tarde' ? 'afternoon' : 'morning');
    if (isMem) {
      return `
      <div class="scene-bg-photo scene-time-afternoon" aria-label="Recuerdos del colegio Promo 2016">
        <img src="/assets/images/scene_school_memory.webp" alt="Aula escolar con pizarrón Promo 2016" class="scene-bg-img" referrerpolicy="no-referrer" />
        <div class="scene-time-tint"></div>
      </div>`;
    }
    return `
    <div class="scene-bg-photo scene-time-${timeKey}" aria-label="Cafetería del Barrio">
      <img src="/assets/images/scene_cafe.webp" alt="Cafetería del barrio" class="scene-bg-img" referrerpolicy="no-referrer" />
      <div class="scene-time-tint"></div>
    </div>`;
  }

  if (sceneId === 'reunion_balcony') {
    return `
    <div class="scene-bg-photo scene-night-native" aria-label="Terraza del reencuentro">
      <img src="/assets/images/scene_reunion_balcony.webp" alt="Terraza nocturna del reencuentro" class="scene-bg-img" referrerpolicy="no-referrer" />
    </div>`;
  }

  return `
  <div class="scene-bg-photo scene-night-native" aria-label="Reencuentro Promo 2016">
    <img src="/assets/images/scene_reunion.webp" alt="Patio del reencuentro Promo 2016" class="scene-bg-img" referrerpolicy="no-referrer" />
  </div>`;
}

function getChoiceIllustrationSVG(iconType) {
  const icons = {
    shower: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e0f2fe"/><stop offset="100%" stop-color="#7dd3fc"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_sh)"/><g stroke="#38bdf8" stroke-width="1" opacity="0.45"><path d="M0 16 H90 M0 32 H90 M22 0 V50 M45 0 V50 M68 0 V50"/></g><path d="M16 48 V12 Q16 6 23 6 H44" fill="none" stroke="#475569" stroke-width="4.5" stroke-linecap="round"/><path d="M36 7 H52 L57 15 H31 Z" fill="#94a3b8" stroke="#111827" stroke-width="2" stroke-linejoin="round"/><g stroke="#0284c7" stroke-width="2.2" stroke-linecap="round"><line x1="35" y1="20" x2="32" y2="30"/><line x1="44" y1="20" x2="43" y2="35"/><line x1="53" y1="20" x2="55" y2="30"/><line x1="39" y1="34" x2="37" y2="43"/><line x1="49" y1="36" x2="51" y2="44"/></g><rect x="67" y="23" width="12" height="21" rx="3" fill="#34d399" stroke="#111827" stroke-width="1.8"/><rect x="70" y="19" width="6" height="4" rx="1" fill="#f8fafc" stroke="#111827" stroke-width="1.4"/><circle cx="24" cy="38" r="4" fill="#ffffff" stroke="#38bdf8" stroke-width="1.3"/></svg>`,
    phone_bed: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_pb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_pb)"/><ellipse cx="45" cy="28" rx="30" ry="18" fill="#38bdf8" opacity="0.22"/><path d="M8 38 C18 28, 72 28, 82 38 L82 50 H8 Z" fill="#312e81" stroke="#111827" stroke-width="2"/><rect x="33" y="6" width="24" height="38" rx="4.5" fill="#0f172a" stroke="#111827" stroke-width="2.2"/><rect x="36" y="10" width="18" height="28" rx="2.5" fill="#38bdf8"/><rect x="38" y="14" width="11" height="5" rx="2" fill="#ffffff"/><rect x="41" y="22" width="11" height="5" rx="2" fill="#bbf7d0"/><circle cx="45" cy="41" r="1.4" fill="#94a3b8"/><text x="67" y="16" font-size="9" font-weight="900" fill="#fef08a">zZ</text></svg>`,
    mirror_plan: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_mp" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef3c7"/><stop offset="100%" stop-color="#fde68a"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_mp)"/><rect x="20" y="5" width="50" height="40" rx="7" fill="#e0f2fe" stroke="#111827" stroke-width="2.5"/><path d="M25 8 L40 8 L28 38 L25 38 Z" fill="#ffffff" opacity="0.55"/><rect x="30" y="11" width="30" height="28" rx="3" fill="#ffffff" stroke="#111827" stroke-width="1.8"/><path d="M34 19 L37 22 L42 16" fill="none" stroke="#10b981" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><line x1="45" y1="19" x2="56" y2="19" stroke="#334155" stroke-width="2.2" stroke-linecap="round"/><path d="M34 29 L37 32 L42 26" fill="none" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><line x1="45" y1="29" x2="56" y2="29" stroke="#334155" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    clean_room: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#dcfce7"/><stop offset="100%" stop-color="#bbf7d0"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_cr)"/><rect y="36" width="90" height="14" fill="#d97706" opacity="0.3"/><path d="M20 22 H48 L45 43 H23 Z" fill="#3b82f6" stroke="#111827" stroke-width="2" stroke-linejoin="round"/><path d="M24 22 Q30 14 37 21 Q42 15 47 22" fill="#93c5fd" stroke="#111827" stroke-width="1.6"/><line x1="65" y1="7" x2="56" y2="33" stroke="#92400e" stroke-width="3.5" stroke-linecap="round"/><path d="M48 31 H64 L67 43 H45 Z" fill="#f59e0b" stroke="#111827" stroke-width="2" stroke-linejoin="round"/><path d="M74 11 L76 15 L80 17 L76 19 L74 23 L72 19 L68 17 L72 15 Z" fill="#fef08a" stroke="#111827" stroke-width="1.4"/></svg>`,
    skincare: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_sk" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ccfbf1"/><stop offset="100%" stop-color="#a5f3fc"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_sk)"/><rect y="38" width="90" height="12" fill="#e2e8f0" stroke="#111827" stroke-width="1.8"/><rect x="24" y="13" width="16" height="27" rx="4" fill="#34d399" stroke="#111827" stroke-width="2"/><rect x="28" y="8" width="8" height="5" rx="1.5" fill="#f8fafc" stroke="#111827" stroke-width="1.6"/><rect x="27" y="21" width="10" height="10" rx="2" fill="#ffffff" opacity="0.85"/><path d="M48 22 H66 V40 H48 Z" fill="#38bdf8" stroke="#111827" stroke-width="2" stroke-linejoin="round"/><rect x="53" y="13" width="8" height="9" rx="2" fill="#0f172a" stroke="#111827" stroke-width="1.5"/><circle cx="75" cy="18" r="3" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.2"/><path d="M15 12 L17 16 L21 18 L17 20 L15 24 L13 20 L9 18 L13 16 Z" fill="#fef08a" stroke="#111827" stroke-width="1.3"/></svg>`,
    barber_cut: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_bc" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffedd5"/><stop offset="100%" stop-color="#fde68a"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_bc)"/><rect x="11" y="8" width="10" height="34" rx="5" fill="#ffffff" stroke="#111827" stroke-width="2"/><path d="M12 16 L20 21 M12 24 L20 29 M12 32 L20 37" stroke="#ef4444" stroke-width="2.5"/><path d="M36 33 L58 10 M52 33 L40 10" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round"/><path d="M36 33 L58 10 M52 33 L40 10" stroke="#111827" stroke-width="1.4" stroke-linecap="round"/><circle cx="34" cy="36" r="5.5" fill="#fef3c7" stroke="#111827" stroke-width="2.2"/><circle cx="54" cy="36" r="5.5" fill="#fef3c7" stroke="#111827" stroke-width="2.2"/><rect x="66" y="14" width="11" height="26" rx="2.5" fill="#1e293b" stroke="#111827" stroke-width="1.8"/><path d="M62 17 H66 M62 21 H66 M62 25 H66 M62 29 H66 M62 33 H66" stroke="#111827" stroke-width="1.6"/></svg>`,
    gym_weights: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#334155"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_gw)"/><rect y="37" width="90" height="13" fill="#0f172a"/><line x1="10" y1="25" x2="80" y2="25" stroke="#cbd5e1" stroke-width="4.5" stroke-linecap="round"/><rect x="13" y="14" width="6" height="22" rx="2" fill="#eab308" stroke="#111827" stroke-width="1.8"/><rect x="20" y="9" width="8" height="32" rx="2.5" fill="#ef4444" stroke="#111827" stroke-width="2"/><rect x="62" y="9" width="8" height="32" rx="2.5" fill="#ef4444" stroke="#111827" stroke-width="2"/><rect x="71" y="14" width="6" height="22" rx="2" fill="#eab308" stroke="#111827" stroke-width="1.8"/><path d="M45 6 L43 12 H48 L45 18" fill="none" stroke="#fef08a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    walk_park: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_wp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7dd3fc"/><stop offset="100%" stop-color="#bae6fd"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_wp)"/><circle cx="71" cy="14" r="8" fill="#fde047" stroke="#f59e0b" stroke-width="1.6"/><path d="M0 36 Q45 28 90 36 V50 H0 Z" fill="#4ade80" stroke="#111827" stroke-width="1.8"/><path d="M34 50 Q45 36 58 50" fill="#fef3c7" stroke="#111827" stroke-width="1.5"/><rect x="22" y="25" width="6" height="14" fill="#78350f" stroke="#111827" stroke-width="1.6"/><circle cx="25" cy="20" r="11" fill="#16a34a" stroke="#111827" stroke-width="2"/><circle cx="31" cy="22" r="7" fill="#22c55e" stroke="#111827" stroke-width="1.6"/></svg>`,
    outfit_shirt: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_os" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fae8ff"/><stop offset="100%" stop-color="#e9d5ff"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_os)"/><path d="M45 4 Q48 4 47 8 L33 12 H57 L47 8" fill="none" stroke="#92400e" stroke-width="2" stroke-linecap="round"/><path d="M24 16 L36 10 L54 10 L66 16 L60 27 L55 24 V44 H35 V24 L30 27 Z" fill="#1e293b" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/><path d="M40 10 L45 22 L50 10 Z" fill="#f8fafc" stroke="#111827" stroke-width="1.5"/><line x1="45" y1="22" x2="45" y2="43" stroke="#475569" stroke-width="1.6"/><rect x="48" y="24" width="5" height="3" fill="#fef08a" stroke="#111827" stroke-width="1"/></svg>`,
    sneakers: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_sn" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e2e8f0"/><stop offset="100%" stop-color="#cbd5e1"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_sn)"/><g stroke="#38bdf8" stroke-width="2" stroke-linecap="round"><line x1="10" y1="22" x2="21" y2="22"/><line x1="8" y1="29" x2="17" y2="29"/></g><path d="M23 33 L27 16 L37 21 C44 16, 48 16, 54 24 L69 29 C73 30, 74 35, 72 37 H23 Z" fill="#ffffff" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/><rect x="22" y="36" width="51" height="6" rx="2.5" fill="#1e293b" stroke="#111827" stroke-width="1.8"/><path d="M35 31 Q48 29 58 33" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round"/><path d="M44 19 L48 21 M47 22 L51 24" stroke="#111827" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    healthy_food: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_hf" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ecfccb"/><stop offset="100%" stop-color="#bbf7d0"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_hf)"/><rect y="36" width="90" height="14" fill="#b45309" stroke="#111827" stroke-width="1.6"/><path d="M21 25 Q45 47 69 25 L64 39 H26 Z" fill="#ffffff" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="45" cy="24" rx="24" ry="7" fill="#dcfce7" stroke="#111827" stroke-width="1.8"/><circle cx="35" cy="21" r="6" fill="#22c55e" stroke="#111827" stroke-width="1.6"/><circle cx="54" cy="21" r="6" fill="#f59e0b" stroke="#111827" stroke-width="1.6"/><circle cx="45" cy="18" r="5" fill="#ef4444" stroke="#111827" stroke-width="1.6"/><circle cx="45" cy="23" r="3" fill="#fde047" stroke="#111827" stroke-width="1.2"/></svg>`,
    chat_cami: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_cc" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fce7f3"/><stop offset="100%" stop-color="#fbcfe8"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_cc)"/><path d="M18 11 H72 A6 6 0 0 1 78 17 V31 A6 6 0 0 1 72 37 H38 L27 44 V37 H18 A6 6 0 0 1 12 31 V17 A6 6 0 0 1 18 11 Z" fill="#ffffff" stroke="#111827" stroke-width="2.3" stroke-linejoin="round"/><circle cx="33" cy="24" r="3.5" fill="#ec4899"/><circle cx="45" cy="24" r="3.5" fill="#f472b6"/><circle cx="57" cy="24" r="3.5" fill="#fb7185"/><path d="M68 12 C68 9, 72 9, 72 11 C72 9, 76 9, 76 12 C76 15, 72 17, 72 17 C72 17, 68 15, 68 12 Z" fill="#ef4444" stroke="#111827" stroke-width="1.3"/></svg>`,
    window_open: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_wo" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#bae6fd"/></linearGradient></defs><rect width="90" height="50" fill="#fef3c7"/><rect x="27" y="5" width="36" height="40" fill="url(#ci_wo)" stroke="#111827" stroke-width="2.3"/><circle cx="45" cy="16" r="6" fill="#fef08a"/><path d="M27 5 L12 0 V43 L27 45 Z M63 5 L78 0 V43 L63 45 Z" fill="#f472b6" stroke="#111827" stroke-width="2" stroke-linejoin="round"/><path d="M22 25 Q40 20 56 26 M28 33 Q46 28 64 34" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/><path d="M8 10 L21 15 M70 14 L82 9" stroke="#f59e0b" stroke-width="2.3" stroke-linecap="round"/></svg>`,
    window_closed: `<svg viewBox="0 0 90 50" width="80" height="42"><defs><linearGradient id="ci_wc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="90" height="50" fill="url(#ci_wc)"/><rect x="26" y="4" width="38" height="42" rx="2" fill="#0f172a" stroke="#111827" stroke-width="2.4"/><line x1="45" y1="4" x2="45" y2="46" stroke="#475569" stroke-width="2.5"/><line x1="26" y1="25" x2="64" y2="25" stroke="#475569" stroke-width="2.5"/><path d="M24 7 L66 43 M66 7 L24 43" stroke="#92400e" stroke-width="3.2" stroke-linecap="round"/><path d="M14 22 Q9 15 15 9 M75 37 Q81 29 75 22" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/></svg>`
  };
  return icons[iconType] || icons.mirror_plan;
}


function renderFedeSleepingBedScene(app = (typeof gameState !== 'undefined' ? gameState?.appearance : null), phys = (typeof gameState !== 'undefined' ? gameState?.physique : null), opts = {}) {
  const buildMeta = getFedeBodyBuildMeta(app, phys);
  const stage = buildMeta.stage;
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const s = FEDE_FACE_SPECS[stage] || FEDE_FACE_SPECS.inicio;
  const hairKey = resolveFedeHairKey(app, stage);
  const headUrl = `/assets/images/fede_${meta.prefix}_head_${hairKey}.webp`;
  const hasGlasses = app && app.glasses !== undefined ? !!app.glasses : true;
  const mode = opts.mode === 'night' ? 'night' : 'nap';
  const freshBedding = opts.freshBedding !== undefined
    ? !!opts.freshBedding
    : !!(typeof gameState !== 'undefined' && gameState?.roomState?.decorations?.includes('fresh_bedding'));
  const faceCenterY = (s.ly + s.my) / 2;
  const vbW = 156;
  const vbH = 156;
  const vbX = (s.mx - vbW / 2).toFixed(1);
  const vbY = (faceCenterY - 86).toFixed(1);

  const sleepingFaceOverlay = renderFedeFaceOverlaySVG(stage, app, {
    sleeping: true,
    includeGlasses: false,
    inlineGroup: true
  });

  // Contour height of Fede tucked under the duvet adapts to his actual body stage
  const moundByStage = {
    inicio: { chestY: 84, bellyY: 70, bellyX: 205, hipY: 96, kneeY: 92 },
    relleno: { chestY: 90, bellyY: 80, bellyX: 202, hipY: 100, kneeY: 96 },
    intermedio: { chestY: 95, bellyY: 92, bellyX: 196, hipY: 104, kneeY: 98 },
    glow_up: { chestY: 89, bellyY: 94, bellyX: 198, hipY: 105, kneeY: 99 }
  };
  const m = moundByStage[stage] || moundByStage.inicio;

  const uid = `slp_${mode}_${stage}_${Math.random().toString(36).slice(2, 6)}`;
  const duvetTop = freshBedding ? '#38bdf8' : '#6366f1';
  const duvetMid = freshBedding ? '#0284c7' : '#4f46e5';
  const duvetDark = freshBedding ? '#0369a1' : '#3730a3';
  const duvetHi = freshBedding ? '#bae6fd' : '#a5b4fc';
  const clockText = mode === 'night' ? '23:45' : '15:20';

  const shelfSVG = `
    <g class="fede-sleep-shelf" stroke="#111827" stroke-width="3" stroke-linejoin="round">
      <rect x="24" y="54" width="112" height="10" rx="4" fill="#92400e"/>
      <path d="M36 64 L32 76 M124 64 L128 76" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
      <!-- Alarm clock -->
      <rect x="33" y="34" width="38" height="20" rx="5" fill="#1e293b"/>
      <text class="fede-sleep-clock-night" x="52" y="48" text-anchor="middle" font-family="Fredoka, monospace" font-size="10.5" font-weight="700" fill="#38bdf8" stroke="none">${clockText}</text>
      <text class="fede-sleep-clock-dawn" x="52" y="48" text-anchor="middle" font-family="Fredoka, monospace" font-size="10.5" font-weight="700" fill="#fde047" stroke="none">07:00</text>
      ${hasGlasses ? `
      <!-- Folded glasses resting neatly on the shelf -->
      <g class="fede-sleep-glasses-rest" transform="translate(82 40)" stroke="#0f172a" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <line x1="2" y1="7" x2="10" y2="3" stroke="#334155"/>
        <line x1="36" y1="7" x2="29" y2="3" stroke="#334155"/>
        <rect x="1" y="7" width="15" height="8.5" rx="2.5" fill="rgba(224,242,254,0.65)"/>
        <rect x="21" y="7" width="15" height="8.5" rx="2.5" fill="rgba(224,242,254,0.65)"/>
        <path d="M16 10 Q18.5 7.5 21 10" fill="none"/>
      </g>` : ''}
    </g>`;

  return `<div class="fede-sleep-scene fede-sleep-mode-${mode}" data-fede-stage="${stage}" data-fede-hair="${hairKey}" data-fede-beard="${app?.beardState || 'clean'}" data-fede-glasses="${hasGlasses ? '1' : '0'}">
    <svg class="fede-sleep-layer fede-sleep-back" viewBox="0 0 360 220" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}_wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#92400e"/>
          <stop offset="100%" stop-color="#5c2d16"/>
        </linearGradient>
        <linearGradient id="${uid}_pillow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="68%" stop-color="#e2e8f0"/>
          <stop offset="100%" stop-color="#cbd5e1"/>
        </linearGradient>
      </defs>
      <!-- Floor contact shadow -->
      <ellipse cx="180" cy="199" rx="156" ry="11" fill="#0f172a" opacity="0.32"/>
      ${shelfSVG}
      <!-- Bed legs & lower wooden frame -->
      <rect x="26" y="176" width="14" height="22" rx="4" fill="#451a03" stroke="#111827" stroke-width="3.5"/>
      <rect x="318" y="176" width="14" height="22" rx="4" fill="#451a03" stroke="#111827" stroke-width="3.5"/>
      <!-- Wooden headboard -->
      <path d="M22 92 Q22 72 42 72 L46 72 Q52 72 52 80 L52 178 L22 178 Z" fill="url(#${uid}_wood)" stroke="#111827" stroke-width="4" stroke-linejoin="round"/>
      <path d="M30 86 L30 144" stroke="#b45309" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
      <!-- Mattress base -->
      <rect x="44" y="128" width="276" height="44" rx="10" fill="#f8fafc" stroke="#111827" stroke-width="4"/>
      <path d="M48 156 H316" stroke="#cbd5e1" stroke-width="3"/>
      <!-- Bed rail -->
      <rect x="42" y="160" width="282" height="20" rx="6" fill="url(#${uid}_wood)" stroke="#111827" stroke-width="4"/>
      <!-- Footboard -->
      <rect x="314" y="114" width="22" height="68" rx="8" fill="url(#${uid}_wood)" stroke="#111827" stroke-width="4"/>
      <path d="M321 124 V156" stroke="#b45309" stroke-width="2.5" stroke-linecap="round" opacity="0.45"/>
      <!-- Plump pillow (back layer behind Fede's head) -->
      <path d="M44 134 C40 108, 48 88, 72 86 C94 84, 128 84, 138 104 C146 122, 138 140, 118 140 L52 140 C46 140, 44 137, 44 134 Z" fill="url(#${uid}_pillow)" stroke="#111827" stroke-width="3.8" stroke-linejoin="round"/>
      <path d="M62 118 Q84 128 112 118" fill="none" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
    </svg>

    <!-- Fede's real head + beard layer nestled on the pillow -->
    <div class="fede-sleep-head-anchor">
      <div class="fede-sleep-head-tilt">
        <svg class="fede-sleep-head-svg" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" aria-label="Fede durmiendo">
          <image href="${headUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          ${renderFedeFacialSvgImages(stage, app, { includeGlasses: false })}
          ${sleepingFaceOverlay}
        </svg>
      </div>
    </div>

    <svg class="fede-sleep-layer fede-sleep-front" viewBox="0 0 360 220" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}_duvet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${duvetTop}"/>
          <stop offset="52%" stop-color="${duvetMid}"/>
          <stop offset="100%" stop-color="${duvetDark}"/>
        </linearGradient>
        <linearGradient id="${uid}_dawnWash" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fde047" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#fb923c" stop-opacity="0.06"/>
        </linearGradient>
      </defs>
      <!-- Tiny breathing pillow rim peeking in front -->
      <path d="M44 136 C48 128, 62 132, 74 136 L74 146 L46 146 Z" fill="#e2e8f0" stroke="#111827" stroke-width="3" stroke-linejoin="round" opacity="0.9"/>
      <!-- Breathing sculpted blanket + crisp folded white sheet collar -->
      <g class="fede-sleep-blanket-breath">
        <!-- Folded top sheet covering neck/shoulder seam cleanly right past chin (x=123) -->
        <path d="M126 122 C131 98, 141 90, 156 94 L168 148 C148 158, 130 154, 126 140 Z" fill="#f8fafc" stroke="#111827" stroke-width="3.6" stroke-linejoin="round"/>
        <path d="M137 104 Q147 120 149 142" fill="none" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Main quilted blanket contour reflecting Fede's body stage -->
        <path d="M142 146 C138 118, 144 ${m.chestY}, 170 ${m.chestY + 2} C188 ${m.chestY + 4}, ${m.bellyX - 16} ${m.bellyY}, ${m.bellyX + 12} ${m.bellyY + 4} C238 ${m.bellyY + 9}, 248 ${m.hipY}, 270 ${m.kneeY} C292 ${m.kneeY - 8}, 314 ${m.kneeY + 10}, 319 138 L319 166 C319 172, 314 176, 306 176 L150 176 C142 176, 139 170, 140 162 Z" fill="url(#${uid}_duvet)" stroke="#111827" stroke-width="4" stroke-linejoin="round"/>
        <!-- Cel-shaded blanket highlight & folds -->
        <path d="M158 ${m.chestY + 10} C184 ${m.chestY + 6}, ${m.bellyX - 4} ${m.bellyY + 8}, ${m.bellyX + 14} ${m.bellyY + 14}" fill="none" stroke="${duvetHi}" stroke-width="4.5" stroke-linecap="round" opacity="0.62"/>
        <path d="M174 128 Q196 144 222 134" fill="none" stroke="${duvetDark}" stroke-width="3.5" stroke-linecap="round" opacity="0.68"/>
        <path d="M238 122 Q264 138 288 126" fill="none" stroke="${duvetDark}" stroke-width="3.5" stroke-linecap="round" opacity="0.62"/>
        <path d="M152 156 Q230 164 308 154" fill="none" stroke="${duvetDark}" stroke-width="3" stroke-linecap="round" opacity="0.48"/>
        <!-- Dawn golden light wash (visible during sleep-dawn) -->
        <path class="fede-sleep-dawn-tint" d="M142 146 C138 118, 144 ${m.chestY}, 170 ${m.chestY + 2} C188 ${m.chestY + 4}, ${m.bellyX - 16} ${m.bellyY}, ${m.bellyX + 12} ${m.bellyY + 4} C238 ${m.bellyY + 9}, 248 ${m.hipY}, 270 ${m.kneeY} C292 ${m.kneeY - 8}, 314 ${m.kneeY + 10}, 319 138 L319 166 C319 172, 314 176, 306 176 L150 176 C142 176, 139 170, 140 162 Z" fill="url(#${uid}_dawnWash)" opacity="0"/>
      </g>
      <!-- Floating comic Zzz -->
      <g class="fede-sleep-zzz-group" font-family="Fredoka, sans-serif" font-weight="700" stroke="#111827" stroke-width="3.5" paint-order="stroke">
        <text class="fede-sleep-z z1" x="128" y="64" font-size="18" fill="#fef08a">Z</text>
        <text class="fede-sleep-z z2" x="150" y="46" font-size="22" fill="#bae6fd">Z</text>
        <text class="fede-sleep-z z3" x="174" y="28" font-size="26" fill="#e0e7ff">Z</text>
      </g>
    </svg>
  </div>`;
}

const FEDE_SKIN_PALETTE = {
  inicio: { base: '#F3BF9D', shade: '#E5AE8F', hi: '#FAD4B8' },
  relleno: { base: '#E2A074', shade: '#D39168', hi: '#F0B68E' },
  intermedio: { base: '#E2A074', shade: '#D29067', hi: '#F0B68E' },
  glow_up: { base: '#FCD1A4', shade: '#EEBE96', hi: '#FFE1BE' }
};

const FEDE_OUTFIT_PALETTE = {
  stained_tee: { main: '#939289', shade: '#6f6e66', hi: '#aba99f', sleeve: '#85847b', collar: '#64635c', hasStain: true },
  clean_tee: { main: '#6cb8de', shade: '#4895bd', hi: '#9cd2ec', sleeve: '#5eaad0', collar: '#3f87ad', hasStain: false },
  casual_shirt: { main: '#253242', shade: '#18222e', hi: '#3c4e64', sleeve: '#2c3b4f', collar: '#141c26', hasStain: false },
  smart_jacket: { main: '#f8fafc', shade: '#cbd5e1', hi: '#ffffff', sleeve: '#343a3f', collar: '#272c30', isJacket: true },
  reunion_outfit: { main: '#ffffff', shade: '#cbd5e1', hi: '#ffffff', sleeve: '#1e293b', collar: '#0f172a', isJacket: true, hasPocketSquare: true }
};

function renderFedeShowerScene(app = (typeof gameState !== 'undefined' ? gameState?.appearance : null), phys = (typeof gameState !== 'undefined' ? gameState?.physique : null), opts = {}) {
  const buildMeta = getFedeBodyBuildMeta(app, phys);
  const stage = buildMeta.stage;
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const s = FEDE_FACE_SPECS[stage] || FEDE_FACE_SPECS.inicio;
  const skin = FEDE_SKIN_PALETTE[stage] || FEDE_SKIN_PALETTE.inicio;
  const hairKey = resolveFedeHairKey(app, stage);
  const headUrl = `/assets/images/fede_${meta.prefix}_head_${hairKey}.webp`;
  const hasGlasses = app && app.glasses !== undefined ? !!app.glasses : true;
  const isFull = !!opts.full;
  const faceCenterY = (s.ly + s.my) / 2;
  const vbW = 152;
  const vbH = 152;
  const vbX = (s.mx - vbW / 2).toFixed(1);
  const vbY = (faceCenterY - 84).toFixed(1);
  const faceOverlay = renderFedeFaceOverlaySVG(stage, app, { sleeping: true, includeGlasses: false, inlineGroup: true });
  const shW = stage === 'inicio' ? 74 : (stage === 'relleno' ? 68 : (stage === 'glow_up' ? 72 : 64));
  const uid = `shw_${stage}_${isFull ? 'full' : 'q'}_${Math.random().toString(36).slice(2, 6)}`;

  return `<div class="fede-action-scene fede-action-shower${isFull ? ' is-full' : ''}" data-motion="shower-real" data-fede-stage="${stage}" data-fede-hair="${hairKey}">
    <div class="fede-shower-box">
      <div class="fede-action-bg-frame" aria-hidden="true">
        <img src="/assets/images/scene_bathroom.webp" alt="" class="fede-action-bg-photo" referrerpolicy="no-referrer" />
      </div>
      <svg class="fede-real-layer fede-real-back" viewBox="0 0 300 300" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}_tile" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="#bae6fd" stop-opacity="0.82"/>
          </linearGradient>
          <linearGradient id="${uid}_glass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#bae6fd" stop-opacity="0.16"/>
          </linearGradient>
        </defs>
        <!-- Frosted shower stall card over bathroom -->
        <rect x="28" y="18" width="244" height="266" rx="18" fill="url(#${uid}_tile)" stroke="#111827" stroke-width="4.5"/>
        <!-- Ceramic tile lines -->
        <g stroke="#7dd3fc" stroke-width="2" opacity="0.58">
          <path d="M28 66 H272 M28 114 H272 M28 162 H272 M28 210 H272 M28 258 H272"/>
          <path d="M76 18 V284 M124 18 V284 M172 18 V284 M220 18 V284"/>
        </g>
        <!-- Warm chrome shower pipe & head -->
        <path d="M46 282 V62 Q46 36 74 36 H142" fill="none" stroke="#64748b" stroke-width="11" stroke-linecap="round"/>
        <path d="M46 282 V62 Q46 36 74 36 H142" fill="none" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round" opacity="0.75"/>
        <path d="M126 36 H166 L180 54 H114 Z" fill="#94a3b8" stroke="#111827" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M120 51 H174" stroke="#475569" stroke-width="3" stroke-linecap="round"/>
        <!-- Soap caddy on the right wall with bottle & folded glasses -->
        <g stroke="#111827" stroke-width="2.6" stroke-linejoin="round">
          <rect x="218" y="168" width="52" height="8" rx="3" fill="#cbd5e1"/>
          <rect x="242" y="138" width="20" height="30" rx="5" fill="${isFull ? '#34d399' : '#38bdf8'}"/>
          <rect x="248" y="131" width="8" height="7" rx="2" fill="#f8fafc"/>
          ${isFull ? `<rect x="224" y="145" width="15" height="23" rx="4" fill="#fbbf24"/><rect x="228" y="139" width="7" height="6" rx="1.5" fill="#f8fafc"/>` : ''}
          ${hasGlasses ? `<g transform="translate(222 120)" stroke="#0f172a" stroke-width="1.8">
            <rect x="0" y="3" width="12" height="7" rx="2" fill="rgba(255,255,255,0.75)"/>
            <rect x="15" y="3" width="12" height="7" rx="2" fill="rgba(255,255,255,0.75)"/>
            <path d="M12 6 Q13.5 4 15 6" fill="none"/>
          </g>` : ''}
        </g>
        <!-- Bare relaxed shoulders tucked under water/foam -->
        <path d="M ${150 - shW} 280 C ${150 - shW + 2} 226, ${150 - shW + 18} 206, 134 202 L166 202 C ${150 + shW - 18} 206, ${150 + shW - 2} 226, ${150 + shW} 280 Z" fill="${skin.base}" stroke="#111827" stroke-width="3.8" stroke-linejoin="round"/>
        <path d="M132 222 Q150 232 168 222" fill="none" stroke="${skin.shade}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
        <ellipse cx="${150 - shW + 26}" cy="226" rx="12" ry="6" fill="${skin.hi}" opacity="0.55"/>
        <ellipse cx="${150 + shW - 26}" cy="226" rx="12" ry="6" fill="${skin.hi}" opacity="0.55"/>
        <rect x="135" y="182" width="30" height="30" fill="${skin.shade}"/>
        <!-- Glass sheen -->
        <path d="M36 28 L108 28 L56 142 L36 142 Z" fill="url(#${uid}_glass)"/>
      </svg>

      <!-- Real Fede head + beard + closed relaxed eyes -->
      <div class="fede-shower-head-anchor">
        <svg class="fede-shower-head-svg" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" aria-label="Fede duchándose">
          <image href="${headUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          ${renderFedeFacialSvgImages(stage, app, { includeGlasses: false })}
          ${faceOverlay}
        </svg>
      </div>

      <svg class="fede-real-layer fede-real-front" viewBox="0 0 300 300" aria-hidden="true">
        <!-- Animated shampoo foam bubbles on top of hair -->
        <g class="fede-shower-foam" fill="#ffffff" stroke="#7dd3fc" stroke-width="2.2">
          <circle cx="128" cy="108" r="9"/>
          <circle cx="141" cy="101" r="12"/>
          <circle cx="158" cy="100" r="11"/>
          <circle cx="171" cy="107" r="9"/>
          <circle cx="149" cy="112" r="8"/>
          ${isFull ? `<circle cx="118" cy="117" r="7"/><circle cx="180" cy="116" r="7.5"/><circle cx="150" cy="92" r="8.5"/>` : ''}
        </g>
        <!-- Cascading animated water streams -->
        <g stroke="#38bdf8" stroke-linecap="round">
          <line class="fede-shower-drop d1" x1="126" y1="58" x2="112" y2="128" stroke-width="3.2"/>
          <line class="fede-shower-drop d2" x1="138" y1="58" x2="132" y2="146" stroke-width="2.8"/>
          <line class="fede-shower-drop d3" x1="150" y1="58" x2="150" y2="132" stroke-width="3.4"/>
          <line class="fede-shower-drop d4" x1="162" y1="58" x2="168" y2="148" stroke-width="2.8"/>
          <line class="fede-shower-drop d5" x1="174" y1="58" x2="188" y2="130" stroke-width="3.2"/>
          <line class="fede-shower-drop d2" x1="108" y1="158" x2="96" y2="232" stroke-width="2.6"/>
          <line class="fede-shower-drop d4" x1="192" y1="158" x2="204" y2="234" stroke-width="2.6"/>
          <line class="fede-shower-drop d1" x1="124" y1="210" x2="118" y2="266" stroke-width="2.4"/>
          <line class="fede-shower-drop d3" x1="176" y1="210" x2="184" y2="266" stroke-width="2.4"/>
        </g>
        <!-- Shoulder splash droplets -->
        <g fill="#bae6fd" stroke="#0284c7" stroke-width="1.4" class="fede-shower-bubbles">
          <circle cx="96" cy="216" r="4"/>
          <circle cx="204" cy="214" r="4.5"/>
          <circle cx="106" cy="196" r="3"/>
          <circle cx="196" cy="192" r="3.2"/>
          ${isFull ? `<circle cx="88" cy="176" r="6" fill="#e0f2fe" stroke="#38bdf8"/><circle cx="212" cy="172" r="7" fill="#e0f2fe" stroke="#38bdf8"/><circle cx="100" cy="244" r="5" fill="#e0f2fe" stroke="#38bdf8"/>` : ''}
        </g>
        <!-- Bottom foam cloud hiding lower stall neatly -->
        <path d="M28 258 Q62 240 94 256 Q128 238 158 254 Q188 236 222 254 Q252 240 272 256 L272 268 Q272 284 254 284 L46 284 Q28 284 28 268 Z" fill="#f8fafc" stroke="#7dd3fc" stroke-width="2.5" opacity="0.92"/>
        <!-- Rising warm steam wisps -->
        <g class="fede-action-steam" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round" opacity="0.72">
          <path d="M74 176 Q62 152 76 128"/>
          <path d="M230 198 Q242 174 228 150"/>
          ${isFull ? `<path d="M84 114 Q74 90 88 68"/><path d="M214 112 Q226 88 212 66"/>` : ''}
        </g>
        <!-- Subtle frame gloss rim -->
        <rect x="28" y="18" width="244" height="266" rx="18" fill="none" stroke="#111827" stroke-width="4.5"/>
      </svg>
    </div>
  </div>`;
}

function renderFedeDeskScene(app = (typeof gameState !== 'undefined' ? gameState?.appearance : null), phys = (typeof gameState !== 'undefined' ? gameState?.physique : null), mode = 'freelance') {
  const buildMeta = getFedeBodyBuildMeta(app, phys);
  const stage = buildMeta.stage;
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const clothingKey = resolveFedeClothingKey(app);
  const hairKey = resolveFedeHairKey(app, stage);
  const skin = FEDE_SKIN_PALETTE[stage] || FEDE_SKIN_PALETTE.inicio;
  const bodyUrl = `/assets/images/fede_${meta.prefix}_body_${clothingKey}.webp`;
  const headUrl = `/assets/images/fede_${meta.prefix}_head_${hairKey}.webp`;
  const faceOverlay = renderFedeFaceOverlaySVG(stage, app, { inlineGroup: true });
  const vbW = 260;
  const vbH = 290;
  const vbX = (meta.W / 2 - vbW / 2).toFixed(1);
  const uid = `dsk_${mode}_${stage}_${Math.random().toString(36).slice(2, 6)}`;
  const isGaming = mode === 'gaming';
  const isStudy = mode === 'study';
  const isHobby = mode === 'hobby';
  const screenGlowColor = isGaming ? '#c084fc' : (isStudy ? '#fde68a' : (isHobby ? '#f9a8d4' : '#38bdf8'));

  const headsetSVG = isGaming ? `
    <g class="fede-desk-headset" stroke="#111827" stroke-width="3.2" stroke-linejoin="round">
      <path d="M ${meta.W / 2 - 44} 66 C ${meta.W / 2 - 44} 4, ${meta.W / 2 + 44} 4, ${meta.W / 2 + 44} 66" fill="none" stroke="#1e293b" stroke-width="9"/>
      <path d="M ${meta.W / 2 - 44} 66 C ${meta.W / 2 - 44} 4, ${meta.W / 2 + 44} 4, ${meta.W / 2 + 44} 66" fill="none" stroke="#a855f7" stroke-width="3"/>
      <rect x="${meta.W / 2 - 52}" y="58" width="16" height="32" rx="7" fill="#334155"/>
      <rect x="${meta.W / 2 + 36}" y="58" width="16" height="32" rx="7" fill="#334155"/>
      <circle cx="${meta.W / 2 - 44}" cy="74" r="4" fill="#38bdf8" stroke="none"/>
      <circle cx="${meta.W / 2 + 44}" cy="74" r="4" fill="#a855f7" stroke="none"/>
    </g>` : '';

  let deskPropsSVG = '';
  let handsSVG = '';

  if (mode === 'freelance') {
    deskPropsSVG = `
      <!-- Glowing laptop facing Fede (back shell + cyan glow spilling up) -->
      <ellipse cx="160" cy="186" rx="72" ry="30" fill="url(#${uid}_glow)" opacity="0.55"/>
      <path d="M108 198 L116 142 H204 L212 198 Z" fill="#334155" stroke="#111827" stroke-width="3.8" stroke-linejoin="round"/>
      <circle cx="160" cy="170" r="7" fill="#38bdf8" stroke="#111827" stroke-width="2"/>
      <path d="M100 198 H220 L226 206 H94 Z" fill="#64748b" stroke="#111827" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- Steaming coffee mug -->
      <g stroke="#111827" stroke-width="3">
        <rect x="234" y="176" width="24" height="24" rx="4" fill="#fef3c7"/>
        <path d="M258 182 Q268 182 268 189 Q268 195 258 195" fill="none" stroke-width="3"/>
        <path class="fede-action-steam" d="M242 170 Q237 159 243 150 M251 169 Q247 158 253 149" fill="none" stroke="#e2e8f0" stroke-width="2.6" stroke-linecap="round"/>
      </g>`;
    handsSVG = `
      <g class="fede-desk-hand hand-l">${renderComicHandSVG(132, 197, skin, { mode: 'type' })}</g>
      <g class="fede-desk-hand hand-r">${renderComicHandSVG(188, 197, skin, { mode: 'type', flip: true })}</g>`;
  } else if (isStudy) {
    deskPropsSVG = `
      <!-- Warm desk lamp casting soft cone -->
      <g stroke="#111827" stroke-width="3" stroke-linejoin="round">
        <path d="M62 200 L52 152 L72 132" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>
        <path d="M60 128 L86 122 L92 142 L66 146 Z" fill="#f59e0b"/>
        <ellipse cx="62" cy="200" rx="16" ry="5" fill="#475569"/>
      </g>
      <!-- Open textbook -->
      <path d="M108 184 Q134 176 160 186 Q186 176 212 184 V206 Q186 198 160 208 Q134 198 108 206 Z" fill="#fef9c3" stroke="#111827" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M160 186 V208 M118 190 H148 M118 196 H146 M172 190 H202 M172 196 H198" fill="none" stroke="#94a3b8" stroke-width="2"/>
      <!-- Book stack -->
      <rect x="226" y="188" width="38" height="12" rx="3" fill="#ef4444" stroke="#111827" stroke-width="2.6"/>
      <rect x="230" y="177" width="34" height="11" rx="3" fill="#3b82f6" stroke="#111827" stroke-width="2.6"/>`;
    handsSVG = `
      <g class="fede-desk-hand hand-l">${renderComicHandSVG(122, 197, skin, { mode: 'type' })}</g>
      <g class="fede-desk-write" stroke="#111827" stroke-width="2.8" stroke-linecap="round">
        <line x1="186" y1="191" x2="206" y2="164" stroke="#ef4444" stroke-width="5"/>
        ${renderComicHandSVG(192, 186, skin, { mode: 'grip', angle: -18 })}
      </g>`;
  } else if (isHobby) {
    deskPropsSVG = `
      <!-- Angled drawing sketchbook/tablet -->
      <rect x="106" y="170" width="112" height="36" rx="6" fill="#e0f2fe" stroke="#111827" stroke-width="3.5"/>
      <path d="M162 171 V205" stroke="#38bdf8" stroke-width="2.4"/>
      <path d="M118 182 Q132 175 144 184 T152 195" fill="none" stroke="#ec4899" stroke-width="3" stroke-linecap="round"/>
      <circle cx="186" cy="188" r="9" fill="#fef08a" stroke="#f59e0b" stroke-width="2.4"/>
      <!-- Creative floating sparkle -->
      <path class="fede-action-steam" d="M234 150 L238 158 L246 162 L238 166 L234 174 L230 166 L222 162 L230 158 Z" fill="#fef08a" stroke="#111827" stroke-width="1.8"/>`;
    handsSVG = `
      <g class="fede-desk-hand hand-l">${renderComicHandSVG(118, 197, skin, { mode: 'type' })}</g>
      <g class="fede-desk-write" stroke="#111827" stroke-width="2.8" stroke-linecap="round">
        <line x1="184" y1="186" x2="206" y2="156" stroke="#ec4899" stroke-width="5.5"/>
        ${renderComicHandSVG(192, 182, skin, { mode: 'grip', angle: -20 })}
      </g>`;
  } else {
    deskPropsSVG = `
      <!-- RGB gaming desk glow -->
      <ellipse cx="160" cy="182" rx="92" ry="34" fill="url(#${uid}_glow)" opacity="0.62"/>
      <!-- Monitor edge glow -->
      <rect x="34" y="198" width="252" height="5" rx="2.5" fill="#c084fc" class="fede-desk-rgb"/>`;
    handsSVG = `
      <g class="fede-desk-controller" stroke="#111827" stroke-width="3.2" stroke-linejoin="round">
        <path d="M126 178 Q134 166 148 173 L160 181 L172 173 Q186 166 194 178 L200 198 Q200 207 190 207 H130 Q120 207 120 198 Z" fill="#1e293b"/>
        <path d="M137 187 H151 M144 180 V194" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="176" cy="184" r="3.4" fill="#22c55e" stroke="none"/>
        <circle cx="185" cy="191" r="3.4" fill="#ef4444" stroke="none"/>
        ${renderComicHandSVG(123, 192, skin, { mode: 'grip', angle: 12 })}
        ${renderComicHandSVG(197, 192, skin, { mode: 'grip', angle: -12, flip: true })}
      </g>`;
  }

  const hasWatch = !!(app && app.accessory === 'watch');
  const watchUrl = `/assets/images/fede_${meta.prefix}_watch.webp`;

  return `<div class="fede-action-scene fede-action-desk fede-desk-${mode}" data-motion="desk-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
    <div class="fede-desk-box">
      <svg class="fede-real-layer fede-real-back" viewBox="0 0 320 290" aria-hidden="true">
        <defs>
          <radialGradient id="${uid}_glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="${screenGlowColor}" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="${screenGlowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <!-- Ergonomic chair backrest behind Fede -->
        <rect x="88" y="64" width="144" height="148" rx="34" fill="${isGaming ? '#1e1b4b' : '#334155'}" stroke="#111827" stroke-width="4.2"/>
        ${isGaming ? `<path d="M112 76 V196 M208 76 V196" stroke="#a855f7" stroke-width="4.5" stroke-linecap="round" opacity="0.85"/>` : `<path d="M108 86 H212" stroke="#475569" stroke-width="5" stroke-linecap="round"/>`}
      </svg>

      <!-- Real seated upper body of Fede (all outfits, hairs, beards, glasses, watch, stages!) -->
      <div class="fede-desk-body-anchor">
        <svg class="fede-desk-body-svg" viewBox="${vbX} 0 ${vbW} ${vbH}" aria-label="Fede en el escritorio">
          <image href="${bodyUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          <image href="${headUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          ${hasWatch ? `<image href="${watchUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>` : ''}
          ${renderFedeFacialSvgImages(stage, app)}
          ${faceOverlay}
          ${headsetSVG}
        </svg>
      </div>

      <svg class="fede-real-layer fede-real-front" viewBox="0 0 320 290" aria-hidden="true">
        <!-- Solid wooden desk hiding legs cleanly -->
        <path d="M22 204 H298 L286 226 H34 Z" fill="#b45309" stroke="#111827" stroke-width="4.2" stroke-linejoin="round"/>
        <path d="M36 212 H284" stroke="#d97706" stroke-width="3.5" stroke-linecap="round" opacity="0.7"/>
        <rect x="40" y="226" width="240" height="58" fill="#78350f" stroke="#111827" stroke-width="4"/>
        <rect x="196" y="236" width="70" height="36" rx="5" fill="#92400e" stroke="#111827" stroke-width="3"/>
        <line x1="220" y1="254" x2="242" y2="254" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="160" cy="285" rx="134" ry="7" fill="#0f172a" opacity="0.28"/>
        ${deskPropsSVG}
        ${handsSVG}
      </svg>
    </div>
  </div>`;
}

const FEDE_WORKOUT_HANDS = {
  inicio: { lx: 69, rx: 291, y: 396 },
  relleno: { lx: 58, rx: 265, y: 396 },
  intermedio: { lx: 61, rx: 229, y: 396 },
  glow_up: { lx: 58, rx: 232, y: 396 }
};

function renderFedeWorkoutScene(app = (typeof gameState !== 'undefined' ? gameState?.appearance : null), phys = (typeof gameState !== 'undefined' ? gameState?.physique : null), mode = 'home') {
  const buildMeta = getFedeBodyBuildMeta(app, phys);
  const stage = buildMeta.stage;
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const skin = FEDE_SKIN_PALETTE[stage] || FEDE_SKIN_PALETTE.inicio;
  const clothingKey = resolveFedeClothingKey(app);
  const shoeKey = resolveFedeShoeKey(app);
  const hairKey = resolveFedeHairKey(app, stage);
  const hasWatch = !!(app && app.accessory === 'watch');
  const shoeUrl = `/assets/images/fede_${meta.prefix}_shoes_${shoeKey}.webp`;
  const bodyUrl = `/assets/images/fede_${meta.prefix}_body_${clothingKey}.webp`;
  const headUrl = `/assets/images/fede_${meta.prefix}_head_${hairKey}.webp`;
  const watchUrl = `/assets/images/fede_${meta.prefix}_watch.webp`;
  const faceOverlay = renderFedeFaceOverlaySVG(stage, app, { inlineGroup: true });
  const isGym = mode === 'gym';
  const uid = `wkt_${mode}_${stage}_${Math.random().toString(36).slice(2, 6)}`;

  const h = FEDE_WORKOUT_HANDS[stage] || FEDE_WORKOUT_HANDS.inicio;
  const fullW = 460;
  const fullH = 720;
  const vbX = (-((fullW - meta.W) / 2)).toFixed(1);
  const cx = meta.W / 2;
  const plateColor = stage === 'glow_up' ? '#eab308' : (stage === 'intermedio' ? '#ef4444' : '#38bdf8');
  const plateBigH = stage === 'glow_up' ? 116 : (stage === 'intermedio' ? 98 : 84);
  const plateBigW = stage === 'glow_up' ? 28 : 24;

  const equipmentSVG = isGym ? `
    <g class="fede-workout-weights is-barbell" stroke="#111827" stroke-width="5.5" stroke-linejoin="round">
      <!-- Knurled steel barbell crossing cleanly in front at Fede's real hands (y=${h.y}) -->
      <line x1="${cx - 196}" y1="${h.y}" x2="${cx + 196}" y2="${h.y}" stroke="#cbd5e1" stroke-width="14" stroke-linecap="round"/>
      <line x1="${cx - 196}" y1="${h.y}" x2="${cx + 196}" y2="${h.y}" stroke="#64748b" stroke-width="3" opacity="0.7"/>
      <!-- Left bumper plates -->
      <rect x="${h.lx - 58}" y="${h.y - plateBigH / 2}" width="${plateBigW}" height="${plateBigH}" rx="7" fill="#1e293b"/>
      <rect x="${h.lx - 82}" y="${h.y - plateBigH * 0.42}" width="${plateBigW - 4}" height="${plateBigH * 0.84}" rx="6" fill="${plateColor}"/>
      <rect x="${h.lx - 94}" y="${h.y - 22}" width="11" height="44" rx="4" fill="#94a3b8"/>
      <!-- Right bumper plates -->
      <rect x="${h.rx + 34}" y="${h.y - plateBigH / 2}" width="${plateBigW}" height="${plateBigH}" rx="7" fill="#1e293b"/>
      <rect x="${h.rx + 60}" y="${h.y - plateBigH * 0.42}" width="${plateBigW - 4}" height="${plateBigH * 0.84}" rx="6" fill="${plateColor}"/>
      <rect x="${h.rx + 83}" y="${h.y - 22}" width="11" height="44" rx="4" fill="#94a3b8"/>
      <!-- Comic gripping hands wrapped right over the barbell at Fede's real hand locations -->
      ${renderComicHandSVG(h.lx, h.y, skin, { mode: 'grip', scale: 2.35 })}
      ${renderComicHandSVG(h.rx, h.y, skin, { mode: 'grip', scale: 2.35, flip: true })}
    </g>` : `
    <g class="fede-workout-weights is-dumbbells" stroke="#111827" stroke-width="5" stroke-linejoin="round">
      <!-- Left hex dumbbell held right in Fede's illustrated left palm -->
      <g transform="translate(${h.lx} ${h.y}) rotate(-10)">
        <line x1="-42" y1="0" x2="42" y2="0" stroke="#94a3b8" stroke-width="11" stroke-linecap="round"/>
        <rect x="-50" y="-28" width="22" height="56" rx="6" fill="#1e293b"/>
        <rect x="28" y="-28" width="22" height="56" rx="6" fill="#1e293b"/>
        <rect x="-56" y="-20" width="8" height="40" rx="3" fill="${plateColor}"/>
        <rect x="48" y="-20" width="8" height="40" rx="3" fill="${plateColor}"/>
        ${renderComicHandSVG(0, 0, skin, { mode: 'grip', scale: 2.3 })}
      </g>
      <!-- Right hex dumbbell held right in Fede's illustrated right palm -->
      <g transform="translate(${h.rx} ${h.y}) rotate(10)">
        <line x1="-42" y1="0" x2="42" y2="0" stroke="#94a3b8" stroke-width="11" stroke-linecap="round"/>
        <rect x="-50" y="-28" width="22" height="56" rx="6" fill="#1e293b"/>
        <rect x="28" y="-28" width="22" height="56" rx="6" fill="#1e293b"/>
        <rect x="-56" y="-20" width="8" height="40" rx="3" fill="${plateColor}"/>
        <rect x="48" y="-20" width="8" height="40" rx="3" fill="${plateColor}"/>
        ${renderComicHandSVG(0, 0, skin, { mode: 'grip', scale: 2.3, flip: true })}
      </g>
    </g>`;

  return `<div class="fede-action-scene fede-action-workout fede-workout-${mode}" data-motion="workout-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
    <div class="fede-workout-box">
      <div class="fede-workout-body-anchor">
        <svg class="fede-workout-full-svg" viewBox="${vbX} 0 ${fullW} ${fullH}" aria-label="Fede entrenando con su cuerpo real">
          <defs>
            <radialGradient id="${uid}_aura" cx="50%" cy="46%" r="50%">
              <stop offset="0%" stop-color="${stage === 'glow_up' ? '#fde047' : '#38bdf8'}" stop-opacity="0.34"/>
              <stop offset="100%" stop-color="${stage === 'glow_up' ? '#fde047' : '#38bdf8'}" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <ellipse cx="${cx}" cy="340" rx="205" ry="300" fill="url(#${uid}_aura)"/>
          <ellipse cx="${cx}" cy="692" rx="185" ry="20" fill="#0f172a" opacity="0.38"/>
          <rect x="${cx - 175}" y="668" width="350" height="24" rx="12" fill="${isGym ? '#334155' : '#38bdf8'}" stroke="#111827" stroke-width="5.5"/>
          <!-- Full real illustrated body of Fede (shoes + outfit + watch + head + hair + beard + glasses!) -->
          <image href="${shoeUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          <image href="${bodyUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          <image href="${headUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          ${hasWatch ? `<image href="${watchUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>` : ''}
          ${renderFedeFacialSvgImages(stage, app)}
          ${faceOverlay}
          <!-- Heavy weights in Fede's real hands -->
          ${equipmentSVG}
          <!-- Dynamic sweat drops & power burst lines -->
          <g class="fede-workout-sweat" fill="#38bdf8" stroke="#0284c7" stroke-width="3">
            <path d="M${cx - 88} 76 Q${cx - 98} 94 ${cx - 88} 104 Q${cx - 78} 94 ${cx - 88} 76 Z"/>
            <path d="M${cx + 88} 88 Q${cx + 78} 106 ${cx + 88} 116 Q${cx + 98} 106 ${cx + 88} 88 Z"/>
          </g>
          <g class="fede-workout-burst" stroke="${stage === 'glow_up' ? '#fef08a' : '#fbbf24'}" stroke-width="7" stroke-linecap="round">
            <line x1="${cx}" y1="6" x2="${cx}" y2="24"/>
            <line x1="${cx - 78}" y1="22" x2="${cx - 64}" y2="38"/>
            <line x1="${cx + 78}" y1="22" x2="${cx + 64}" y2="38"/>
          </g>
        </svg>
      </div>
    </div>
  </div>`;
}

function renderFedeMirrorScene(app = (typeof gameState !== 'undefined' ? gameState?.appearance : null), phys = (typeof gameState !== 'undefined' ? gameState?.physique : null), mode = 'mirrorPractice') {
  const buildMeta = getFedeBodyBuildMeta(app, phys);
  const stage = buildMeta.stage;
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const clothingKey = resolveFedeClothingKey(app);
  const hairKey = resolveFedeHairKey(app, stage);
  const hasWatch = !!(app && app.accessory === 'watch');
  const skin = FEDE_SKIN_PALETTE[stage] || FEDE_SKIN_PALETTE.inicio;
  const s = FEDE_FACE_SPECS[stage] || FEDE_FACE_SPECS.inicio;
  const bodyUrl = `/assets/images/fede_${meta.prefix}_body_${clothingKey}.webp`;
  const headUrl = `/assets/images/fede_${meta.prefix}_head_${hairKey}.webp`;
  const watchUrl = `/assets/images/fede_${meta.prefix}_watch.webp`;
  const faceOverlay = renderFedeFaceOverlaySVG(stage, app, { inlineGroup: true });
  const vbW = 260;
  const vbH = 290;
  const vbX = (meta.W / 2 - vbW / 2).toFixed(1);
  const uid = `mir_${mode}_${stage}_${Math.random().toString(36).slice(2, 6)}`;
  const isPractice = mode === 'mirrorPractice';
  const showWater = mode === 'teeth' || mode === 'faceWash';

  // Position of cheeks/mouth/chin inside the 320x290 mirror frame (body anchor: left 9.5%, top 2.5%, 81%x98%)
  const shaveOverlay = mode === 'shave' ? `
    <g class="fede-shave-foam" opacity="0.92">
      <path d="M ${s.jawL - 2} ${s.cheekY + 4} Q ${s.jawL - 4} ${s.jawY + 10} ${s.mx} ${s.chinY + 7} Q ${s.jawR + 4} ${s.jawY + 10} ${s.jawR + 2} ${s.cheekY + 4} L ${s.jawR - 5} ${s.my - 2} Q ${s.mx} ${s.my - 10} ${s.jawL + 5} ${s.my - 2} Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.6"/>
      <ellipse cx="${s.mx - 10}" cy="${s.chinY + 1}" rx="6" ry="4" fill="#ffffff"/>
      <ellipse cx="${s.mx + 10}" cy="${s.chinY + 1}" rx="6" ry="4" fill="#ffffff"/>
    </g>` : '';

  const creamOverlay = mode === 'skincare' ? `
    <g fill="#dcfce7" stroke="#86efac" stroke-width="1.1">
      <ellipse cx="${s.jawL + 11}" cy="${s.cheekY + 1}" rx="6.5" ry="3.4"/>
      <ellipse cx="${s.jawR - 11}" cy="${s.cheekY + 1}" rx="6.5" ry="3.4"/>
      <ellipse cx="${s.mx}" cy="${s.foreheadY + 2}" rx="5" ry="2.6"/>
    </g>` : '';

  let toolSVG = '';
  if (mode === 'teeth') {
    toolSVG = `
      <g class="fede-mirror-tool is-brush" stroke="#111827" stroke-width="2.8" stroke-linejoin="round">
        <rect x="166" y="102" width="58" height="8" rx="4" fill="#38bdf8" transform="rotate(-12 195 106)"/>
        <rect x="158" y="96" width="15" height="10" rx="3" fill="#ffffff" transform="rotate(-12 165 101)"/>
        ${renderComicHandSVG(218, 112, skin, { mode: 'grip', scale: 1.0, angle: -12, flip: true })}
      </g>
      <g class="fede-mirror-sparkle" fill="#ffffff" stroke="#38bdf8" stroke-width="1.5">
        <circle cx="148" cy="108" r="3.5"/><circle cx="170" cy="110" r="3"/><circle cx="160" cy="116" r="2.8"/>
      </g>`;
  } else if (mode === 'faceWash') {
    toolSVG = `
      <g class="fede-shower-bubbles" fill="#bae6fd" stroke="#0284c7" stroke-width="1.5">
        <circle cx="122" cy="96" r="4.5"/><circle cx="198" cy="98" r="5"/>
        <circle cx="116" cy="118" r="3.5"/><circle cx="204" cy="120" r="3.8"/>
        <circle cx="136" cy="128" r="3"/><circle cx="186" cy="128" r="3"/>
      </g>
      <g class="fede-mirror-tool is-dab-l">${renderComicHandSVG(124, 118, skin, { mode: 'dab', scale: 1.15 })}</g>
      <g class="fede-mirror-tool is-dab-r">${renderComicHandSVG(196, 118, skin, { mode: 'dab', scale: 1.15, flip: true })}</g>`;
  } else if (mode === 'skincare') {
    toolSVG = `
      <g stroke="#111827" stroke-width="2.8" stroke-linejoin="round">
        <rect x="228" y="168" width="28" height="44" rx="6" fill="#86efac"/>
        <rect x="235" y="159" width="14" height="10" rx="3" fill="#f8fafc"/>
        <path d="M235 189 H249" stroke="#ffffff" stroke-width="3.5"/>
      </g>
      <g class="fede-mirror-tool is-dab-r">
        ${renderComicHandSVG(194, 100, skin, { mode: 'dab', scale: 0.95, flip: true })}
      </g>
      <g class="fede-action-steam" fill="#fef08a" stroke="#111827" stroke-width="1.5">
        <path d="M114 70 L117 77 L124 80 L117 83 L114 90 L111 83 L104 80 L111 77 Z"/>
        <path d="M208 62 L210 67 L215 69 L210 71 L208 76 L206 71 L201 69 L206 67 Z"/>
      </g>`;
  } else if (mode === 'hair') {
    toolSVG = `
      <g class="fede-mirror-tool is-comb" stroke="#111827" stroke-width="2.6" stroke-linejoin="round">
        <rect x="172" y="22" width="46" height="12" rx="4" fill="#f59e0b" transform="rotate(-18 195 28)"/>
        <path d="M178 34 V43 M186 32 V41 M194 30 V39 M202 28 V37 M210 26 V35" stroke="#111827" stroke-width="2.2"/>
        ${renderComicHandSVG(216, 34, skin, { mode: 'grip', scale: 0.95, angle: -18, flip: true })}
      </g>
      <g class="fede-action-steam" fill="#fef08a" stroke="#111827" stroke-width="1.4">
        <path d="M118 28 L121 34 L127 37 L121 40 L118 46 L115 40 L109 37 L115 34 Z"/>
      </g>`;
  } else if (mode === 'shave') {
    toolSVG = `
      <g class="fede-mirror-tool is-razor" stroke="#111827" stroke-width="2.6" stroke-linejoin="round">
        <rect x="184" y="106" width="12" height="36" rx="4" fill="#334155" transform="rotate(-16 190 124)"/>
        <rect x="176" y="100" width="22" height="9" rx="3" fill="#cbd5e1" transform="rotate(-16 187 104)"/>
        ${renderComicHandSVG(198, 134, skin, { mode: 'grip', scale: 0.95, angle: -16, flip: true })}
      </g>`;
  } else if (mode === 'perfume') {
    toolSVG = `
      <g stroke="#111827" stroke-width="2.8" stroke-linejoin="round">
        <rect x="218" y="122" width="32" height="44" rx="7" fill="#f0abfc"/>
        <rect x="227" y="112" width="14" height="11" rx="3" fill="#e2e8f0"/>
        <path d="M234 112 V106 H220" fill="none" stroke-width="3" stroke-linecap="round"/>
        ${renderComicHandSVG(248, 144, skin, { mode: 'grip', scale: 1.0, flip: true })}
      </g>
      <g class="fede-perfume-mist" fill="#fef08a" opacity="0.9">
        <circle cx="204" cy="108" r="3.5"/><circle cx="192" cy="116" r="5"/>
        <circle cx="180" cy="110" r="3"/><circle cx="198" cy="126" r="4"/>
        <circle cx="174" cy="126" r="3.5"/>
      </g>`;
  } else {
    // mirrorPractice
    toolSVG = `
      <g class="fede-action-steam" fill="#fef08a" stroke="#111827" stroke-width="1.6">
        <path d="M98 76 L102 84 L110 88 L102 92 L98 100 L94 92 L86 88 L94 84 Z"/>
        <path d="M224 68 L227 74 L233 77 L227 80 L224 86 L221 80 L215 77 L221 74 Z"/>
      </g>
      <g fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round" opacity="0.72">
        <path d="M102 126 Q90 112 102 98"/>
        <path d="M218 126 Q230 112 218 98"/>
      </g>`;
  }

  return `<div class="fede-action-scene fede-action-mirror fede-mirror-${mode}" data-motion="mirror-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
    <div class="fede-mirror-box">
      <div class="fede-action-bg-frame" aria-hidden="true">
        <img src="/assets/images/scene_bathroom.webp" alt="" class="fede-action-bg-photo" referrerpolicy="no-referrer" />
      </div>
      <svg class="fede-real-layer fede-real-back" viewBox="0 0 320 290" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}_glass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f0f9ff" stop-opacity="0.46"/>
            <stop offset="65%" stop-color="#bae6fd" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#e0f2fe" stop-opacity="0.44"/>
          </linearGradient>
        </defs>
        <!-- Mirror frame -->
        <rect x="44" y="10" width="232" height="222" rx="22" fill="url(#${uid}_glass)" stroke="#111827" stroke-width="4.5"/>
        <rect x="52" y="18" width="216" height="206" rx="16" fill="none" stroke="${isPractice ? '#f59e0b' : '#ffffff'}" stroke-width="3" opacity="0.72"/>
        <!-- Diagonal mirror glass sheen -->
        <path d="M62 28 L128 28 L72 178 L62 178 Z" fill="#ffffff" opacity="0.34"/>
        <path d="M210 28 L244 28 L196 154 L162 154 Z" fill="#ffffff" opacity="0.2"/>
      </svg>

      <!-- Real Fede upper body (outfit, haircut, watch, beard, glasses, skin live!) -->
      <div class="fede-desk-body-anchor fede-mirror-body-anchor">
        <svg class="fede-desk-body-svg" viewBox="${vbX} 0 ${vbW} ${vbH}" aria-label="Fede frente al espejo">
          <image href="${bodyUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          <image href="${headUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          ${hasWatch ? `<image href="${watchUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>` : ''}
          ${renderFedeFacialSvgImages(stage, app)}
          ${faceOverlay}
          ${shaveOverlay}
          ${creamOverlay}
        </svg>
      </div>

      <svg class="fede-real-layer fede-real-front" viewBox="0 0 320 290" aria-hidden="true">
        <!-- Porcelain bathroom sink counter hiding lower torso cleanly -->
        <ellipse cx="160" cy="285" rx="134" ry="7" fill="#0f172a" opacity="0.28"/>
        <path d="M24 210 H296 L284 234 H36 Z" fill="#f8fafc" stroke="#111827" stroke-width="4.2" stroke-linejoin="round"/>
        <rect x="42" y="234" width="236" height="48" fill="#cbd5e1" stroke="#111827" stroke-width="4"/>
        <!-- Sink basin rim -->
        <ellipse cx="160" cy="216" rx="68" ry="12" fill="#e0f2fe" stroke="#64748b" stroke-width="3"/>
        <!-- Chrome faucet -->
        <path d="M160 222 V198 Q160 184 146 184 Q138 184 138 194" fill="none" stroke="#64748b" stroke-width="8" stroke-linecap="round"/>
        <path d="M160 222 V198 Q160 184 146 184 Q138 184 138 194" fill="none" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>
        ${showWater ? `<line class="fede-shower-drop d1" x1="138" y1="196" x2="138" y2="218" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/>` : ''}
        ${toolSVG}
      </svg>
    </div>
  </div>`;
}

function renderFedeKitchenScene(app = (typeof gameState !== 'undefined' ? gameState?.appearance : null), phys = (typeof gameState !== 'undefined' ? gameState?.physique : null), mode = 'cook') {
  const buildMeta = getFedeBodyBuildMeta(app, phys);
  const stage = buildMeta.stage;
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const clothingKey = resolveFedeClothingKey(app);
  const hairKey = resolveFedeHairKey(app, stage);
  const hasWatch = !!(app && app.accessory === 'watch');
  const skin = FEDE_SKIN_PALETTE[stage] || FEDE_SKIN_PALETTE.inicio;
  const bodyUrl = `/assets/images/fede_${meta.prefix}_body_${clothingKey}.webp`;
  const headUrl = `/assets/images/fede_${meta.prefix}_head_${hairKey}.webp`;
  const watchUrl = `/assets/images/fede_${meta.prefix}_watch.webp`;
  const faceOverlay = renderFedeFaceOverlaySVG(stage, app, { inlineGroup: true });
  const vbW = 260;
  const vbH = 290;
  const vbX = (meta.W / 2 - vbW / 2).toFixed(1);

  let propsSVG = '';
  if (mode === 'cook') {
    propsSVG = `
      <!-- Warm burner glow -->
      <ellipse cx="160" cy="208" rx="46" ry="8" fill="#fb923c" opacity="0.55"/>
      <!-- Skillet with animated sizzling ingredients -->
      <g class="fede-kitchen-pan" stroke="#111827" stroke-width="3.4" stroke-linejoin="round">
        <path d="M116 186 Q120 212 160 212 Q200 212 204 186 Z" fill="#334155"/>
        <ellipse cx="160" cy="186" rx="44" ry="11" fill="#1e293b"/>
        <path d="M202 188 L254 176" stroke="#64748b" stroke-width="9" stroke-linecap="round"/>
        ${renderComicHandSVG(248, 177, skin, { mode: 'grip', scale: 1.05, angle: -14, flip: true })}
        <circle class="fede-kitchen-sizzle s1" cx="144" cy="183" r="6" fill="#fbbf24" stroke="none"/>
        <circle class="fede-kitchen-sizzle s2" cx="162" cy="180" r="6.5" fill="#fb923c" stroke="none"/>
        <circle class="fede-kitchen-sizzle s3" cx="176" cy="184" r="5" fill="#22c55e" stroke="none"/>
      </g>
      <g class="fede-action-steam" fill="none" stroke="#f8fafc" stroke-width="4" stroke-linecap="round">
        <path d="M142 166 Q132 148 144 132"/>
        <path d="M164 162 Q154 144 166 128"/>
        <path d="M182 168 Q174 152 186 138"/>
      </g>`;
  } else if (mode === 'healthySnack') {
    propsSVG = `
      <g stroke="#111827" stroke-width="3.2" stroke-linejoin="round">
        <!-- Ceramic salad bowl -->
        <path d="M114 182 Q160 226 206 182 L198 212 H122 Z" fill="#fef3c7"/>
        <ellipse cx="160" cy="182" rx="46" ry="11" fill="#dcfce7"/>
        <!-- Fresh veggies -->
        <circle cx="142" cy="178" r="9" fill="#22c55e"/>
        <circle cx="160" cy="174" r="9.5" fill="#ef4444"/>
        <circle cx="179" cy="178" r="8.5" fill="#16a34a"/>
        <circle cx="152" cy="182" r="5.5" fill="#facc15"/>
        <!-- Tossing fork + hand -->
        <path class="fede-mirror-tool is-comb" d="M206 154 L182 178" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
        <g class="fede-mirror-tool is-comb">${renderComicHandSVG(212, 148, skin, { mode: 'grip', scale: 1.0, angle: -28, flip: true })}</g>
      </g>
      <g class="fede-action-steam" fill="#fef08a" stroke="#111827" stroke-width="1.5">
        <path d="M126 148 L129 154 L135 157 L129 160 L126 166 L123 160 L117 157 L123 154 Z"/>
      </g>`;
  } else {
    // proteinShake
    propsSVG = `
      <g class="fede-kitchen-shaker" stroke="#111827" stroke-width="3.2" stroke-linejoin="round">
        <path d="M142 138 H178 L173 200 H147 Z" fill="#bae6fd"/>
        <path d="M146 166 H174 L172 197 H148 Z" fill="#fef3c7" stroke="none"/>
        <rect x="137" y="128" width="46" height="12" rx="4" fill="#1e293b"/>
        <path d="M150 128 V120 H168 V128" fill="#334155"/>
        ${renderComicHandSVG(182, 172, skin, { mode: 'grip', scale: 1.1, flip: true })}
      </g>
      <g stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round" class="fede-action-steam">
        <path d="M126 148 Q118 164 126 180"/>
        <path d="M196 148 Q204 164 196 180"/>
      </g>
      <text class="fede-action-steam" x="216" y="142" font-size="22">⚡</text>`;
  }

  return `<div class="fede-action-scene fede-action-kitchen fede-kitchen-${mode}" data-motion="kitchen-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
    <div class="fede-desk-box">
      <div class="fede-action-bg-frame" aria-hidden="true">
        <img src="/assets/images/scene_home_kitchen.webp" alt="" class="fede-action-bg-photo" referrerpolicy="no-referrer" />
      </div>

      <!-- Real Fede upper body -->
      <div class="fede-desk-body-anchor">
        <svg class="fede-desk-body-svg" viewBox="${vbX} 0 ${vbW} ${vbH}" aria-label="Fede cocinando">
          <image href="${bodyUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          <image href="${headUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          ${hasWatch ? `<image href="${watchUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>` : ''}
          ${renderFedeFacialSvgImages(stage, app)}
          ${faceOverlay}
        </svg>
      </div>

      <svg class="fede-real-layer fede-real-front" viewBox="0 0 320 290" aria-hidden="true">
        <ellipse cx="160" cy="285" rx="134" ry="7" fill="#0f172a" opacity="0.28"/>
        <!-- Kitchen counter -->
        <path d="M20 206 H300 L288 228 H32 Z" fill="#64748b" stroke="#111827" stroke-width="4.2" stroke-linejoin="round"/>
        <rect x="38" y="228" width="244" height="54" fill="#475569" stroke="#111827" stroke-width="4"/>
        <rect x="52" y="238" width="100" height="34" rx="4" fill="#334155" stroke="#111827" stroke-width="2.6"/>
        <rect x="168" y="238" width="100" height="34" rx="4" fill="#334155" stroke="#111827" stroke-width="2.6"/>
        ${propsSVG}
      </svg>
    </div>
  </div>`;
}

function renderFedeChoreScene(app = (typeof gameState !== 'undefined' ? gameState?.appearance : null), phys = (typeof gameState !== 'undefined' ? gameState?.physique : null), mode = 'cleanRoom') {
  const buildMeta = getFedeBodyBuildMeta(app, phys);
  const stage = buildMeta.stage;
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const clothingKey = resolveFedeClothingKey(app);
  const shoeKey = resolveFedeShoeKey(app);
  const hairKey = resolveFedeHairKey(app, stage);
  const hasWatch = !!(app && app.accessory === 'watch');
  const skin = FEDE_SKIN_PALETTE[stage] || FEDE_SKIN_PALETTE.inicio;
  const shoeUrl = `/assets/images/fede_${meta.prefix}_shoes_${shoeKey}.webp`;
  const bodyUrl = `/assets/images/fede_${meta.prefix}_body_${clothingKey}.webp`;
  const headUrl = `/assets/images/fede_${meta.prefix}_head_${hairKey}.webp`;
  const watchUrl = `/assets/images/fede_${meta.prefix}_watch.webp`;
  const faceOverlay = renderFedeFaceOverlaySVG(stage, app, { inlineGroup: true });
  const vbW = 260;
  const vbH = 290;
  const vbX = (meta.W / 2 - vbW / 2).toFixed(1);

  if (mode === 'music') {
    const headsetSVG = `
      <g stroke="#111827" stroke-width="3.4" stroke-linejoin="round">
        <path d="M ${meta.W / 2 - 44} 68 C ${meta.W / 2 - 44} 2, ${meta.W / 2 + 44} 2, ${meta.W / 2 + 44} 68" fill="none" stroke="#1e293b" stroke-width="9.5"/>
        <path d="M ${meta.W / 2 - 44} 68 C ${meta.W / 2 - 44} 2, ${meta.W / 2 + 44} 2, ${meta.W / 2 + 44} 68" fill="none" stroke="#f59e0b" stroke-width="3.5"/>
        <rect x="${meta.W / 2 - 53}" y="58" width="17" height="34" rx="8" fill="#f59e0b"/>
        <rect x="${meta.W / 2 + 36}" y="58" width="17" height="34" rx="8" fill="#f59e0b"/>
      </g>`;
    return `<div class="fede-action-scene fede-action-chore fede-chore-music" data-motion="music-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
      <div class="fede-desk-box">
        <svg class="fede-real-layer fede-real-back" viewBox="0 0 320 290" aria-hidden="true">
          <g class="fede-music-waves" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round">
            <path d="M84 96 Q62 118 84 140"/>
            <path d="M68 82 Q36 118 68 154" opacity="0.65"/>
            <path d="M236 96 Q258 118 236 140"/>
            <path d="M252 82 Q284 118 252 154" opacity="0.65"/>
          </g>
        </svg>
        <div class="fede-desk-body-anchor fede-music-bob">
          <svg class="fede-desk-body-svg" viewBox="${vbX} 0 ${vbW} ${vbH}" aria-label="Fede escuchando música">
            <image href="${bodyUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
            <image href="${headUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
            ${hasWatch ? `<image href="${watchUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>` : ''}
            ${renderFedeFacialSvgImages(stage, app)}
            ${faceOverlay}
            ${headsetSVG}
          </svg>
        </div>
        <svg class="fede-real-layer fede-real-front" viewBox="0 0 320 290" aria-hidden="true">
          <text class="fede-action-steam" x="234" y="76" font-size="32" font-family="Fredoka, sans-serif" font-weight="700" fill="#fef08a" stroke="#111827" stroke-width="3" paint-order="stroke">♪</text>
          <text class="fede-action-steam" x="58" y="132" font-size="28" font-family="Fredoka, sans-serif" font-weight="700" fill="#bae6fd" stroke="#111827" stroke-width="3" paint-order="stroke">♫</text>
          <text class="fede-action-steam" x="248" y="154" font-size="24" font-family="Fredoka, sans-serif" font-weight="700" fill="#f9a8d4" stroke="#111827" stroke-width="2.6" paint-order="stroke">♪</text>
        </svg>
      </div>
    </div>`;
  }

  if (mode === 'laundry') {
    return `<div class="fede-action-scene fede-action-chore fede-chore-laundry" data-motion="laundry-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
      <div class="fede-desk-box">
        <svg class="fede-real-layer fede-real-back" viewBox="0 0 320 290" aria-hidden="true">
          <ellipse cx="160" cy="282" rx="134" ry="8" fill="#0f172a" opacity="0.3"/>
        </svg>
        <div class="fede-desk-body-anchor fede-laundry-body">
          <svg class="fede-desk-body-svg" viewBox="${vbX} 0 ${vbW} ${vbH}" aria-label="Fede lavando ropa">
            <image href="${shoeUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
            <image href="${bodyUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
            <image href="${headUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
            ${hasWatch ? `<image href="${watchUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>` : ''}
            ${renderFedeFacialSvgImages(stage, app)}
            ${faceOverlay}
          </svg>
        </div>
        <svg class="fede-real-layer fede-real-front" viewBox="0 0 320 290" aria-hidden="true">
          <!-- Front-loading washing machine with spinning drum -->
          <g stroke="#111827" stroke-width="4" stroke-linejoin="round">
            <rect x="190" y="118" width="112" height="162" rx="14" fill="#e2e8f0"/>
            <rect x="202" y="132" width="88" height="24" rx="5" fill="#cbd5e1"/>
            <circle cx="272" cy="144" r="6" fill="#38bdf8"/>
            <circle cx="246" cy="212" r="40" fill="#bae6fd"/>
            <circle class="fede-action-spin" cx="246" cy="212" r="27" fill="none" stroke="#0284c7" stroke-width="7" stroke-dasharray="28 18"/>
            <circle cx="246" cy="212" r="14" fill="#f8fafc" opacity="0.45" stroke="none"/>
          </g>
          <!-- Laundry basket on left -->
          <g stroke="#111827" stroke-width="3.6" stroke-linejoin="round">
            <path d="M22 222 Q68 202 114 222 L106 276 H30 Z" fill="#f8fafc"/>
            <path d="M36 220 Q56 202 74 220 Q92 204 106 222" fill="#38bdf8"/>
            <path d="M38 242 H98 M42 258 H94" stroke="#94a3b8" stroke-width="3"/>
          </g>
        </svg>
      </div>
    </div>`;
  }

  if (mode === 'nails') {
    return `<div class="fede-action-scene fede-action-chore fede-chore-nails" data-motion="nails-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
      <div class="fede-desk-box">
        <svg class="fede-real-layer fede-real-back" viewBox="0 0 320 290" aria-hidden="true">
          <rect x="88" y="64" width="144" height="148" rx="34" fill="#334155" stroke="#111827" stroke-width="4.2"/>
        </svg>
        <div class="fede-desk-body-anchor">
          <svg class="fede-desk-body-svg" viewBox="${vbX} 0 ${vbW} ${vbH}" aria-label="Fede arreglándose las uñas">
            <image href="${bodyUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
            <image href="${headUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
            ${hasWatch ? `<image href="${watchUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>` : ''}
            ${renderFedeFacialSvgImages(stage, app)}
            ${faceOverlay}
          </svg>
        </div>
        <svg class="fede-real-layer fede-real-front" viewBox="0 0 320 290" aria-hidden="true">
          <path d="M22 204 H298 L286 226 H34 Z" fill="#b45309" stroke="#111827" stroke-width="4.2" stroke-linejoin="round"/>
          <rect x="40" y="226" width="240" height="58" fill="#78350f" stroke="#111827" stroke-width="4"/>
          ${renderComicHandSVG(136, 196, skin, { mode: 'type', scale: 1.15 })}
          <g class="fede-mirror-tool is-brush" stroke="#111827" stroke-width="2.8" stroke-linejoin="round">
            <rect x="148" y="182" width="38" height="16" rx="5" fill="#cbd5e1" transform="rotate(-18 167 190)"/>
            ${renderComicHandSVG(186, 192, skin, { mode: 'grip', scale: 1.05, flip: true })}
          </g>
          <g class="fede-action-steam" fill="#fef08a" stroke="#111827" stroke-width="1.5">
            <path d="M126 168 L129 174 L135 177 L129 180 L126 186 L123 180 L117 177 L123 174 Z"/>
          </g>
        </svg>
      </div>
    </div>`;
  }

  // cleanRoom
  return `<div class="fede-action-scene fede-action-chore fede-chore-clean" data-motion="clean-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
    <div class="fede-desk-box">
      <svg class="fede-real-layer fede-real-back" viewBox="0 0 320 290" aria-hidden="true">
        <ellipse cx="160" cy="282" rx="134" ry="8" fill="#0f172a" opacity="0.3"/>
      </svg>
      <div class="fede-desk-body-anchor">
        <svg class="fede-desk-body-svg" viewBox="${vbX} 0 ${vbW} ${vbH}" aria-label="Fede limpiando la habitación">
          <image href="${shoeUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          <image href="${bodyUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          <image href="${headUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
          ${hasWatch ? `<image href="${watchUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>` : ''}
          ${renderFedeFacialSvgImages(stage, app)}
          ${faceOverlay}
        </svg>
      </div>
      <svg class="fede-real-layer fede-real-front" viewBox="0 0 320 290" aria-hidden="true">
        <!-- Comic cleaning bucket on left floor -->
        <g stroke="#111827" stroke-width="3.2" stroke-linejoin="round">
          <path d="M46 228 H94 L87 272 H53 Z" fill="#38bdf8"/>
          <ellipse cx="70" cy="228" rx="24" ry="5.5" fill="#bae6fd"/>
          <path d="M52 228 Q70 206 88 228" fill="none" stroke="#64748b" stroke-width="3"/>
          <circle cx="62" cy="225" r="5" fill="#ffffff" stroke="none" opacity="0.85"/>
          <circle cx="76" cy="224" r="4" fill="#ffffff" stroke="none" opacity="0.85"/>
        </g>
        <!-- Swinging wooden broom aligned to Fede's right forearm -->
        <g class="fede-chore-broom" stroke="#111827" stroke-width="3.6" stroke-linejoin="round">
          <line x1="234" y1="154" x2="162" y2="266" stroke="#a16207" stroke-width="9" stroke-linecap="round"/>
          <path d="M138 256 Q160 242 182 258 L188 282 H130 Z" fill="#f59e0b"/>
          <path d="M144 265 V280 M158 263 V280 M172 265 V280" stroke="#b45309" stroke-width="2.5"/>
          ${renderComicHandSVG(220, 176, skin, { mode: 'grip', scale: 1.05, angle: -32, flip: true })}
        </g>
        <!-- Clean shine stars & dust puff -->
        <g class="fede-action-steam" fill="#fef08a" stroke="#111827" stroke-width="1.6">
          <path d="M248 196 L252 204 L260 208 L252 212 L248 220 L244 212 L236 208 L244 204 Z"/>
          <path d="M104 202 L107 208 L113 211 L107 214 L104 220 L101 214 L95 211 L101 208 Z"/>
        </g>
        <g fill="#e2e8f0" opacity="0.82" class="fede-shower-bubbles">
          <circle cx="118" cy="272" r="6"/><circle cx="106" cy="276" r="4.5"/>
        </g>
      </svg>
    </div>
  </div>`;
}

function renderFedeOutdoorScene(app = (typeof gameState !== 'undefined' ? gameState?.appearance : null), phys = (typeof gameState !== 'undefined' ? gameState?.physique : null), mode = 'parkRun') {
  const buildMeta = getFedeBodyBuildMeta(app, phys);
  const stage = buildMeta.stage;
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const skin = FEDE_SKIN_PALETTE[stage] || FEDE_SKIN_PALETTE.inicio;
  const clothingKey = resolveFedeClothingKey(app);
  const shoeKey = resolveFedeShoeKey(app);
  const hairKey = resolveFedeHairKey(app, stage);
  const hasWatch = !!(app && app.accessory === 'watch');
  const shoeUrl = `/assets/images/fede_${meta.prefix}_shoes_${shoeKey}.webp`;
  const bodyUrl = `/assets/images/fede_${meta.prefix}_body_${clothingKey}.webp`;
  const headUrl = `/assets/images/fede_${meta.prefix}_head_${hairKey}.webp`;
  const watchUrl = `/assets/images/fede_${meta.prefix}_watch.webp`;
  const faceOverlay = renderFedeFaceOverlaySVG(stage, app, { inlineGroup: true });
  const h = FEDE_WORKOUT_HANDS[stage] || FEDE_WORKOUT_HANDS.inicio;
  const s = FEDE_FACE_SPECS[stage] || FEDE_FACE_SPECS.inicio;
  const cx = meta.W / 2;
  const fullW = 540;
  const fullH = 720;
  const vbX = (cx - fullW / 2).toFixed(1);
  const uid = `out_${mode}_${stage}_${Math.random().toString(36).slice(2, 6)}`;

  const fedeBaseLayers = `
    <image href="${shoeUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
    <image href="${bodyUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
    <image href="${headUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
    ${hasWatch ? `<image href="${watchUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>` : ''}
    ${renderFedeFacialSvgImages(stage, app)}
    ${faceOverlay}
  `;

  if (mode === 'parkRun') {
    const auraColor = stage === 'glow_up' ? '#fde047' : '#34d399';
    return `<div class="fede-action-scene fede-action-outdoor fede-outdoor-parkrun" data-motion="parkrun-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
      <div class="fede-outdoor-box">
        <svg class="fede-outdoor-svg" viewBox="${vbX} -14 ${fullW} ${fullH + 14}" preserveAspectRatio="xMidYMax meet" aria-label="Fede corriendo en el parque">
          <defs>
            <radialGradient id="${uid}_aura" cx="50%" cy="48%" r="50%">
              <stop offset="0%" stop-color="${auraColor}" stop-opacity="0.32"/>
              <stop offset="100%" stop-color="${auraColor}" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <ellipse cx="${cx}" cy="340" rx="225" ry="290" fill="url(#${uid}_aura)"/>
          <!-- Park path ground shadow & lane lines -->
          <ellipse cx="${cx}" cy="692" rx="215" ry="22" fill="#0f172a" opacity="0.34"/>
          <path d="M${cx - 210} 692 Q${cx} 676 ${cx + 210} 692" fill="none" stroke="#fef08a" stroke-width="5" stroke-dasharray="22 18" stroke-linecap="round" opacity="0.82"/>
          <!-- Speed wind streaks & drifting park leaves -->
          <g class="fede-speed-streak" stroke="#e0f2fe" stroke-width="5" stroke-linecap="round">
            <line x1="${cx - 235}" y1="190" x2="${cx - 145}" y2="190"/>
            <line x1="${cx - 250}" y1="268" x2="${cx - 165}" y2="268" opacity="0.72"/>
            <line x1="${cx - 220}" y1="455" x2="${cx - 140}" y2="455" opacity="0.65"/>
            <line x1="${cx + 150}" y1="220" x2="${cx + 225}" y2="220" opacity="0.72"/>
          </g>
          <g class="fede-jog-body">
            ${fedeBaseLayers}
            <!-- Wireless sports earbuds -->
            <g stroke="#111827" stroke-width="2.6">
              <circle cx="${s.templeL - 2}" cy="${s.ly + 11}" r="5.5" fill="#0284c7"/>
              <circle cx="${s.templeR + 2}" cy="${s.ry + 11}" r="5.5" fill="#0284c7"/>
            </g>
            <!-- Translucent cyan sports bottle held cleanly in left hand -->
            <g transform="translate(${h.lx} ${h.y}) rotate(-18)" stroke="#111827" stroke-width="4" stroke-linejoin="round">
              <rect x="-13" y="-32" width="26" height="58" rx="8" fill="#38bdf8" fill-opacity="0.9"/>
              <rect x="-10" y="-12" width="20" height="32" rx="4" fill="#bae6fd" stroke="none" opacity="0.75"/>
              <rect x="-9" y="-42" width="18" height="12" rx="4" fill="#0f172a"/>
              <rect x="-4" y="-50" width="8" height="9" rx="3" fill="#e2e8f0"/>
              ${renderComicHandSVG(0, 0, skin, { mode: 'grip', scale: 2.2 })}
            </g>
          </g>
          <!-- Sweating effort & fluttering leaves -->
          <g class="fede-workout-sweat" fill="#38bdf8" stroke="#0284c7" stroke-width="2.5">
            <path d="M${cx - 86} 76 Q${cx - 95} 92 ${cx - 86} 102 Q${cx - 77} 92 ${cx - 86} 76 Z"/>
            <path d="M${cx + 86} 88 Q${cx + 77} 104 ${cx + 86} 114 Q${cx + 95} 104 ${cx + 86} 88 Z"/>
          </g>
          <g fill="#22c55e" stroke="#111827" stroke-width="2.4">
            <path d="M${cx + 165} 150 Q${cx + 185} 135 ${cx + 195} 155 Q${cx + 178} 168 ${cx + 165} 150 Z"/>
            <path d="M${cx - 195} 352 Q${cx - 176} 336 ${cx - 166} 356 Q${cx - 182} 368 ${cx - 195} 352 Z"/>
          </g>
        </svg>
      </div>
    </div>`;
  }

  if (mode === 'delivery') {
    const fxShift = -66;
    const fx = cx + fxShift;
    const dogX = cx + 144;
    return `<div class="fede-action-scene fede-action-outdoor fede-outdoor-delivery" data-motion="delivery-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
      <div class="fede-outdoor-box">
        <svg class="fede-outdoor-svg" viewBox="${vbX} -14 ${fullW} ${fullH + 14}" preserveAspectRatio="xMidYMax meet" aria-label="Fede repartiendo y paseando un perro en el parque">
          <ellipse cx="${fx}" cy="690" rx="154" ry="18" fill="#0f172a" opacity="0.34"/>
          <ellipse cx="${dogX + 6}" cy="686" rx="88" ry="14" fill="#0f172a" opacity="0.3"/>
          <!-- Outer static translate so CSS walk animation never resets X position -->
          <g transform="translate(${fxShift} 0)">
            <g class="fede-walk-body">
              <!-- Insulated thermal delivery backpack peeking cleanly behind left shoulder/arm -->
              <g stroke="#111827" stroke-width="4.5" stroke-linejoin="round">
                <rect x="${cx - 138}" y="206" width="66" height="112" rx="15" fill="#f97316"/>
                <rect x="${cx - 130}" y="218" width="50" height="22" rx="6" fill="#fef08a"/>
                <path d="M${cx - 122} 262 H${cx - 94}" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
              </g>
              ${fedeBaseLayers}
              <!-- Messenger strap across torso + buckle + right hand gripping red leash -->
              <path d="M${cx - 58} 176 Q${cx - 14} 250 ${cx + 34} 336" fill="none" stroke="#1e293b" stroke-width="11" stroke-linecap="round"/>
              <path d="M${cx - 58} 176 Q${cx - 14} 250 ${cx + 34} 336" fill="none" stroke="#f97316" stroke-width="4" stroke-linecap="round"/>
              <rect x="${cx - 24}" y="242" width="18" height="14" rx="4" fill="#cbd5e1" stroke="#111827" stroke-width="3" transform="rotate(-32 ${cx - 15} 249)"/>
              ${renderComicHandSVG(h.rx, h.y, skin, { mode: 'grip', scale: 2.25, flip: true })}
            </g>
          </g>
          <!-- Taut red comic leash from Fede's right hand to dog's collar -->
          <path d="M${h.rx + fxShift} ${h.y + 8} Q${cx + 88} ${h.y + 115} ${dogX - 38} 562" fill="none" stroke="#111827" stroke-width="8" stroke-linecap="round"/>
          <path d="M${h.rx + fxShift} ${h.y + 8} Q${cx + 88} ${h.y + 115} ${dogX - 38} 562" fill="none" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>
          <!-- Cute cel-shaded golden dog trotting beside Fede -->
          <g class="fede-dog-group" stroke="#111827" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round">
            <!-- Wagging tail -->
            <path class="fede-dog-tail" d="M${dogX + 62} 572 Q${dogX + 94} 532 ${dogX + 86} 508" fill="none" stroke="#d97706" stroke-width="14"/>
            <path class="fede-dog-tail" d="M${dogX + 62} 572 Q${dogX + 94} 532 ${dogX + 86} 508" fill="none" stroke="#111827" stroke-width="3.5" opacity="0.25"/>
            <!-- Back & front legs -->
            <rect x="${dogX + 38}" y="618" width="18" height="58" rx="8" fill="#b45309"/>
            <rect x="${dogX - 32}" y="618" width="18" height="58" rx="8" fill="#b45309"/>
            <!-- Dog torso -->
            <path d="M${dogX - 46} 572 Q${dogX + 12} 546 ${dogX + 66} 568 Q${dogX + 76} 618 ${dogX + 54} 630 H${dogX - 36} Q${dogX - 58} 620 ${dogX - 46} 572 Z" fill="#f59e0b"/>
            <path d="M${dogX - 44} 588 Q${dogX - 24} 596 ${dogX - 18} 626 H${dogX - 42} Z" fill="#fef3c7" stroke="none"/>
            <rect x="${dogX + 20}" y="622" width="19" height="60" rx="8" fill="#f59e0b"/>
            <rect x="${dogX - 48}" y="620" width="19" height="62" rx="8" fill="#f59e0b"/>
            <!-- Red collar & gold tag -->
            <path d="M${dogX - 48} 564 Q${dogX - 26} 578 ${dogX - 12} 560" fill="none" stroke="#ef4444" stroke-width="10"/>
            <circle cx="${dogX - 38}" cy="574" r="6" fill="#fde047"/>
            <!-- Happy dog head -->
            <circle cx="${dogX - 36}" cy="534" r="32" fill="#f59e0b"/>
            <!-- Muzzle & dark nose -->
            <ellipse cx="${dogX - 58}" cy="544" rx="18" ry="13" fill="#fef3c7"/>
            <ellipse cx="${dogX - 70}" cy="538" rx="7" ry="5" fill="#111827"/>
            <!-- Happy pink tongue -->
            <path d="M${dogX - 60} 553 Q${dogX - 54} 568 ${dogX - 46} 554 Z" fill="#fb7185"/>
            <!-- Floppy ear -->
            <path d="M${dogX - 20} 512 Q${dogX + 2} 524 ${dogX - 6} 552 Q${dogX - 24} 552 ${dogX - 26} 526 Z" fill="#b45309"/>
            <!-- Bright eye & highlight -->
            <circle cx="${dogX - 46}" cy="526" r="4.5" fill="#111827" stroke="none"/>
            <circle cx="${dogX - 47.5}" cy="524.5" r="1.5" fill="#ffffff" stroke="none"/>
          </g>
          <!-- Subtle coin & paw accents -->
          <g class="fede-action-steam">
            <circle cx="${cx - 196}" cy="192" r="22" fill="#fde047" stroke="#111827" stroke-width="4"/>
            <text x="${cx - 196}" y="201" text-anchor="middle" font-size="24" font-family="Fredoka, sans-serif" font-weight="900" fill="#854d0e">$</text>
            <g fill="#f59e0b" stroke="#111827" stroke-width="2">
              <circle cx="${dogX - 38}" cy="482" r="7"/>
              <circle cx="${dogX - 48}" cy="471" r="3.5"/><circle cx="${dogX - 38}" cy="468" r="3.5"/><circle cx="${dogX - 28}" cy="471" r="3.5"/>
            </g>
          </g>
        </svg>
      </div>
    </div>`;
  }

  if (mode === 'canchita') {
    return `<div class="fede-action-scene fede-action-outdoor fede-outdoor-canchita" data-motion="canchita-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
      <div class="fede-outdoor-box">
        <svg class="fede-outdoor-svg" viewBox="${vbX} -14 ${fullW} ${fullH + 14}" preserveAspectRatio="xMidYMax meet" aria-label="Fede jugando fútbol con Gonza y Lucas en la canchita">
          <!-- Pitch turf chalk arc & shadows -->
          <ellipse cx="${cx}" cy="690" rx="240" ry="22" fill="#0f172a" opacity="0.34"/>
          <path d="M${cx - 220} 676 Q${cx} 638 ${cx + 220} 676" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.72"/>
          <!-- Friends cheering on the court (real transparent full-body sprites) -->
          <g class="fede-outdoor-npc">
            <image href="/assets/images/sprite_gonza.webp" x="${cx - 252}" y="86" width="188" height="594" preserveAspectRatio="xMidYMid meet"/>
          </g>
          <g class="fede-outdoor-npc" style="animation-delay:-0.32s;">
            <image href="/assets/images/sprite_lucas.webp" x="${cx + 66}" y="86" width="198" height="594" preserveAspectRatio="xMidYMid meet"/>
          </g>
          <!-- Fede playing center front -->
          <g class="fede-jog-body">
            ${fedeBaseLayers}
          </g>
          <!-- Soccer ball shadow + outer translate so CSS bounce keeps X/Y right beside Fede's foot -->
          <ellipse cx="${cx + 68}" cy="682" rx="28" ry="8" fill="#0f172a" opacity="0.28"/>
          <g transform="translate(${cx + 68} 638)">
            <g class="fede-soccer-ball" stroke="#111827" stroke-width="4" stroke-linejoin="round">
              <circle cx="0" cy="0" r="30" fill="#ffffff"/>
              <path d="M-11 -21 L11 -21 L26 -6 M-26 6 L-11 21 L13 21" fill="none" stroke="#111827" stroke-width="3"/>
              <polygon points="0,-12 12,-4 7,10 -7,10 -12,-4" fill="#111827"/>
              <path d="M-22 -15 Q-7 -26 11 -22" fill="none" stroke="#cbd5e1" stroke-width="3.5" opacity="0.7"/>
            </g>
          </g>
          <!-- Action sparkles & kick burst -->
          <g class="fede-workout-burst" stroke="#fef08a" stroke-width="5.5" stroke-linecap="round">
            <line x1="${cx + 106}" y1="600" x2="${cx + 124}" y2="586"/>
            <line x1="${cx + 114}" y1="632" x2="${cx + 134}" y2="630"/>
            <line x1="${cx + 102}" y1="660" x2="${cx + 120}" y2="672"/>
          </g>
        </svg>
      </div>
    </div>`;
  }

  // treatFriends / treatCafe
  const isCafeTreat = mode === 'treatCafe' || (typeof gameState !== 'undefined' && gameState?.location === 'cafeteria');
  const treatTraySVG = isCafeTreat ? `
    <g stroke="#111827" stroke-width="4" stroke-linejoin="round">
      <!-- Wooden cafe sharing tray held across Fede's real hands -->
      <rect x="${cx - 102}" y="384" width="204" height="36" rx="10" fill="#b45309"/>
      <rect x="${cx - 94}" y="390" width="188" height="14" rx="5" fill="#d97706" stroke="none"/>
      <!-- Steaming coffee cups + golden croissants -->
      <rect x="${cx - 72}" y="346" width="32" height="38" rx="6" fill="#f8fafc"/>
      <path d="M${cx - 40} 354 Q${cx - 28} 362 ${cx - 40} 374" fill="none" stroke-width="4"/>
      <rect x="${cx + 40}" y="346" width="32" height="38" rx="6" fill="#f8fafc"/>
      <path d="M${cx + 72} 354 Q${cx + 84} 362 ${cx + 72} 374" fill="none" stroke-width="4"/>
      <ellipse cx="${cx}" cy="370" rx="28" ry="15" fill="#fbbf24"/>
      <path d="M${cx - 16} 366 Q${cx} 358 ${cx + 16} 366" fill="none" stroke="#92400e" stroke-width="3"/>
      ${renderComicHandSVG(h.lx, h.y + 8, skin, { mode: 'grip', scale: 2.2 })}
      ${renderComicHandSVG(h.rx, h.y + 8, skin, { mode: 'grip', scale: 2.2, flip: true })}
    </g>` : `
    <g stroke="#111827" stroke-width="4" stroke-linejoin="round">
      <!-- Open pizzeria box with melted cheese & pepperoni slices held cleanly -->
      <path d="M${cx - 106} 388 L${cx - 88} 336 H${cx + 88} L${cx + 106} 388 Z" fill="#fef3c7"/>
      <rect x="${cx - 108}" y="388" width="216" height="38" rx="8" fill="#f8fafc"/>
      <rect x="${cx - 98}" y="394" width="196" height="16" rx="5" fill="#ef4444" stroke="none"/>
      <circle cx="${cx}" cy="376" r="46" fill="#fbbf24"/>
      <circle cx="${cx}" cy="376" r="38" fill="#fde047" stroke="#ea580c" stroke-width="3"/>
      <circle cx="${cx - 14}" cy="368" r="7" fill="#dc2626" stroke="none"/>
      <circle cx="${cx + 16}" cy="372" r="7" fill="#dc2626" stroke="none"/>
      <circle cx="${cx + 2}" cy="390" r="6.5" fill="#dc2626" stroke="none"/>
      ${renderComicHandSVG(h.lx, h.y + 8, skin, { mode: 'grip', scale: 2.2 })}
      ${renderComicHandSVG(h.rx, h.y + 8, skin, { mode: 'grip', scale: 2.2, flip: true })}
    </g>`;

  return `<div class="fede-action-scene fede-action-outdoor fede-outdoor-treat" data-motion="treat-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
    <div class="fede-outdoor-box">
      <svg class="fede-outdoor-svg" viewBox="${vbX} -14 ${fullW} ${fullH + 14}" preserveAspectRatio="xMidYMax meet" aria-label="Fede invitando a sus amigos">
        <ellipse cx="${cx}" cy="690" rx="242" ry="22" fill="#0f172a" opacity="0.34"/>
        <!-- Cami & Gonza cheering alongside Fede -->
        <g class="fede-outdoor-npc">
          <image href="/assets/images/sprite_cami.webp" x="${cx - 246}" y="90" width="182" height="594" preserveAspectRatio="xMidYMid meet"/>
        </g>
        <g class="fede-outdoor-npc" style="animation-delay:-0.35s;">
          <image href="/assets/images/sprite_gonza.webp" x="${cx + 64}" y="90" width="190" height="594" preserveAspectRatio="xMidYMid meet"/>
        </g>
        <g class="fede-walk-body">
          ${fedeBaseLayers}
          ${treatTraySVG}
        </g>
        <!-- Crisp comic cheers stars & heart accent -->
        <g class="fede-action-steam" stroke="#111827" stroke-width="2.6" stroke-linejoin="round">
          <path d="M${cx - 148} 102 C${cx - 156} 88, ${cx - 172} 96, ${cx - 166} 112 C${cx - 161} 122, ${cx - 148} 130, ${cx - 148} 130 C${cx - 148} 130, ${cx - 135} 122, ${cx - 130} 112 C${cx - 124} 96, ${cx - 140} 88, ${cx - 148} 102 Z" fill="#fbbf24"/>
          <path d="M${cx + 142} 88 L${cx + 147} 100 L${cx + 160} 105 L${cx + 147} 110 L${cx + 142} 122 L${cx + 137} 110 L${cx + 124} 105 L${cx + 137} 100 Z" fill="#fef08a"/>
        </g>
      </svg>
    </div>
  </div>`;
}

function renderFedeCafeScene(app = (typeof gameState !== 'undefined' ? gameState?.appearance : null), phys = (typeof gameState !== 'undefined' ? gameState?.physique : null), mode = 'cafeRest') {
  const buildMeta = getFedeBodyBuildMeta(app, phys);
  const stage = buildMeta.stage;
  const meta = FEDE_STAGE_META[stage] || FEDE_STAGE_META.inicio;
  const skin = FEDE_SKIN_PALETTE[stage] || FEDE_SKIN_PALETTE.inicio;
  const clothingKey = resolveFedeClothingKey(app);
  const shoeKey = resolveFedeShoeKey(app);
  const hairKey = resolveFedeHairKey(app, stage);
  const hasWatch = !!(app && app.accessory === 'watch');
  const shoeUrl = `/assets/images/fede_${meta.prefix}_shoes_${shoeKey}.webp`;
  const bodyUrl = `/assets/images/fede_${meta.prefix}_body_${clothingKey}.webp`;
  const headUrl = `/assets/images/fede_${meta.prefix}_head_${hairKey}.webp`;
  const watchUrl = `/assets/images/fede_${meta.prefix}_watch.webp`;
  const faceOverlay = renderFedeFaceOverlaySVG(stage, app, { inlineGroup: true });
  const cx = meta.W / 2;
  const fullW = 540;
  const fullH = 720;
  const vbX = (cx - fullW / 2).toFixed(1);
  const uid = `cafe_${mode}_${stage}_${Math.random().toString(36).slice(2, 6)}`;

  const fedeBaseLayers = `
    <image href="${shoeUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
    <image href="${bodyUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
    <image href="${headUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>
    ${hasWatch ? `<image href="${watchUrl}" x="0" y="0" width="${meta.W}" height="${meta.H}" preserveAspectRatio="xMidYMid meet"/>` : ''}
    ${renderFedeFacialSvgImages(stage, app)}
    ${faceOverlay}
  `;

  if (mode === 'barista') {
    const APRON_SPECS = {
      inicio: { chestHalf: 56, waistHalf: 69, topY: 196, neckY: 152 },
      relleno: { chestHalf: 48, waistHalf: 59, topY: 196, neckY: 152 },
      intermedio: { chestHalf: 42, waistHalf: 49, topY: 192, neckY: 148 },
      glow_up: { chestHalf: 43, waistHalf: 47, topY: 192, neckY: 148 }
    };
    const ap = APRON_SPECS[stage] || APRON_SPECS.inicio;
    const apronOverlay = `
      <g stroke="#111827" stroke-width="4" stroke-linejoin="round">
        <!-- Neck strap looping around collar -->
        <path d="M${cx - 32} ${ap.neckY} Q${cx - 42} ${ap.topY - 12} ${cx - ap.chestHalf + 10} ${ap.topY + 4}" fill="none" stroke="#14532d" stroke-width="9" stroke-linecap="round"/>
        <path d="M${cx + 32} ${ap.neckY} Q${cx + 42} ${ap.topY - 12} ${cx + ap.chestHalf - 10} ${ap.topY + 4}" fill="none" stroke="#14532d" stroke-width="9" stroke-linecap="round"/>
        <!-- Apron body matched to Fede stage proportions -->
        <path d="M${cx - ap.chestHalf + 8} ${ap.topY} H${cx + ap.chestHalf - 8} L${cx + ap.waistHalf} 444 H${cx - ap.waistHalf} Z" fill="#15803d"/>
        <path d="M${cx - ap.waistHalf - 10} 312 Q${cx} 324 ${cx + ap.waistHalf + 10} 312" fill="none" stroke="#14532d" stroke-width="10" stroke-linecap="round"/>
        <path d="M${cx - ap.waistHalf - 10} 312 Q${cx} 324 ${cx + ap.waistHalf + 10} 312" fill="none" stroke="#22c55e" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
        <!-- Front apron pocket + coffee cup emblem -->
        <rect x="${cx - 34}" y="336" width="68" height="48" rx="8" fill="#166534"/>
        <path d="M${cx - 10} 352 H${cx + 8} L${cx + 5} 370 H${cx - 7} Z" fill="#fef3c7" stroke-width="2.5"/>
        <path d="M${cx + 8} 356 Q${cx + 15} 360 ${cx + 8} 365" fill="none" stroke="#fef3c7" stroke-width="2.5"/>
      </g>`;

    return `<div class="fede-action-scene fede-action-outdoor fede-cafe-barista" data-motion="barista-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
      <div class="fede-outdoor-box">
        <svg class="fede-outdoor-svg" viewBox="${vbX} -14 ${fullW} ${fullH + 14}" preserveAspectRatio="xMidYMax meet" aria-label="Fede trabajando como barista en la cafetería">
          <defs>
            <radialGradient id="${uid}_glow" cx="50%" cy="46%" r="50%">
              <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.34"/>
              <stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <ellipse cx="${cx}" cy="340" rx="230" ry="285" fill="url(#${uid}_glow)"/>
          <!-- Fede behind counter wearing green barista apron -->
          <g class="fede-cafe-sip">
            ${fedeBaseLayers}
            ${apronOverlay}
          </g>
          <!-- Solid wooden coffee bar counter -->
          <ellipse cx="${cx}" cy="692" rx="236" ry="18" fill="#0f172a" opacity="0.36"/>
          <g stroke="#111827" stroke-width="4.5" stroke-linejoin="round">
            <rect x="${cx - 216}" y="454" width="432" height="232" rx="8" fill="#78350f"/>
            <rect x="${cx - 196}" y="476" width="184" height="184" rx="8" fill="#92400e"/>
            <rect x="${cx + 12}" y="476" width="184" height="184" rx="8" fill="#92400e"/>
            <path d="M${cx - 232} 432 H${cx + 232} L${cx + 220} 458 H${cx - 220} Z" fill="#b45309"/>
            <path d="M${cx - 220} 441 H${cx + 220}" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
          </g>
          <!-- Chrome espresso machine on left side of counter -->
          <g stroke="#111827" stroke-width="4" stroke-linejoin="round">
            <rect x="${cx - 208}" y="330" width="106" height="104" rx="12" fill="#e2e8f0"/>
            <rect x="${cx - 202}" y="336" width="94" height="26" rx="6" fill="#dc2626"/>
            <circle cx="${cx - 155}" cy="349" r="9" fill="#fef3c7" stroke-width="2.6"/>
            <rect x="${cx - 198}" y="416" width="86" height="18" rx="4" fill="#334155"/>
            <path d="M${cx - 166} 364 H${cx - 144} V380 H${cx - 166} Z" fill="#475569"/>
            <line x1="${cx - 144}" y1="372" x2="${cx - 110}" y2="376" stroke="#1e293b" stroke-width="8" stroke-linecap="round"/>
            <rect x="${cx - 164}" y="392" width="18" height="24" rx="4" fill="#f8fafc"/>
            <rect x="${cx - 161}" y="400" width="12" height="13" rx="2" fill="#78350f" stroke="none"/>
          </g>
          <!-- Wooden serving tray + takeaway coffee cups & milk pitcher -->
          <g stroke="#111827" stroke-width="4" stroke-linejoin="round">
            <rect x="${cx - 28}" y="418" width="174" height="16" rx="6" fill="#d97706"/>
            <!-- Stainless milk pitcher -->
            <path d="M${cx - 88} 376 H${cx - 48} L${cx - 42} 432 H${cx - 94} Z" fill="#cbd5e1"/>
            <path d="M${cx - 48} 388 Q${cx - 34} 396 ${cx - 44} 414" fill="none" stroke-width="4"/>
            <!-- Cup 1 -->
            <path d="M${cx - 8} 370 H${cx + 30} L${cx + 25} 418 H${cx - 3} Z" fill="#f8fafc"/>
            <rect x="${cx - 11}" y="362" width="44" height="10" rx="4" fill="#1e293b"/>
            <rect x="${cx - 5}" y="384" width="32" height="18" rx="3" fill="#d97706" stroke-width="2.4"/>
            <!-- Cup 2 -->
            <path d="M${cx + 50} 370 H${cx + 88} L${cx + 83} 418 H${cx + 55} Z" fill="#f8fafc"/>
            <rect x="${cx + 47}" y="362" width="44" height="10" rx="4" fill="#1e293b"/>
            <rect x="${cx + 53}" y="384" width="32" height="18" rx="3" fill="#d97706" stroke-width="2.4"/>
          </g>
          <!-- Animated hands preparing drinks on counter -->
          <g transform="translate(${cx - 64} 404)">
            <g class="fede-barista-hand">${renderComicHandSVG(0, 0, skin, { mode: 'grip', scale: 2.05 })}</g>
          </g>
          <g transform="translate(${cx + 104} 404)">
            <g class="fede-barista-hand" style="animation-delay:-0.26s;">${renderComicHandSVG(0, 0, skin, { mode: 'grip', scale: 2.05, flip: true })}</g>
          </g>
          <!-- Warm espresso steam & earnings coin badge -->
          <g class="fede-action-steam" fill="none" stroke="#fef3c7" stroke-width="4.5" stroke-linecap="round">
            <path d="M${cx - 156} 318 Q${cx - 166} 296 ${cx - 152} 274"/>
            <path d="M${cx + 12} 348 Q${cx + 2} 326 ${cx + 16} 304"/>
            <path d="M${cx + 70} 348 Q${cx + 60} 326 ${cx + 74} 304"/>
          </g>
          <g class="fede-action-steam">
            <circle cx="${cx + 186}" cy="206" r="24" fill="#fde047" stroke="#111827" stroke-width="4"/>
            <text x="${cx + 186}" y="216" text-anchor="middle" font-size="26" font-family="Fredoka, sans-serif" font-weight="900" fill="#854d0e">$</text>
          </g>
        </svg>
      </div>
    </div>`;
  }

  // cafeRest (solo or with Cami / Gonza if present at the cafeteria)
  const presentCafe = (typeof getPresentNPCs === 'function' && typeof gameState !== 'undefined' && gameState?.location === 'cafeteria')
    ? getPresentNPCs(gameState)
    : [];
  const withCami = presentCafe.includes('cami');
  const withGonza = !withCami && presentCafe.includes('gonza');
  const hasCompanion = withCami || withGonza;
  const fxShift = hasCompanion ? -64 : 0;
  const companionUrl = withCami ? '/assets/images/sprite_cami.webp' : '/assets/images/sprite_gonza.webp';
  const companionW = withCami ? 182 : 190;
  const tableCx = cx + (hasCompanion ? 12 : 0);

  return `<div class="fede-action-scene fede-action-outdoor fede-cafe-rest" data-motion="caferest-real" data-fede-stage="${stage}" data-fede-outfit="${clothingKey}" data-fede-hair="${hairKey}">
    <div class="fede-outdoor-box">
      <svg class="fede-outdoor-svg" viewBox="${vbX} -14 ${fullW} ${fullH + 14}" preserveAspectRatio="xMidYMax meet" aria-label="Fede tomando un café en la cafetería">
        <defs>
          <radialGradient id="${uid}_glow" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stop-color="${withCami ? '#f9a8d4' : '#fde68a'}" stop-opacity="0.3"/>
            <stop offset="100%" stop-color="#fde68a" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <ellipse cx="${cx}" cy="340" rx="225" ry="280" fill="url(#${uid}_glow)"/>
        <ellipse cx="${cx}" cy="690" rx="225" ry="20" fill="#0f172a" opacity="0.34"/>
        ${hasCompanion ? `
          <g class="fede-outdoor-npc">
            <image href="${companionUrl}" x="${cx + 58}" y="90" width="${companionW}" height="594" preserveAspectRatio="xMidYMid meet"/>
          </g>` : ''}
        <!-- Fede standing relaxed beside bistro table -->
        <g transform="translate(${fxShift} 0)">
          <g class="fede-cafe-sip">
            ${fedeBaseLayers}
          </g>
        </g>
        <!-- Round wooden bistro cafe table -->
        <g stroke="#111827" stroke-width="4.2" stroke-linejoin="round">
          <!-- Pedestal stand & base -->
          <rect x="${tableCx - 11}" y="448" width="22" height="226" rx="6" fill="#334155"/>
          <ellipse cx="${tableCx}" cy="676" rx="62" ry="13" fill="#1e293b"/>
          <ellipse cx="${tableCx}" cy="672" rx="48" ry="8" fill="#475569" stroke="none"/>
          <!-- Tabletop slab -->
          <path d="M${tableCx - 114} 434 Q${tableCx} 454 ${tableCx + 114} 434 V448 Q${tableCx} 468 ${tableCx - 114} 448 Z" fill="#92400e"/>
          <ellipse cx="${tableCx}" cy="434" rx="114" ry="18" fill="#d97706"/>
          <ellipse cx="${tableCx}" cy="434" rx="98" ry="13" fill="#f59e0b" stroke="none" opacity="0.45"/>
          <!-- Fede's latte cup on saucer -->
          <ellipse cx="${tableCx - 42}" cy="432" rx="26" ry="7" fill="#e2e8f0"/>
          <path d="M${tableCx - 58} 400 H${tableCx - 26} L${tableCx - 30} 430 H${tableCx - 54} Z" fill="#f8fafc"/>
          <path d="M${tableCx - 58} 408 Q${tableCx - 68} 414 ${tableCx - 56} 422" fill="none" stroke-width="3.6"/>
          <ellipse cx="${tableCx - 42}" cy="400" rx="16" ry="5" fill="#92400e"/>
          <circle cx="${tableCx - 42}" cy="400" r="3" fill="#fef3c7" stroke="none"/>
          ${hasCompanion ? `
            <!-- Companion coffee cup -->
            <ellipse cx="${tableCx + 46}" cy="432" rx="24" ry="6.5" fill="#e2e8f0"/>
            <path d="M${tableCx + 32} 402 H${tableCx + 60} L${tableCx + 56} 430 H${tableCx + 36} Z" fill="#fef3c7"/>
            <path d="M${tableCx + 60} 410 Q${tableCx + 70} 415 ${tableCx + 58} 422" fill="none" stroke-width="3.4"/>
            <ellipse cx="${tableCx + 46}" cy="402" rx="14" ry="4.5" fill="#78350f"/>` : `
            <!-- Golden flaky croissant on plate -->
            <ellipse cx="${tableCx + 44}" cy="432" rx="34" ry="8" fill="#f8fafc"/>
            <ellipse cx="${tableCx + 44}" cy="424" rx="24" ry="12" fill="#fbbf24"/>
            <path d="M${tableCx + 32} 420 Q${tableCx + 44} 414 ${tableCx + 56} 420" fill="none" stroke="#92400e" stroke-width="2.6"/>`}
          ${renderComicHandSVG(tableCx - 60, 415, skin, { mode: 'grip', scale: 1.85 })}
        </g>
        <!-- Steaming warm coffee wisps -->
        <g class="fede-action-steam" fill="none" stroke="#fef3c7" stroke-width="4.2" stroke-linecap="round">
          <path d="M${tableCx - 44} 388 Q${tableCx - 54} 368 ${tableCx - 40} 348"/>
          <path d="M${tableCx - 34} 384 Q${tableCx - 26} 364 ${tableCx - 38} 344"/>
          ${hasCompanion ? `<path d="M${tableCx + 46} 388 Q${tableCx + 38} 368 ${tableCx + 50} 348"/>` : ''}
        </g>
        ${withCami ? `
          <g class="fede-action-steam" stroke="#111827" stroke-width="2.6" stroke-linejoin="round">
            <path d="M${cx + 2} 102 C${cx - 6} 88, ${cx - 22} 96, ${cx - 16} 112 C${cx - 11} 122, ${cx + 2} 130, ${cx + 2} 130 C${cx + 2} 130, ${cx + 15} 122, ${cx + 20} 112 C${cx + 26} 96, ${cx + 10} 88, ${cx + 2} 102 Z" fill="#fb7185"/>
          </g>` : ''}
      </svg>
    </div>
  </div>`;
}

function renderFedeHomeActionSVG(actionKey, app = gameState.appearance, phys = gameState.physique) {
  const safeApp = app || gameState.appearance;
  const safePhys = phys || gameState.physique;
  if (actionKey === 'nap') {
    return `<div class="fede-action-scene fede-action-nap" data-motion="sleep-bed">
      ${renderFedeSleepingBedScene(safeApp, safePhys, { mode: 'nap' })}
    </div>`;
  }
  if (actionKey === 'quickShower' || actionKey === 'fullShower') {
    return renderFedeShowerScene(safeApp, safePhys, { full: actionKey === 'fullShower' });
  }
  if (actionKey === 'freelance' || actionKey === 'study' || actionKey === 'hobby' || actionKey === 'gaming') {
    return renderFedeDeskScene(safeApp, safePhys, actionKey);
  }
  if (actionKey === 'homeWorkout' || actionKey === 'gymWorkout') {
    return renderFedeWorkoutScene(safeApp, safePhys, actionKey === 'gymWorkout' ? 'gym' : 'home');
  }
  if (actionKey === 'parkRun' || actionKey === 'delivery' || actionKey === 'canchita' || actionKey === 'treatFriends' || actionKey === 'treatCafe') {
    return renderFedeOutdoorScene(safeApp, safePhys, actionKey);
  }
  if (actionKey === 'cafeRest' || actionKey === 'barista') {
    return renderFedeCafeScene(safeApp, safePhys, actionKey);
  }
  if (['teeth', 'faceWash', 'skincare', 'hair', 'shave', 'perfume', 'mirrorPractice'].includes(actionKey)) {
    return renderFedeMirrorScene(safeApp, safePhys, actionKey);
  }
  if (actionKey === 'cook' || actionKey === 'healthySnack' || actionKey === 'proteinShake') {
    return renderFedeKitchenScene(safeApp, safePhys, actionKey);
  }
  if (actionKey === 'cleanRoom' || actionKey === 'laundry' || actionKey === 'music' || actionKey === 'nails') {
    return renderFedeChoreScene(safeApp, safePhys, actionKey);
  }
  return renderFedeMirrorScene(safeApp, safePhys, 'mirrorPractice');
}

const TERRACE_KISS_LAYERS_BASE = '/assets/images/kiss_layers';
const TERRACE_NEAR_KISS_LAYERS_BASE = '/assets/images/finale_comic_layers/13_un_centimetro';

const TERRACE_KISS_STAGE_MAP = {
  inicio: 'inicio',
  intermedio: 'intermedio',
  glow_up: 'glowup'
};

const TERRACE_KISS_OUTFIT_MAP = {
  stained_tee: 'stained',
  clean_tee: 'clean',
  casual_shirt: 'casual',
  smart_jacket: 'jacket',
  reunion_outfit: 'gala',
  gala_suit: 'gala'
};

const TERRACE_KISS_HAIR_SET = new Set([
  'quiff', 'fade', 'textured_crop', 'side_part', 'curtains', 'buzz', 'slick_back', 'combed', 'long'
]);

const TERRACE_KISS_BEARD_SET = new Set([
  'clean', 'scruffy', 'trimmed', 'full', 'goatee', 'mustache'
]);

function normalizeTerraceKissStage(rawStage) {
  if (rawStage === 'glow_up' || rawStage === 'glowup') return 'glow_up';
  if (rawStage === 'inicio' || rawStage === 'relleno' || rawStage === 'heavy') return 'inicio';
  return 'intermedio';
}

function normalizeTerraceKissHair(rawHair, stage) {
  const mapped = resolveFedeHairKey({ hairState: rawHair || '' }, stage);
  return TERRACE_KISS_HAIR_SET.has(mapped) ? mapped : 'quiff';
}

function normalizeTerraceKissBeard(rawBeard) {
  const b = String(rawBeard || 'clean').toLowerCase();
  return TERRACE_KISS_BEARD_SET.has(b) ? b : 'clean';
}

function normalizeTerraceKissOutfit(rawOutfit) {
  const c = String(rawOutfit || 'casual_shirt');
  if (c === 'gala_suit') return 'reunion_outfit';
  return Object.prototype.hasOwnProperty.call(TERRACE_KISS_OUTFIT_MAP, c) ? c : 'casual_shirt';
}

function resolveTerraceKissLayers(app, phys, opts = {}) {
  const safeApp = {
    ...(typeof INITIAL_APPEARANCE !== 'undefined' ? INITIAL_APPEARANCE : {}),
    ...(app || {})
  };
  const safePhys = phys || (typeof INITIAL_PHYSIQUE !== 'undefined' ? INITIAL_PHYSIQUE : {});
  const detectedStage = getFedeBodyBuildMeta(safeApp, safePhys).stage || 'inicio';
  const rawStage = opts.overrideStage || detectedStage;
  const stage = normalizeTerraceKissStage(rawStage);
  const stageFileKey = TERRACE_KISS_STAGE_MAP[stage];
  const outfit = normalizeTerraceKissOutfit(opts.overrideOutfit || safeApp.clothingState);
  const outfitFileKey = TERRACE_KISS_OUTFIT_MAP[outfit];
  const hair = normalizeTerraceKissHair(opts.overrideHair || safeApp.hairState, stage);
  const beard = normalizeTerraceKissBeard(opts.overrideBeard || safeApp.beardState);
  const glasses = opts.overrideGlasses !== undefined && opts.overrideGlasses !== null
    ? !!opts.overrideGlasses
    : !!safeApp.glasses;

  const variant = opts.variant || 'kiss'; // 'kiss' | 'closeup' | 'near_kiss'
  const isNearKiss = variant === 'near_kiss';
  const layersBase = isNearKiss ? TERRACE_NEAR_KISS_LAYERS_BASE : TERRACE_KISS_LAYERS_BASE;
  const baseSrc = `${layersBase}/base.webp`;

  let shirtSrc = null;
  if (outfitFileKey !== 'casual') {
    shirtSrc = isNearKiss
      ? `${layersBase}/outfit_${outfitFileKey}.webp`
      : `${layersBase}/shirt_intermedio_${outfitFileKey}.webp`;
  }

  return {
    variant,
    rawStage,
    stage,
    stageFileKey,
    outfit,
    outfitFileKey,
    hair,
    beard,
    glasses,
    baseSrc,
    shirtSrc,
    hairSrc: hair !== 'quiff'
      ? `${layersBase}/hair_${hair}.webp`
      : null,
    beardSrc: beard !== 'clean'
      ? `${layersBase}/beard_${beard}.webp`
      : null,
    glassesSrc: glasses
      ? `${layersBase}/glasses.webp`
      : null
  };
}

function resolveTerraceKissArtwork(stage, clothingState, variant) {
  return resolveTerraceKissLayers({ clothingState }, null, { overrideStage: stage, variant }).baseSrc;
}

function renderDay30TerraceKissScene(app = (typeof gameState !== 'undefined' && gameState?.appearance) || (typeof INITIAL_APPEARANCE !== 'undefined' ? INITIAL_APPEARANCE : undefined), phys = (typeof gameState !== 'undefined' && gameState?.physique) || (typeof INITIAL_PHYSIQUE !== 'undefined' ? INITIAL_PHYSIQUE : undefined), badgeLabel = '', opts = {}) {
  const layers = resolveTerraceKissLayers(app, phys, opts);
  const isNearKiss = layers.variant === 'near_kiss';
  const isCloseup = layers.variant === 'closeup';

  const artAlt = isNearKiss
    ? 'Fede y Cami frente a frente en la terraza a un centímetro de besarse'
    : 'Fede besando a Cami en la terraza bajo las luces de la noche';

  const stackHTML = `<img class="tk-layer tk-base${isNearKiss ? ' tk-near-kiss' : ''}" src="${renderNPCEscapeLabel(layers.baseSrc)}" alt="${renderNPCEscapeLabel(artAlt)}" referrerpolicy="no-referrer" />`
    + (layers.shirtSrc ? `<img class="tk-layer tk-shirt" src="${renderNPCEscapeLabel(layers.shirtSrc)}" alt="" aria-hidden="true" referrerpolicy="no-referrer" onerror="this.style.display='none'" />` : '')
    + (layers.hairSrc ? `<img class="tk-layer tk-hair" src="${renderNPCEscapeLabel(layers.hairSrc)}" alt="" aria-hidden="true" referrerpolicy="no-referrer" onerror="this.style.display='none'" />` : '')
    + (layers.beardSrc ? `<img class="tk-layer tk-beard" src="${renderNPCEscapeLabel(layers.beardSrc)}" alt="" aria-hidden="true" referrerpolicy="no-referrer" onerror="this.style.display='none'" />` : '')
    + (layers.glassesSrc ? `<img class="tk-layer tk-glasses" src="${renderNPCEscapeLabel(layers.glassesSrc)}" alt="" aria-hidden="true" referrerpolicy="no-referrer" onerror="this.style.display='none'" />` : '');

  const badgeHTML = badgeLabel
    ? `<div class="terrace-kiss-badge">${renderNPCEscapeLabel(badgeLabel)}</div>`
    : '';
  const focalClass = isCloseup
    ? `is-closeup stage-${layers.stage}`
    : (isNearKiss ? `is-near-kiss stage-${layers.stage}` : `is-full-kiss stage-${layers.stage}`);

  return `<div class="terrace-kiss-scene ${focalClass}" data-stage="${renderNPCEscapeLabel(layers.stage)}" data-variant="${renderNPCEscapeLabel(layers.variant)}" data-outfit="${renderNPCEscapeLabel(layers.outfit)}" data-hair="${renderNPCEscapeLabel(layers.hair)}" data-beard="${renderNPCEscapeLabel(layers.beard)}" data-glasses="${layers.glasses ? '1' : '0'}">
    <div class="terrace-kiss-canvas">
      <div class="terrace-kiss-stack">${stackHTML}</div>
      <div class="terrace-kiss-atmosphere" aria-hidden="true"></div>
      <div class="terrace-kiss-bokeh" aria-hidden="true">
        <span></span><span></span><span></span><span></span><span></span><span></span>
      </div>
      ${badgeHTML}
    </div>
  </div>`;
}


