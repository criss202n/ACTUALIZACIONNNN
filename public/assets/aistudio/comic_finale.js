/* ============================================================================
   FEDE: OPERACIÓN GLOW UP — VISOR DE FINAL INTERACTIVO (17 ESCENAS 9:16)
   • Salida limpia (✕, Escape, Android Back) + Auto-play + Precarga (n+2)
   • Selector/Replay directo de viñetas + fallback onerror para capas
   • Duelo interactivo de 3 rondas contra Santi (Vasos, Pulso y Desempate)
   • Reacciones reales al vínculo con Cami y notificaciones WhatsApp post-créditos
   • Conexión directa al resumen Día 1 → Día 30 (#ending-screen)
   ============================================================================ */

const FINALE_COMIC_SCENES = [
  {
    src: '/assets/images/finale_comic/01_espejo.webp',
    layeredPanel: '01_espejo',
    dynamicMirror: true,
    shortTitle: 'El espejo',
    label: '1 / 17 • El espejo',
    speaker: 'Fede',
    cls: '',
    text: 'Día 30. Último ajuste antes de salir de la cueva.'
  },
  {
    src: '/src/assets/images/plate_02_entrada_canon_1798237038962.jpg',
    motion: 'zoom-in',
    shortTitle: 'La entrada',
    label: '2 / 17 • La entrada',
    speaker: 'Gonza y Lucas',
    cls: 'promo',
    text: '«¡NOOO, HERMANO! ¿De verdad viniste?!»'
  },
  {
    src: '/src/assets/images/plate_03_choque_canon_1798237042128.jpg',
    motion: 'pan-left',
    shortTitle: 'Choque con Santi',
    label: '3 / 17 • Choque con Santi',
    speaker: 'Santi @santi.vip',
    cls: 'santi',
    text: '«¿Posta te animaste a aparecer justo hoy?»'
  },
  {
    src: '/src/assets/images/plate_04_cami_canon_1798237041583.jpg',
    motion: 'pan-right',
    shortTitle: 'Cami frena el show',
    label: '4 / 17 • Cami frena el show',
    speaker: 'Cami',
    cls: 'cami',
    text: '«Ya está, Santi… dejá el drama. Vení, Fede.»'
  },
  {
    src: '/src/assets/images/plate_05_marcos_canon_1798237041752.jpg',
    motion: 'zoom-in',
    shortTitle: 'Se arma el reto',
    label: '5 / 17 • El reto',
    speaker: 'Marcos',
    cls: 'promo',
    text: '«Pará, pará… Santi no se va a quedar quieto. ¡Tres rondas acá en el patio, grabando!»'
  },
  {
    src: '/src/assets/images/duel_r1_vasos_1798235153944.jpg',
    duelScene: 'r1',
    motion: 'zoom-in',
    shortTitle: 'R1: Vasos',
    duelRound: 0,
    label: '6 / 17 • Ronda 1: Vasos',
    speaker: 'Santi @santi.vip',
    cls: 'santi',
    text: '«A ver si la metés o sos puro verso. ¡Tirá!»'
  },
  {
    src: '/src/assets/images/duel_r2_pulso_1798235156646.jpg',
    duelScene: 'r2',
    motion: 'zoom-in',
    shortTitle: 'R2: Pulso',
    duelRound: 1,
    label: '7 / 17 • Ronda 2: Pulso',
    speaker: 'Marcos',
    cls: 'promo',
    text: '«Dale, sin excusas… ¡cuando diga tres!»'
  },
  {
    src: '/src/assets/images/duel_r3_brindis_1798306168319.jpg',
    duelScene: 'r3',
    motion: 'pan-left',
    shortTitle: 'R3: Desempate',
    duelRound: 2,
    label: '8 / 17 • Ronda 3: Desempate',
    speaker: 'Marcos',
    cls: 'promo',
    text: '«¡Uff! Sacó las llaves del auto y brindó solo para picarla.»'
  },
  {
    src: '/src/assets/images/duel_p9_patio_clean_1798235170842.jpg',
    duelScene: 'summary',
    motion: 'zoom-in',
    isDuelSummary: true,
    shortTitle: 'Resultado del duelo',
    label: '9 / 17 • Resultado del duelo',
    speaker: 'Santi @santi.vip',
    cls: 'santi',
    text: '«Bueno… el patio decidió. A ver qué sigue.»'
  },
  {
    src: '/src/assets/images/plate_10_patio_cami_1798234097662.jpg',
    motion: 'pan-right',
    shortTitle: 'Patio con Cami',
    label: '10 / 17 • Patio',
    speaker: 'Fede',
    cls: '',
    text: '«Al final preferí venir a reírme un rato con vos.»'
  },
  {
    src: '/src/assets/images/plate_11_terraza_cami_pov_1798234156268.jpg',
    motion: 'zoom-in',
    shortTitle: 'La terraza',
    label: '11 / 17 • La terraza',
    speaker: 'Cami',
    cls: 'cami',
    text: '«No cambiaste de persona… solo dejaste de esconderte.»'
  },
  {
    src: '/src/assets/images/plate_12_silencio_cami_pov_1798234158259.jpg',
    motion: 'zoom-in',
    shortTitle: 'Silencio',
    label: '12 / 17 • Silencio',
    speaker: 'Fede',
    cls: '',
    text: '«Me parece que hoy sí respondí el mensaje más importante de mi vida.»'
  },
  {
    src: '/assets/images/finale_comic/13_un_centimetro.webp',
    layeredPanel: '13_un_centimetro',
    dynamicNearKiss: true,
    shortTitle: 'A un centímetro',
    label: '13 / 17 • A un centímetro',
    speaker: 'Cami',
    cls: 'cami',
    text: '«Fede…»'
  },
  {
    special: 'kiss',
    fallbackSrc: '/assets/images/finale_comic/14_el_beso_clasico.webp',
    shortTitle: 'El beso',
    label: '14 / 17 • El beso',
    speaker: 'Día 30',
    cls: 'cami',
    text: 'Diez años después, era hoy.'
  },
  {
    src: '/src/assets/images/plate_15_chismosos_1798231160654.jpg',
    motion: 'pan-left',
    shortTitle: 'Desde abajo',
    label: '15 / 17 • Desde abajo',
    speaker: 'Gonza, Lucas y Marcos',
    cls: 'promo',
    text: '«¡OOOOOOH! Mandá esto al grupo de la Promo YA.»'
  },
  {
    src: '/assets/images/finale_comic/16_santi_grupo_picado.webp',
    motion: 'zoom-in',
    shortTitle: 'Post-créditos',
    label: '16 / 17 • Post-créditos',
    speaker: 'Santi @santi.vip',
    cls: 'santi',
    text: 'Silenció el grupo de WhatsApp por 1 año.'
  },
  {
    src: '/assets/images/finale_comic_layers/17_selfie/base.webp',
    fallbackSrc: '/src/assets/images/plate_17_selfie_4friends_canon_1798237074317.jpg',
    layeredPanel: '17_selfie',
    dynamicSelfie: true,
    motion: 'selfie',
    shortTitle: 'Selfie Promo 2016',
    label: '17 / 17 • Promo 2016',
    speaker: 'Promo 2016',
    cls: 'promo',
    text: 'La cueva oficialmente derrotada. ✨'
  }
];

let cfIndex = 0;
let cfCleanMode = false;
let cfAutoPlay = false;
let cfAutoTimer = null;
let cfTouchX = null;
let cfKeyBound = false;
let cfMode = 'preview'; // 'preview' | 'campaign'
let cfDrawerOpen = false;
let cfActiveDuelRAF = null;
let cfActiveDuelTimer = null;
let cfPostCreditFired = {};
let cfDuelState = {
  rounds: [null, null, null], // true = win, false = loss
  activeRound: null
};
let cfTerraceChoice = null; // null | 'try_terrace' | 'friends_group' | 'friends_honest' | 'bbq_dodge'
let cfPreloaded = new Set();

const CF_AUTO_DELAY_MS = 4800;

function getSafeComicStats() {
  const s = (typeof gameState !== 'undefined' && gameState?.stats) ? gameState.stats : {};
  const p = (typeof gameState !== 'undefined' && gameState?.physique) ? gameState.physique : {};
  return {
    confianza: Number(s.confianza ?? 28),
    constancia: Number(s.constancia ?? 26),
    social: Number(s.social ?? 30),
    estilo: Number(s.estilo ?? 26),
    strength: Number(p.strength ?? 24),
    endurance: Number(p.endurance ?? 26)
  };
}

function getDuelSummary() {
  const wins = cfDuelState.rounds.filter(r => r === true).length;
  const losses = cfDuelState.rounds.filter(r => r === false).length;
  const playedCount = wins + losses;
  const allPlayed = playedCount === 3;
  let outcome = 'pending';
  if (allPlayed) {
    if (wins === 3) outcome = 'perfect';
    else if (wins >= 2) outcome = 'win';
    else if (wins === 1) outcome = 'close_loss';
    else outcome = 'loss';
  }
  return {
    played: allPlayed,
    playedCount,
    rounds: [...cfDuelState.rounds],
    wins,
    losses,
    outcome,
    perfectWin: allPlayed && wins === 3
  };
}

function ensureComicGameState() {
  if ((typeof gameState === 'undefined' || !gameState) && typeof createDefaultState === 'function') {
    gameState = createDefaultState();
  }
}

function persistDuelStateToGame() {
  if (cfMode !== 'campaign') return;
  if (typeof gameState === 'undefined' || !gameState?.flags) return;
  const summary = getDuelSummary();
  if (summary.playedCount > 0) {
    gameState.flags.santiDuel = summary;
    if (summary.played) {
      gameState.flags.day30DramaSuccess = summary.wins >= 2;
      if (typeof recordDuelResult === 'function') recordDuelResult(summary);
      if (typeof saveGame === 'function') saveGame();
    }
  }
}

