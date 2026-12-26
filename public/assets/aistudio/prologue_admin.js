/* ============================================================================
   PRÓLOGO EN CÓMIC ILUSTRADO (6 ESCENAS 9:16) + MANUAL + PANEL ADMIN SECRETO
   ============================================================================ */

const PROLOGUE_COMIC_SCENES = [
  {
    src: '/src/assets/images/prologue_historia_promo2016_v2_1798301856431.jpg',
    motion: 'zoom-in',
    label: '1 / 7 • Promo 2016',
    speaker: 'Diez años atrás',
    cls: 'promo',
    pill: 'PROMO 2016',
    text: '«Hubo una época en la que salíamos todos los findes, entrenábamos juntos y nadie se perdía una juntada.»'
  },
  {
    src: '/src/assets/images/prologue_cueva_inicio_1798246819660.jpg',
    motion: 'pan-left',
    label: '2 / 7 • Modo Cueva',
    speaker: 'Fede · Hoy',
    cls: '',
    pill: '10 AÑOS DESPUÉS',
    text: '«Ahora la única salida es de la silla a la cocina… juntando latas vacías, pizza fría y migas en la remera.»'
  },
  {
    src: '/src/assets/images/prologue_historia_rutina_1798247156409.jpg',
    motion: 'pan-right',
    label: '3 / 7 • Piloto automático',
    speaker: 'Fede',
    cls: '',
    pill: 'CORTINAS CERRADAS',
    text: '«Tres de la tarde, persianas bajas y el dedo en automático bajando reels para no pensar en nada.»'
  },
  {
    src: '/assets/aistudio/image_b1d33568.png',
    motion: 'zoom-in',
    label: '4 / 7 • «El lunes arranco»',
    speaker: 'Fede',
    cls: '',
    pill: 'DESDE 2019',
    text: '«Cada vez que paso frente al espejo miro para otro lado. Las zapatillas y esa mancuerna ya tienen telarañas.»'
  },
  {
    src: '/src/assets/images/prologue_historia_madrugada_1798247157265.jpg',
    motion: 'pan-left',
    label: '5 / 7 • 02:14 AM',
    speaker: 'Madrugada',
    cls: '',
    pill: 'SILENCIO TOTAL',
    text: '«Otra noche idéntica a todas las demás. La cueva en silencio absoluto… hasta que algo rompe la paz.»'
  },
  {
    src: '/src/assets/images/prologue_celular_vibra_1798246821556.jpg',
    motion: 'phone-buzz',
    label: '6 / 7 • ¡Bzzzt!',
    speaker: 'El escritorio',
    cls: '',
    pill: '📲 VIBRANDO',
    buzzRings: true,
    sfx: 'whatsapp',
    text: '«¡BZZZT! El celular empieza a vibrar sin parar sobre la mesa, tiñendo de verde toda la oscuridad.»'
  },
  {
    src: '/src/assets/images/prologue_agarrando_telefono_1798246821942.jpg',
    motion: 'phone-grab',
    label: '7 / 7 • El Mensaje',
    speaker: 'Fede',
    cls: '',
    pill: '30 DÍAS',
    isFinal: true,
    waPopup: true,
    sfx: 'whatsapp',
    cta: 'Abrir WhatsApp 💬',
    text: '«¿Qué pasó ahora?… Pará… ¿el grupo de la Promo 2016 acaba de explotar después de diez años?!»'
  }
];

let prologueSlideIndex = 0;
let prologueOnComplete = null;
let prologueAutoPlay = false;
let prologueAutoTimer = null;
let prologueCleanMode = false;
let prologueTouchX = null;
let prologueKeyBound = false;
let prologuePreloaded = new Set();
let activeManualTab = 'time';

const PROLOGUE_AUTO_DELAY_MS = 5200;

function escPrologue(str) {
  return String(str ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function clearPrologueTimers() {
  if (prologueAutoTimer) {
    clearTimeout(prologueAutoTimer);
    prologueAutoTimer = null;
  }
}

function playPrologueSfx(kind) {
  if (typeof AudioFX === 'undefined') return;
  try {
    if (kind === 'whoosh' && AudioFX.whoosh) AudioFX.whoosh();
    else if (kind === 'whatsapp' && AudioFX.whatsapp) AudioFX.whatsapp();
    else if (kind === 'click' && AudioFX.click) AudioFX.click();
  } catch (_) {}
}

function preloadProloguePlates(fromIdx) {
  for (const offset of [0, 1, 2]) {
    const sc = PROLOGUE_COMIC_SCENES[fromIdx + offset];
    if (!sc || !sc.src || prologuePreloaded.has(sc.src)) continue;
    prologuePreloaded.add(sc.src);
    const img = new Image();
    img.decoding = 'async';
    img.src = sc.src;
  }
}

function bindPrologueInteractions(modal) {
  if (!modal) return;
  const shell = modal.querySelector('.pro-comic-shell');
  if (shell && !shell.dataset.touchBound) {
    shell.dataset.touchBound = '1';
    shell.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches[0]) prologueTouchX = e.touches[0].clientX;
    }, { passive: true });
    shell.addEventListener('touchend', (e) => {
      if (prologueTouchX === null || !e.changedTouches || !e.changedTouches[0]) return;
      const dx = e.changedTouches[0].clientX - prologueTouchX;
      prologueTouchX = null;
      if (Math.abs(dx) > 48) stepPrologueCinematic(dx < 0 ? 1 : -1);
    }, { passive: true });
  }
  if (!prologueKeyBound) {
    prologueKeyBound = true;
    document.addEventListener('keydown', (e) => {
      const m = document.getElementById('prologue-cinematic');
      if (!m || !m.classList.contains('active')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        skipPrologueCinematic();
      } else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        stepPrologueCinematic(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepPrologueCinematic(-1);
      }
    });
  }
}