function syncDuelStateFromGame(reset = false) {
  if (reset) {
    cfDuelState = { rounds: [null, null, null], activeRound: null };
    return;
  }
  const saved = (typeof gameState !== 'undefined' && gameState?.flags?.santiDuel) ? gameState.flags.santiDuel : null;
  if (cfMode === 'campaign' && saved && Array.isArray(saved.rounds) && saved.rounds.length === 3) {
    cfDuelState.rounds = saved.rounds.map(v => (typeof v === 'boolean' ? v : null));
  } else {
    cfDuelState.rounds = [null, null, null];
  }
  cfDuelState.activeRound = null;
}

function clearComicTimers() {
  if (cfAutoTimer) {
    clearTimeout(cfAutoTimer);
    cfAutoTimer = null;
  }
  if (cfActiveDuelRAF) {
    cancelAnimationFrame(cfActiveDuelRAF);
    cfActiveDuelRAF = null;
  }
  if (cfActiveDuelTimer) {
    clearInterval(cfActiveDuelTimer);
    cfActiveDuelTimer = null;
  }
}

function playComicAudio(kind) {
  if (typeof AudioFX === 'undefined') return;
  try {
    if (kind === 'step' && AudioFX.whoosh) AudioFX.whoosh();
    else if (kind === 'impact' && AudioFX.impact) AudioFX.impact();
    else if (kind === 'success' && AudioFX.success) AudioFX.success();
    else if (kind === 'romantic' && AudioFX.romantic) AudioFX.romantic();
    else if (kind === 'shutter' && AudioFX.shutter) AudioFX.shutter();
    else if (kind === 'whatsapp' && AudioFX.whatsapp) AudioFX.whatsapp();
    else if (kind === 'click' && AudioFX.click) AudioFX.click();
  } catch (_) {}
}