function schedulePrologueAutoPlay() {
  clearPrologueTimers();
  const modal = document.getElementById('prologue-cinematic');
  if (!modal || !modal.classList.contains('active')) return;
  if (!prologueAutoPlay || prologueSlideIndex >= PROLOGUE_COMIC_SCENES.length - 1) return;
  prologueAutoTimer = setTimeout(() => {
    if (!prologueAutoPlay || prologueSlideIndex >= PROLOGUE_COMIC_SCENES.length - 1) return;
    stepPrologueCinematic(1, true);
  }, PROLOGUE_AUTO_DELAY_MS);
}

function togglePrologueAutoPlay(forceState) {
  prologueAutoPlay = typeof forceState === 'boolean' ? forceState : !prologueAutoPlay;
  const modal = document.getElementById('prologue-cinematic');
  if (modal) {
    modal.classList.toggle('auto-playing', prologueAutoPlay);
    const btn = modal.querySelector('#pro-auto-btn');
    if (btn) btn.textContent = prologueAutoPlay ? '⏸ Pausa' : '▶ Auto';
  }
  playPrologueSfx('click');
  if (prologueAutoPlay) schedulePrologueAutoPlay();
  else clearPrologueTimers();
}

function togglePrologueCleanMode() {
  prologueCleanMode = !prologueCleanMode;
  const modal = document.getElementById('prologue-cinematic');
  if (modal) modal.classList.toggle('clean-mode', prologueCleanMode);
  playPrologueSfx('click');
}

function handlePrologueStageTap(delta) {
  if (delta < 0 && prologueSlideIndex === 0) return;
  stepPrologueCinematic(delta);
}

function renderPrologueSlide() {
  const modal = document.getElementById('prologue-cinematic');
  if (!modal) return;
  const idx = Math.max(0, Math.min(PROLOGUE_COMIC_SCENES.length - 1, prologueSlideIndex));
  prologueSlideIndex = idx;
  const sc = PROLOGUE_COMIC_SCENES[idx];

  const progress = document.getElementById('pro-progress');
  const counter = document.getElementById('pro-counter');
  const stage = document.getElementById('prologue-stage');
  const speaker = document.getElementById('pro-speaker');
  const pill = document.getElementById('pro-chapter-pill');
  const text = document.getElementById('pro-text');
  const prevBtn = document.getElementById('prologue-prev-btn');
  const nextBtn = document.getElementById('prologue-next-btn');

  if (progress) {
    progress.innerHTML = PROLOGUE_COMIC_SCENES.map((_, i) =>
      `<div class="cf-seg ${i < idx ? 'done' : (i === idx ? 'active' : '')}"><div class="cf-seg-fill"></div></div>`
    ).join('');
  }
  if (counter) counter.textContent = sc.label;

  if (stage) {
    const motionCls = sc.motion ? ` is-motion-${sc.motion}` : '';
    const extraOverlays = [
      sc.buzzRings ? '<div class="pro-buzz-rings" aria-hidden="true"><span></span><span></span></div>' : '',
      sc.waPopup ? `
        <div class="pro-screen-glare" aria-hidden="true"></div>
        <div class="pro-stage-badge">
          <button type="button" class="pro-wa-lockscreen" onclick="finishPrologueCinematic()">
            <div class="pro-wa-lock-icon" aria-hidden="true">💬</div>
            <div class="pro-wa-lock-copy">
              <div class="pro-wa-lock-head">
                <strong>PROMO 2016 🔥🍻</strong>
                <span>30 DÍAS</span>
              </div>
              <p>Gonza: ¡Confirmado el asado y reencuentro!</p>
              <small>Cami: ¿Alguien sabe si va Fede?</small>
            </div>
          </button>
        </div>` : ''
    ].join('');

    stage.innerHTML = `<img class="cf-art${motionCls}" src="${sc.src}" alt="${escPrologue(sc.label)}" referrerpolicy="no-referrer" />${extraOverlays}`;
  }

  if (speaker) {
    speaker.textContent = sc.speaker;
    speaker.className = `cf-speaker ${sc.cls || ''}`;
  }
  if (pill) {
    if (sc.pill) {
      pill.textContent = sc.pill;
      pill.style.display = 'inline-flex';
    } else {
      pill.style.display = 'none';
    }
  }
  if (text) text.textContent = sc.text;

  if (prevBtn) prevBtn.disabled = idx === 0;
  if (nextBtn) nextBtn.textContent = sc.cta || 'Siguiente →';

  if (sc.sfx) playPrologueSfx(sc.sfx);
  preloadProloguePlates(idx);
  schedulePrologueAutoPlay();
}

function playPrologueCinematic(onComplete) {
  clearPrologueTimers();
  const modal = document.getElementById('prologue-cinematic');
  if (!modal) {
    if (typeof onComplete === 'function') onComplete();
    return;
  }
  bindPrologueInteractions(modal);
  prologueOnComplete = typeof onComplete === 'function' ? onComplete : null;
  prologueSlideIndex = 0;
  prologueAutoPlay = false;
  prologueCleanMode = false;
  modal.classList.remove('auto-playing', 'clean-mode');
  const autoBtn = modal.querySelector('#pro-auto-btn');
  if (autoBtn) autoBtn.textContent = '▶ Auto';
  modal.classList.add('active');
  renderPrologueSlide();
}

function finishPrologueCinematic() {
  clearPrologueTimers();
  prologueAutoPlay = false;
  const modal = document.getElementById('prologue-cinematic');
  if (modal) {
    modal.classList.remove('active', 'auto-playing', 'clean-mode');
    const autoBtn = modal.querySelector('#pro-auto-btn');
    if (autoBtn) autoBtn.textContent = '▶ Auto';
  }
  if (typeof gameState !== 'undefined' && gameState) {
    if (!gameState.seenCinematics) gameState.seenCinematics = {};
    gameState.seenCinematics.prologue = true;
    if (typeof saveGame === 'function') saveGame();
  }
  const cb = prologueOnComplete;
  prologueOnComplete = null;
  if (typeof cb === 'function') cb();
}

function skipPrologueCinematic() {
  playPrologueSfx('click');
  finishPrologueCinematic();
}

function stepPrologueCinematic(delta, isAuto = false) {
  const next = prologueSlideIndex + delta;
  if (next < 0) return;
  if (next >= PROLOGUE_COMIC_SCENES.length) {
    playPrologueSfx('click');
    finishPrologueCinematic();
    return;
  }
  if (!isAuto) playPrologueSfx('whoosh');
  prologueSlideIndex = next;
  renderPrologueSlide();
}

/* ============================================================================
   MANUAL DE JUEGO (#manual-modal)
   ============================================================================ */

const GAME_MANUAL_SECTIONS = {
  time: {
    image: '/src/assets/images/prologue_turnos_energia_1798246820626.jpg',
    imageCaption: '☀️ 10:30 · 🌤️ 13:30 · 🌙 19:30',
    imageBlurb: 'Cada decisión cuesta tiempo, energía y plata. Organizar tus turnos es clave para no quedarte sin margen.',
    imageAlt: 'Fede organizando turnos, energía y plata',
    items: [
      {
        title: '🕒 3 turnos por día y reloj real',
        body: 'Cada jornada arranca a las 10:30 y se divide en Mañana (10:30–13:30), Tarde (13:30–19:30) y Noche (19:30–00:00). Viajar, trabajar y entrenar consume minutos y energía.'
      },
      {
        title: '⚡ Energía y Resistencia',
        body: 'Si llegás tarde o sin energía te quedás sin margen para entrenar o salir. Subir tu Resistencia aumenta tu energía máxima; dormir en tu cuarto recupera fuerzas para el día siguiente.'
      },
      {
        title: '🧭 Botón IR / HACER y Eventos',
        body: 'Usá el panel inferior para moverte por el mapa, trabajar (barista, reparto, programación) o comprar en tiendas. Algunos días aparecen eventos únicos al llegar a ciertos lugares.'
      }
    ]
  },
  body: {
    image: '/src/assets/images/prologue_glowup_objetivo_1798246821520.jpg',
    imageCaption: '💪 4 ETAPAS EN 30 DÍAS',
    imageBlurb: 'Gym, comida, Don Tito y ropa nueva transforman tu cuerpo y tu presencia paso a paso.',
    imageAlt: 'Evolución física, barbería y estilo de Fede',
    items: [
      {
        title: '💪 4 etapas físicas reales',
        body: 'Arrancás en Etapa 1 (Modo Cueva). Combinando gym, parque/canchita, buena comida y constancia vas desbloqueando Relleno, En forma y Glow Up con comparativas y cinemáticas.'
      },
      {
        title: '🧼 Higiene, Barbería y Ropa',
        body: 'El físico solo no alcanza: bañarte, usar limpiador/cremas, visitar a Don Tito desde el Día 5 para corte y barba, y cambiar la remera manchada en el vestidor suben Estilo e Higiene.'
      },
      {
        title: '🏠 Tu Cuarto también evoluciona',
        body: 'Limpiar, ventilar y mejorar muebles o sábanas en «Casa / Cuarto» mejora tu descanso nocturno y cambia el ambiente de la cueva.'
      }
    ]
  },
  social: {
    image: '/src/assets/images/prologue_redes_vinculos_1798246822527.jpg',
    imageCaption: '📱 WHATSAPP + INSTA2016',
    imageBlurb: 'Tus amigos bancan tu cambio si respondés presente, pero Santi y los haters también miran todo.',
    imageAlt: 'Fede frente a chats de amigos y haters en redes',
    items: [
      {
        title: '📱 Teléfono: WhatsApp + Insta2016',
        body: 'Revisá el teléfono (📱) para contestar mensajes privados, el grupo de la Promo 2016 y los posts diarios. También te llegan avisos en vivo cuando alguien te escribe.'
      },
      {
        title: '💘 Cami, tus amigos y tu familia',
        body: 'Cami recuerda si cumplís lo que prometés, si la invitás a tomar un café y cómo te presentás en persona. Gonza, Lucas, Marcos, Nico y tus viejos también reaccionan a tu progreso.'
      },
      {
        title: '🔥 Cómo responderle a Santi y los haters',
        body: 'Cuando caigan comentarios picantes en Insta2016 podés responder con humor, directo o tranquilo. Elegí tu tono: todo suma Confianza, Social o drama para la fiesta.'
      }
    ]
  },
  finale: {
    image: '',
    imageCaption: '',
    imageBlurb: '',
    imageAlt: '',
    items: [
      {
        title: '🍻 El Reencuentro (Día 30)',
        body: 'Al cumplirse los 30 días llega el asado de la Promo 2016 y se abre el cómic interactivo de 17 escenas con el cruce contra Santi y tu llegada frente a todos.'
      },
      {
        title: '💋 Los 3 pilares de la terraza',
        body: 'El desenlace con Cami depende de tu físico alcanzado, tu presencia/higiene/ropa ese día y el vínculo real que construiste durante el mes.'
      },
      {
        title: '🏆 Finales desbloqueables',
        body: 'Podés volver al Día 1 desde Opciones en cualquier momento y probar otra ruta (más facha, más músculo, romance o caos total). Tus finales quedan guardados en la galería.'
      }
    ]
  }
};