function ensureComicFinaleViewer() {
  let el = document.getElementById('comic-finale-viewer');
  if (el) return el;

  el = document.createElement('div');
  el.id = 'comic-finale-viewer';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Final ilustrado de FEDE: Operación Glow Up');
  el.innerHTML = `
    <div class="cf-shell">
      <div class="cf-progress" id="cf-progress"></div>
      <div class="cf-topbar">
        <span class="cf-counter" id="cf-counter">1 / 17</span>
        <div class="cf-actions">
          <button type="button" class="cf-btn-icon" id="cf-auto-btn" onclick="toggleComicAutoPlay()" title="Reproducción automática">▶ Auto</button>
          <button type="button" class="cf-btn-icon" id="cf-clean-btn" onclick="toggleComicFinaleText()" title="Mostrar u ocultar subtítulos">💬</button>
          <button type="button" class="cf-btn-icon" id="cf-drawer-btn" onclick="toggleComicSceneDrawer()" title="Ir a escena">🗺️</button>
          <button type="button" class="cf-btn-icon cf-close-btn" id="cf-close-btn" onclick="closeComicFinaleViewer()" title="Cerrar visor (Esc)" aria-label="Cerrar visor">✕</button>
        </div>
      </div>
      <div class="cf-stage" id="cf-stage"></div>
      <div class="cf-duel-layer" id="cf-duel-layer" aria-live="polite"></div>
      <div class="cf-gradient"></div>
      <div class="cf-tap prev" onclick="handleComicStageTap(-1)" title="Anterior"></div>
      <div class="cf-tap next" onclick="handleComicStageTap(1)" title="Siguiente"></div>
      <div class="cf-caption-box" id="cf-caption-box">
        <div class="cf-caption-meta">
          <span class="cf-speaker" id="cf-speaker"></span>
          <span class="cf-duel-mini-score" id="cf-duel-mini-score" style="display:none;"></span>
        </div>
        <div class="cf-text" id="cf-text"></div>
      </div>
      <div class="cf-bottom">
        <button type="button" class="cf-nav-btn" id="cf-prev-btn" onclick="stepComicFinale(-1)">← Anterior</button>
        <button type="button" class="cf-nav-btn secondary" id="cf-rematch-btn" onclick="replayComicSantiDuel()" style="display:none;">⚔️ Revancha</button>
        <button type="button" class="cf-nav-btn primary" id="cf-next-btn" onclick="handleComicNextButton()">Siguiente →</button>
      </div>
      <div class="cf-drawer" id="cf-drawer" aria-hidden="true">
        <div class="cf-drawer-head">
          <strong>Escenas del Final (17)</strong>
          <button type="button" class="cf-btn-icon" onclick="toggleComicSceneDrawer(false)" aria-label="Cerrar lista">✕</button>
        </div>
        <div class="cf-drawer-grid" id="cf-drawer-grid"></div>
      </div>
    </div>
  `;
  document.body.appendChild(el);

  const shell = el.querySelector('.cf-shell');
  shell.addEventListener('touchstart', (e) => {
    if (cfActiveDuelRAF || cfActiveDuelTimer || cfDrawerOpen) return;
    if (e.touches && e.touches[0]) cfTouchX = e.touches[0].clientX;
  }, { passive: true });
  shell.addEventListener('touchend', (e) => {
    if (cfTouchX === null || !e.changedTouches || !e.changedTouches[0]) return;
    const dx = e.changedTouches[0].clientX - cfTouchX;
    cfTouchX = null;
    if (Math.abs(dx) > 48) stepComicFinale(dx < 0 ? 1 : -1);
  }, { passive: true });

  if (!cfKeyBound) {
    cfKeyBound = true;
    document.addEventListener('keydown', (e) => {
      const v = document.getElementById('comic-finale-viewer');
      if (!v || !v.classList.contains('active')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (cfDrawerOpen) toggleComicSceneDrawer(false);
        else closeComicFinaleViewer();
        return;
      }
      if (cfDrawerOpen) return;
      // Si el duelo está corriendo, Espacio dispara la acción del minijuego
      if (e.key === ' ' && cfDuelState.activeRound !== null) {
        e.preventDefault();
        triggerComicDuelSpaceAction();
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        stepComicFinale(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepComicFinale(-1);
      }
    });
  }

  return el;
}

function handleComicLayerError(imgEl, isBase) {
  if (!imgEl) return;
  const stack = imgEl.closest('.cf-layer-stack');
  if (!isBase) {
    imgEl.style.display = 'none';
    return;
  }
  const fallback = stack?.dataset?.fallback;
  if (stack && fallback) {
    stack.innerHTML = `<img class="cf-art" src="${fallback}" alt="${imgEl.alt || 'Escena del final'}" />`;
  }
}

function resolvePanelLayerSources(panelId) {
  const basePath = `/assets/images/finale_comic_layers/${panelId}`;
  const app = (typeof gameState !== 'undefined' && gameState?.appearance) ? gameState.appearance : undefined;
  const phys = (typeof gameState !== 'undefined' && gameState?.physique) ? gameState.physique : undefined;

  const mapOutfit = {
    stained_tee: 'stained', clean_tee: 'clean', casual_shirt: 'casual',
    smart_jacket: 'jacket', reunion_outfit: 'gala', gala_suit: 'gala',
    stained: 'stained', clean: 'clean', casual: 'casual', jacket: 'jacket', gala: 'gala'
  };

  let stageKey = 'intermedio';
  let outfitKey = 'casual';
  let hair = 'quiff';
  let beard = 'clean';
  let glasses = false;

  if (typeof resolveTerraceKissLayers === 'function') {
    const resolved = resolveTerraceKissLayers(app, phys, { variant: 'kiss' });
    stageKey = resolved.stageFileKey || 'intermedio';
    outfitKey = resolved.outfitFileKey || mapOutfit[resolved.outfit] || 'casual';
    hair = resolved.hair || 'quiff';
    beard = resolved.beard || 'clean';
    glasses = !!resolved.glasses;
  } else if (app) {
    outfitKey = mapOutfit[app.clothingState] || 'casual';
    hair = app.hairState || 'quiff';
    beard = app.beardState || 'clean';
    glasses = !!app.glasses;
  }

  const validOutfits = new Set(['stained', 'clean', 'casual', 'jacket', 'gala']);
  const validHairs = new Set(['buzz', 'combed', 'curtains', 'fade', 'long', 'side_part', 'slick_back', 'textured_crop', 'quiff']);
  const validBeards = new Set(['scruffy', 'trimmed', 'full', 'goatee', 'mustache']);
  const safeOutfit = validOutfits.has(outfitKey) ? outfitKey : 'casual';
  const isSecretLayered = panelId === 'secret_legend' || panelId === 'secret_solo';

  // Las capas de cara (pelo, barba, lentes) están alineadas al píxel exacto de base.webp
  const layers = [`${basePath}/base.webp`];
  if (!isSecretLayered && safeOutfit !== 'casual') {
    layers.push(`${basePath}/outfit_${safeOutfit}.webp`);
  }
  if (validHairs.has(hair) && !(isSecretLayered && hair === 'buzz')) {
    layers.push(`${basePath}/hair_${hair}.webp`);
  }
  if (validBeards.has(beard)) layers.push(`${basePath}/beard_${beard}.webp`);
  if (glasses) layers.push(`${basePath}/glasses.webp`);
  return { layers, stageKey, outfitKey: safeOutfit, hair, beard, glasses };
}

function renderLayeredComicPanel(panelId, fallbackSrc, label, extraClass = '') {
  const meta = resolvePanelLayerSources(panelId);
  const layers = Array.isArray(meta) ? meta : meta.layers;
  const safeFallback = String(fallbackSrc || '').replace(/"/g, '&quot;');
  const safeLabel = String(label || '').replace(/"/g, '&quot;');
  const clsSuffix = extraClass ? ` ${String(extraClass).trim()}` : '';
  const imgs = layers.map((src, idx) =>
    `<img class="cf-layer-img" src="${src}" alt="${idx === 0 ? safeLabel : ''}" loading="eager" decoding="async" onerror="handleComicLayerError(this, ${idx === 0})" />`
  ).join('');
  return `<div class="cf-layer-stack${clsSuffix}" data-panel="${panelId}" data-stage="${meta.stageKey || 'intermedio'}" data-outfit="${meta.outfitKey || 'casual'}" data-hair="${meta.hair || 'quiff'}" data-beard="${meta.beard || 'clean'}" data-glasses="${meta.glasses ? '1' : '0'}" data-fallback="${safeFallback}">${imgs}</div>`;
}

function getComicPlayerAppearance(exprOverride) {
  const base = (typeof INITIAL_APPEARANCE !== 'undefined' ? INITIAL_APPEARANCE : {});
  const cur = (typeof gameState !== 'undefined' && gameState?.appearance) ? gameState.appearance : {};
  const merged = { ...base, ...cur };
  if (exprOverride) merged.expression = exprOverride;
  return merged;
}

function getComicPlayerPhysique() {
  return (typeof gameState !== 'undefined' && gameState?.physique)
    ? gameState.physique
    : (typeof INITIAL_PHYSIQUE !== 'undefined' ? INITIAL_PHYSIQUE : {});
}

function getComicPlayerStageKey() {
  if (typeof getFedeBodyBuildMeta === 'function') {
    return getFedeBodyBuildMeta(getComicPlayerAppearance(), getComicPlayerPhysique()).stage || 'inicio';
  }
  return 'inicio';
}

function getResolvedComicSelfieAppearance() {
  const app = getComicPlayerAppearance();
  const phys = getComicPlayerPhysique();
  if (typeof resolveTerraceKissLayers === 'function') {
    const resolved = resolveTerraceKissLayers(app, phys, { variant: 'kiss' });
    return {
      outfit: resolved.outfit || resolved.outfitFileKey || app.clothingState,
      hair: resolved.hair || app.hairState,
      beard: resolved.beard || app.beardState,
      glasses: Boolean(resolved.glasses)
    };
  }
  return {
    outfit: app.clothingState || app.outfit,
    hair: app.hairState || app.hair,
    beard: app.beardState || app.beard,
    glasses: Boolean(app.glasses || app.hasGlasses)
  };
}

function renderComicFedeMarkup(pose = 'idle', expression = '') {
  if (typeof renderFedeSVG !== 'function') {
    return '<div class="cf-comp-fallback-label">Fede</div>';
  }
  return renderFedeSVG(getComicPlayerAppearance(expression), pose, getComicPlayerPhysique());
}

function renderComicFedeComposite(scene) {
  const cfg = scene?.compositeShot || {};
  const shotKey = String(cfg.key || 'entrada');
  const bgSrc = resolveComicSceneArt(scene);
  const bgCls = cfg.bgClass ? ` ${cfg.bgClass}` : '';
  const lit = cfg.lit || 'patio';
  const grade = cfg.grade || 'patio';
  const stageKey = getComicPlayerStageKey();
  const safeLabel = String(scene?.label || 'Escena del final').replace(/"/g, '&quot;');
  const safeNpcAlt = String(cfg.npcAlt || 'Personaje de la Promo').replace(/"/g, '&quot;');

  const shadowHTML = cfg.groundShadow ? '<div class="cf-comp-ground-shadow" aria-hidden="true"></div>' : '';
  const npcHTML = cfg.npc
    ? `<div class="cf-comp-actor cf-comp-npc lit-${lit}">${shadowHTML}<img src="${cfg.npc}" alt="${safeNpcAlt}" referrerpolicy="no-referrer" /></div>`
    : '';
  const fedeHTML = `<div class="cf-comp-actor cf-comp-fede lit-${lit} is-stage-${stageKey}" data-fede-shot="${shotKey}">${shadowHTML}${renderComicFedeMarkup(cfg.pose || 'idle', cfg.expression || '')}</div>`;
  const bokehHTML = cfg.bokeh
    ? '<div class="cf-comp-bokeh" aria-hidden="true"><span></span><span></span><span></span><span></span></div>'
    : '';

  return `<div class="cf-comp-scene cf-shot-${shotKey}" data-shot="${shotKey}" data-fede-stage="${stageKey}">
    <img class="cf-comp-bg${bgCls}" src="${bgSrc}" alt="${safeLabel}" referrerpolicy="no-referrer" />
    ${npcHTML}
    ${fedeHTML}
    <div class="cf-comp-grade is-${grade}" aria-hidden="true"></div>
    ${bokehHTML}
  </div>`;
}

function renderComicDuelCastHTML(scene) {
  const summary = getDuelSummary();
  const isSummary = !!scene?.isDuelSummary;
  const roundIdx = typeof scene?.duelRound === 'number' ? scene.duelRound : null;
  const isClose = roundIdx === 1;
  const santiLost = isSummary && summary.played && summary.wins >= 2;
  const marcosHTML = roundIdx === 2
    ? `<div class="cf-duel-actor is-marcos"><img src="/assets/images/sprite_marcos.webp" alt="Marcos filmando el desempate" referrerpolicy="no-referrer" /></div>`
    : '';
  const vsHTML = (!isSummary && roundIdx !== null)
    ? `<div class="cf-duel-vs-badge" aria-hidden="true">VS</div>`
    : '';

  return `<div class="cf-duel-cast${isSummary ? ' is-summary' : ''}" data-round="${roundIdx ?? 'summary'}">
    ${marcosHTML}
    <div class="cf-duel-actor is-fede${isClose ? ' is-close' : ''}">
      ${renderComicFedeMarkup(santiLost ? 'happy' : 'confident', santiLost ? 'happy' : 'confident')}
    </div>
    <div class="cf-duel-actor is-santi${isClose ? ' is-close' : ''}${santiLost ? ' is-dim' : ''}">
      <img src="/assets/images/sprite_santi.webp" alt="Santi enfrentando a Fede" referrerpolicy="no-referrer" />
    </div>
    ${vsHTML}
  </div>`;
}

function resolveComicSceneArt(scene) {
  if (!scene) return '';
  return scene.src || scene.fallbackSrc || '';
}

function flashComicDuelStage(won) {
  const stage = document.getElementById('cf-stage');
  if (!stage) return;
  stage.classList.remove('is-flash-win', 'is-flash-loss');
  void stage.offsetWidth;
  stage.classList.add(won ? 'is-flash-win' : 'is-flash-loss');
  setTimeout(() => stage.classList.remove('is-flash-win', 'is-flash-loss'), 520);
}

function preloadUpcomingComicPanels(fromIdx) {
  const stageKey = getComicPlayerStageKey();
  const rom = getResolvedFinaleRomance();
  const targets = [fromIdx, fromIdx + 1, fromIdx + 2];
  for (const idx of targets) {
    const s = FINALE_COMIC_SCENES[idx];
    if (!s) continue;
    const urls = [];
    if (s.dynamicMirror && typeof FinaleRules !== 'undefined' && FinaleRules.resolveFinaleMirrorMode(stageKey) === 'heavy_plate') {
      urls.push(FinaleRules.FINALE_PLATES.mirrorHeavy);
    } else if (s.dynamicSelfie) {
      const selfiePanelId = (typeof FinaleRules !== 'undefined' && typeof FinaleRules.resolveFinaleSelfiePanelId === 'function')
        ? FinaleRules.resolveFinaleSelfiePanelId(stageKey)
        : ((stageKey === 'intermedio' || stageKey === 'glow_up') ? '17_selfie' : '17_selfie_heavy');
      const resolvedSelfie = resolvePanelLayerSources(selfiePanelId);
      const selfieUrls = Array.isArray(resolvedSelfie) ? resolvedSelfie : (resolvedSelfie?.layers || []);
      urls.push(...selfieUrls);
      if (typeof FinaleRules !== 'undefined') {
        urls.push(FinaleRules.resolveFinaleSelfiePlate(stageKey, getResolvedComicSelfieAppearance()));
      }
    } else if ((s.dynamicNearKiss || s.special === 'kiss') && !rom.eligibleForKiss && typeof FinaleRules !== 'undefined') {
      urls.push(FinaleRules.FINALE_PLATES.noKissTerrace);
    } else {
      if (s.src) urls.push(s.src);
      if (s.fallbackSrc) urls.push(s.fallbackSrc);
      if (s.layeredPanel) {
        const resolvedPanel = resolvePanelLayerSources(s.layeredPanel);
        const panelUrls = Array.isArray(resolvedPanel) ? resolvedPanel : (resolvedPanel?.layers || []);
        urls.push(...panelUrls);
      }
    }
    for (const u of urls) {
      if (!u || cfPreloaded.has(u)) continue;
      cfPreloaded.add(u);
      const img = new Image();
      img.decoding = 'async';
      img.src = u;
    }
  }
}

function getResolvedFinaleRomance() {
  const app = getComicPlayerAppearance();
  const phys = getComicPlayerPhysique();
  const stage = getComicPlayerStageKey();
  const hair = String(app.hairState || '');
  const flags = (typeof gameState !== 'undefined' && gameState?.flags) ? gameState.flags : {};
  const hairGroomed = Boolean(flags.haircutStyle) || (Boolean(hair) && !['hippie_long', 'messy_greasy'].includes(hair));
  const cleanClothes = Boolean(app.clothingState && app.clothingState !== 'stained_tee');

  if (typeof FinaleRules !== 'undefined' && typeof FinaleRules.resolveFinaleRomanceOutcome === 'function') {
    return FinaleRules.resolveFinaleRomanceOutcome({
      mode: cfMode,
      stage,
      cleanClothes,
      hairGroomed,
      evaluateRomance: () => (typeof evaluateDay30CamiRomance === 'function' ? evaluateDay30CamiRomance(gameState) : null)
    });
  }

  const hasBody = stage === 'intermedio' || stage === 'glow_up';
  if (!hasBody) {
    return { variant: 'blocked_body', kissOutcome: 'hug', eligibleForKiss: false, panel13Mode: 'pov_warm', panel14Mode: 'no_kiss_plate' };
  }
  return { variant: 'kiss', kissOutcome: 'kiss', eligibleForKiss: true, panel13Mode: 'layered_near_kiss', panel14Mode: 'kiss_layers' };
}

function getResolvedCampaignKissVariant() {
  return getResolvedFinaleRomance().variant;
}

function persistCampaignKissOutcome() {
  if (cfMode !== 'campaign' || typeof gameState === 'undefined' || !gameState?.flags) return;
  if (cfTerraceChoice === 'friends_group') {
    gameState.flags.day30KissOutcome = 'group_night';
  } else if (cfTerraceChoice === 'friends_honest') {
    gameState.flags.day30KissOutcome = 'friends_honest';
  } else if (cfTerraceChoice === 'bbq_dodge') {
    gameState.flags.day30KissOutcome = 'bbq_dodge';
  } else {
    const rom = getResolvedFinaleRomance();
    gameState.flags.day30KissOutcome = rom.kissOutcome;
  }
  if (typeof saveGame === 'function') saveGame();
}

function resolveDynamicComicSceneCopy(scene, idx) {
  const summary = getDuelSummary();
  const rom = getResolvedFinaleRomance();
  if (typeof FinaleRules !== 'undefined' && typeof FinaleRules.resolveDynamicPanelMeta === 'function') {
    return FinaleRules.resolveDynamicPanelMeta({
      idx,
      baseScene: scene,
      summary,
      rounds: cfDuelState.rounds,
      romanceOutcome: rom
    });
  }
  return { label: scene.label, speaker: scene.speaker, cls: scene.cls || '', text: scene.text };
}

function firePostCreditsWhatsApp(idx) {
  if (cfPostCreditFired[idx]) return;
  cfPostCreditFired[idx] = true;
  if (typeof pushPhoneNotification !== 'function') return;

  const summary = getDuelSummary();
  const rom = getResolvedFinaleRomance();
  const payload = (typeof FinaleRules !== 'undefined' && typeof FinaleRules.resolvePostCreditsWhatsApp === 'function')
    ? FinaleRules.resolvePostCreditsWhatsApp({ idx, summary, romanceOutcome: rom })
    : null;
  if (!payload) return;

  // Persistir también en el chat real si está disponible
  try {
    if (typeof gameState !== 'undefined' && gameState?.whatsappState) {
      if (payload.kind === 'group' && Array.isArray(gameState.whatsappState.groupChat?.messages)) {
        const marker = `postcredit_${idx}`;
        if (!gameState.whatsappState.groupChat.messages.some(m => m.id === marker)) {
          gameState.whatsappState.groupChat.messages.push({
            id: marker,
            sender: idx === 14 ? (summary.wins >= 2 ? 'Marcos' : 'Gonza') : 'Sistema',
            text: payload.body,
            day: gameState.day || 30,
            time: '23:4' + (idx - 10)
          });
        }
      } else if (payload.kind === 'private' && payload.npcId) {
        const chats = gameState.whatsappState.privateChats || (gameState.whatsappState.privateChats = {});
        if (!chats.cami) chats.cami = { messages: [] };
        if (!chats.cami.messages.some(m => m.id === 'postcredit_cami_30')) {
          chats.cami.messages.push({
            id: 'postcredit_cami_30',
            sender: 'Cami',
            me: false,
            text: payload.body.replace(/[«»]/g, ''),
            day: gameState.day || 30,
            time: '23:55'
          });
        }
      }
    }
  } catch (_) {}

  pushPhoneNotification({
    ...payload,
    time: 'ahora',
    countDelta: 1,
    showBanner: true
  });
  playComicAudio('whatsapp');
}

function scheduleComicAutoPlay() {
  if (cfAutoTimer) {
    clearTimeout(cfAutoTimer);
    cfAutoTimer = null;
  }
  const el = document.getElementById('comic-finale-viewer');
  if (!el || !el.classList.contains('active')) return;
  const s = FINALE_COMIC_SCENES[cfIndex];
  const waitingDuel = s && (
    (typeof s.duelRound === 'number' && cfDuelState.rounds[s.duelRound] === null) ||
    (s.isDuelSummary && !getDuelSummary().played) ||
    (cfIndex === 9 && cfTerraceChoice === null)
  );
  if (!cfAutoPlay || waitingDuel || cfDrawerOpen || cfIndex >= FINALE_COMIC_SCENES.length - 1) return;

  cfAutoTimer = setTimeout(() => {
    if (!cfAutoPlay || cfIndex >= FINALE_COMIC_SCENES.length - 1) return;
    stepComicFinale(1, true);
  }, CF_AUTO_DELAY_MS);
}

function toggleComicAutoPlay(forceState) {
  cfAutoPlay = typeof forceState === 'boolean' ? forceState : !cfAutoPlay;
  const el = ensureComicFinaleViewer();
  el.classList.toggle('auto-playing', cfAutoPlay);
  const btn = el.querySelector('#cf-auto-btn');
  if (btn) btn.textContent = cfAutoPlay ? '⏸ Pausa' : '▶ Auto';
  playComicAudio('click');
  if (cfAutoPlay) scheduleComicAutoPlay();
  else if (cfAutoTimer) { clearTimeout(cfAutoTimer); cfAutoTimer = null; }
}

function toggleComicSceneDrawer(forceState) {
  cfDrawerOpen = typeof forceState === 'boolean' ? forceState : !cfDrawerOpen;
  const el = ensureComicFinaleViewer();
  const drawer = el.querySelector('#cf-drawer');
  if (!drawer) return;
  drawer.classList.toggle('open', cfDrawerOpen);
  drawer.setAttribute('aria-hidden', cfDrawerOpen ? 'false' : 'true');
  if (cfDrawerOpen) {
    if (cfAutoTimer) { clearTimeout(cfAutoTimer); cfAutoTimer = null; }
    const grid = el.querySelector('#cf-drawer-grid');
    grid.innerHTML = FINALE_COMIC_SCENES.map((sc, i) => {
      const roundTag = typeof sc.duelRound === 'number'
        ? (cfDuelState.rounds[sc.duelRound] === true ? ' · ✅' : (cfDuelState.rounds[sc.duelRound] === false ? ' · ❌' : ' · ⚔️'))
        : '';
      return `<button type="button" class="cf-drawer-item ${i === cfIndex ? 'is-current' : ''}" onclick="jumpToComicScene(${i})">
        <span class="cf-di-num">${String(i + 1).padStart(2, '0')}</span>
        <span class="cf-di-title">${sc.shortTitle || sc.label}${roundTag}</span>
      </button>`;
    }).join('');
  } else {
    scheduleComicAutoPlay();
  }
}

function jumpToComicScene(idx) {
  cfDrawerOpen = false;
  const el = ensureComicFinaleViewer();
  const drawer = el.querySelector('#cf-drawer');
  if (drawer) {
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  }
  cfIndex = Math.max(0, Math.min(FINALE_COMIC_SCENES.length - 1, idx));
  playComicAudio('step');
  renderComicFinaleSlide();
}

function buildDuelPillsHTML(rounds) {
  const labels = ['R1 Vasos', 'R2 Pulso', 'R3 Desempate'];
  return labels.map((lbl, i) => {
    const r = rounds[i];
    const cls = r === true ? 'is-win' : (r === false ? 'is-loss' : 'is-pending');
    const icon = r === true ? '✅' : (r === false ? '❌' : '⏳');
    return `<div class="cf-round-pill ${cls}"><span>${icon}</span><span>${lbl}</span></div>`;
  }).join('');
}

function renderComicDuelSummaryPoster() {
  const layer = document.getElementById('cf-duel-layer');
  if (!layer) return;
  if (cfActiveDuelRAF) { cancelAnimationFrame(cfActiveDuelRAF); cfActiveDuelRAF = null; }
  if (cfActiveDuelTimer) { clearInterval(cfActiveDuelTimer); cfActiveDuelTimer = null; }
  cfDuelState.activeRound = null;

  const summary = getDuelSummary();
  let stamp = 'DUELO PENDIENTE';
  let stampCls = 'is-pending';
  let subtitle = 'Todavía podés jugar las 3 rondas contra Santi en el patio.';
  if (summary.played) {
    if (summary.outcome === 'perfect') {
      stamp = 'DUELO PERFECTO';
      stampCls = 'is-perfect';
      subtitle = 'La Promo entera filmando. Santi no sabía dónde meterse.';
    } else if (summary.outcome === 'win') {
      stamp = 'VICTORIA EN EL PATIO';
      stampCls = 'is-win';
      subtitle = 'Le ganaste el cruce frente a todos sin perder la calma.';
    } else if (summary.outcome === 'close_loss') {
      stamp = 'DERROTA DIGNA';
      stampCls = 'is-close';
      subtitle = 'Quedó parejo y la Promo te bancó igual.';
    } else {
      stamp = 'SANTI SE AGRANDÓ';
      stampCls = 'is-loss';
      subtitle = 'Festejó solo… aunque el patio ya miraba para otro lado.';
    }
  } else if (summary.playedCount > 0) {
    stamp = 'DUELO EN CURSO';
    stampCls = 'is-close';
    subtitle = `Llevás ${summary.playedCount}/3 rondas jugadas. Completá el duelo cuando quieras.`;
  }

  const firstPendingIdx = summary.rounds.findIndex(r => r === null);
  const primaryAction = firstPendingIdx >= 0
    ? `<button type="button" class="cf-duel-btn primary" onclick="jumpToComicScene(${5 + firstPendingIdx})">🎯 Jugar R${firstPendingIdx + 1}</button>`
    : `<button type="button" class="cf-duel-btn primary" onclick="stepComicFinale(1)">Seguir al patio →</button>`;
  const rematchAction = summary.playedCount > 0
    ? `<button type="button" class="cf-duel-btn ghost" onclick="replayComicSantiDuel()">⚔️ Revancha</button>`
    : '';

  const posterHeader = (typeof FinaleRules !== 'undefined' && typeof FinaleRules.resolvePosterHeader === 'function')
    ? FinaleRules.resolvePosterHeader(summary)
    : (summary.played ? 'PATIO DE LA PROMO • MARCADOR FINAL' : 'PATIO DE LA PROMO • MARCADOR PARCIAL');

  layer.classList.add('active', 'is-poster');
  layer.innerHTML = `
    <div class="cf-duel-poster ${stampCls}">
      <div class="cf-poster-kicker">${posterHeader}</div>
      <div class="cf-poster-stamp">${stamp}</div>
      <div class="cf-poster-scoreboard">
        <div class="cf-poster-side">
          <span class="cf-poster-who">VOS</span>
          <strong class="cf-poster-num">${summary.wins}</strong>
        </div>
        <span class="cf-poster-vs">—</span>
        <div class="cf-poster-side is-santi">
          <span class="cf-poster-who">SANTI</span>
          <strong class="cf-poster-num">${summary.losses}</strong>
        </div>
      </div>
      <div class="cf-round-pills">${buildDuelPillsHTML(summary.rounds)}</div>
      <p class="cf-poster-sub">${subtitle}</p>
      <div class="cf-duel-actions">
        ${primaryAction}
        ${rematchAction}
      </div>
    </div>
  `;
}

function renderComicDuelCard(roundIdx) {
  const layer = document.getElementById('cf-duel-layer');
  if (!layer) return;

  if (cfActiveDuelRAF) { cancelAnimationFrame(cfActiveDuelRAF); cfActiveDuelRAF = null; }
  if (cfActiveDuelTimer) { clearInterval(cfActiveDuelTimer); cfActiveDuelTimer = null; }

  const scene = FINALE_COMIC_SCENES[cfIndex];
  if (!scene || typeof scene.duelRound !== 'number') {
    cfDuelState.activeRound = null;
    layer.innerHTML = '';
    layer.classList.remove('active', 'is-poster');
    return;
  }

  const summary = getDuelSummary();
  const roundNames = ['R1 · VASOS', 'R2 · PULSO', 'R3 · DESEMPATE'];
  const alreadyResult = cfDuelState.rounds[roundIdx];
  if (alreadyResult !== null) {
    cfDuelState.activeRound = null;
    layer.classList.remove('is-poster');
    layer.classList.add('active');
    layer.innerHTML = `
      <div class="cf-duel-card is-result ${alreadyResult ? 'is-win' : 'is-loss'}">
        <div class="cf-duel-head">
          <span class="cf-duel-kicker">${roundNames[roundIdx]}</span>
          <span class="cf-duel-score">Vos ${summary.wins} — Santi ${summary.losses}</span>
        </div>
        <div class="cf-duel-result-title">${alreadyResult ? '✅ Ronda ganada' : '❌ Punto para Santi'}</div>
        <div class="cf-round-pills">${buildDuelPillsHTML(summary.rounds)}</div>
        <div class="cf-duel-actions">
          <button type="button" class="cf-duel-btn primary" onclick="stepComicFinale(1)">Siguiente →</button>
          <button type="button" class="cf-duel-btn ghost" onclick="replayComicSantiDuel()">↺ Reintentar</button>
        </div>
      </div>
    `;
    return;
  }

  cfDuelState.activeRound = roundIdx;
  if (cfAutoTimer) { clearTimeout(cfAutoTimer); cfAutoTimer = null; }
  const stats = getSafeComicStats();
  layer.classList.remove('is-poster');
  layer.classList.add('active');

  const scoreLine = `Ronda ${roundIdx + 1}/3 · Vos ${summary.wins} — Santi ${summary.losses}`;

  if (roundIdx === 0) {
    // Ronda 1: Vasos (sobre ilustración de acción real duel_r1_vasos)
    const bonusWidth = Math.min(18, Math.round((stats.confianza + stats.constancia) / 8));
    const zoneWidth = 22 + bonusWidth; // 22%..40%
    const zoneLeft = Math.round((100 - zoneWidth) / 2);
    layer.innerHTML = `
      <div class="cf-duel-card is-cups is-compact">
        <div class="cf-duel-head">
          <span class="cf-duel-kicker">⚔️ VASOS · RONDA 1</span>
          <span class="cf-duel-score">${scoreLine}</span>
        </div>
        <div class="cf-round-pills">${buildDuelPillsHTML(summary.rounds)}</div>
        <div class="cf-duel-desc-row" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <p class="cf-duel-desc" style="margin:0;">Tocá <strong>¡TIRAR!</strong> o <strong>Espacio</strong> en el centro verde.</p>
          <span id="cf-cup-target" class="cf-cup-status">APUNTANDO</span>
        </div>
        <div class="cf-duel-track" id="cf-cups-track">
          <div class="cf-duel-zone" style="left:${zoneLeft}%; width:${zoneWidth}%;"></div>
          <div class="cf-duel-marker" id="cf-cups-marker">⚪</div>
        </div>
        <div class="cf-duel-actions">
          <button type="button" class="cf-duel-btn primary" id="cf-duel-fire-btn" onclick="resolveCupsRound()">🎯 ¡TIRAR!</button>
          <button type="button" class="cf-duel-btn ghost" onclick="skipComicDuelRound(0)">Saltar</button>
        </div>
      </div>
    `;
    const state = { pos: 8, dir: 1, speed: 1.55, zoneLeft, zoneRight: zoneLeft + zoneWidth, done: false };
    window._cfCupsState = state;
    const marker = document.getElementById('cf-cups-marker');
    const targetCup = document.getElementById('cf-cup-target');
    let lastTs = performance.now();
    const tick = (ts) => {
      if (state.done || cfDuelState.activeRound !== 0) return;
      const dt = Math.min(50, ts - lastTs) / 16.67;
      lastTs = ts;
      state.pos += state.dir * state.speed * dt;
      if (state.pos >= 96) { state.pos = 96; state.dir = -1; }
      if (state.pos <= 4) { state.pos = 4; state.dir = 1; }
      if (marker) marker.style.left = `${state.pos}%`;
      if (targetCup) {
        const inside = state.pos >= state.zoneLeft && state.pos <= state.zoneRight;
        targetCup.classList.toggle('is-lit', inside);
        targetCup.textContent = inside ? '¡AHORA!' : 'APUNTANDO';
      }
      cfActiveDuelRAF = requestAnimationFrame(tick);
    };
    cfActiveDuelRAF = requestAnimationFrame(tick);
  } else if (roundIdx === 1) {
    // Ronda 2: Pulso (tug-of-war de 5s sobre ilustración duel_r2_pulso)
    const strBonus = Math.max(0, (stats.strength + stats.endurance) - 35) * 0.04;
    const state = { gauge: 50, timeLeft: 5.0, done: false, tapGain: 6.2 + strBonus, santiDrain: 2.35 };
    window._cfArmState = state;
    layer.innerHTML = `
      <div class="cf-duel-card is-arm is-compact" id="cf-arm-card">
        <div class="cf-duel-head">
          <span class="cf-duel-kicker">💪 PULSO · RONDA 2</span>
          <span class="cf-duel-score">${scoreLine}</span>
        </div>
        <div class="cf-round-pills">${buildDuelPillsHTML(summary.rounds)}</div>
        <div class="cf-arm-arena" aria-hidden="true">
          <div class="cf-arm-badge is-fede">VOS</div>
          <div class="cf-arm-state-txt" id="cf-arm-state-txt">EMPATE · 50%</div>
          <div class="cf-arm-badge is-santi">SANTI</div>
        </div>
        <p class="cf-duel-desc">¡Tocá rápido o apretá <strong>Espacio</strong>! (<span id="cf-arm-timer" class="cf-num">5.0s</span>)</p>
        <div class="cf-arm-bar">
          <div class="cf-arm-fill" id="cf-arm-fill" style="width:50%;"></div>
          <div class="cf-arm-spark" id="cf-arm-spark" style="left:50%;"></div>
          <div class="cf-arm-mid"></div>
        </div>
        <div class="cf-duel-actions">
          <button type="button" class="cf-duel-btn primary" onclick="tapArmWrestlingRound()">🔥 ¡EMPUJAR! (TAP)</button>
          <button type="button" class="cf-duel-btn ghost" onclick="skipComicDuelRound(1)">Saltar</button>
        </div>
      </div>
    `;
    cfActiveDuelTimer = setInterval(() => {
      if (state.done || cfDuelState.activeRound !== 1) return;
      state.timeLeft = Math.max(0, state.timeLeft - 0.1);
      state.gauge = Math.max(0, state.gauge - state.santiDrain);
      updateArmGaugeUI(state.gauge, state.timeLeft);
      if (state.gauge >= 95) finishComicDuelRound(1, true, '¡Le bajaste el brazo limpio frente a la Promo!');
      else if (state.gauge <= 5) finishComicDuelRound(1, false, 'Santi aprovechó el envión y te la ganó.');
      else if (state.timeLeft <= 0) finishComicDuelRound(1, state.gauge >= 52, state.gauge >= 52 ? '¡Se la aguantaste hasta el final!' : 'Por un pelo se la llevó Santi.');
    }, 100);
  } else if (roundIdx === 2) {
    // Ronda 3: Desempate (elección bajo presión, escalado por Social/Estilo)
    const socialScore = stats.social + stats.estilo;
    const totalTime = 6.5;
    const state = { timeLeft: totalTime, done: false };
    window._cfTieState = state;
    layer.innerHTML = `
      <div class="cf-duel-card is-tie">
        <div class="cf-duel-head">
          <span class="cf-duel-kicker">🎤 RONDA 3 · DESEMPATE</span>
          <span class="cf-duel-score">${scoreLine}</span>
        </div>
        <div class="cf-round-pills">${buildDuelPillsHTML(summary.rounds)}</div>
        <div class="cf-tie-timer-bar" aria-hidden="true">
          <div class="cf-tie-timer-fill" id="cf-tie-timer-fill" style="width:100%;"></div>
        </div>
        <p class="cf-duel-desc">Santi alza el vaso y presume las llaves del auto para achicarte frente a todos (<span id="cf-tie-timer" class="cf-num">6.5s</span>). ¿Cómo respondés?</p>
        <div class="cf-duel-choices">
          <button type="button" class="cf-duel-choice" onclick="resolveTieBreakChoice('calm')">😎 «Tranquilo Santi, yo vine a ver a la Promo, no a medir egos.»</button>
          <button type="button" class="cf-duel-choice" onclick="resolveTieBreakChoice('humor')">😂 «Buen llavero, Santi. ¿Viene con descuento para el estacionamiento?»</button>
          <button type="button" class="cf-duel-choice" onclick="resolveTieBreakChoice('clash')">🔥 «Diez años y todavía necesitás presumir para que te miren.»</button>
        </div>
        <div class="cf-duel-actions">
          <span class="cf-duel-hint">${socialScore >= 52 ? '✨ Buen carisma: ventaja social' : 'Tip: elegí con calma'}</span>
          <button type="button" class="cf-duel-btn ghost" onclick="skipComicDuelRound(2)">Saltar</button>
        </div>
      </div>
    `;
    cfActiveDuelTimer = setInterval(() => {
      if (state.done || cfDuelState.activeRound !== 2) return;
      state.timeLeft = Math.max(0, state.timeLeft - 0.1);
      const t = document.getElementById('cf-tie-timer');
      const bar = document.getElementById('cf-tie-timer-fill');
      if (t) t.textContent = `${state.timeLeft.toFixed(1)}s`;
      if (bar) bar.style.width = `${Math.max(0, Math.round((state.timeLeft / totalTime) * 100))}%`;
      if (state.timeLeft <= 0) finishComicDuelRound(2, false, 'Dudaste un segundo y Santi se quedó con la última palabra.');
    }, 100);
  }
}

function triggerComicDuelSpaceAction() {
  if (cfDuelState.activeRound === 0) resolveCupsRound();
  else if (cfDuelState.activeRound === 1) tapArmWrestlingRound();
}

function resolveCupsRound() {
  const st = window._cfCupsState;
  if (!st || st.done) return;
  const hit = st.pos >= st.zoneLeft && st.pos <= st.zoneRight;
  finishComicDuelRound(0, hit, hit ? '¡PLOP! Justo en el vaso y Santi empapado.' : 'Rebotó en el borde y Santi se salvó raspando.');
}

function updateArmGaugeUI(gauge, timeLeft) {
  const pct = Math.round(gauge);
  const fill = document.getElementById('cf-arm-fill');
  const spark = document.getElementById('cf-arm-spark');
  const timer = document.getElementById('cf-arm-timer');
  const stateTxt = document.getElementById('cf-arm-state-txt');
  if (fill) fill.style.width = `${pct}%`;
  if (spark) spark.style.left = `${pct}%`;
  if (timer && typeof timeLeft === 'number') timer.textContent = `${timeLeft.toFixed(1)}s`;
  if (stateTxt) {
    const label = pct >= 60 ? '¡VENTAJA!' : (pct <= 40 ? 'SANTI EMPUJA' : 'EMPATE');
    stateTxt.textContent = `${label} · ${pct}%`;
    stateTxt.classList.toggle('is-ahead', pct >= 60);
    stateTxt.classList.toggle('is-behind', pct <= 40);
  }
}

function tapArmWrestlingRound() {
  const st = window._cfArmState;
  if (!st || st.done) return;
  st.gauge = Math.min(100, st.gauge + st.tapGain);
  updateArmGaugeUI(st.gauge, st.timeLeft);
  const card = document.getElementById('cf-arm-card');
  if (card) {
    card.classList.remove('is-bump');
    void card.offsetWidth;
    card.classList.add('is-bump');
  }
  playComicAudio('click');
  if (st.gauge >= 95) finishComicDuelRound(1, true, '¡Le bajaste el brazo limpio frente a la Promo!');
}

function resolveTieBreakChoice(choice) {
  const st = window._cfTieState;
  if (!st || st.done) return;
  const stats = getSafeComicStats();
  const socialBoost = stats.social + stats.estilo;
  let win = false;
  let msg = '';
  if (choice === 'calm') {
    win = true;
    msg = 'Altura total. Santi bajó las llaves y nadie le festejó el brindis.';
  } else if (choice === 'humor') {
    win = socialBoost >= 38;
    msg = win ? 'Se rió el patio entero y Santi guardó las llaves al instante.' : 'Santi forzó una risa incómoda y zafó por poco.';
  } else {
    win = stats.confianza >= 36;
    msg = win ? 'Le frenaste el show de frente y se hizo silencio.' : 'Se armó tensión y perdiste el pulso del grupo.';
  }
  finishComicDuelRound(2, win, msg);
}

function renderComicTerraceChoiceCard() {
  const layer = document.getElementById('cf-duel-layer');
  if (!layer) return;
  const stageKey = getComicPlayerStageKey();
  const rom = getResolvedFinaleRomance();
  const isHeavy = stageKey === 'inicio' || stageKey === 'relleno';
  const hint = rom.eligibleForKiss
    ? 'Llegás firme: podés ir a la terraza o quedarte en plan amigos.'
    : (isHeavy
      ? 'Ojo: si vas en tu etapa actual te puede rechazar. Elegí qué cierre querés.'
      : 'No hace falta forzar nada: elegí cómo cerrar la noche.');
  cfDuelState.activeRound = 'terrace_choice';
  layer.innerHTML = `
    <div class="cf-duel-card is-tie">
      <div class="cf-duel-head">
        <span class="cf-duel-kicker">🌙 TU DECISIÓN EN EL PATIO</span>
        <span class="cf-duel-score">${rom.eligibleForKiss ? '✨ LISTO' : '⚖️ RIESGO'}</span>
      </div>
      <p class="cf-duel-desc">Se calma el patio. ${hint}</p>
      <div class="cf-duel-choices">
        <button type="button" class="cf-duel-choice" onclick="resolveComicTerraceChoice('try_terrace')">🔥 Ir a la terraza con Cami ${rom.eligibleForKiss ? '(ir con todo)' : '(arriesgarme)'}</button>
        <button type="button" class="cf-duel-choice" onclick="resolveComicTerraceChoice('friends_group')">🍻 Quedarme con Gonza, Lucas y Marcos (modo amigos)</button>
        <button type="button" class="cf-duel-choice" onclick="resolveComicTerraceChoice('friends_honest')">🤝 Decirle algo honesto a Cami y cerrar sin forzar beso</button>
        <button type="button" class="cf-duel-choice" onclick="resolveComicTerraceChoice('bbq_dodge')">🥩 Tirar un chiste e ir directo por el asado</button>
      </div>
    </div>
  `;
  layer.classList.remove('is-poster');
  layer.classList.add('active');
}

function resolveComicTerraceChoice(choice) {
  cfTerraceChoice = choice;
  cfDuelState.activeRound = null;
  const layer = document.getElementById('cf-duel-layer');
  if (layer) {
    layer.innerHTML = '';
    layer.classList.remove('active', 'is-poster');
  }
  playComicAudio('click');
  if (typeof gameState !== 'undefined' && gameState?.flags) {
    if (choice === 'friends_group') {
      gameState.flags.day30KissOutcome = 'group_night';
      if (gameState.relationships?.gonza) gameState.relationships.gonza.affinity = clampVal((gameState.relationships.gonza.affinity || 0) + 6, -50, 100);
      if (gameState.relationships?.lucas) gameState.relationships.lucas.affinity = clampVal((gameState.relationships.lucas.affinity || 0) + 6, -50, 100);
      if (typeof showInlineToast === 'function') showInlineToast('🍻 Te quedaste brindando con la banda. Cero papelones, puro respeto.');
      cfIndex = 14;
      renderComicFinaleSlide();
      return;
    }
    if (choice === 'friends_honest') {
      gameState.flags.day30KissOutcome = 'friends_honest';
      if (gameState.relationships?.cami) gameState.relationships.cami.trust = clampVal((gameState.relationships.cami.trust || 0) + 6, 0, 100);
      if (typeof showInlineToast === 'function') showInlineToast('🤝 Le hablaste de frente sin forzar nada. Cami te respetó el gesto.');
      cfIndex = 14;
      renderComicFinaleSlide();
      return;
    }
    if (choice === 'bbq_dodge') {
      gameState.flags.day30KissOutcome = 'bbq_dodge';
      if (gameState.relationships?.marcos) gameState.relationships.marcos.affinity = clampVal((gameState.relationships.marcos.affinity || 0) + 5, -50, 100);
      if (typeof showInlineToast === 'function') showInlineToast('🥩 Prioridad clara: vacío del fondo antes que papelones.');
      cfIndex = 14;
      renderComicFinaleSlide();
      return;
    }
  }
  cfIndex = 10;
  renderComicFinaleSlide();
}

function skipComicDuelRound(roundIdx) {
  const stats = getSafeComicStats();
  let win = true;
  if (roundIdx === 0) win = (stats.confianza + stats.constancia) >= 44;
  else if (roundIdx === 1) win = (stats.strength + stats.endurance) >= 46;
  else win = (stats.social + stats.estilo) >= 44;
  finishComicDuelRound(roundIdx, win, win ? 'Resuelto a tu favor según tu preparación.' : 'Santi te ganó esta por tus stats actuales.');
}

function finishComicDuelRound(roundIdx, won, feedbackText) {
  if (cfActiveDuelRAF) { cancelAnimationFrame(cfActiveDuelRAF); cfActiveDuelRAF = null; }
  if (cfActiveDuelTimer) { clearInterval(cfActiveDuelTimer); cfActiveDuelTimer = null; }
  if (window._cfCupsState) window._cfCupsState.done = true;
  if (window._cfArmState) window._cfArmState.done = true;
  if (window._cfTieState) window._cfTieState.done = true;

  cfDuelState.rounds[roundIdx] = !!won;
  cfDuelState.activeRound = null;
  persistDuelStateToGame();
  playComicAudio(won ? 'success' : 'impact');
  flashComicDuelStage(!!won);

  const layer = document.getElementById('cf-duel-layer');
  const summary = getDuelSummary();
  if (layer) {
    layer.classList.remove('is-poster');
    layer.classList.add('active');
    layer.innerHTML = `
      <div class="cf-duel-card is-result ${won ? 'is-win' : 'is-loss'}">
        <div class="cf-duel-result-title">${won ? '✅ ¡RONDA GANADA!' : '❌ RONDA PARA SANTI'}</div>
        <div class="cf-duel-desc">${feedbackText}</div>
        <div class="cf-round-pills">${buildDuelPillsHTML(summary.rounds)}</div>
        <div class="cf-duel-score-pill">Marcador: Vos ${summary.wins} — Santi ${summary.losses}</div>
        <button type="button" class="cf-duel-btn primary" onclick="dismissComicDuelResult()">Continuar →</button>
      </div>
    `;
  }
  updateComicCaptionOnly();
}

function dismissComicDuelResult() {
  const layer = document.getElementById('cf-duel-layer');
  if (layer) {
    layer.innerHTML = '';
    layer.classList.remove('active');
  }
  playComicAudio('click');
  scheduleComicAutoPlay();
}

function replayComicSantiDuel() {
  cfDuelState = { rounds: [null, null, null], activeRound: null };
  cfPostCreditFired = {};
  if (typeof gameState !== 'undefined' && gameState?.flags) {
    gameState.flags.santiDuel = null;
  }
  cfIndex = 5;
  playComicAudio('impact');
  renderComicFinaleSlide();
}

function updateComicCaptionOnly() {
  const el = ensureComicFinaleViewer();
  const s = FINALE_COMIC_SCENES[cfIndex];
  if (!s) return;
  const resolved = resolveDynamicComicSceneCopy(s, cfIndex);
  if (resolved.label) {
    el.querySelector('#cf-counter').textContent = resolved.label;
  }
  const sp = el.querySelector('#cf-speaker');
  sp.textContent = resolved.speaker;
  sp.className = `cf-speaker ${resolved.cls || ''}`;
  el.querySelector('#cf-text').textContent = resolved.text;

  const mini = el.querySelector('#cf-duel-mini-score');
  const summary = getDuelSummary();
  if (mini) {
    if (summary.playedCount > 0 && cfIndex >= 5 && cfIndex <= 8) {
      mini.style.display = 'inline-flex';
      mini.textContent = `⚔️ ${summary.wins}–${summary.losses}`;
    } else {
      mini.style.display = 'none';
    }
  }
}

function renderComicFinaleSlide() {
  const el = ensureComicFinaleViewer();
  const s = FINALE_COMIC_SCENES[cfIndex];
  if (!s) return;

  el.querySelector('#cf-progress').innerHTML = FINALE_COMIC_SCENES.map((_, i) =>
    `<div class="cf-seg ${i < cfIndex ? 'done' : (i === cfIndex ? 'active' : '')}"><div class="cf-seg-fill"></div></div>`
  ).join('');

  const stageKey = getComicPlayerStageKey();
  const rom = getResolvedFinaleRomance();
  if (cfIndex === 13 && cfMode === 'campaign') {
    persistCampaignKissOutcome();
  }

  const resolvedMeta = resolveDynamicComicSceneCopy(s, cfIndex);
  el.querySelector('#cf-counter').textContent = resolvedMeta.label || s.label;

  const stage = el.querySelector('#cf-stage');
  stage.classList.toggle('is-duel-patio', !!s.duelScene);
  stage.classList.remove('is-flash-win', 'is-flash-loss');
  const motionCls = s.motion ? ` is-motion-${s.motion}` : '';

  if (s.dynamicMirror && typeof FinaleRules !== 'undefined' && FinaleRules.resolveFinaleMirrorMode(stageKey) === 'heavy_plate') {
    stage.innerHTML = `<img class="cf-art is-motion-zoom-in" src="${FinaleRules.FINALE_PLATES.mirrorHeavy}" alt="${resolvedMeta.label || s.label}" />`;
  } else if (s.dynamicNearKiss && !rom.eligibleForKiss && typeof FinaleRules !== 'undefined') {
    stage.innerHTML = `<img class="cf-art is-motion-zoom-in" src="${FinaleRules.FINALE_PLATES.noKissTerrace}" alt="${resolvedMeta.label || s.label}" />`;
  } else if (s.special === 'kiss') {
    if (rom.eligibleForKiss && typeof renderDay30TerraceKissScene === 'function') {
      const app = getComicPlayerAppearance();
      const phys = getComicPlayerPhysique();
      stage.innerHTML = `<div class="cf-kiss-wrap">${renderDay30TerraceKissScene(app, phys, '', { variant: 'kiss' })}</div>`;
    } else if (typeof FinaleRules !== 'undefined') {
      stage.innerHTML = `<img class="cf-art is-motion-zoom-in" src="${FinaleRules.FINALE_PLATES.noKissTerrace}" alt="${resolvedMeta.label || s.label}" />`;
    } else {
      stage.innerHTML = `<img class="cf-art" src="${s.fallbackSrc || ''}" alt="${resolvedMeta.label || s.label}" />`;
    }
  } else if (s.dynamicSelfie) {
    const selfiePanelId = (typeof FinaleRules !== 'undefined' && typeof FinaleRules.resolveFinaleSelfiePanelId === 'function')
      ? FinaleRules.resolveFinaleSelfiePanelId(stageKey)
      : ((stageKey === 'intermedio' || stageKey === 'glow_up') ? '17_selfie' : '17_selfie_heavy');
    const selfieFallback = (typeof FinaleRules !== 'undefined')
      ? (FinaleRules.resolveFinaleSelfiePlate(stageKey, getResolvedComicSelfieAppearance()) || s.fallbackSrc || s.src)
      : (s.fallbackSrc || s.src);
    stage.innerHTML = `${renderLayeredComicPanel(selfiePanelId, selfieFallback, resolvedMeta.label || s.label, 'is-motion-selfie')}<div class="cf-selfie-flash-overlay" aria-hidden="true"></div>`;
  } else if (s.layeredPanel) {
    stage.innerHTML = renderLayeredComicPanel(s.layeredPanel, s.src || s.fallbackSrc, resolvedMeta.label || s.label);
  } else if (s.compositeShot) {
    stage.innerHTML = renderComicFedeComposite(s);
  } else {
    const src = resolveComicSceneArt(s);
    const safeFallback = String(s.fallbackSrc || s.src || '').replace(/"/g, '&quot;');
    stage.innerHTML = `<img class="cf-art${motionCls}" src="${src}" alt="${resolvedMeta.label || s.label}" onerror="if(this.dataset.fb && this.src !== location.origin + this.dataset.fb) this.src = this.dataset.fb;" data-fb="${safeFallback}" />`;
  }

  updateComicCaptionOnly();

  el.querySelector('#cf-prev-btn').disabled = cfIndex === 0;
  const rematchBtn = el.querySelector('#cf-rematch-btn');
  const nextBtn = el.querySelector('#cf-next-btn');
  const summary = getDuelSummary();
  if (cfIndex === FINALE_COMIC_SCENES.length - 1) {
    nextBtn.textContent = 'Ver mi resumen ★';
    if (rematchBtn) rematchBtn.style.display = (summary.played && summary.wins < 3) ? 'inline-flex' : 'none';
  } else {
    nextBtn.textContent = 'Siguiente →';
    if (rematchBtn) rematchBtn.style.display = 'none';
  }

  // Sonidos sutiles por tramo
  if (cfIndex === 2) playComicAudio('impact');
  else if (cfIndex === 10 || cfIndex === 13) playComicAudio('romantic');
  else if (cfIndex === 16) playComicAudio('shutter');

  // Duelo interactivo en viñetas 6, 7, 8 (índices 5, 6, 7), póster en viñeta 9 (índice 8) y elección de cierre en viñeta 10 (índice 9)
  if (typeof s.duelRound === 'number') {
    renderComicDuelCard(s.duelRound);
  } else if (s.isDuelSummary) {
    renderComicDuelSummaryPoster();
  } else if (cfIndex === 9 && cfTerraceChoice === null) {
    renderComicTerraceChoiceCard();
  } else {
    const layer = document.getElementById('cf-duel-layer');
    if (layer) { layer.innerHTML = ''; layer.classList.remove('active', 'is-poster'); }
    cfDuelState.activeRound = null;
  }

  // Notificaciones reales de WhatsApp en post-créditos (15, 16, 17)
  if (cfIndex >= 14 && cfIndex <= 16) {
    firePostCreditsWhatsApp(cfIndex);
  } else if (typeof dismissPhoneNotifBanner === 'function') {
    dismissPhoneNotifBanner();
  }

  preloadUpcomingComicPanels(cfIndex);
  scheduleComicAutoPlay();
}

function handleComicStageTap(delta) {
  if (cfDuelState.activeRound !== null || cfDrawerOpen) return;
  stepComicFinale(delta);
}

function handleComicNextButton() {
  if (cfDuelState.activeRound !== null) return;
  if (cfIndex === FINALE_COMIC_SCENES.length - 1) {
    finishComicFinaleToResolution();
    return;
  }
  stepComicFinale(1);
}

function finishComicFinaleToResolution() {
  ensureComicGameState();
  persistDuelStateToGame();
  persistCampaignKissOutcome();
  closeComicFinaleViewer();
  const titleEl = document.getElementById('title-screen');
  if (titleEl) titleEl.classList.remove('active');
  if (typeof showFinalResolution === 'function') {
    showFinalResolution();
  }
}

function openComicFinaleViewer(startIndex = 0, opts = {}) {
  ensureComicGameState();
  cfMode = opts.mode || (typeof gameState !== 'undefined' && gameState?.phase === 'DAY30_STORY' ? 'campaign' : 'preview');
  cfIndex = Math.max(0, Math.min(FINALE_COMIC_SCENES.length - 1, Number(startIndex) || 0));
  cfDrawerOpen = false;
  cfPostCreditFired = {};
  cfTerraceChoice = null;
  syncDuelStateFromGame(!!opts.resetDuel);
  const el = ensureComicFinaleViewer();
  el.classList.toggle('clean-mode', cfCleanMode);
  el.classList.toggle('auto-playing', cfAutoPlay);
  el.classList.add('active');
  const drawer = el.querySelector('#cf-drawer');
  if (drawer) drawer.classList.remove('open');
  renderComicFinaleSlide();
}

function closeComicFinaleViewer() {
  clearComicTimers();
  cfAutoPlay = false;
  cfDrawerOpen = false;
  cfDuelState.activeRound = null;
  const el = document.getElementById('comic-finale-viewer');
  if (el) {
    el.classList.remove('active', 'auto-playing');
    const drawer = el.querySelector('#cf-drawer');
    if (drawer) drawer.classList.remove('open');
    const layer = el.querySelector('#cf-duel-layer');
    if (layer) { layer.innerHTML = ''; layer.classList.remove('active'); }
    const autoBtn = el.querySelector('#cf-auto-btn');
    if (autoBtn) autoBtn.textContent = '▶ Auto';
  }
  if (typeof dismissPhoneNotifBanner === 'function') dismissPhoneNotifBanner();
}

function stepComicFinale(delta, isAuto = false) {
  if (delta > 0 && cfIndex === FINALE_COMIC_SCENES.length - 1) {
    finishComicFinaleToResolution();
    return;
  }
  const next = cfIndex + delta;
  if (next < 0 || next >= FINALE_COMIC_SCENES.length) return;
  cfIndex = next;
  if (!isAuto) playComicAudio('step');
  renderComicFinaleSlide();
}

function toggleComicFinaleText() {
  cfCleanMode = !cfCleanMode;
  const el = document.getElementById('comic-finale-viewer');
  if (el) el.classList.toggle('clean-mode', cfCleanMode);
  playComicAudio('click');
}

/* ============================================================================
   ESCENA SECRETA EXCLUSIVA — 95–100% LEYENDA DE LA PROMO 2016
   3 escenas distintas: brindis en 1.ª persona con la banda, Cami + Fede (capas)
   y Fede solo frente al amanecer del Obelisco (capas reales).
   ============================================================================ */
const SECRET_100_ART = '/assets/images/finale_comic_layers/secret_amigos.webp';
const SECRET_100_BEATS = [
  {
    src: '/assets/images/finale_comic_layers/secret_amigos.webp',
    motion: 'is-motion-pan-left',
    badge: '👑 ESCENA SECRETA • 1 / 3',
    speaker: 'GONZA, LUCAS Y MARCOS',
    speakerColor: '#fde047',
    text: '«Diez años viendo gente prometer y desaparecer. Vos callaste bocas con hechos. ¡Salud, hermano!»'
  },
  {
    layeredPanel: 'secret_legend',
    src: '/assets/images/finale_comic_layers/secret_legend/base.webp',
    motion: 'is-motion-zoom-in',
    badge: '👑 ESCENA SECRETA • 2 / 3',
    speaker: 'CAMI',
    speakerColor: '#f9a8d4',
    text: '«No cambiaste para gustarme ni para ganarle a Santi. Cambiaste por vos… y por eso hoy todos te miran distinto.»'
  },
  {
    layeredPanel: 'secret_solo',
    src: '/assets/images/finale_comic_layers/secret_solo/base.webp',
    motion: 'is-motion-zoom-in',
    badge: '👑 LEYENDA DE LA PROMO • 3 / 3',
    speaker: 'FEDE • LEYENDA',
    speakerColor: '#6ee7b7',
    text: '«Hace treinta días ni me animaba a mirar el espejo. Hoy amanece sobre la ciudad y no le debo explicaciones a nadie.»'
  }
];
let secret100BeatIdx = 0;

function buildSecret100BeatArtworkHTML(beat) {
  const b = beat || SECRET_100_BEATS[0];
  const motion = b.motion || 'is-motion-zoom-in';
  if (b.layeredPanel && typeof renderLayeredComicPanel === 'function') {
    return renderLayeredComicPanel(b.layeredPanel, b.src, b.badge || 'Escena secreta Leyenda', motion);
  }
  return `<img class="cf-art ${motion}" src="${b.src}" alt="${b.badge || 'Escena secreta Leyenda'}" />`;
}

function ensureSecret100Overlay() {
  let el = document.getElementById('secret-100-viewer');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'secret-100-viewer';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Escena secreta Leyenda de la Promo 2016');
  el.innerHTML = `
    <div class="cf-shell">
      <div class="cf-progress" id="s100-progress"></div>
      <div class="cf-topbar">
        <div class="cf-counter s100-badge" id="s100-badge"></div>
        <div class="cf-actions">
          <button type="button" class="cf-btn-icon cf-close-btn" onclick="closeSecret100LegendScene()" aria-label="Cerrar escena secreta">✕</button>
        </div>
      </div>
      <div class="cf-stage">
        <div id="s100-art-slot" style="position:absolute;inset:0;"></div>
        <div class="cf-gradient"></div>
        <div class="cf-tap prev" onclick="stepSecret100LegendScene(-1)" aria-hidden="true"></div>
        <div class="cf-tap next" onclick="stepSecret100LegendScene(1)" aria-hidden="true"></div>
        <div class="cf-caption-box">
          <div class="cf-caption-meta">
            <div class="cf-speaker" id="s100-speaker"></div>
          </div>
          <p class="cf-text" id="s100-text"></p>
        </div>
        <div class="cf-bottom">
          <button type="button" class="cf-nav-btn" id="s100-prev" onclick="stepSecret100LegendScene(-1)">← Anterior</button>
          <button type="button" class="cf-nav-btn primary" id="s100-next" onclick="stepSecret100LegendScene(1)">Siguiente →</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(el);
  return el;
}

function renderSecret100Beat() {
  const el = ensureSecret100Overlay();
  const beat = SECRET_100_BEATS[secret100BeatIdx];
  const slot = el.querySelector('#s100-art-slot');
  if (slot) slot.innerHTML = buildSecret100BeatArtworkHTML(beat);
  el.querySelector('#s100-progress').innerHTML = SECRET_100_BEATS.map((_, i) =>
    `<div class="cf-seg ${i < secret100BeatIdx ? 'done' : (i === secret100BeatIdx ? 'active' : '')}"><div class="cf-seg-fill"></div></div>`
  ).join('');
  el.querySelector('#s100-badge').textContent = beat.badge;
  const sp = el.querySelector('#s100-speaker');
  sp.textContent = beat.speaker;
  sp.style.background = beat.speakerColor;
  sp.style.color = '#0f172a';
  el.querySelector('#s100-text').textContent = beat.text;
  el.querySelector('#s100-prev').disabled = secret100BeatIdx === 0;
  el.querySelector('#s100-next').textContent = secret100BeatIdx === SECRET_100_BEATS.length - 1 ? '👑 Cerrar leyenda' : 'Siguiente →';
}

function openSecret100LegendScene(forcePreview = false) {
  let unlocked = false;
  try { unlocked = localStorage.getItem('fede_secret_100_unlocked') === '1'; } catch (_) {}
  const canOpen = !!forcePreview || unlocked || (typeof gameState !== 'undefined' && (gameState?.glowUp >= 95 || gameState?.flags?.secret100Unlocked));
  if (!canOpen) {
    if (typeof showInlineToast === 'function') showInlineToast('🔒 Alcanzá 95%–100% de Glow Up para desbloquear esta escena secreta.');
    return false;
  }
  if (typeof dismissPhoneNotifBanner === 'function') dismissPhoneNotifBanner();
  secret100BeatIdx = 0;
  const el = ensureSecret100Overlay();
  el.classList.add('active');
  renderSecret100Beat();
  if (typeof AudioFX !== 'undefined' && typeof AudioFX.playEvolution === 'function') {
    AudioFX.playEvolution('glow_up');
  }
  return true;
}

function stepSecret100LegendScene(delta) {
  if (delta > 0 && secret100BeatIdx >= SECRET_100_BEATS.length - 1) {
    closeSecret100LegendScene();
    return;
  }
  secret100BeatIdx = Math.max(0, Math.min(SECRET_100_BEATS.length - 1, secret100BeatIdx + delta));
  playComicAudio('step');
  renderSecret100Beat();
}

function closeSecret100LegendScene() {
  const el = document.getElementById('secret-100-viewer');
  if (el) el.classList.remove('active');
}