function renderGameManualContent() {
  const modal = document.getElementById('manual-modal');
  const box = document.getElementById('manual-tab-body');
  if (!modal || !box) return;
  modal.querySelectorAll('.manual-tabs .tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.manualTab === activeManualTab);
  });
  const sec = GAME_MANUAL_SECTIONS[activeManualTab] || GAME_MANUAL_SECTIONS.time;
  const figureHTML = sec.image ? `
    <div class="manual-comic-figure">
      <div class="manual-comic-thumb">
        <img src="${sec.image}" alt="${escPrologue(sec.imageAlt)}" referrerpolicy="no-referrer" />
      </div>
      <div class="manual-comic-meta">
        ${sec.imageCaption ? `<span class="manual-comic-cap">${escPrologue(sec.imageCaption)}</span>` : ''}
        ${sec.imageBlurb ? `<p class="manual-comic-blurb">${escPrologue(sec.imageBlurb)}</p>` : ''}
      </div>
    </div>` : '';
  const itemsHTML = (sec.items || []).map(it => `
    <div class="manual-card-item">
      <strong>${escPrologue(it.title)}</strong>
      <p>${escPrologue(it.body)}</p>
    </div>
  `).join('');
  box.innerHTML = figureHTML + itemsHTML;
  box.scrollTop = 0;
}

function switchManualTab(tab) {
  if (GAME_MANUAL_SECTIONS[tab]) activeManualTab = tab;
  playPrologueSfx('click');
  renderGameManualContent();
}

function openGameManualModal(tab = activeManualTab) {
  if (GAME_MANUAL_SECTIONS[tab]) activeManualTab = tab;
  playPrologueSfx('click');
  const modal = document.getElementById('manual-modal');
  if (!modal) return;
  renderGameManualContent();
  modal.classList.add('active');
}

/* ============================================================================
   PANEL ADMIN SECRETO (5 TOQUES EN EL TÍTULO)
   ============================================================================ */

let adminTapCount = 0;
let adminTapLastTime = 0;
let activeAdminTab = 'time';

function registerAdminSecretTap() {
  const now = Date.now();
  if (now - adminTapLastTime > 2500) {
    adminTapCount = 0;
  }
  adminTapLastTime = now;
  adminTapCount += 1;
  if (adminTapCount >= 5) {
    adminTapCount = 0;
    if (typeof AudioFX !== 'undefined') AudioFX.success();
    openAdminPanel();
  }
}

function openAdminPanel(tab = activeAdminTab) {
  const menu = document.getElementById('menu-modal');
  if (menu) menu.classList.remove('active');
  const modal = document.getElementById('admin-modal');
  if (!modal) return;
  activeAdminTab = tab || 'time';
  modal.classList.add('active');
  renderAdminPanel();
  if (typeof showInlineToast === 'function') showInlineToast('🛠️ Modo Admin desbloqueado');
}

function switchAdminTab(tab) {
  activeAdminTab = tab;
  if (typeof AudioFX !== 'undefined') AudioFX.click();
  renderAdminPanel();
}

function syncAdminState(silentStage = true) {
  if (silentStage && typeof getFedeBodyBuildMeta === 'function' && gameState?.flags) {
    gameState.flags.lastBodyStage = getFedeBodyBuildMeta(gameState.appearance, gameState.physique).stage;
    gameState.flags.pendingBodyEvolutionStage = null;
  }
  if (typeof checkAndApplyMilestones === 'function') checkAndApplyMilestones();
  if (typeof saveGame === 'function') saveGame();
  if (typeof renderGame === 'function' && !document.getElementById('title-screen')?.classList.contains('active')) {
    renderGame();
  }
  renderAdminPanel();
}

function adminJumpToDay(dayVal) {
  const d = Math.max(1, Math.min(30, parseInt(dayVal, 10) || 1));
  gameState.day = d;
  if (d >= 30) {
    gameState.phase = 'DAY30_STORY';
    gameState.day30Step = 0;
    gameState.location = 'casa';
    closeModal('admin-modal');
    document.getElementById('title-screen')?.classList.remove('active');
  } else {
    gameState.phase = 'FREE_TIME';
    if (gameState.location === 'colegio_reencuentro') gameState.location = 'casa';
  }
  if (typeof syncUnlockedLocationsByDay === 'function') syncUnlockedLocationsByDay(gameState);
  syncAdminState(true);
  if (typeof showInlineToast === 'function') showInlineToast(`📅 Día ajustado a ${d}/30`);
}

function adminJumpToDay30Step(stepVal) {
  const targetIdx = Math.max(0, Math.min(16, Number(stepVal) || 0));
  gameState.day = 30;
  gameState.phase = 'DAY30_STORY';
  gameState.day30Step = targetIdx;
  closeModal('admin-modal');
  document.getElementById('title-screen')?.classList.remove('active');
  if (typeof openComicFinaleViewer === 'function') {
    openComicFinaleViewer(targetIdx, { mode: 'campaign' });
    if (typeof showInlineToast === 'function') showInlineToast(`🎬 Escena ${targetIdx + 1}/17 abierta`);
    return;
  }
}

function adminTriggerEventById(evId) {
  if (typeof DAILY_EVENTS === 'undefined' || !Array.isArray(DAILY_EVENTS)) return;
  const ev = DAILY_EVENTS.find(item => item.id === evId);
  if (!ev) return;
  if (gameState.day >= 30) gameState.day = 18;
  gameState.phase = 'FREE_TIME';
  if (evId === 'cafe_santi_ambush' || evId === 'cafe_cami_real_talk') {
    gameState.location = 'cafeteria';
  } else if (evId === 'centro_santi_pressure') {
    gameState.location = 'centro_comercial';
  }
  if (!gameState.triggeredEvents) gameState.triggeredEvents = {};
  delete gameState.triggeredEvents[evId];
  closeModal('admin-modal');
  document.getElementById('title-screen')?.classList.remove('active');
  if (typeof syncUnlockedLocationsByDay === 'function') syncUnlockedLocationsByDay(gameState);
  syncAdminState(true);
  if (typeof openContextualEventModal === 'function') {
    gameState.triggeredEvents[evId] = true;
    openContextualEventModal(ev);
  }
}

function adminSetSlot(slotIdx) {
  if (typeof SLOT_START_MINUTES !== 'undefined') {
    gameState.clockMinutes = SLOT_START_MINUTES[Math.max(0, Math.min(2, slotIdx))];
    if (typeof syncClockState === 'function') syncClockState(gameState);
  }
  syncAdminState(true);
}

function adminAdjustMoney(delta, resetToZero = false) {
  gameState.money = resetToZero ? 0 : Math.max(0, Math.round((gameState.money || 0) + delta));
  syncAdminState(true);
}

function adminSetEnergy(mode) {
  const maxE = typeof getMaxEnergy === 'function' ? getMaxEnergy(gameState) : 100;
  gameState.energy = mode === 'max' ? maxE : (mode === 'half' ? Math.round(maxE / 2) : 0);
  syncAdminState(true);
}

function adminApplyBodyStage(stage) {
  const presets = {
    inicio: { bodyFat: 95, muscleMass: 0, strength: 28, endurance: 14, postureScore: 12, recovery: 45, fatigue: 0 },
    relleno: { bodyFat: 66, muscleMass: 18, strength: 38, endurance: 30, postureScore: 36, recovery: 50, fatigue: 0 },
    intermedio: { bodyFat: 52, muscleMass: 36, strength: 48, endurance: 48, postureScore: 55, recovery: 58, fatigue: 0 },
    glow_up: { bodyFat: 34, muscleMass: 68, strength: 76, endurance: 72, postureScore: 84, recovery: 75, fatigue: 0 }
  };
  const chosen = presets[stage];
  if (!chosen) return;
  gameState.physique = { ...gameState.physique, ...chosen };
  if (stage === 'glow_up' || stage === 'intermedio') {
    gameState.appearance.bellyLevel = stage === 'glow_up' ? 0 : 1;
    gameState.appearance.faceRoundness = stage === 'glow_up' ? 0 : 1;
    gameState.appearance.shoulderPosture = 'upright';
  }
  syncAdminState(true);
  if (typeof showInlineToast === 'function') showInlineToast(`💪 Físico ajustado: ${stage}`);
}

function adminSetPhysiqueStat(key, val) {
  if (!gameState.physique) return;
  gameState.physique[key] = clampVal(Number(val) || 0, 0, 100);
  syncAdminState(true);
}

function adminSetStat(key, val) {
  if (!gameState.stats) return;
  gameState.stats[key] = clampVal(Number(val) || 0, 0, 100);
  syncAdminState(true);
}

function adminUnlockAllContent() {
  if (typeof LOCATION_CATALOG !== 'undefined') {
    gameState.unlockedLocations = Object.keys(LOCATION_CATALOG).filter(id => id !== 'colegio_reencuentro');
  }
  if (typeof SHOP_CATALOG !== 'undefined' && Array.isArray(SHOP_CATALOG)) {
    if (!Array.isArray(gameState.inventory)) gameState.inventory = [];
    SHOP_CATALOG.forEach(item => {
      if (item.id && !gameState.inventory.includes(item.id)) {
        gameState.inventory.push(item.id);
      }
    });
  }
  gameState.appearance.clothingState = 'reunion_outfit';
  gameState.appearance.shoeState = 'urban_boots';
  gameState.appearance.hairState = 'fade';
  gameState.appearance.skinState = 'glow';
  gameState.appearance.beardState = 'clean';
  gameState.appearance.accessory = 'watch';
  gameState.flags.haircutStyle = 'fade';
  gameState.flags.selfiesUnlocked = true;
  gameState.foodStock = { ingredients: 10, snacks: 10 };
  gameState.stats.higiene = Math.max(gameState.stats.higiene || 0, 75);
  gameState.stats.estilo = Math.max(gameState.stats.estilo || 0, 75);
  syncAdminState(true);
  if (typeof showInlineToast === 'function') showInlineToast('🔓 Todo desbloqueado: lugares, ropa, ítems y selfies.');
}

function adminCleanRoom() {
  if (!gameState.roomState) return;
  gameState.roomState.roomCleanliness = 3;
  gameState.roomState.fliesLevel = 0;
  gameState.roomState.odorLevel = 0;
  gameState.roomState.windowState = 'open';
  gameState.roomState.windowDecisionDone = true;
  syncAdminState(true);
  if (typeof showInlineToast === 'function') showInlineToast('✨ Cuarto impecable y ventana abierta.');
}

function adminSetRel(npcId, field, val) {
  if (!gameState.relationships || !gameState.relationships[npcId]) return;
  const lo = field === 'affinity' ? -50 : 0;
  gameState.relationships[npcId][field] = clampVal(Number(val) || 0, lo, 100);
  syncAdminState(true);
}

function adminApplyRelPreset(preset) {
  if (!gameState.relationships) return;
  if (preset === 'cami_kiss') {
    gameState.relationships.cami.affinity = 68;
    gameState.relationships.cami.trust = 74;
    gameState.relationships.cami.suspicion = 0;
    gameState.stats.higiene = Math.max(gameState.stats.higiene || 0, 70);
    gameState.stats.estilo = Math.max(gameState.stats.estilo || 0, 68);
    gameState.stats.confianza = Math.max(gameState.stats.confianza || 0, 68);
    gameState.stats.social = Math.max(gameState.stats.social || 0, 60);
    gameState.appearance.clothingState = 'reunion_outfit';
    gameState.appearance.hairState = 'fade';
    gameState.flags.haircutStyle = 'fade';
    adminApplyBodyStage('glow_up');
    if (typeof showInlineToast === 'function') showInlineToast('💋 Cami y Fede listos para el beso en la terraza.');
    return;
  }
  if (preset === 'santi_rival') {
    gameState.relationships.santi.affinity = -30;
    gameState.relationships.santi.trust = 5;
    if (typeof showInlineToast === 'function') showInlineToast('🔥 Santi al límite como rival.');
  } else if (preset === 'all_friends') {
    Object.keys(gameState.relationships).forEach(id => {
      if (id === 'santi') return;
      gameState.relationships[id].affinity = Math.max(gameState.relationships[id].affinity || 0, 62);
      gameState.relationships[id].trust = Math.max(gameState.relationships[id].trust || 0, 68);
    });
    if (typeof showInlineToast === 'function') showInlineToast('🤝 Todos los amigos y familia al máximo.');
  }
  syncAdminState(true);
}

function adminSpawnSpicyPost() {
  if (typeof createInstagramPost !== 'function') {
    if (typeof showInlineToast === 'function') showInlineToast('No se encontró el generador de posts.');
    return;
  }
  const post = createInstagramPost('caption', 'No es perfección, es constancia todos los días.', 'admin');
  if (post && typeof SPICY_INSTA_COMMENTS !== 'undefined' && SPICY_INSTA_COMMENTS.length) {
    const pick = SPICY_INSTA_COMMENTS[Math.floor(Math.random() * SPICY_INSTA_COMMENTS.length)];
    const author = typeof getSocialNpcName === 'function' ? getSocialNpcName(pick.actorId) : pick.actorId;
    post.comments = [`${author}: ${pick.text}`];
    if (typeof saveGame === 'function') saveGame();
    if (typeof showInlineToast === 'function') showInlineToast(`📸 Post creado con comentario de ${author}`);
  }
  closeModal('admin-modal');
  if (typeof openPhone === 'function') {
    openPhone();
    if (typeof renderPhoneApp === 'function') renderPhoneApp('insta');
  }
}

function adminPreviewEvolution(stage) {
  if (typeof BODY_EVOLUTION_CINEMATICS === 'undefined' || !BODY_EVOLUTION_CINEMATICS[stage]) return;
  const def = BODY_EVOLUTION_CINEMATICS[stage];
  const beforePhys = BODY_STAGE_SNAPSHOTS[def.fromStage] || INITIAL_PHYSIQUE;
  const afterPhys = stage === 'glow_up'
    ? { bodyFat: 34, muscleMass: 68, strength: 76, endurance: 72, postureScore: 84, recovery: 75, fatigue: 0 }
    : (stage === 'intermedio' ? BODY_STAGE_SNAPSHOTS.intermedio : BODY_STAGE_SNAPSHOTS.relleno);
  const beforeSVG = renderFedeSVG(gameState.appearance, 'idle', beforePhys);
  const afterSVG = renderFedeSVG(gameState.appearance, 'confident', afterPhys);
  closeModal('admin-modal');
  openCompareCinematic(def.title, def.afterLabel, def.summary, () => openAdminPanel('scenes'), {
    beforeLabel: def.beforeLabel,
    beforeSVG,
    afterSVG,
    evolutionStage: stage
  });
}

function adminResetSeenCinematics() {
  gameState.seenCinematics = {};
  if (gameState.flags) {
    gameState.flags.lastBodyStage = 'inicio';
    gameState.flags.pendingBodyEvolutionStage = null;
  }
  syncAdminState(false);
  if (typeof showInlineToast === 'function') showInlineToast('🔄 Flags de cinemáticas limpiados.');
}

function renderAdminPanel() {
  const box = document.getElementById('admin-content');
  if (!box || typeof gameState === 'undefined' || !gameState) return;

  document.querySelectorAll('.admin-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.adminTab === activeAdminTab);
  });

  if (activeAdminTab === 'time') {
    const slotNames = ['Mañana', 'Tarde', 'Noche'];
    const maxE = typeof getMaxEnergy === 'function' ? getMaxEnergy(gameState) : 100;
    const dayOpts = Array.from({ length: 30 }, (_, i) => `<option value="${i + 1}" ${gameState.day === i + 1 ? 'selected' : ''}>Día ${i + 1}</option>`).join('');
    box.innerHTML = `
      <div class="admin-group">
        <div class="admin-label">Día actual: <strong>${gameState.day}/30</strong> · Turno: <strong>${slotNames[gameState.timeOfDayIndex || 0]}</strong> (${typeof formatClock === 'function' ? formatClock() : '10:30'})</div>
        <div class="admin-row">
          <select id="admin-day-select" class="admin-select">${dayOpts}</select>
          <button type="button" class="admin-btn is-accent" onclick="adminJumpToDay(document.getElementById('admin-day-select').value)">Saltar</button>
        </div>
        <div class="admin-row">
          <button type="button" class="admin-btn" onclick="adminSetSlot(0)">☀️ Mañana</button>
          <button type="button" class="admin-btn" onclick="adminSetSlot(1)">🌤️ Tarde</button>
          <button type="button" class="admin-btn" onclick="adminSetSlot(2)">🌙 Noche</button>
        </div>
        <button type="button" class="admin-btn is-highlight" onclick="adminJumpToDay(30)">🎉 Ir directo al Día 30 (Reencuentro)</button>
      </div>
      <div class="admin-group">
        <div class="admin-label">Dinero actual: <strong class="admin-num">$${gameState.money}</strong></div>
        <div class="admin-row">
          <button type="button" class="admin-btn" onclick="adminAdjustMoney(100)">+$100</button>
          <button type="button" class="admin-btn" onclick="adminAdjustMoney(500)">+$500</button>
          <button type="button" class="admin-btn" onclick="adminAdjustMoney(1000)">+$1000</button>
          <button type="button" class="admin-btn is-danger" onclick="adminAdjustMoney(0, true)">$0</button>
        </div>
      </div>
      <div class="admin-group">
        <div class="admin-label">Energía: <strong class="admin-num">${gameState.energy}/${maxE}</strong></div>
        <div class="admin-row">
          <button type="button" class="admin-btn" onclick="adminSetEnergy('max')">Llenar (Máx)</button>
          <button type="button" class="admin-btn" onclick="adminSetEnergy('half')">50%</button>
          <button type="button" class="admin-btn is-danger" onclick="adminSetEnergy('zero')">0</button>
        </div>
      </div>
    `;
    return;
  }

  if (activeAdminTab === 'body') {
    const curStage = typeof getFedeBodyBuildMeta === 'function' ? getFedeBodyBuildMeta(gameState.appearance, gameState.physique).stage : 'inicio';
    const physFields = [
      ['bodyFat', 'Grasa corporal'],
      ['muscleMass', 'Músculo'],
      ['strength', 'Fuerza'],
      ['endurance', 'Resistencia'],
      ['postureScore', 'Postura']
    ];
    const statFields = [
      ['higiene', 'Higiene'],
      ['estilo', 'Estilo'],
      ['confianza', 'Confianza'],
      ['social', 'Social'],
      ['constancia', 'Constancia'],
      ['intelecto', 'Intelecto']
    ];
    box.innerHTML = `
      <div class="admin-group">
        <div class="admin-label">Etapa física actual: <strong>${escPrologue(curStage)}</strong></div>
        <div class="admin-grid-2">
          <button type="button" class="admin-btn ${curStage === 'inicio' ? 'is-accent' : ''}" onclick="adminApplyBodyStage('inicio')">Inicio</button>
          <button type="button" class="admin-btn ${curStage === 'relleno' ? 'is-accent' : ''}" onclick="adminApplyBodyStage('relleno')">Relleno</button>
          <button type="button" class="admin-btn ${curStage === 'intermedio' ? 'is-accent' : ''}" onclick="adminApplyBodyStage('intermedio')">En forma</button>
          <button type="button" class="admin-btn ${curStage === 'glow_up' ? 'is-accent' : ''}" onclick="adminApplyBodyStage('glow_up')">Glow Up</button>
        </div>
        <div class="admin-row">
          <button type="button" class="admin-btn is-highlight" onclick="adminUnlockAllContent()">🔓 Desbloquear todo</button>
          <button type="button" class="admin-btn" onclick="adminCleanRoom()">✨ Limpiar cuarto</button>
        </div>
      </div>
      <div class="admin-group">
        <div class="admin-label">Atributos físicos</div>
        ${physFields.map(([k, lbl]) => {
          const val = Math.round(gameState.physique?.[k] ?? 0);
          return `<label class="admin-slider-row"><span>${lbl}</span><input type="range" min="0" max="100" value="${val}" oninput="adminSetPhysiqueStat('${k}', this.value)" /><strong class="admin-num">${val}</strong></label>`;
        }).join('')}
      </div>
      <div class="admin-group">
        <div class="admin-label">Estadísticas personales</div>
        ${statFields.map(([k, lbl]) => {
          const val = Math.round(gameState.stats?.[k] ?? 0);
          return `<label class="admin-slider-row"><span>${lbl}</span><input type="range" min="0" max="100" value="${val}" oninput="adminSetStat('${k}', this.value)" /><strong class="admin-num">${val}</strong></label>`;
        }).join('')}
      </div>
    `;
    return;
  }

  if (activeAdminTab === 'social') {
    const npcList = [
      ['cami', 'Cami'], ['santi', 'Santi'], ['gonza', 'Gonza'],
      ['lucas', 'Lucas'], ['marcos', 'Marcos'], ['barbero', 'Don Tito'],
      ['coach', 'Nico'], ['mama', 'Mamá'], ['papa', 'Papá']
    ];
    box.innerHTML = `
      <div class="admin-group">
        <div class="admin-label">Atajos rápidos de vínculos</div>
        <div class="admin-grid-2">
          <button type="button" class="admin-btn is-highlight" onclick="adminApplyRelPreset('cami_kiss')">💋 Cami lista p/ beso</button>
          <button type="button" class="admin-btn" onclick="adminApplyRelPreset('all_friends')">🤝 Todos amigos</button>
          <button type="button" class="admin-btn is-danger" onclick="adminApplyRelPreset('santi_rival')">🔥 Santi al límite</button>
          <button type="button" class="admin-btn is-accent" onclick="adminSpawnSpicyPost()">📸 Post c/ hater</button>
        </div>
      </div>
      <div class="admin-group">
        <div class="admin-label">Afinidad / Confianza por personaje</div>
        ${npcList.map(([id, name]) => {
          const rel = gameState.relationships?.[id];
          if (!rel) return '';
          const aff = Math.round(rel.affinity || 0);
          const tr = Math.round(rel.trust || 0);
          return `<div class="admin-rel-card">
            <div class="admin-rel-head"><strong>${name}</strong><span class="admin-num">Af ${aff} · Cf ${tr}</span></div>
            <label class="admin-slider-row"><span>Afin.</span><input type="range" min="-50" max="100" value="${aff}" oninput="adminSetRel('${id}', 'affinity', this.value)" /><strong class="admin-num">${aff}</strong></label>
            <label class="admin-slider-row"><span>Conf.</span><input type="range" min="0" max="100" value="${tr}" oninput="adminSetRel('${id}', 'trust', this.value)" /><strong class="admin-num">${tr}</strong></label>
          </div>`;
        }).join('')}
      </div>
    `;
    return;
  }

  if (activeAdminTab === 'scenes') {
    box.innerHTML = `
      <div class="admin-group">
        <div class="admin-label">Simulador Estelar (exclusivo del creador)</div>
        <button type="button" class="admin-btn is-highlight" onclick="closeModal('admin-modal'); openCgGalleryModal();">💋 Abrir Simulador Estelar: Beso en la terraza</button>
      </div>
      <div class="admin-group">
        <div class="admin-label">Probar cambios físicos + sus 3 audios MP3</div>
        <div class="admin-col">
          <button type="button" class="admin-btn" onclick="adminPreviewEvolution('relleno')">1. Inicio → Relleno (acústico)</button>
          <button type="button" class="admin-btn" onclick="adminPreviewEvolution('intermedio')">2. Relleno → En forma (level up)</button>
          <button type="button" class="admin-btn is-accent" onclick="adminPreviewEvolution('glow_up')">3. En forma → Glow Up (fanfarria)</button>
        </div>
      </div>
      <div class="admin-group">
        <div class="admin-label">Cinemáticas de historia y escenas</div>
        <div class="admin-grid-2">
          <button type="button" class="admin-btn" onclick="closeModal('admin-modal'); playPrologueCinematic(() => openAdminPanel('scenes'));">🎬 Prólogo</button>
          <button type="button" class="admin-btn" onclick="closeModal('admin-modal'); playDay1IntroSequence();">📱 Intro Día 1</button>
          <button type="button" class="admin-btn" onclick="adminTriggerEventById('cafe_santi_ambush')">🥊 Cruce c/ Santi</button>
          <button type="button" class="admin-btn" onclick="adminTriggerEventById('cafe_cami_real_talk')">☕ Café c/ Cami</button>
          <button type="button" class="admin-btn is-highlight" onclick="adminJumpToDay30Step(2)">🔥 Día 30: Choque Santi</button>
          <button type="button" class="admin-btn is-accent" onclick="adminJumpToDay30Step(5)">⚔️ Día 30: Duelo Santi</button>
          <button type="button" class="admin-btn" onclick="adminJumpToDay30Step(0)">🎞️ Día 30: Escena 1/17</button>
          <button type="button" class="admin-btn" onclick="closeModal('admin-modal'); openCompareCinematic('⚡ MITAD DEL CAMINO (DÍA 15)', 'DÍA 15 • HOY', 'Vista previa de comparativa Día 15.', () => openAdminPanel('scenes'));">⚡ Día 15</button>
          <button type="button" class="admin-btn" onclick="closeModal('admin-modal'); openCompareCinematic('🌙 LA NOCHE ANTERIOR (DÍA 29)', 'DÍA 29 • HOY', 'Vista previa de comparativa Día 29.', () => openAdminPanel('scenes'));">🌙 Día 29</button>
          <button type="button" class="admin-btn" onclick="closeModal('admin-modal'); if (typeof checkAndTriggerContextualEvent === 'function' && !checkAndTriggerContextualEvent()) showInlineToast('No hay eventos pendientes para hoy.');">⚡ Evento hoy</button>
          <button type="button" class="admin-btn is-accent" onclick="closeModal('admin-modal'); if (typeof showFinalResolution === 'function') showFinalResolution();">👑 Final Día 30</button>
          <button type="button" class="admin-btn is-highlight" onclick="closeModal('admin-modal'); if (typeof openSecret100LegendScene === 'function') openSecret100LegendScene(true);">🌟 Escena 95–100%</button>
        </div>
      </div>
    `;
    return;
  }

  // Pestaña: Estado / Diagnóstico
  const ev = typeof evaluateDay30CamiRomance === 'function' ? evaluateDay30CamiRomance(gameState) : null;
  const seenKeys = Object.keys(gameState.seenCinematics || {}).filter(k => gameState.seenCinematics[k]);
  box.innerHTML = `
    <div class="admin-group">
      <div class="admin-label">Diagnóstico del beso (Día 30) en vivo</div>
      ${ev ? `
        <div class="admin-diag-banner ${ev.eligibleForKiss ? 'is-ok' : 'is-lock'}">
          ${ev.eligibleForKiss ? '✅ CUMPLE LOS 3 PILARES — BESO DESBLOQUEADO' : '🔒 Aún bloqueado'}
        </div>
        <div class="admin-diag-list">
          <div>${ev.pillars.physique.ok ? '✅' : '❌'} Físico: <strong>${escPrologue(ev.pillars.physique.stageLabel)}</strong></div>
          <div>${ev.pillars.presentation.ok ? '✅' : '❌'} Presencia: ropa ${ev.pillars.presentation.cleanClothes ? 'OK' : 'NO'} · pelo ${ev.pillars.presentation.hairGroomed ? 'OK' : 'NO'} · hig ${ev.pillars.presentation.hygiene}/44 · est ${ev.pillars.presentation.style}/36</div>
          <div>${ev.pillars.bond.ok ? '✅' : '❌'} Vínculo Cami: afin ${ev.pillars.bond.affinity}/36 · conf ${ev.pillars.bond.trust}/44 · quím ${ev.pillars.bond.chem}/72</div>
        </div>
      ` : '<div class="admin-label">Evaluador no disponible.</div>'}
    </div>
    <div class="admin-group">
      <div class="admin-label">Cinemáticas ya vistas (${seenKeys.length})</div>
      <div class="admin-seen-list">${seenKeys.length ? seenKeys.map(escPrologue).join(' · ') : 'Ninguna todavía'}</div>
      <button type="button" class="admin-btn" onclick="adminResetSeenCinematics()">🔄 Limpiar cinemáticas vistas</button>
    </div>
    <div class="admin-group">
      <div class="admin-label">Guardado rápido</div>
      <div class="admin-row">
        <button type="button" class="admin-btn" onclick="if (typeof exportSaveToFile === 'function') exportSaveToFile();">💾 Exportar</button>
        <button type="button" class="admin-btn" onclick="if (typeof triggerImportSaveInput === 'function') triggerImportSaveInput();">📂 Importar</button>
        <button type="button" class="admin-btn is-danger" onclick="closeModal('admin-modal'); openResetConfirmModal();">🗑️ Reiniciar</button>
      </div>
    </div>
  `;
}
