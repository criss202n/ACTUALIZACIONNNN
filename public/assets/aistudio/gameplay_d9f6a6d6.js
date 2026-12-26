function getGymShiftMismatchMessage(slot, state = gameState) {
  const preferredShift = state.routines && TIME_SLOTS.includes(state.routines.gymShift)
    ? state.routines.gymShift
    : 'Tarde';
  if (slot === preferredShift) return '';

  const shiftDescription = {
    Mañana: 'por la mañana',
    Tarde: 'por la tarde',
    Noche: 'por la noche'
  }[preferredShift];
  return `Ese no es tu turno del gimnasio. Tu turno preferido es ${shiftDescription}. Si querés cambiarlo, hacelo desde Lugares → Horario preferido.`;
}

function getLocationStatus(locId, state = gameState) {
  const meta = LOCATION_CATALOG[locId];
  if (!meta) return { status: LOCATION_STATES.LOCKED, reason: 'Desconocido' };

  if (locId === 'colegio_reencuentro' && state.day < 30) {
    return { status: LOCATION_STATES.LOCKED, reason: 'Bloqueado hasta la noche del Día 30 (Reencuentro).' };
  }

  const isUnlocked = state.unlockedLocations.includes(locId) || state.day >= meta.unlockDay;
  if (!isUnlocked) {
    return { status: LOCATION_STATES.LOCKED, reason: meta.unlockReason };
  }

  if (meta.storyOnly && state.day !== meta.unlockDay) {
    return { status: LOCATION_STATES.STORY_ONLY, reason: 'Solo accesible por evento de historia.' };
  }

  if (state.location === locId) {
    return { status: LOCATION_STATES.CURRENT, reason: 'Estás aquí ahora.' };
  }

  const travelMinutes = getTravelDuration(state.location, locId);
  const arrivalMinutes = getClockMinutes(state) + travelMinutes;
  const arrivalSlot = TIME_SLOTS[getTimeSlotIndex(arrivalMinutes)] || 'Mañana';
  if (!meta.availableTimes.includes(arrivalSlot)) {
    return {
      status: LOCATION_STATES.UNAVAILABLE,
      reason: `Cerrado al llegar (llegarías durante ${arrivalSlot}). Abre: ${meta.availableTimes.join(', ')}. Pasá de turno para ir.`
    };
  }

  if (locId === 'gimnasio') {
    const shiftMismatch = getGymShiftMismatchMessage(arrivalSlot, state);
    if (shiftMismatch) {
      return { status: LOCATION_STATES.UNAVAILABLE, reason: shiftMismatch, reasonCode: 'GYM_SHIFT' };
    }
  }

  return { status: LOCATION_STATES.AVAILABLE, reason: 'Disponible al llegar.' };
}

/* ============================================================================
   3. NPC_SCHEDULES Y BENEFICIOS POR AMISTAD
   ============================================================================ */

function hasBarberFriendPerk(state = gameState) {
  const rel = state.relationships.barbero;
  return rel && (rel.affinity >= 30 || rel.trust >= 38);
}

function hasCoachFriendPerk(state = gameState) {
  const rel = state.relationships.coach;
  return rel && (rel.affinity >= 28 || rel.trust >= 35);
}

function hasLucasFriendPerk(state = gameState) {
  const rel = state.relationships.lucas;
  return rel && (rel.affinity >= 32 || rel.trust >= 38);
}

function hasGonzaFriendPerk(state = gameState) {
  const rel = state.relationships.gonza;
  return rel && (rel.affinity >= 48 || rel.trust >= 55);
}

function getWeekdayIndex(day) {
  return (day - 1) % 7;
}

function getPresentNPCs(state = gameState) {
  if (state.day === 30 || state.location === 'colegio_reencuentro') {
    const s = state.day30Step || 0;
    if (s === 0 || s === 1 || s === 10) return [];
    if (s === 2) return ['gonza', 'lucas'];
    if (s === 3) return ['cami', 'santi'];
    if (s === 4) return ['santi', 'gonza'];
    if (s === 5) return ['cami', 'gonza'];
    if (s === 6) return ['cami', 'santi'];
    if (s === 7 || s === 8) return ['cami'];
    return ['gonza', 'cami'];
  }

  const loc = state.location;
  const slot = TIME_SLOTS[getTimeSlotIndex(getClockMinutes(state))] || 'Mañana';
  const wd = getWeekdayIndex(state.day);
  const present = [];

  if (loc === 'peluqueria' && (slot === 'Mañana' || slot === 'Tarde')) {
    present.push('barbero');
  }

  if (loc === 'gimnasio') {
    present.push('coach');
    // Cami entrena de Tarde: siempre en la primera visita (para el evento) o días habituales si ya te vio
    const camiGymDays = [0, 2, 4, 5];
    const firstGymVisitPending = !state.triggeredEvents.gym_cami_almost_spotted && state.day >= 7;
    if (slot === 'Tarde' && !state.flags.camiStoppedGoingSameGym && (firstGymVisitPending || camiGymDays.includes(wd))) {
      present.push('cami');
    }
    if (slot === 'Mañana' && [1, 3, 5].includes(wd)) {
      present.push('lucas');
    }
  }

  if (loc === 'cafeteria') {
    const camiCafeScheduled = (slot === 'Noche' && wd === 4 && state.day >= 18) || (state.flags.camiCoffeeInvite && slot === 'Tarde');
    if (camiCafeScheduled) {
      present.push('cami');
    }
    const firstSantiCafePending = state.day >= 12 && !state.triggeredEvents.cafe_santi_ambush && (slot === 'Tarde' || slot === 'Noche');
    if (firstSantiCafePending || (state.day >= 12 && (slot === 'Tarde' || slot === 'Noche') && [0, 2, 5].includes(wd))) {
      present.push('santi');
    }
    if ((slot === 'Tarde' || slot === 'Noche') && [1, 3, 4, 6].includes(wd)) {
      present.push('gonza');
    }
  }

  if (loc === 'centro_comercial') {
    if (state.day >= 20 && slot === 'Tarde' && [1, 4].includes(wd)) {
      present.push('santi');
    }
  }

  if (loc === 'parque' || loc === 'canchita') {
    if ((slot === 'Mañana' || slot === 'Tarde') && [0, 2, 5, 6].includes(wd)) {
      present.push('lucas');
    }
    if (slot === 'Tarde' && [5, 6].includes(wd)) {
      present.push('marcos');
    }
    if (loc === 'canchita' && state.day >= 14 && slot === 'Tarde' && wd === 3) {
      present.push('santi');
    }
  }

  return Array.from(new Set(present)).slice(0, 2);
}


/* ============================================================================
   5. AUDIO WEB AUDIO API
   ============================================================================ */
/* ============================================================================
   5. AUDIO WEB AUDIO API (CON DESBLOQUEO AUTOMÁTICO Y SONIDOS DÍA 30)
   ============================================================================ */
const AudioFX = (() => {
  const MUTE_KEY = 'fede_glowup_sfx_muted';
  let ctx = null;
  let muted = false;
  try {
    muted = localStorage.getItem(MUTE_KEY) === '1';
  } catch (e) {}

  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    return ctx;
  }
  function unlock() {
    if (muted) return;
    const c = getCtx();
    if (c && c.state === 'suspended') {
      c.resume().catch(() => {});
    }
  }
  function suspend() {
    if (ctx && ctx.state === 'running') {
      ctx.suspend().catch(() => {});
    }
  }
  function resume() {
    if (!muted && ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }
  const EVOLUTION_AUDIO_URLS = {
    relleno: '/assets/aistudio/grumpynora-light-acoustic-45-sec-stinger-575001_c690dbff.mp3',
    intermedio: '/assets/aistudio/universfield-level-up-08-402152_90fd7b50.mp3',
    glow_up: '/assets/aistudio/freesound_community-success-fanfare-trumpets-6185_3d0a1356.mp3'
  };
  const evolutionAudioCache = {};
  let activeEvolutionAudio = null;

  function stopEvolution() {
    if (activeEvolutionAudio) {
      try {
        activeEvolutionAudio.pause();
        activeEvolutionAudio.currentTime = 0;
      } catch (e) {}
      activeEvolutionAudio = null;
    }
  }

  function playEvolution(stageKey) {
    if (muted) return false;
    const url = EVOLUTION_AUDIO_URLS[stageKey];
    if (!url || typeof Audio !== 'function') return false;
    stopEvolution();
    try {
      let audio = evolutionAudioCache[stageKey];
      if (!audio) {
        audio = new Audio(url);
        audio.preload = 'auto';
        audio.volume = 0.72;
        evolutionAudioCache[stageKey] = audio;
      }
      audio.currentTime = 0;
      activeEvolutionAudio = audio;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function isMuted() {
    return muted;
  }
  function setMuted(next) {
    muted = Boolean(next);
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch (e) {}
    if (muted) {
      stopEvolution();
      suspend();
    } else {
      unlock();
    }
    return muted;
  }
  function toggleMute() {
    return setMuted(!muted);
  }
  if (typeof document !== 'undefined') {
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(evt => {
      document.addEventListener(evt, unlock, { passive: true });
    });
  }

  function playTone(freq, type = 'triangle', duration = 0.16, vol = 0.22, delay = 0) {
    if (muted) return;
    const c = getCtx();
    if (!c) return;
    const schedule = () => {
      try {
        const now = c.currentTime;
        const startAt = now + delay;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, startAt);
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.linearRampToValueAtTime(vol, startAt + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(startAt);
        osc.stop(startAt + duration + 0.03);
      } catch (e) {}
    };
    if (c.state === 'suspended') {
      c.resume().then(schedule).catch(() => {});
    } else {
      schedule();
    }
  }

  return {
    unlock,
    suspend,
    resume,
    isMuted,
    setMuted,
    toggleMute,
    click: () => playTone(560, 'triangle', 0.09, 0.18),
    send: () => playTone(1100, 'triangle', 0.09, 0.16),
    whatsapp: () => {
      playTone(880, 'sine', 0.11, 0.22, 0);
      playTone(1174, 'sine', 0.18, 0.22, 0.1);
    },
    impact: () => {
      playTone(155, 'sawtooth', 0.32, 0.24, 0);
      playTone(105, 'square', 0.38, 0.2, 0.06);
    },
    success: () => {
      playTone(523, 'triangle', 0.14, 0.2, 0);
      playTone(659, 'triangle', 0.14, 0.2, 0.1);
      playTone(784, 'triangle', 0.24, 0.24, 0.2);
    },
    sleep: () => {
      playTone(392, 'sine', 0.28, 0.18, 0);
      playTone(330, 'sine', 0.38, 0.18, 0.2);
    },
    whoosh: () => {
      playTone(280, 'sine', 0.12, 0.12, 0);
      playTone(420, 'sine', 0.16, 0.14, 0.07);
    },
    shutter: () => {
      playTone(1350, 'square', 0.05, 0.2, 0);
      playTone(820, 'triangle', 0.08, 0.18, 0.05);
    },
    romantic: () => {
      playTone(440, 'triangle', 0.28, 0.2, 0);
      playTone(554, 'triangle', 0.28, 0.2, 0.16);
      playTone(659, 'triangle', 0.32, 0.22, 0.32);
      playTone(880, 'sine', 0.48, 0.22, 0.48);
    },
    playEvolution,
    stopEvolution
  };
})();


function maybeTriggerCamiPrivateChat(day, onDone) {
  const chatDef = CAMI_PRIVATE_CHATS[day];
  if (!chatDef || gameState.flags.camiChatsDone[day]) {
    if (onDone) onDone();
    return;
  }
  gameState.flags.camiChatsDone[day] = true;
  ensureSocialState();
  const msgs = typeof chatDef.getInitialMessages === 'function'
    ? chatDef.getInitialMessages(gameState)
    : chatDef.initialMessages;
  let chat = gameState.whatsappState.privateChats.cami;
  if (!chat) {
    chat = gameState.whatsappState.privateChats.cami = { messages: [], turnCount: 0 };
  }
  if (!Array.isArray(chat.messages)) chat.messages = [];
  chat.status = 'active';
  chat.storyChatDay = day;
  chat.topicId = day === 11 ? 'photos' : (day === 17 ? 'reunion' : 'plans');
  chat.lastTopic = day === 11 ? 'fotos' : (day === 17 ? 'el reencuentro' : 'planes tranquilos');
  msgs.forEach((message, index) => appendWhatsAppMessage(chat, {
    id: `cami-story-${day}-${index}`,
    day,
    ...message,
    requiresReply: index === msgs.length - 1,
    storyChatDay: index === msgs.length - 1 ? day : null,
    topicId: chat.topicId
  }, 'cami'));
  saveGame();
  if (onDone) onDone();
}

function checkAndTriggerContextualEvent() {
  const candidates = DAILY_EVENTS.filter(ev => {
    if (ev.once && gameState.triggeredEvents[ev.id]) return false;
    return ev.canTrigger(gameState);
  }).sort((a, b) => b.priority - a.priority);

  if (!candidates.length) return false;

  const chosen = candidates[0];
  gameState.triggeredEvents[chosen.id] = true;
  saveGame();
  openContextualEventModal(chosen);
  return true;
}

function openContextualEventModal(ev) {
  AudioFX.whatsapp();
  document.getElementById('ev-badge').textContent = ev.badge || 'EVENTO';
  document.getElementById('ev-loc-tag').textContent = `📍 ${LOCATION_CATALOG[gameState.location]?.name || ''}`;
  document.getElementById('ev-title').textContent = ev.title;
  document.getElementById('ev-visual-box').innerHTML = ev.renderVisual ? ev.renderVisual() : '';
  document.getElementById('ev-story-text').innerText = ev.getStory();

  const choicesBox = document.getElementById('ev-choices-box');
  choicesBox.innerHTML = ev.choices.map((c, idx) => {
    const cost = Number(c.moneyCost || 0);
    const cantAfford = cost > 0 && gameState.money < cost;
    const shortNote = cantAfford ? ` <span style="display:inline-block;margin-left:4px;font-size:10px;color:#b91c1c;">(Te faltan $${cost - gameState.money})</span>` : '';
    return `
      <button class="choice-card ${c.styleClass || 'choice-a'}" style="width:100%; padding:8px;${cantAfford ? 'opacity:0.55;cursor:not-allowed;' : ''}" ${cantAfford ? 'disabled' : ''} onclick="resolveContextualEventChoice('${ev.id}', ${idx})">
        <div class="choice-label">${c.label}${shortNote}</div>
      </button>
    `;
  }).join('');

  document.getElementById('event-modal').classList.add('active');
}

function resolveContextualEventChoice(evId, choiceIdx) {
  const ev = DAILY_EVENTS.find(x => x.id === evId);
  if (!ev) return;
  const choice = ev.choices[choiceIdx];
  if (!choice) return;

  AudioFX.success();
  const outcome = choice.resolve(gameState);
  checkAndApplyMilestones();
  saveGame();
  renderGame();

  document.getElementById('ev-story-text').innerText = outcome.summary || outcome.speech;
  document.getElementById('ev-choices-box').innerHTML = `
    <button class="main-btn btn-continue" onclick="closeModal('event-modal'); renderGame();">CONTINUAR ▶</button>
  `;
}

/* ============================================================================
   9. RESOLUCIÓN DINÁMICA EN TIEMPO DE EJECUCIÓN
   ============================================================================ */
function getDynamicChoicePatch(ep, choice, state) {
  const dynApp = { ...(choice.appearancePatch || {}) };
  const dynPhys = { ...(choice.physiquePatch || {}) };
  const dynStats = { ...(choice.statsDelta || {}) };
  const dynRel = { ...(choice.relationshipPatch || {}) };
  let dynResultText = choice.resultText || '';

  if (ep.day === 6 && choice.dynamicKey === 'hair_style') {
    dynApp.hairState = state.flags.haircutStyle === 'fade' ? 'fade' : (state.flags.haircutStyle || 'combed');
  }
  if (ep.day === 8 && choice.dynamicKey === 'park_face_cap') {
    dynApp.faceRoundness = Math.min(state.appearance.faceRoundness, 3);
  }
  if (ep.day === 9 && choice.dynamicKey === 'sleep_skin') {
    dynApp.skinState = state.flags.skincareStarted ? 'clean' : 'oily';
    dynPhys.recovery = (dynPhys.recovery || 0) + 12;
    dynPhys.fatigue = (dynPhys.fatigue || 0) - 18;
  }
  if (ep.day === 14 && choice.dynamicKey === 'social_reaction') {
    dynResultText = state.flags.socialInitiative
      ? '¡Gracias a haber empezado a socializar el Día 7, Fede fluyó con naturalidad! Marcos quedó sorprendido de lo bien que se lo ve.'
      : 'Al principio le costó un poco romper el hielo, pero terminó la charla tranquilo y con buena onda.';
  }
  if (ep.day === 19 && choice.dynamicKey === 'cami_photo_context') {
    if (state.flags.camiRecognizedEarly) {
      dynResultText = 'Cami respondió enseguida: "¡Fede! Después de vernos en el gym qué alegría que me escribas. ¿Nos vemos en el café un día de estos?"';
      state.flags.camiCoffeeInvite = true;
    } else if (state.flags.camiAlmostRecognizedAtGym) {
      dynResultText = 'Cami respondió con curiosidad: "¡Hola Fede! Che, qué loco, el otro día en el gym vi a alguien igualito a vos. ¡Nos vemos en el reencuentro!"';
    } else if (state.flags.postedPhoto) {
      dynResultText = '¡Cami respondió rápido! "Fede, vi tu historia del otro día, estás súper cambiado. ¡Qué ganas de charlar en el reencuentro!"';
    } else {
      dynResultText = '¡Cami respondió con mucha calidez! "¡Fede! Qué alegría saber de vos, nos vemos sí o sí en el reencuentro."';
    }
  }
  if (ep.day === 25 && choice.dynamicKey === 'cami_early_bonus') {
    dynRel.camiAffinity = state.flags.messagedCamiEarly ? 4 : 3;
  }

  return { dynApp, dynPhys, dynStats, dynRel, dynResultText };
}


function getEpisodeActionDuration(ep, option, choice) {
  return Math.max(0, choice?.durationMinutes || EPISODE_ACTION_DURATIONS[ep?.day]?.[option] || 30);
}

/* ============================================================================
   11. HITOS Y EVOLUCIÓN REAL
   ============================================================================ */
function getStageInfo(glow, state = (typeof gameState !== 'undefined' ? gameState : null)) {
  const stage = (state && typeof getFedeVisualStage === 'function')
    ? getFedeVisualStage(state.appearance, state.physique)
    : (glow < 30 ? 'inicio' : (glow < 55 ? 'relleno' : (glow < 80 ? 'intermedio' : 'glow_up')));
  if (stage === 'inicio') return { num: 1, key: 'inicio', label: 'ETAPA 1: MODO CUEVA (INICIO)' };
  if (stage === 'relleno') return { num: 2, key: 'relleno', label: 'ETAPA 2: EN TRANSICIÓN (RELLENO)' };
  if (stage === 'intermedio') return { num: 3, key: 'intermedio', label: 'ETAPA 3: EN FORMA' };
  return { num: 4, key: 'glow_up', label: 'ETAPA 4: GLOW UP' };
}

function deriveRelationshipStatus(npcId, affinity, trust) {
  if (npcId === 'mama' || npcId === 'papa') {
    return (affinity >= 65 && trust >= 70) ? 'Familia muy unida' : 'Familia';
  }
  if (npcId === 'santi') {
    if (affinity <= -20) return 'Rivalidad intensa';
    if (affinity >= 15) return 'Tregua';
    return 'Rival';
  }
  const npc = NPCS_DB[npcId];
  if (affinity <= -15) return 'Conflicto';
  if (npc && npc.allowsRomance && affinity >= 55 && trust >= 45) return 'Relación sentimental';
  if (npc && npc.allowsRomance && affinity >= 38) return 'Interés romántico';
  if (affinity >= 50 && trust >= 45) return 'Amigos cercanos';
  if (affinity >= 25) return 'Amistad';
  if (affinity >= 8) return 'Conocidos';
  return 'Desconocidos';
}

function hasGymVipPass(state = gameState) {
  return Array.isArray(state?.inventory) && state.inventory.includes('gym_vip_pass');
}

function getPresentationModifier(state = gameState) {
  const app = state.appearance || {};
  const s = state.stats || {};
  const bonus = Number(state.dailyAppearanceBonus) || 0;
  const cloth = app.clothingState || 'stained_tee';
  const cleanRoom = (state.roomState?.roomCleanliness || 0) >= 2;

  if (cloth === 'stained_tee' || (s.higiene || 0) < 22) {
    return {
      tier: 'sloppy',
      deltaAffinity: -1,
      deltaSocial: 0,
      note: 'Tu remera gastada o falta de higiene restó un poco de primera impresión.'
    };
  }
  if (['reunion_outfit', 'smart_jacket'].includes(cloth) && (bonus >= 6 || cleanRoom)) {
    return {
      tier: 'sharp',
      deltaAffinity: 2,
      deltaSocial: 2,
      note: 'Tu presencia prolija y el buen aroma sumaron puntos extra (+2 Afinidad, +2 Social).'
    };
  }
  if (['casual_shirt', 'clean_tee', 'smart_jacket', 'reunion_outfit'].includes(cloth) || bonus >= 4) {
    return {
      tier: 'clean',
      deltaAffinity: 1,
      deltaSocial: 1,
      note: 'La buena presentación acompañó la charla (+1 Afinidad, +1 Social).'
    };
  }
  return { tier: 'neutral', deltaAffinity: 0, deltaSocial: 0, note: '' };
}

function calculateRealGlowUp(state = gameState) {
  const p = state.physique || INITIAL_PHYSIQUE;
  const s = state.stats || {};
  const app = state.appearance || INITIAL_APPEARANCE;
  const room = state.roomState || INITIAL_ROOM_STATE;

  // 1) Físico real — 55% (núcleo del Glow Up)
  const fatLoss = clampVal(((95 - (p.bodyFat ?? 95)) / 55) * 24, 0, 24);
  const muscle = clampVal(((p.muscleMass ?? 0) / 52) * 14, 0, 14);
  const strength = clampVal((((p.strength ?? 28) - 28) / 44) * 7, 0, 7);
  const endurance = clampVal((((p.endurance ?? 14) - 14) / 42) * 5, 0, 5);
  const posture = clampVal((((p.postureScore ?? 12) - 12) / 43) * 5, 0, 5);
  const physScore = fatLoss + muscle + strength + endurance + posture;

  // 2) Hábitos y mente — 25% (tope en ~82/100 para que el 100% sea difícil pero alcanzable)
  const statsScore =
    clampVal(((s.higiene ?? 18) - 18) / 64, 0, 1) * 5.0 +
    clampVal(((s.estilo ?? 15) - 15) / 67, 0, 1) * 5.0 +
    clampVal(((s.confianza ?? 16) - 16) / 66, 0, 1) * 4.5 +
    clampVal(((s.constancia ?? 14) - 14) / 68, 0, 1) * 4.5 +
    clampVal(((s.social ?? 20) - 20) / 62, 0, 1) * 3.5 +
    clampVal(((s.intelecto ?? 18) - 18) / 64, 0, 1) * 2.5;

  // 3) Presentación y entorno — 20%
  let presScore = 0;
  const cloth = app.clothingState || 'stained_tee';
  if (cloth === 'reunion_outfit') presScore += 7.5;
  else if (cloth === 'smart_jacket') presScore += 6;
  else if (cloth === 'casual_shirt') presScore += 4.5;
  else if (cloth === 'clean_tee') presScore += 2.5;

  if (app.shoeState && app.shoeState !== 'worn_sneakers') presScore += 2.5;
  if (app.hairState && !['hippie_long', 'messy_greasy'].includes(app.hairState)) presScore += 2.5;
  if (app.skinState === 'glow') presScore += 2.5;
  else if (app.skinState === 'clean') presScore += 1.5;
  if (app.accessory === 'watch') presScore += 1.5;

  if ((room.roomCleanliness || 0) >= 2) presScore += 2.5;
  else if ((room.roomCleanliness || 0) === 1) presScore += 1;
  if (room.windowState === 'open') presScore += 1;
  if ((room.fliesLevel || 0) >= 3) presScore -= 2;
  presScore += Math.min(1, (Number(state.dailyAppearanceBonus) || 0) * 0.08);
  presScore = clampVal(presScore, 0, 20);

  const raw = Math.round(physScore + statsScore + presScore);

  // Tope sincronizado con la etapa física real (la barra nunca contradice el cuerpo)
  const stage = typeof getFedeVisualStage === 'function' ? getFedeVisualStage(app, p) : 'inicio';
  if (stage === 'inicio') return clampVal(raw, 0, 29);
  if (stage === 'relleno') return clampVal(raw, 30, 54);
  if (stage === 'intermedio') return clampVal(raw, 55, 79);
  return clampVal(raw, 80, 100);
}

function checkAndApplyMilestones() {
  gameState.glowUp = calculateRealGlowUp(gameState);

  const thresholds = [
    { pct: 15, id: "m15", text: "⭐ HITO 15%: ¡Primeros pasos consolidados!" },
    { pct: 30, id: "m30", text: "🔥 HITO 30%: ¡Etapa Relleno — el cambio ya se nota!" },
    { pct: 50, id: "m50", text: "⚡ HITO 50%: ¡A un paso de entrar en forma!" },
    { pct: 55, id: "m55", text: "💪 HITO 55%: ¡Etapa En Forma alcanzada!" },
    { pct: 80, id: "m80", text: "👑 HITO 80%: ¡Glow Up real desbloqueado!" },
    { pct: 95, id: "m95", text: "👑 HITO 95%+: ¡Versión plena y escena secreta desbloqueadas!" },
    { pct: 100, id: "m100", text: "💯 100% PERFECCIÓN TOTAL: ¡Lo lograste al máximo!" }
  ];

  let triggered = null;
  for (const t of thresholds) {
    if (gameState.glowUp >= t.pct && !gameState.milestones.includes(t.id)) {
      gameState.milestones.push(t.id);
      triggered = t.text;
    }
  }
  if (gameState.glowUp >= 95) {
    if (!gameState.flags) gameState.flags = {};
    if (!gameState.flags.secret100Unlocked) {
      gameState.flags.secret100Unlocked = true;
      gameState.flags.pendingSecret100Scene = true;
      try { localStorage.setItem('fede_secret_100_unlocked', '1'); } catch (_) {}
    }
  }

  const p = gameState.physique;
  if (p.bodyFat <= 68 && gameState.appearance.bellyLevel > 3) gameState.appearance.bellyLevel = 3;
  if (p.bodyFat <= 56 && gameState.appearance.bellyLevel > 2) gameState.appearance.bellyLevel = 2;
  if (p.bodyFat <= 45 && gameState.appearance.bellyLevel > 1) gameState.appearance.bellyLevel = 1;
  if (p.bodyFat <= 36 && gameState.appearance.bellyLevel > 0) gameState.appearance.bellyLevel = 0;

  if (p.bodyFat <= 64 && gameState.appearance.faceRoundness > 3) gameState.appearance.faceRoundness = 3;
  if (p.bodyFat <= 50 && gameState.appearance.faceRoundness > 2) gameState.appearance.faceRoundness = 2;
  if (p.bodyFat <= 38 && gameState.appearance.faceRoundness > 0) gameState.appearance.faceRoundness = 0;

  if (p.postureScore >= 40 && gameState.appearance.shoulderPosture === 'slouched') {
    gameState.appearance.shoulderPosture = 'neutral';
  }
  if (p.postureScore >= 60) {
    gameState.appearance.shoulderPosture = 'upright';
  }
  gameState.appearance.bodyType = deriveBodyArchetype(p);
  gameState.energy = clampVal(gameState.energy, 0, getMaxEnergy(gameState));

  for (const [npcId, rel] of Object.entries(gameState.relationships)) {
    rel.status = deriveRelationshipStatus(npcId, rel.affinity, rel.trust);
  }

  if (triggered) {
    showInlineToast(triggered);
  }

  detectBodyStageTransition();
}

const BODY_STAGE_ORDER = {
  inicio: 0,
  relleno: 1,
  intermedio: 2,
  glow_up: 3
};

const BODY_STAGE_SNAPSHOTS = {
  inicio: { bodyFat: 95, muscleMass: 0, strength: 28, endurance: 14, postureScore: 12, recovery: 45, fatigue: 0 },
  relleno: { bodyFat: 66, muscleMass: 18, strength: 38, endurance: 30, postureScore: 36, recovery: 50, fatigue: 0 },
  intermedio: { bodyFat: 52, muscleMass: 36, strength: 48, endurance: 48, postureScore: 55, recovery: 58, fatigue: 0 }
};

const BODY_EVOLUTION_CINEMATICS = {
  relleno: {
    fromStage: 'inicio',
    title: '✨ PRIMER CAMBIO FÍSICO',
    beforeLabel: 'ANTES • INICIO',
    afterLabel: 'AHORA • RELLENO',
    summary: 'Fede se mira al espejo y lo nota por primera vez: ya no es el mismo cuerpo sedentario del Día 1. Todavía falta, pero el motor ya arrancó.'
  },
  intermedio: {
    fromStage: 'relleno',
    title: '⚡ ¡NIVEL DESBLOQUEADO: EN FORMA!',
    beforeLabel: 'ANTES • RELLENO',
    afterLabel: 'AHORA • EN FORMA',
    summary: 'Los hombros, la postura y el abdomen ya hablan por sí solos. La ropa cae distinta y la gente empieza a mirar dos veces.'
  },
  glow_up: {
    fromStage: 'intermedio',
    title: '👑 TRANSFORMACIÓN COMPLETA',
    beforeLabel: 'ANTES • EN FORMA',
    afterLabel: 'AHORA • GLOW UP',
    summary: 'Treinta días de esfuerzo comprimidos en un reflejo irreconocible. Postura firme, físico trabajado y seguridad de sobra: versión final desbloqueada.'
  }
};

function detectBodyStageTransition() {
  if (typeof getFedeBodyBuildMeta !== 'function' || !gameState) return;
  if (!gameState.flags) gameState.flags = {};
  if (!gameState.seenCinematics) gameState.seenCinematics = {};

  const currentStage = getFedeBodyBuildMeta(gameState.appearance, gameState.physique).stage;
  const currentRank = BODY_STAGE_ORDER[currentStage] ?? 0;
  const prevStage = gameState.flags.lastBodyStage || 'inicio';
  const prevRank = BODY_STAGE_ORDER[prevStage] ?? 0;

  if (currentRank > prevRank) {
    gameState.flags.lastBodyStage = currentStage;
    const seenKey = `body_${currentStage}`;
    if (BODY_EVOLUTION_CINEMATICS[currentStage] && !gameState.seenCinematics[seenKey]) {
      // Marcar etapas intermedias salteadas para evitar múltiples popups seguidos
      Object.keys(BODY_STAGE_ORDER).forEach(st => {
        if ((BODY_STAGE_ORDER[st] ?? 0) < currentRank && st !== 'inicio') {
          gameState.seenCinematics[`body_${st}`] = true;
        }
      });
      gameState.flags.pendingBodyEvolutionStage = currentStage;
    }
  }
}

function flushPendingBodyEvolutionCinematic() {
  if (!gameState || !gameState.flags || !gameState.flags.pendingBodyEvolutionStage) return false;
  if (typeof openCompareCinematic !== 'function') return false;
  const targetStage = gameState.flags.pendingBodyEvolutionStage;
  const def = BODY_EVOLUTION_CINEMATICS[targetStage];
  if (!def) {
    gameState.flags.pendingBodyEvolutionStage = null;
    return false;
  }
  const seenKey = `body_${targetStage}`;
  if (gameState.seenCinematics?.[seenKey]) {
    gameState.flags.pendingBodyEvolutionStage = null;
    return false;
  }
  if (gameState.phase === 'INTRO') return false;

  const blockers = ['sleep-cinematic', 'blackout-cinematic', 'ending-screen', 'whatsapp-cinematic', 'compare-cinematic'];
  for (const id of blockers) {
    const el = document.getElementById(id);
    if (el && el.classList.contains('active')) return false;
  }

  gameState.flags.pendingBodyEvolutionStage = null;
  if (!gameState.seenCinematics) gameState.seenCinematics = {};
  gameState.seenCinematics[seenKey] = true;
  if (typeof saveGame === 'function') saveGame();

  const beforePhys = BODY_STAGE_SNAPSHOTS[def.fromStage] || INITIAL_PHYSIQUE;
  const beforeSVG = renderFedeSVG(gameState.appearance, 'idle', beforePhys);
  const afterSVG = renderFedeSVG(gameState.appearance, 'confident', gameState.physique);

  openCompareCinematic(
    def.title,
    def.afterLabel,
    def.summary,
    () => {
      if (typeof renderGame === 'function') renderGame();
    },
    {
      beforeLabel: def.beforeLabel,
      beforeSVG,
      afterSVG,
      evolutionStage: targetStage
    }
  );
  return true;
}

function flushPendingSecret100Scene() {
  if (!gameState?.flags?.pendingSecret100Scene) return false;
  if (typeof openSecret100LegendScene !== 'function') return false;
  if (gameState.phase === 'INTRO') return false;
  const blockers = ['sleep-cinematic', 'blackout-cinematic', 'whatsapp-cinematic', 'compare-cinematic', 'admin-modal', 'phone-modal', 'closet-modal', 'stats-modal', 'minigame-modal'];
  for (const id of blockers) {
    const el = document.getElementById(id);
    if (el && el.classList.contains('active')) return false;
  }
  gameState.flags.pendingSecret100Scene = false;
  if (typeof saveGame === 'function') saveGame();
  openSecret100LegendScene();
  return true;
}
/* ============================================================================
   12. RENDERIZADO PRINCIPAL, ECONOMÍA, TURNOS Y ENERGÍA POR RESISTENCIA
   ============================================================================ */
let actionLock = false;

function isWorldExplorationAllowed() {
  return gameState.phase === 'FREE_TIME' && gameState.day < 30;
}


function getEmergencyZeroChoice() {
  return {
    label: 'Ahorrar hoy sin gastar ($0)',
    icon: 'mirror_plan',
    actionScene: 'bedroom',
    actionText: '💡 Fede decide cuidar el bolsillo y ordenar sus cuentas...',
    fxType: 'none',
    glowDelta: 1,
    moneyDelta: 0,
    energyDelta: -2,
    statsDelta: { constancia: 2 },
    resultText: 'No gastó dinero que no tenía. Podés trabajar en tiempo libre (Casa, Parque, Cafetería o Centro Comercial) para juntar más plata.'
  };
}

function goHomeQuick() {
  if (!isWorldExplorationAllowed()) return;
  if (gameState.location === 'casa') {
    showInlineToast('🏠 Ya estás en casa.');
    return;
  }
  if (gameState.location === 'bano') {
    gameState.location = 'casa';
    saveGame();
    renderGame();
    showInlineToast('🏠 Volviste del baño a tu habitación.');
    return;
  }
  const duration = getTravelDuration(gameState.location, 'casa');
  AudioFX.click();
  if (duration > getTimeRemainingInDay()) {
    // Fallback de seguridad: si el día ya está terminando, Fede vuelve a casa
    // para no bloquear la partida. No habilita ninguna otra actividad.
    gameState.clockMinutes = DAY_END_MINUTES;
    syncClockState(gameState);
    gameState.location = 'casa';
    saveGame();
    renderGame();
    showInlineToast('🌙 Se hizo tardísimo. Fede tomó el regreso de emergencia y volvió a casa; ya no queda tiempo para más actividades.');
    return;
  }
  spendGameTime(duration, 'volver a casa');
  gameState.location = 'casa';
  saveGame();
  renderGame();
  showInlineToast(`🏠 Volviste a casa. El viaje llevó ${formatDuration(duration)}.`);
}

function advanceDaytimeSlot() {
  if (!isWorldExplorationAllowed()) return;
  syncClockState(gameState);
  const currentIndex = gameState.timeOfDayIndex;
  if (currentIndex >= 2) {
    showInlineToast('Ya es de noche. Volvé a Casa para dormir y pasar al día siguiente.');
    return;
  }
  const target = SLOT_START_MINUTES[currentIndex + 1];
  const skipped = Math.max(0, target - getClockMinutes());
  if (skipped <= 0) {
    syncClockState(gameState);
    renderGame();
    return;
  }
  AudioFX.click();
  gameState.clockMinutes = target;
  syncClockState(gameState);
  saveGame();
  renderGame();
  if (document.getElementById('world-modal').classList.contains('active')) {
    switchWorldTab(activeWorldTab);
  }
  showInlineToast(`⏭️ Pasaste a ${TIME_SLOTS[gameState.timeOfDayIndex]}. Se saltaron ${formatDuration(skipped)} que quedaban del turno anterior.`);
  checkAndTriggerContextualEvent();
}

function advanceToDecision() {
  AudioFX.click();
  gameState.phase = 'DECISION';
  saveGame();
  renderGame();
}

function selectOption(opt) {
  if (gameState.phase !== 'DECISION' || actionLock) return;
  const ep = EPISODES[gameState.day - 1];
  const choice = opt === 'A' ? ep.choiceA : (opt === 'B' ? ep.choiceB : getEmergencyZeroChoice());

  const cost = choice.moneyDelta < 0 ? Math.abs(choice.moneyDelta) : 0;
  if (gameState.money < cost) {
    showInlineToast(`Te faltan $${cost - gameState.money}. Trabajá en tiempo libre para pagarlo.`);
    return;
  }
  const actionMinutes = getEpisodeActionDuration(ep, opt, choice);
  if (!canSpendGameTime(actionMinutes, 'la misión de hoy')) return;

  actionLock = true;
  AudioFX.click();

  gameState.selectedOption = opt;
  gameState.phase = 'ACTION';
  renderGame();
  spawnActionFX(choice.fxType);

  setTimeout(() => {
    applyConsequences(ep, choice, opt);
    gameState.phase = 'RESULT';
    actionLock = false;
    AudioFX.success();
    saveGame();
    renderGame();
  }, 1500);
}

function spawnActionFX(type) {
  const fxLayer = document.getElementById('fx-layer');
  fxLayer.innerHTML = '';
  if (!type || type === 'none') return;
  for (let i = 0; i < 9; i++) {
    const el = document.createElement('div');
    el.style.left = `${22 + Math.random() * 56}%`;
    el.style.bottom = `${25 + Math.random() * 35}%`;
    el.style.animationDelay = `${i * 0.1}s`;
    if (type === 'bubbles') {
      el.className = 'fx-bubble';
      const sz = 11 + Math.random() * 13;
      el.style.width = `${sz}px`;
      el.style.height = `${sz}px`;
    } else {
      el.className = 'fx-sparkle';
      el.textContent = '✨';
    }
    fxLayer.appendChild(el);
  }
  setTimeout(() => { fxLayer.innerHTML = ''; }, 1700);
}

function applyConsequences(ep, choice, opt) {
  const { dynApp, dynPhys, dynStats, dynRel, dynResultText } = getDynamicChoicePatch(ep, choice, gameState);
  const actionMinutes = getEpisodeActionDuration(ep, opt, choice);
  spendGameTime(actionMinutes, 'la misión de hoy');

  gameState.glowUp = clampVal(gameState.glowUp + (choice.glowDelta || 0), 0, 100);
  const moneyDelta = choice.moneyDelta || 0;
  gameState.money = Math.max(0, gameState.money + moneyDelta);
  recordFinancialTransaction(`${ep.title}: ${moneyDelta > 0 ? 'recompensa' : 'gasto'}`, moneyDelta, 'story');
  gameState.energy = clampVal(gameState.energy + (choice.energyDelta || 0), 0, getMaxEnergy(gameState));

  for (const [statKey, delta] of Object.entries(dynStats)) {
    if (gameState.stats[statKey] !== undefined) {
      gameState.stats[statKey] = clampVal(gameState.stats[statKey] + delta, 0, 100);
    }
  }

  for (const [pKey, pDelta] of Object.entries(dynPhys)) {
    if (gameState.physique[pKey] !== undefined) {
      gameState.physique[pKey] = clampVal(gameState.physique[pKey] + pDelta, 0, 100);
    }
  }

  if (Object.keys(dynApp).length) {
    Object.assign(gameState.appearance, dynApp);
  }

  if (Array.isArray(choice.itemPatch)) {
    choice.itemPatch.forEach(itemId => {
      if (!gameState.inventory.includes(itemId)) gameState.inventory.push(itemId);
    });
  }

  if (choice.roomPatch) {
    Object.assign(gameState.roomState, choice.roomPatch);
  }

  if (choice.flagPatch) {
    Object.assign(gameState.flags, choice.flagPatch);
  }

  for (const [rk, rv] of Object.entries(dynRel)) {
    gameState.relationshipState[rk] = (gameState.relationshipState[rk] || 0) + rv;
    if (rk === 'camiAffinity') {
      gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + rv * 3, -50, 100);
    }
    if (rk === 'groupBond') {
      gameState.relationships.gonza.affinity = clampVal(gameState.relationships.gonza.affinity + rv * 2, -50, 100);
      gameState.relationships.lucas.affinity = clampVal(gameState.relationships.lucas.affinity + rv * 2, -50, 100);
    }
  }

  gameState.history.push({ day: ep.day, option: opt, glowDelta: choice.glowDelta, resolvedText: dynResultText });
  checkAndApplyMilestones();
}

function finishEpisodeResult() {
  AudioFX.click();
  const ep = EPISODES[gameState.day - 1];

  if (ep && ep.day === 3 && !gameState.roomState.windowDecisionDone) {
    gameState.phase = 'ROOM_WINDOW_DECISION';
    saveGame();
    renderGame();
    return;
  }

  const enterDayFree = () => {
    if (ep.day === 29) {
      gameState.clockMinutes = Math.max(getClockMinutes(), AFTERNOON_END_MINUTES);
    }
    syncClockState(gameState);
    gameState.phase = 'FREE_TIME';
    saveGame();
    renderGame();
    checkAndTriggerContextualEvent();
  };

  if (ep.cinematicPost === 'DAY15_COMPARE' && !gameState.seenCinematics.day15) {
    gameState.seenCinematics.day15 = true;
    openCompareCinematic(
      '⚡ MITAD DEL CAMINO (DÍA 15)',
      'DÍA 15 • HOY',
      'Mirá tu evolución real hasta hoy, producto de tus entrenamientos, descanso y hábitos.',
      enterDayFree
    );
    return;
  }

  if (ep.cinematicPost === 'DAY29_NIGHT' && !gameState.seenCinematics.day29) {
    gameState.seenCinematics.day29 = true;
    openCompareCinematic(
      '🌙 LA NOCHE ANTERIOR (DÍA 29)',
      'DÍA 29 • MAÑANA ES EL DÍA',
      'Mirá de dónde arrancaste el Día 1 y cómo llegás a las puertas del reencuentro.',
      enterDayFree
    );
    return;
  }

  enterDayFree();
}

function chooseRoomWindow(choice) {
  if (gameState.phase !== 'ROOM_WINDOW_DECISION' || gameState.roomState.windowDecisionDone) return;
  if (!['open', 'closed'].includes(choice)) return;
  if (!canSpendGameTime(10, 'resolver la ventilación del cuarto')) return;
  AudioFX.click();
  spendGameTime(10, 'abrir o mantener cerrada la ventana');
  const room = gameState.roomState;
  room.windowState = choice;
  room.windowDecisionDone = true;
  if (choice === 'open') {
    room.lightingState = 'daylight';
    if (room.cleaningApproach === 'deep') {
      room.fliesLevel = 0;
      room.odorLevel = 0;
    } else {
      room.fliesLevel = Math.max(1, room.fliesLevel - 2);
      room.odorLevel = Math.max(1, room.odorLevel - 3);
    }
  } else {
    room.lightingState = room.lightingState === 'warm_cozy' ? 'warm_cozy' : 'cave_blue';
    if (room.cleaningApproach === 'deep') {
      room.fliesLevel = Math.min(1, room.fliesLevel);
      room.odorLevel = Math.max(2, room.odorLevel);
    } else {
      room.fliesLevel = Math.max(3, room.fliesLevel);
      room.odorLevel = Math.max(4, room.odorLevel);
    }
  }
  gameState.phase = 'ROOM_WINDOW_RESULT';
  saveGame();
  renderGame();
  AudioFX.success();
}

function finishRoomWindowResult() {
  if (gameState.phase !== 'ROOM_WINDOW_RESULT') return;
  AudioFX.click();
  gameState.phase = 'FREE_TIME';
  saveGame();
  renderGame();
  showInlineToast(gameState.roomState.windowState === 'open' ? '🌬️ La habitación respira. ¡Se fueron las moscas!' : '🪟 La ventana sigue cerrada. Podés cambiar el ambiente con futuras mejoras.');
}

let sleepTransitionLock = false;

function sleepAndNextDay(forceConfirm = false) {
  if (sleepTransitionLock || actionLock || gameState.day >= 30 || gameState.phase !== 'FREE_TIME') return;
  if (gameState.location !== 'casa') {
    AudioFX.impact();
    const locName = LOCATION_CATALOG[gameState.location]?.name || 'este lugar';
    const msg = gameState.location === 'bano'
      ? '¡Pará! No te vas a dormir en la bañera. ¡Andá a tu pieza en Casa, pa!'
      : `¡Pará! No podés dormir como los vagabundos en ${locName}. ¡Volvé a casa, pa!`;

    document.getElementById('speaker-name').textContent = 'FEDE';
    document.getElementById('speech-text').textContent = msg;
    showInlineToast(msg);
    return;
  }

  const maxE = getMaxEnergy(gameState);
  if (!forceConfirm && gameState.timeOfDayIndex < 2 && gameState.energy >= Math.round(maxE * 0.55) && typeof openSleepConfirmModal === 'function') {
    openSleepConfirmModal();
    return;
  }

  AudioFX.sleep();
  sleepTransitionLock = true;

  const overlay = document.getElementById('sleep-cinematic');
  const sceneEl = overlay ? overlay.querySelector('.sleep-cinematic-scene') : null;
  if (sceneEl) sceneEl.classList.add('has-real-bed');
  document.getElementById('sleep-cinematic-fede').innerHTML = typeof renderFedeSleepingBedScene === 'function'
    ? renderFedeSleepingBedScene(gameState.appearance, gameState.physique, { mode: 'night' })
    : renderFedeSVG(gameState.appearance, 'idle', gameState.physique);
  document.getElementById('sleep-cinematic-title').textContent = 'LA NOCHE TERMINA';
  document.getElementById('sleep-cinematic-caption').textContent = 'Fede se acomoda para descansar.';
  overlay.classList.remove('sleep-visible', 'sleep-dawn', 'sleep-exit');
  overlay.classList.add('active');
  requestAnimationFrame(() => overlay.classList.add('sleep-visible'));

  setTimeout(() => {
    const nextDay = gameState.day + 1;
    overlay.classList.add('sleep-dawn');
    document.getElementById('sleep-cinematic-title').textContent = `AMANECER • DÍA ${nextDay}`;
    document.getElementById('sleep-cinematic-caption').textContent = 'Una nueva mañana llega. Fede está listo para seguir adelante.';

    const afterTransition = advanceToNextDayAfterSleep();
    setTimeout(() => {
      overlay.classList.add('sleep-exit');
      setTimeout(() => {
        overlay.classList.remove('active', 'sleep-visible', 'sleep-dawn', 'sleep-exit');
        sleepTransitionLock = false;
        if (afterTransition) afterTransition();
      }, 700);
    }, 1000);
  }, 1500);
}

function advanceToNextDayAfterSleep() {
  finalizeDayPrivateLive(); // los NPCs se despiden y duermen antes de cambiar el día
  gameState.day += 1;
  gameState.clockMinutes = DAY_START_MINUTES;
  gameState.timeOfDayIndex = 0;
  gameState.location = 'casa';
  gameState.phase = 'INTRO';
  gameState.selectedOption = null;
  gameState.chattedToday = {};
  gameState.contactedToday = {};
  gameState.coffeeTodayCount = 0;
  gameState.dailyAppearanceBonus = 0;
  gameState.dailyActivityUses = { home: {}, bathroom: {}, jobs: {} };
  const arrivedDeliveries = processPendingDeliveries();

  syncUnlockedLocationsByDay(gameState);

  const maxE = getMaxEnergy(gameState);
  const rec = gameState.physique.recovery ?? 45;
  const fat = gameState.physique.fatigue ?? 0;
  const roomBonus = (gameState.roomState.roomCleanliness >= 2 ? 10 : 3) +
    (gameState.roomState.decorations.includes('fresh_bedding') ? 5 : 0) +
    (gameState.roomState.windowState === 'open' ? 2 : 0);
  const recoveryRatio = 0.45 + (rec / 100) * 0.25;
  const fatiguePenalty = fat >= 75 ? 8 : (fat >= 55 ? 4 : 0);
  const regen = Math.max(28, Math.round(maxE * recoveryRatio) + roomBonus - fatiguePenalty);
  const fatigueRelief = 18 + Math.round(rec * 0.18) + roomBonus;

  gameState.energy = clampVal(gameState.energy + regen, 0, maxE);
  gameState.physique.fatigue = clampVal(fat - fatigueRelief, 0, 100);
  const recGain = gameState.roomState.roomCleanliness >= 3 ? 3 : (gameState.roomState.roomCleanliness >= 2 ? 2 : 1);
  gameState.physique.recovery = clampVal(rec + recGain, 0, 100);
  checkAndApplyMilestones();

  saveGame();

  if (typeof processDailyParentsAndSanti === 'function') {
    processDailyParentsAndSanti(gameState.day);
  }

  if (CAMI_PRIVATE_CHATS[gameState.day] && !gameState.flags.camiChatsDone[gameState.day]) {
    return () => maybeTriggerCamiPrivateChat(gameState.day, () => {
      renderGame();
      if (arrivedDeliveries && arrivedDeliveries.length) showInlineToast(`📦 Llegó tu pedido: ${arrivedDeliveries.join(', ')}. Ya está disponible en casa.`);
    });
  }

  const nextEp = EPISODES[gameState.day - 1];
  if (nextEp && nextEp.cinematicIntro === 'DAY20_WHATSAPP' && !gameState.seenCinematics.day20) {
    gameState.seenCinematics.day20 = true;
    saveGame();
    return () => playWhatsAppCinematic([
      { sender: 'Gonza', text: '¡Faltan 10 días para el reencuentro gente! 🥩🔥' },
      { sender: 'Lucas', text: '¿Cómo andará Fede? Hace rato que no nos vemos.' },
      { sender: 'Cami', text: '¡Me dijo que va! Qué bueno que se sume Fede 😄', highlight: true }
    ], () => renderGame());
  }

  renderGame();
  return arrivedDeliveries && arrivedDeliveries.length
    ? () => showInlineToast(`📦 Llegó tu pedido: ${arrivedDeliveries.join(', ')}. Ya está disponible en casa.`)
    : null;
}

/* ============================================================================
   13. VIAJE, TRABAJOS, ACTIVIDADES Y MINIJUEGOS
   ============================================================================ */
function recordFinancialTransaction(description, amount, type = 'other') {
  const value = Number(amount);
  if (!Number.isFinite(value) || value === 0) return;
  if (!Array.isArray(gameState.transactions)) gameState.transactions = [];
  gameState.transactions.push({
    day: gameState.day,
    time: formatClock(),
    description,
    amount: Math.round(value),
    type
  });
  if (gameState.transactions.length > 100) {
    gameState.transactions.splice(0, gameState.transactions.length - 100);
  }
}

function travelToLocation(locId) {
  if (!isWorldExplorationAllowed()) return;
  const meta = LOCATION_CATALOG[locId];
  if (!meta) return;

  const check = getLocationStatus(locId, gameState);
  if (check.status !== LOCATION_STATES.AVAILABLE) {
    showInlineToast(check.reason);
    return;
  }

  const travelMinutes = getTravelDuration(gameState.location, locId);
  if (!canSpendGameTime(travelMinutes, `viajar a ${meta.name}`)) return;
  const arrivalTime = getClockMinutes() + travelMinutes;
  const arrivalSlot = TIME_SLOTS[getTimeSlotIndex(arrivalTime)];
  if (!meta.availableTimes.includes(arrivalSlot)) {
    showInlineToast(`${meta.name} cierra antes de que llegues. Llegarías a las ${formatClock(arrivalTime)}; probá en otro turno.`);
    return;
  }

  if (gameState.energy < meta.travelEnergyCost) {
    showInlineToast('No te alcanza la energía para ir hasta allá. Descansá o dormí en casa.');
    return;
  }

  if (gameState.money < meta.travelMoneyCost) {
    showInlineToast('No te alcanza el dinero para viajar.');
    return;
  }

  AudioFX.click();
  spendGameTime(travelMinutes, `viajar a ${meta.name}`);
  gameState.location = locId;
  gameState.energy = clampVal(gameState.energy - meta.travelEnergyCost, 0, getMaxEnergy(gameState));
  gameState.money = Math.max(0, gameState.money - meta.travelMoneyCost);
  recordFinancialTransaction(`Viaje a ${meta.name}`, -meta.travelMoneyCost, 'travel');

  closeModal('world-modal');
  saveGame();
  renderGame();
  if (travelMinutes > 0) showInlineToast(`Llegaste a ${meta.name}. Viaje: ${formatDuration(travelMinutes)}.`);
  checkAndTriggerContextualEvent();
}

function showInlineToast(msg) {
  const toast = document.getElementById('milestone-toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3100);
}

function setGymShift(newShift) {
  if (!TIME_SLOTS.includes(newShift)) return;
  if (newShift === 'Tarde' && gameState.flags?.camiStoppedGoingSameGym) {
    showInlineToast('Por ahora evitás el turno Tarde para no cruzarte a Cami. Se vuelve a liberar después de verla en la Cafetería.');
    return;
  }
  AudioFX.success();
  gameState.routines.gymShift = newShift;
  if (newShift === 'Mañana') {
    gameState.flags.changedGymShiftToMorning = true;
  }
  saveGame();
  renderGame();
  switchWorldTab('places');
}

let activeWorldTab = 'places';
function openWorldModal(tab = 'places') {
  if (!isWorldExplorationAllowed()) {
    showInlineToast('No podés abrir el mapa durante una escena narrativa.');
    return;
  }
  AudioFX.click();
  activeWorldTab = tab;
  switchWorldTab(tab);
  document.getElementById('world-modal').classList.add('active');
}


function hasAnyInventoryItem(ids) {
  return (ids || []).some(id => gameState.inventory.includes(id));
}


function playHomeActionAnimation(actionKey, bannerText, fxType, onDone) {
  if (actionLock) return;
  actionLock = true;
  closeModal('world-modal');

  const charLayer = document.getElementById('character-layer');
  const npcLayer = document.getElementById('npc-layer');
  const homeStage = document.getElementById('home-action-stage');
  const speechBubble = document.getElementById('speech-bubble');
  const actionBanner = document.getElementById('action-banner');

  speechBubble.style.display = 'none';
  actionBanner.style.display = 'block';
  actionBanner.textContent = bannerText;

  charLayer.style.display = 'none';
  if (npcLayer) npcLayer.style.display = 'none';
  homeStage.innerHTML = renderFedeHomeActionSVG(actionKey, gameState.appearance, gameState.physique);
  homeStage.classList.add('active');
  spawnActionFX(fxType || 'sparkles');

  setTimeout(() => {
    homeStage.classList.remove('active');
    homeStage.innerHTML = '';
    charLayer.style.display = 'flex';
    if (npcLayer) npcLayer.style.display = '';
    actionBanner.style.display = 'none';
    speechBubble.style.display = 'block';
    actionLock = false;
    if (typeof onDone === 'function') onDone();
  }, 1850);
}

const ACTION_FX_MAP = {
  quickShower: 'bubbles',
  fullShower: 'bubbles',
  teeth: 'bubbles',
  faceWash: 'bubbles',
  laundry: 'bubbles',
  gaming: 'none',
  nap: 'none'
};

function performDailyActivity(scope, id) {
  if (!isWorldExplorationAllowed() || actionLock) return;
  if ((scope === 'home' && gameState.location !== 'casa') || (scope === 'bathroom' && gameState.location !== 'bano')) return;
  const def = DAILY_ACTIVITY_DEFS[scope]?.[id];
  if (!def) return;
  if (!gameState.dailyActivityUses) gameState.dailyActivityUses = { home: {}, bathroom: {} };
  if (!gameState.dailyActivityUses[scope]) gameState.dailyActivityUses[scope] = {};
  const uses = gameState.dailyActivityUses[scope];
  const usedKey = def.limitKey || id;
  if ((uses[usedKey] || 0) >= (def.limit ?? 1)) { showInlineToast('Ya completaste esta actividad por hoy.'); return; }
  if (def.requiredItem && !gameState.inventory.includes(def.requiredItem)) { showInlineToast('Necesitás ese producto. Compralo presencialmente en una tienda.'); return; }
  if (def.requiredAny && !hasAnyInventoryItem(def.requiredAny)) { showInlineToast('Necesitás comprar un producto de cuidado capilar.'); return; }
  if (def.requiredFood && !(gameState.foodStock[def.requiredFood] > 0)) { showInlineToast(`No te queda ${def.requiredFood === 'ingredients' ? 'ingredientes' : 'snacks'}. Compralos en el supermercado.`); return; }
  if (gameState.money < (def.moneyCost || 0)) { showInlineToast('No tenés dinero suficiente.'); return; }
  if (gameState.energy < (def.energyCost || 0)) { showInlineToast('No tenés energía suficiente. Descansá o elegí una actividad más ligera.'); return; }
  if (!canSpendGameTime(def.duration, def.title)) return;

  AudioFX.click();
  playHomeActionAnimation(id, `${def.title}...`, ACTION_FX_MAP[id] || 'sparkles', () => {
    AudioFX.success();
    spendGameTime(def.duration, def.title);
    gameState.money -= (def.moneyCost || 0);
    recordFinancialTransaction(def.title.replace(/^[^ ]+ /, ''), -(def.moneyCost || 0), 'activity');
    if (def.consumeFood) gameState.foodStock[def.consumeFood] = Math.max(0, gameState.foodStock[def.consumeFood] - 1);
    gameState.energy = clampVal(gameState.energy - (def.energyCost || 0) + (def.energyGain || 0), 0, getMaxEnergy(gameState));
    uses[usedKey] = (uses[usedKey] || 0) + 1;
    if (typeof def.effect === 'function') def.effect(gameState);
    checkAndApplyMilestones();
    saveGame();
    renderGame();
    showInlineToast(`${def.message} ⏱️ ${formatDuration(def.duration)} • ${formatClock()}.`);
  });
}


function finishWorkJobWithTier(jobType, tier) {
  const payout = calculateWorkPayout(jobType, tier, gameState);
  if (!payout) return;
  if (!gameState.dailyActivityUses) gameState.dailyActivityUses = { home: {}, bathroom: {}, jobs: {} };
  if (!gameState.dailyActivityUses.jobs) gameState.dailyActivityUses.jobs = {};
  if ((gameState.dailyActivityUses.jobs[jobType] || 0) >= 1) {
    showInlineToast('Ya hiciste este turno laboral hoy.');
    return;
  }
  if (!canSpendGameTime(payout.minutes, 'completar este trabajo')) return;
  if (gameState.energy < payout.energyCost) {
    showInlineToast(`Necesitás ${payout.energyCost} de energía para este trabajo.`);
    return;
  }

  const tierLabels = { perfect: '🌟 RENDIMIENTO PERFECTO', great: '🔥 MUY BUEN TURNO', good: '👍 TURNO CUMPLIDO' };
  const iconMap = { freelance: '💻', delivery: '🚲', barista: '☕', promo: '🛍️' };
  const jobLabelMap = {
    freelance: 'Trabajo desde PC',
    delivery: 'Reparto / Paseo de perros',
    barista: 'Turno barra cafetería',
    promo: 'Encargo comercial'
  };

  AudioFX.success();
  spendGameTime(payout.minutes, 'completar este trabajo');
  gameState.dailyActivityUses.jobs[jobType] = 1;
  gameState.energy = clampVal(gameState.energy - payout.energyCost, 0, getMaxEnergy(gameState));
  gameState.physique.fatigue = clampVal((gameState.physique.fatigue || 0) + payout.fatigue, 0, 100);
  gameState.money += payout.totalPay;

  if (jobType === 'freelance' && payout.waBonus > 0 && gameState.whatsappState?.waBoosts) {
    gameState.whatsappState.waBoosts.freelanceBonus = 0;
  }

  const rewards = payout.statRewards || {};
  if (rewards.constancia) gameState.stats.constancia = clampVal(gameState.stats.constancia + rewards.constancia, 0, 100);
  if (rewards.intelecto) gameState.stats.intelecto = clampVal(gameState.stats.intelecto + rewards.intelecto, 0, 100);
  if (rewards.social) gameState.stats.social = clampVal(gameState.stats.social + rewards.social, 0, 100);
  if (rewards.confianza) gameState.stats.confianza = clampVal(gameState.stats.confianza + rewards.confianza, 0, 100);
  if (rewards.endurance) gameState.physique.endurance = clampVal(gameState.physique.endurance + rewards.endurance, 0, 100);
  if (rewards.bodyFatDelta) gameState.physique.bodyFat = clampVal(gameState.physique.bodyFat + rewards.bodyFatDelta, 0, 100);

  const bonusParts = [];
  if (payout.skillBonus > 0) bonusParts.push(`+$${payout.skillBonus} bono habilidad`);
  if (payout.waBonus > 0) bonusParts.push(`+$${payout.waBonus} dato Marcos`);
  const payBreakdown = bonusParts.length ? ` ($${payout.basePay} base + ${bonusParts.join(' + ')})` : '';
  recordFinancialTransaction(`${jobLabelMap[jobType]}${payout.skillBonus > 0 ? ' (bono)' : ''}`, payout.totalPay, 'work');

  checkAndApplyMilestones();
  saveGame();
  renderGame();
  if (document.getElementById('world-modal').classList.contains('active')) {
    switchWorldTab('activities');
  }

  const statBits = [];
  if (rewards.constancia) statBits.push(`+${rewards.constancia} Constancia`);
  if (rewards.intelecto) statBits.push(`+${rewards.intelecto} Intelecto`);
  if (rewards.social) statBits.push(`+${rewards.social} Social`);
  if (rewards.confianza) statBits.push(`+${rewards.confianza} Confianza`);
  if (rewards.endurance) statBits.push(`+${rewards.endurance} Resistencia`);
  if (rewards.bodyFatDelta) statBits.push(`${rewards.bodyFatDelta}% Grasa`);

  const finalMsg = `${iconMap[jobType]} ${tierLabels[payout.tier]} • +$${payout.totalPay}${payBreakdown} • ${statBits.join(', ')} • ⏱️ ${formatDuration(payout.minutes)}.`;
  if (['freelance', 'delivery', 'barista'].includes(jobType) && typeof playHomeActionAnimation === 'function' && !actionLock) {
    const banners = {
      freelance: '💻 Cerrando entrega freelance en la PC...',
      delivery: '🚲 Terminando últimas cuadras de reparto...',
      barista: '☕ Limpiando la cafetera tras la hora pico...'
    };
    playHomeActionAnimation(jobType, banners[jobType], 'sparkles', () => {
      if (!checkAndTriggerContextualEvent()) showInlineToast(finalMsg);
    });
  } else if (!checkAndTriggerContextualEvent()) {
    showInlineToast(finalMsg);
  }
}

function doWorkJob(jobType) {
  if (actionLock) return;
  const spec = getWorkJobSpec(jobType, gameState);
  if (!spec) return;
  if (gameState.location !== spec.location) {
    showInlineToast('Este trabajo solo puede realizarse presencialmente en su lugar correspondiente.');
    return;
  }
  if (hasWorkedJobToday(jobType, gameState)) {
    showInlineToast(`Ya hiciste tu turno de ${spec.shortLabel} hoy. Probá otro rubro o descansá.`);
    return;
  }
  if (jobType === 'promo' && gameState.stats.estilo < 28 && gameState.stats.confianza < 28) {
    showInlineToast('Requiere Estilo 28+ o Confianza 28+ para el puesto comercial.');
    return;
  }
  if (gameState.energy < spec.energyCost) {
    showInlineToast(`Necesitás ${spec.energyCost} de energía para este trabajo.`);
    return;
  }
  if (!canSpendGameTime(spec.minutes, 'completar este trabajo')) return;

  closeModal('world-modal');
  openWorkMinigame(jobType);
}

function openWorkMinigame(jobType) {
  cleanupGymListeners();
  AudioFX.click();
  const spec = getWorkJobSpec(jobType, gameState);
  if (!spec) return;

  if (jobType === 'freelance') {
    const TOTAL_TIME = 14.0;
    let streak = 0;
    let timeLeft = TOTAL_TIME;
    let finished = false;
    let transitionLock = false;
    let timerId = null;
    let nextTimerId = null;
    let board = createServerCircuitPuzzle();
    let evalState = evaluateServerCircuit(board);

    const cleanup = () => {
      if (timerId) { clearInterval(timerId); timerId = null; }
      if (nextTimerId) { clearTimeout(nextTimerId); nextTimerId = null; }
    };
    activeMinigameCleanup = cleanup;

    const finalize = () => {
      if (finished) return;
      finished = true;
      cleanup();
      activeMinigameCleanup = null;
      const tier = evaluateServerStreakToTier(streak);
      closeMinigame();
      finishWorkJobWithTier('freelance', tier);
    };

    const getPipeSvgInner = (shape) => {
      const pathD = shape === 'corner'
        ? 'M40 0 L40 40 L80 40'
        : (shape === 'tee' ? 'M40 0 L40 80 M40 40 L80 40' : 'M40 0 L40 80');
      return `
        <path class="mg-pipe-casing" d="${pathD}" fill="none" stroke-linecap="butt" stroke-linejoin="round" />
        <path class="mg-pipe-core" d="${pathD}" fill="none" stroke-linecap="butt" stroke-linejoin="round" />
        <circle class="mg-pipe-hub" cx="40" cy="40" r="7" />
      `;
    };

    const syncBoardVisuals = () => {
      const liveSet = new Set(evalState.energizedIndices);
      const tileEls = document.querySelectorAll('#mg-pipe-grid .mg-pipe-btn');
      tileEls.forEach((btn, idx) => {
        const t = board.tiles[idx];
        const isLive = liveSet.has(idx);
        btn.classList.toggle('is-live', isLive);
        btn.setAttribute('aria-pressed', isLive ? 'true' : 'false');
        const svg = btn.querySelector('.mg-pipe-svg');
        if (svg && t) {
          svg.style.transform = `rotate(${(t.visualSteps || 0) * 90}deg)`;
        }
      });

      const outPort = document.getElementById('mg-port-out');
      const statusEl = document.getElementById('mg-server-state');
      const rackEl = document.getElementById('mg-server-rack');
      const streakEl = document.getElementById('mg-server-streak');
      if (outPort) outPort.classList.toggle('is-online', evalState.connectedToOut);
      if (rackEl) rackEl.classList.toggle('is-solved', evalState.connectedToOut);
      if (streakEl) streakEl.textContent = String(streak);
      if (statusEl) {
        statusEl.textContent = evalState.connectedToOut ? 'EN LÍNEA · ¡CONECTADO!' : 'SIN CONEXIÓN';
        statusEl.classList.toggle('is-online', evalState.connectedToOut);
      }
    };

    const renderBoardShell = () => {
      const inPortHTML = [0, 1, 2].map((r) => (
        r === board.inRow
          ? `<div class="mg-port-slot is-in is-online" aria-label="Entrada de datos fila ${r + 1}">⚡<span>IN</span></div>`
          : `<div class="mg-port-slot is-empty" aria-hidden="true">·</div>`
      )).join('');

      const outPortHTML = [0, 1, 2].map((r) => (
        r === board.outRow
          ? `<div id="mg-port-out" class="mg-port-slot is-out ${evalState.connectedToOut ? 'is-online' : ''}" aria-label="Servidor salida fila ${r + 1}">☕<span>OUT</span></div>`
          : `<div class="mg-port-slot is-empty" aria-hidden="true">·</div>`
      )).join('');

      const cellsHTML = board.tiles.map((t, idx) => (
        `<button type="button" class="mg-pipe-btn" data-idx="${idx}" onclick="window.__mgServerTap(${idx})" aria-label="Rotar nodo ${idx + 1}">
          <svg class="mg-pipe-svg" viewBox="0 0 80 80" style="transform: rotate(${(t.visualSteps || 0) * 90}deg)">
            ${getPipeSvgInner(t.shape)}
          </svg>
        </button>`
      )).join('');

      const pct = Math.max(0, Math.min(100, (timeLeft / TOTAL_TIME) * 100));
      document.getElementById('mg-title').textContent = `🔌 FLUJO EN RED ($${spec.minTotalPay}–$${spec.maxTotalPay})`;
      document.getElementById('mg-body').innerHTML = `
        <div class="mg-work-meta">
          <span>Racha: <strong id="mg-server-streak">${streak}</strong> / 3 (Oro)</span>
          <span id="mg-work-timer" class="mg-tabular">${timeLeft.toFixed(1)}s</span>
        </div>
        <div class="mg-timer-track"><div id="mg-timer-fill" class="mg-timer-fill" style="width:${pct}%"></div></div>
        <div id="mg-server-rack" class="mg-server-rack">
          <div class="mg-server-bar">
            <span>SERVIDOR JAVA-NET</span>
            <span id="mg-server-state" class="mg-server-state">SIN CONEXIÓN</span>
          </div>
          <div class="mg-rack-stage">
            <div class="mg-port-col">${inPortHTML}</div>
            <div id="mg-pipe-grid" class="mg-pipe-grid">${cellsHTML}</div>
            <div class="mg-port-col">${outPortHTML}</div>
          </div>
        </div>
        <div style="font-size:11px;font-weight:800;color:#475569;text-align:center;">
          Tocá las fichas para girar el cable y llevar la señal de ⚡ IN hasta ☕ OUT.
        </div>
      `;
      syncBoardVisuals();
    };

    window.__mgServerTap = (idx) => {
      if (finished || transitionLock) return;
      const result = rotateServerTile(board, idx);
      if (!result) return;
      board = result.board;
      evalState = result.evaluation;
      syncBoardVisuals();

      if (evalState.connectedToOut) {
        transitionLock = true;
        streak += 1;
        timeLeft = Math.min(TOTAL_TIME, timeLeft + 1.5);
        AudioFX.success();
        syncBoardVisuals();
        nextTimerId = setTimeout(() => {
          nextTimerId = null;
          if (finished) return;
          board = createServerCircuitPuzzle();
          evalState = evaluateServerCircuit(board);
          transitionLock = false;
          renderBoardShell();
        }, 300);
      } else {
        AudioFX.click();
      }
    };

    renderBoardShell();
    document.getElementById('minigame-modal').classList.add('active');
    timerId = setInterval(() => {
      timeLeft = Math.max(0, timeLeft - 0.1);
      const tEl = document.getElementById('mg-work-timer');
      const fEl = document.getElementById('mg-timer-fill');
      if (tEl) tEl.textContent = `${timeLeft.toFixed(1)}s`;
      if (fEl) {
        fEl.style.width = `${(timeLeft / TOTAL_TIME) * 100}%`;
        fEl.classList.toggle('is-urgent', timeLeft <= 4.0);
      }
      if (timeLeft <= 0) finalize();
    }, 100);
    return;
  }

  if (jobType === 'delivery') {
    const blocks = [0, 1, 2, 3].map(() => {
      const slots = ['🚧 Obra', 'Libre', '⭐ Propina'].sort(() => Math.random() - 0.5);
      return slots;
    });
    let stepIdx = 0;
    let score = 0;
    let stepTime = 2.3;
    let finished = false;
    let timerId = null;

    const cleanup = () => {
      if (timerId) { clearInterval(timerId); timerId = null; }
    };
    activeMinigameCleanup = cleanup;

    const finalize = () => {
      if (finished) return;
      finished = true;
      cleanup();
      activeMinigameCleanup = null;
      const tier = score >= 6 ? 'perfect' : (score >= 4 ? 'great' : 'good');
      closeMinigame();
      finishWorkJobWithTier('delivery', tier);
    };

    const renderBlock = () => {
      const lanes = blocks[stepIdx];
      if (!lanes) { finalize(); return; }
      document.getElementById('mg-title').textContent = `🚲 RUTA EXPRESS ($${spec.minTotalPay}–$${spec.maxTotalPay})`;
      document.getElementById('mg-body').innerHTML = `
        <div class="mg-work-meta">
          <span>Cuadra ${stepIdx + 1}/4 • Puntos: <strong>${score}</strong></span>
          <span id="mg-work-timer">${stepTime.toFixed(1)}s</span>
        </div>
        <div class="mg-timer-track"><div id="mg-timer-fill" class="mg-timer-fill" style="width:${(stepTime / 2.3) * 100}%"></div></div>
        <div style="font-size:11px;font-weight:800;color:#475569;">Elegí el carril con ⭐ Propina y esquivá la 🚧 Obra:</div>
        <div class="mg-lane-grid">
          ${lanes.map((tag, i) => `
            <button type="button" class="mg-lane-btn ${tag.includes('⭐') ? 'is-tip' : (tag.includes('🚧') ? 'is-hazard' : '')}" onclick="window.__mgDeliveryPick(${i})">
              <span class="mg-lane-dir">${i === 0 ? '⬅️ Izq' : (i === 1 ? '⬆️ Centro' : '➡️ Der')}</span>
              <strong>${tag}</strong>
            </button>
          `).join('')}
        </div>
      `;
    };

    window.__mgDeliveryPick = (laneIdx) => {
      if (finished) return;
      const lanes = blocks[stepIdx];
      const tag = lanes ? lanes[laneIdx] : '';
      if (tag.includes('⭐')) { score += 2; AudioFX.success(); }
      else if (tag === 'Libre') { score += 1; AudioFX.click(); }
      else { AudioFX.click(); }
      stepIdx += 1;
      stepTime = 2.3;
      if (stepIdx >= blocks.length) finalize();
      else renderBlock();
    };

    renderBlock();
    document.getElementById('minigame-modal').classList.add('active');
    timerId = setInterval(() => {
      stepTime = Math.max(0, stepTime - 0.1);
      const tEl = document.getElementById('mg-work-timer');
      const fEl = document.getElementById('mg-timer-fill');
      if (tEl) tEl.textContent = `${stepTime.toFixed(1)}s`;
      if (fEl) fEl.style.width = `${(stepTime / 2.3) * 100}%`;
      if (stepTime <= 0) {
        stepIdx += 1;
        stepTime = 2.3;
        if (stepIdx >= blocks.length) finalize();
        else renderBlock();
      }
    }, 100);
    return;
  }

  if (jobType === 'barista') {
    const MENU = [
      { id: 'cortado', label: '☕ Cortado + 🥐 Medialuna' },
      { id: 'espresso', label: '⚡ Espresso Doble' },
      { id: 'flat', label: '🥛 Flat White Frío' },
      { id: 'capu', label: '🍫 Capuchino + Tostado' },
      { id: 'te', label: '🍋 Té Verde + Budín' }
    ];
    const orders = [...MENU].sort(() => Math.random() - 0.5).slice(0, 3);
    let idx = 0;
    let score = 0;
    let timeLeft = 11.0;
    let finished = false;
    let timerId = null;

    const cleanup = () => {
      if (timerId) { clearInterval(timerId); timerId = null; }
    };
    activeMinigameCleanup = cleanup;

    const finalize = () => {
      if (finished) return;
      finished = true;
      cleanup();
      activeMinigameCleanup = null;
      const tier = evaluateWorkScoreToTier(score, 3);
      closeMinigame();
      finishWorkJobWithTier('barista', tier);
    };

    const renderOrder = () => {
      const target = orders[idx];
      if (!target) { finalize(); return; }
      const choices = [target, ...MENU.filter(m => m.id !== target.id).sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);
      document.getElementById('mg-title').textContent = `☕ HORA PICO ($${spec.minTotalPay}–$${spec.maxTotalPay})`;
      document.getElementById('mg-body').innerHTML = `
        <div class="mg-work-meta">
          <span>Cliente ${idx + 1}/3 • Perfectos: <strong>${score}</strong></span>
          <span id="mg-work-timer">${timeLeft.toFixed(1)}s</span>
        </div>
        <div class="mg-timer-track"><div id="mg-timer-fill" class="mg-timer-fill" style="width:${(timeLeft / 11) * 100}%"></div></div>
        <div class="mg-order-bubble">🗣️ “¡Hola! Me das <strong>${target.label}</strong>, porfa.”</div>
        <div class="mg-barista-grid">
          ${choices.map(ch => `<button type="button" class="mini-action-btn mg-choice-btn" onclick="window.__mgBaristaPick('${ch.id}')">${ch.label}</button>`).join('')}
        </div>
      `;
    };

    window.__mgBaristaPick = (pickedId) => {
      if (finished) return;
      const target = orders[idx];
      if (target && pickedId === target.id) { score += 1; AudioFX.success(); }
      else AudioFX.click();
      idx += 1;
      if (idx >= orders.length) finalize();
      else renderOrder();
    };

    renderOrder();
    document.getElementById('minigame-modal').classList.add('active');
    timerId = setInterval(() => {
      timeLeft = Math.max(0, timeLeft - 0.1);
      const tEl = document.getElementById('mg-work-timer');
      const fEl = document.getElementById('mg-timer-fill');
      if (tEl) tEl.textContent = `${timeLeft.toFixed(1)}s`;
      if (fEl) fEl.style.width = `${(timeLeft / 11) * 100}%`;
      if (timeLeft <= 0) finalize();
    }, 100);
    return;
  }

  // promo (Centro Comercial): Paso 1 timing de carisma + Paso 2 objeción comercial
  let phase = 1;
  let pos = 0;
  let dir = 1;
  let rafId = null;
  let lastT = performance.now();
  let hitSweetSpot = false;
  const objections = [
    {
      q: 'CLIENTE: “Me gusta el producto, pero no sé si vale el precio...”',
      opts: [
        '“Si buscás algo que dure todo el año sin deformarse, te termina saliendo mucho más barato.”',
        '“Y bueno, si te parece caro podés mirar otro local.”',
        '“Llevátelo igual porque me pagan comisión.”'
      ],
      correct: 0
    },
    {
      q: 'CLIENTE: “Estoy apurado, decime rápido por qué elegiría esta marca.”',
      opts: [
        '“Tiene cambio gratis por 30 días, calce probado y tela respirable: en 2 minutos lo probás.”',
        '“Porque está de moda en redes.”',
        '“No sabría decirte, recién arranco.”'
      ],
      correct: 0
    }
  ];
  const obj = objections[Math.floor(Math.random() * objections.length)];

  const cleanup = () => {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  };
  activeMinigameCleanup = cleanup;

  document.getElementById('mg-title').textContent = `🛍️ PITCH PERFECTO ($${spec.minTotalPay}–$${spec.maxTotalPay})`;
  document.getElementById('mg-body').innerHTML = `
    <div class="mg-work-meta"><span>Paso 1/2 • Acercamiento natural</span><span>Comisión máx: +$${spec.maxBonus}</span></div>
    <p style="font-size:11.5px;font-weight:700;">Frená el medidor en la zona verde para entrar con seguridad:</p>
    <div class="gym-meter-box">
      <div id="promo-zone-label" style="font-size:11px;font-weight:900;text-align:center;">ZONA DE CARISMA</div>
      <div class="gym-track"><div class="gym-sweetspot"></div><div class="gym-cursor" id="promo-cursor"></div></div>
      <button type="button" class="main-btn" style="background:#10b981;color:#fff;" onclick="window.__mgPromoStop()">¡ABRIR CHARLA!</button>
    </div>
  `;
  document.getElementById('minigame-modal').classList.add('active');

  const tick = (now) => {
    if (phase !== 1) return;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    pos += dir * 136 * dt;
    if (pos >= 92) { pos = 92; dir = -1; }
    if (pos <= 0) { pos = 0; dir = 1; }
    const cur = document.getElementById('promo-cursor');
    const track = cur ? cur.parentElement : null;
    if (cur && track) {
      const maxTravel = Math.max(0, track.clientWidth - cur.offsetWidth);
      if (maxTravel > 0) cur.style.transform = `translate3d(${(pos / 92) * maxTravel}px, 0, 0)`;
    }
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);

  window.__mgPromoStop = () => {
    if (phase !== 1) return;
    phase = 2;
    cleanup();
    hitSweetSpot = pos >= 33 && pos <= 65;
    if (hitSweetSpot) AudioFX.success();
    else AudioFX.click();

    const shuffled = obj.opts.map((label, i) => ({ label, isCorrect: i === obj.correct })).sort(() => Math.random() - 0.5);
    window.__mgPromoAnswer = (isCorrect) => {
      activeMinigameCleanup = null;
      const tier = evaluatePromoPitch(hitSweetSpot, isCorrect);
      closeMinigame();
      finishWorkJobWithTier('promo', tier);
    };

    document.getElementById('mg-body').innerHTML = `
      <div class="mg-work-meta">
        <span>Paso 2/2 • Respuesta clave</span>
        <span>${hitSweetSpot ? '✅ Entrada limpia' : '⚠️ Entrada fría'}</span>
      </div>
      <div class="mg-order-bubble">${obj.q}</div>
      <div class="mg-options-col">
        ${shuffled.map(o => `<button type="button" class="mini-action-btn mg-choice-btn" onclick="window.__mgPromoAnswer(${o.isCorrect})">${o.label}</button>`).join('')}
      </div>
    `;
  };
}

function doParkRun() {
  if (actionLock) return;
  if (!gameState.dailyActivityUses) gameState.dailyActivityUses = { home: {}, bathroom: {}, jobs: {} };
  if ((gameState.dailyActivityUses.parkRun || 0) >= 1) {
    showInlineToast('Ya saliste a correr hoy. Descansá o elegí otra actividad.');
    return;
  }
  const preview = calculateParkRunRewards(0, gameState);
  if (gameState.energy < preview.energyCost) {
    showInlineToast(`Necesitás ${preview.energyCost} de energía para correr ahora${preview.highFatigue ? ' (fatiga alta)' : ''}.`);
    return;
  }
  if (!canSpendGameTime(preview.duration, 'salir a correr')) return;

  closeModal('world-modal');
  openParkRunMinigame();
}

function openParkRunMinigame() {
  cleanupGymListeners();
  AudioFX.click();
  const preview = calculateParkRunRewards(0, gameState);

  let tramo = 1;
  let hits = 0;
  let pos = 0;
  let dir = 1;
  let rafId = null;
  let finishTimer = null;
  let lastT = performance.now();
  let locked = false;

  const speeds = [115, 138, 160];

  const cleanup = () => {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (finishTimer) { clearTimeout(finishTimer); finishTimer = null; }
    if (gymKeyHandler) {
      document.removeEventListener('keydown', gymKeyHandler);
      gymKeyHandler = null;
    }
  };
  activeMinigameCleanup = cleanup;

  document.getElementById('mg-title').textContent = '🏃‍♂️ TROTE EN RITMO • PARQUE';
  document.getElementById('mg-body').innerHTML = `
    <div class="mg-work-meta">
      <span id="park-tramo-label">Tramo 1/3 • 150m</span>
      <span id="park-hits-label">Zancadas óptimas: 0/3</span>
    </div>
    <p style="font-size:11.5px;font-weight:700;">60 min (-${preview.energyCost}⚡) • Mantené la respiración clavando la zona verde 3 veces (Oro: +4 Resistencia, -3% Grasa).</p>
    <div class="gym-meter-box">
      <div id="park-zone-label" style="font-size:11px;font-weight:900;text-align:center;">RITMO AERÓBICO</div>
      <div class="gym-track"><div class="gym-sweetspot"></div><div class="gym-cursor" id="park-cursor"></div></div>
      <button type="button" id="park-stride-btn" class="main-btn" style="background:#0ea5e9;color:#fff;" onclick="window.__mgParkStride()">💨 ¡MANTENER RITMO! (Espacio)</button>
    </div>
  `;
  document.getElementById('minigame-modal').classList.add('active');

  const tick = (now) => {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const speed = speeds[Math.min(speeds.length - 1, tramo - 1)];
    pos += dir * speed * dt;
    if (pos >= 92) { pos = 92; dir = -1; }
    if (pos <= 0) { pos = 0; dir = 1; }
    const cur = document.getElementById('park-cursor');
    const track = cur ? cur.parentElement : null;
    if (cur && track) {
      const maxTravel = Math.max(0, track.clientWidth - cur.offsetWidth);
      if (maxTravel > 0) cur.style.transform = `translate3d(${(pos / 92) * maxTravel}px, 0, 0)`;
    }
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);

  window.__mgParkStride = () => {
    if (locked) return;
    const inZone = pos >= 31 && pos <= 67;
    if (inZone) { hits += 1; AudioFX.success(); }
    else AudioFX.click();

    const lbl = document.getElementById('park-zone-label');
    const hitsEl = document.getElementById('park-hits-label');
    if (hitsEl) hitsEl.textContent = `Zancadas óptimas: ${hits}/3`;
    if (lbl) {
      lbl.textContent = inZone ? '🔥 ¡ZANCADA LIMPIA!' : '💨 Un poco fuera de aire';
      lbl.style.color = inZone ? '#34d399' : '#fde047';
    }

    if (tramo < 3) {
      tramo += 1;
      const trEl = document.getElementById('park-tramo-label');
      if (trEl) trEl.textContent = `Tramo ${tramo}/3 • ${tramo === 2 ? '300m' : 'Sprint Final'}`;
      return;
    }

    locked = true;
    cleanup();
    activeMinigameCleanup = null;

    const btn = document.getElementById('park-stride-btn');
    const rewards = calculateParkRunRewards(hits, gameState);
    const medalTxt = rewards.tier === 'gold' ? '🥇 ¡RITMO ORO!' : (rewards.tier === 'silver' ? '🥈 ¡RITMO PLATA!' : '🥉 ¡COMPLETADO!');
    if (btn) {
      btn.disabled = true;
      btn.textContent = medalTxt;
      btn.style.background = rewards.tier === 'gold' ? '#059669' : '#d97706';
    }

    finishTimer = setTimeout(() => {
      finishTimer = null;
      closeMinigame();
      applyParkRunOutcome(rewards);
    }, 520);
  };

  gymKeyHandler = (e) => {
    if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') {
      const modal = document.getElementById('minigame-modal');
      if (!modal || !modal.classList.contains('active')) return;
      e.preventDefault();
      window.__mgParkStride();
    }
  };
  document.addEventListener('keydown', gymKeyHandler);
}

function applyParkRunOutcome(rewards) {
  if (!canSpendGameTime(rewards.duration, 'salir a correr')) return;
  if (!gameState.dailyActivityUses) gameState.dailyActivityUses = { home: {}, bathroom: {}, jobs: {} };
  if ((gameState.dailyActivityUses.parkRun || 0) >= 1) return;

  playHomeActionAnimation('parkRun', '🏃‍♂️ Cerrando la vuelta por el parque...', 'sparkles', () => {
    AudioFX.success();
    spendGameTime(rewards.duration, 'salir a correr');
    gameState.dailyActivityUses.parkRun = 1;
    gameState.energy = clampVal(gameState.energy - rewards.energyCost, 0, getMaxEnergy(gameState));
    gameState.physique.endurance = clampVal(gameState.physique.endurance + rewards.enduranceGain, 0, 100);
    gameState.physique.bodyFat = clampVal(gameState.physique.bodyFat - rewards.bodyFatDrop, 0, 100);
    gameState.physique.fatigue = clampVal((gameState.physique.fatigue || 0) + rewards.fatigueGain, 0, 100);
    gameState.stats.constancia = clampVal(gameState.stats.constancia + rewards.constanciaGain, 0, 100);
    if (rewards.completedLucasPlan && gameState.whatsappState?.waPlans) {
      delete gameState.whatsappState.waPlans.lucas_park;
      if (gameState.relationships?.lucas) {
        gameState.relationships.lucas.affinity = clampVal(gameState.relationships.lucas.affinity + 3, -50, 100);
        gameState.relationships.lucas.trust = clampVal(gameState.relationships.lucas.trust + 2, 0, 100);
      }
    }
    checkAndApplyMilestones();
    saveGame();
    renderGame();
    const medalIcon = rewards.tier === 'gold' ? '🥇' : (rewards.tier === 'silver' ? '🥈' : '🥉');
    if (!checkAndTriggerContextualEvent()) {
      showInlineToast(rewards.completedLucasPlan
        ? `${medalIcon} ¡Trote con Lucas cumplido! +${rewards.enduranceGain} Resistencia, -${rewards.bodyFatDrop}% Grasa, +3 Afinidad.`
        : `${medalIcon} Trote terminado (+${rewards.enduranceGain} Resistencia, -${rewards.bodyFatDrop}% Grasa). Energía Máx: ${getMaxEnergy(gameState)}.`);
    }
  });
}

function doCafeRest(price = ECONOMY_CONFIG.CAFE_REST_PRICE) {
  if (actionLock) return;
  const duration = 45;
  if (gameState.coffeeTodayCount >= 2) {
    showInlineToast('Ya tomaste suficiente café por hoy.');
    return;
  }
  const waBoosts = gameState.whatsappState?.waBoosts || {};
  const waPlans = gameState.whatsappState?.waPlans || {};
  const usedWaCoffee = price === 0 && !!waBoosts.freeCoffee;
  const camiHere = getPresentNPCs(gameState).includes('cami');
  const completedCamiPlan = !!waPlans.cami_cafe && camiHere;
  if (gameState.money < price) {
    showInlineToast(`Te faltan $${price - gameState.money} para pedir el café.`);
    return;
  }
  if (!canSpendGameTime(duration, 'tomar un café')) return;

  const banner = camiHere ? '☕💛 Tomando un café con Cami...' : '☕ Disfrutando un café tranquilo...';
  AudioFX.click();
  playHomeActionAnimation('cafeRest', banner, 'sparkles', () => {
    AudioFX.success();
    spendGameTime(duration, 'tomar un café');
    gameState.money -= price;
    recordFinancialTransaction('Café en la cafetería', -price, 'food');
    gameState.coffeeTodayCount += 1;
    gameState.energy = clampVal(gameState.energy + 12 + (usedWaCoffee ? 4 : 0), 0, getMaxEnergy(gameState));
    if (usedWaCoffee) waBoosts.freeCoffee = false;
    if (camiHere) {
      gameState.flags.camiMetAtCafe = true;
      gameState.flags.camiStoppedGoingSameGym = false;
    }
    if (completedCamiPlan) {
      delete waPlans.cami_cafe;
      gameState.flags.camiStoppedGoingSameGym = false;
      if (gameState.relationships?.cami) {
        gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 4, -50, 100);
        gameState.relationships.cami.trust = clampVal(gameState.relationships.cami.trust + 3, 0, 100);
      }
      gameState.relationshipState.camiAffinity = (gameState.relationshipState.camiAffinity || 0) + 2;
      gameState.stats.confianza = clampVal(gameState.stats.confianza + 3, 0, 100);
    }
    checkAndApplyMilestones();
    saveGame();
    closeModal('world-modal');
    renderGame();
    if (!checkAndTriggerContextualEvent()) {
      if (completedCamiPlan) {
        showInlineToast('☕💛 ¡Cumpliste el café pendiente con Cami! Ya podés volver al turno Tarde del gym si querés (+4 Afinidad, +2 Química, +3 Confianza).');
      } else if (usedWaCoffee) {
        showInlineToast('☕ ¡Usaste la invitación de Gonza por WhatsApp! (+16 Energía).');
      } else if (price === 0) {
        showInlineToast('☕ Gonza te invitó el café por ser amigos cercanos.');
      } else {
        showInlineToast('☕ Un buen café te renovó las pilas (+12 Energía).');
      }
    }
  });
}

function doCanchitaActivity() {
  if (actionLock) return;
  if (!gameState.dailyActivityUses) gameState.dailyActivityUses = { home: {}, bathroom: {}, jobs: {} };
  if ((gameState.dailyActivityUses.canchita || 0) >= 1) {
    showInlineToast('Ya jugaste en la canchita hoy.');
    return;
  }
  const duration = 60;
  if (gameState.location !== 'canchita') return;
  if (gameState.energy < 10) { showInlineToast('Necesitás 10 de energía para jugar.'); return; }
  if (!canSpendGameTime(duration, 'jugar en la canchita')) return;

  AudioFX.click();
  playHomeActionAnimation('canchita', '⚽ Jugando un partido en la canchita...', 'sparkles', () => {
    AudioFX.success();
    spendGameTime(duration, 'jugar en la canchita');
    const waPlans = gameState.whatsappState?.waPlans || {};
    const completedGonzaPlan = !!waPlans.gonza_canchita;
    gameState.dailyActivityUses.canchita = 1;
    gameState.energy = clampVal(gameState.energy - 10, 0, getMaxEnergy(gameState));
    gameState.physique.fatigue = clampVal((gameState.physique.fatigue || 0) + 5, 0, 100);
    gameState.stats.social = clampVal(gameState.stats.social + 2 + (completedGonzaPlan ? 2 : 0), 0, 100);
    gameState.stats.confianza = clampVal(gameState.stats.confianza + 1 + (completedGonzaPlan ? 2 : 0), 0, 100);
    gameState.relationships.gonza.affinity = clampVal(gameState.relationships.gonza.affinity + 1 + (completedGonzaPlan ? 3 : 0), -50, 100);
    gameState.relationships.lucas.affinity = clampVal(gameState.relationships.lucas.affinity + 1, -50, 100);
    if (completedGonzaPlan) {
      delete waPlans.gonza_canchita;
    }
    checkAndApplyMilestones();
    saveGame();
    renderGame();
    if (!checkAndTriggerContextualEvent()) {
      showInlineToast(completedGonzaPlan
        ? '⚽ Cumpliste el picadito con Gonza (+3 Afinidad, +2 Social, +2 Confianza).'
        : '⚽ Un rato de fútbol y charla le vino bien a Fede.');
    }
  });
}

function doTreatFriendsOrCami() {
  if (!isWorldExplorationAllowed() || actionLock) return;
  if (!['cafeteria', 'canchita'].includes(gameState.location)) return;
  if (gameState.flags.treatedFriendsDay === gameState.day) {
    showInlineToast('Ya invitaste una ronda hoy. Guardá el gesto para otro día.');
    return;
  }
  const presentFriends = getPresentNPCs(gameState).filter(id => ['cami', 'gonza', 'lucas'].includes(id));
  if (!presentFriends.length) {
    showInlineToast('No hay amigos presentes en este turno para invitar.');
    return;
  }
  const cost = ECONOMY_CONFIG.TREAT_FRIENDS_PRICE;
  const duration = 45;
  if (gameState.money < cost) {
    showInlineToast(`Te faltan $${cost - gameState.money} para invitar la ronda.`);
    return;
  }
  if (gameState.energy < 2) {
    showInlineToast('Necesitás al menos 2 de energía.');
    return;
  }
  if (!canSpendGameTime(duration, 'invitar la ronda')) return;

  const animKey = gameState.location === 'cafeteria' ? 'treatCafe' : 'treatFriends';
  const banner = animKey === 'treatCafe' ? '🥐 Invitando café y algo rico...' : '🍕 Invitando una ronda a la banda...';
  AudioFX.click();
  playHomeActionAnimation(animKey, banner, 'sparkles', () => {
    AudioFX.success();
    spendGameTime(duration, 'invitar la ronda');
    gameState.money -= cost;
    recordFinancialTransaction('Invitó ronda con amigos', -cost, 'social');
    gameState.energy = clampVal(gameState.energy - 2, 0, getMaxEnergy(gameState));
    gameState.flags.treatedFriendsDay = gameState.day;
    gameState.stats.social = clampVal(gameState.stats.social + 4, 0, 100);
    gameState.stats.confianza = clampVal(gameState.stats.confianza + 3, 0, 100);

    const invitedNames = [];
    presentFriends.forEach(npcId => {
      const rel = gameState.relationships[npcId];
      const meta = NPCS_DB[npcId];
      if (rel && meta) {
        rel.affinity = clampVal(rel.affinity + 5, -50, 100);
        rel.trust = clampVal(rel.trust + 3, 0, 100);
        addNPCMemory(npcId, 'Invitaste una ronda con buena onda.', gameState);
        invitedNames.push(meta.name);
        if (npcId === 'cami') {
          gameState.relationshipState.camiAffinity = (gameState.relationshipState.camiAffinity || 0) + 1;
        }
      }
    });

    checkAndApplyMilestones();
    saveGame();
    renderGame();
    if (!checkAndTriggerContextualEvent()) {
      showInlineToast(`🍕 Invitaste a ${invitedNames.join(', ')} (-$${cost}, +5 Afinidad, +4 Social, +3 Confianza).`);
    }
  });
}

function grantPurchasedItem(item) {
  if (!item) return;
  if (item.slot === 'food_stock') {
    if (!gameState.foodStock) gameState.foodStock = { ingredients: 0, snacks: 0 };
    gameState.foodStock[item.val] = Math.max(0, Number(gameState.foodStock[item.val]) || 0) + (item.quantity || 1);
    return;
  }
  if (!gameState.inventory.includes(item.id)) gameState.inventory.push(item.id);
  if (item.slot === 'clothingState') {
    gameState.appearance.clothingState = item.val;
    gameState.equipped.top = item.val;
  } else if (item.slot === 'shoeState') {
    gameState.appearance.shoeState = item.val;
    gameState.equipped.shoes = item.val;
  } else if (item.slot === 'accessory') {
    gameState.appearance.accessory = item.val;
    gameState.equipped.accessory = item.val;
  } else if (item.slot === 'skin') {
    gameState.appearance.skinState = item.val;
    gameState.flags.skincareStarted = true;
  } else if (item.roomSlot) {
    if (!gameState.roomState.slots || typeof gameState.roomState.slots !== 'object') {
      gameState.roomState.slots = { ...INITIAL_ROOM_SLOTS };
    }
    gameState.roomState.slots[item.roomSlot] = item.val;
    syncRoomDecorationsFromSlots(gameState.roomState);
    if (item.val === 'lidded_bin') gameState.roomState.fliesLevel = Math.max(0, gameState.roomState.fliesLevel - 1);
  } else if (item.slot === 'bath_item') {
    if (!gameState.roomState.decorations.includes(item.val)) gameState.roomState.decorations.push(item.val);
  }
  if ((item.styleBonus || 0) > 0) {
    gameState.stats.estilo = clampVal(gameState.stats.estilo + item.styleBonus, 0, 100);
  }
}

function processPendingDeliveries() {
  const arrived = [];
  if (!Array.isArray(gameState.pendingDeliveries)) gameState.pendingDeliveries = [];
  const remaining = [];
  for (const delivery of gameState.pendingDeliveries) {
    if (delivery.arrivalDay <= gameState.day) {
      const item = SHOP_CATALOG.find(x => x.id === delivery.itemId);
      if (item) {
        grantPurchasedItem(item);
        arrived.push(item.name);
      }
    } else remaining.push(delivery);
  }
  gameState.pendingDeliveries = remaining;
  return arrived;
}

function buyShopItem(itemId) {
  const item = SHOP_CATALOG.find(x => x.id === itemId);
  if (!item) return;
  const store = LOCATION_CATALOG[gameState.location];
  if (!store?.hasPhysicalShop || !item.locations.includes(gameState.location)) {
    showInlineToast('Esta compra solo se puede hacer presencialmente en una tienda habilitada.');
    return;
  }
  const currentSlot = TIME_SLOTS[getTimeSlotIndex()];
  if (!store.availableTimes.includes(currentSlot)) {
    showInlineToast(`${store.name} está cerrado en este turno. Volvé por la mañana o por la tarde.`);
    return;
  }
  if (gameState.money < item.price) {
    showInlineToast(`Te faltan $${item.price - gameState.money} para comprarlo.`);
    return;
  }
  const pending = (gameState.pendingDeliveries || []).some(x => x.itemId === item.id);
  const owned = item.slot !== 'food_stock' && (gameState.inventory.includes(item.id) || (item.slot === 'bath_item' && gameState.roomState.decorations.includes(item.val)));
  if (pending || owned) { showInlineToast(pending ? 'Ese pedido ya está en camino.' : 'Ya tenés este artículo.'); return; }
  const duration = 25;
  if (!canSpendGameTime(duration, 'hacer esta compra')) return;
  AudioFX.success();
  spendGameTime(duration, 'hacer una compra presencial');
  gameState.money -= item.price;
  recordFinancialTransaction(`Compra: ${item.name}`, -item.price, 'shopping');
  grantPurchasedItem(item);
  checkAndApplyMilestones();
  saveGame();
  updateHUD();
  renderGame();
  if (document.getElementById('world-modal').classList.contains('active')) switchWorldTab('shop');
  if (item.roomSlot) {
    const slotMeta = getRoomSlotMeta(item.roomSlot);
    showInlineToast(`🛍️ Compraste ${item.name} ($${item.price}) y se colocó en "${slotMeta ? slotMeta.name : item.roomSlot}".`);
  } else {
    showInlineToast(`🛍️ Compraste ${item.name} por $${item.price}.`);
  }
}

function equipRoomSlotItem(slotId, valOrNull) {
  const slotMeta = getRoomSlotMeta(slotId);
  if (!slotMeta) return;
  if (!gameState.roomState.slots || typeof gameState.roomState.slots !== 'object') {
    gameState.roomState.slots = { ...INITIAL_ROOM_SLOTS };
  }
  if (valOrNull) {
    const item = getAllRoomSlotItems().find(it => it.roomSlot === slotId && it.val === valOrNull);
    if (!item || !gameState.inventory.includes(item.id)) return;
  }
  AudioFX.click();
  gameState.roomState.slots[slotId] = valOrNull || null;
  syncRoomDecorationsFromSlots(gameState.roomState);
  saveGame();
  renderGame();
  if (document.getElementById('wardrobe-modal')?.classList.contains('active')) {
    renderWardrobeRoomTab();
  }
}

function sellRoomItem(itemId) {
  const item = getAllRoomSlotItems().find(it => it.id === itemId);
  if (!item || !gameState.inventory.includes(item.id)) return;
  const sellPrice = Math.max(1, Number(item.sellPrice) || Math.round((Number(item.price) || 20) * 0.55));
  AudioFX.success();
  gameState.inventory = gameState.inventory.filter(id => id !== item.id);
  if (gameState.roomState?.slots && gameState.roomState.slots[item.roomSlot] === item.val) {
    gameState.roomState.slots[item.roomSlot] = null;
  }
  syncRoomDecorationsFromSlots(gameState.roomState);
  gameState.money += sellPrice;
  recordFinancialTransaction(`Venta de cuarto: ${item.name}`, sellPrice, 'shopping');
  saveGame();
  updateHUD();
  renderGame();
  if (document.getElementById('wardrobe-modal')?.classList.contains('active')) {
    renderWardrobeRoomTab();
  }
  showInlineToast(`💰 Vendiste ${item.name} por +$${sellPrice}.`);
}

function emptyAllRoomSlots() {
  AudioFX.click();
  if (!gameState.roomState.slots || typeof gameState.roomState.slots !== 'object') {
    gameState.roomState.slots = { ...INITIAL_ROOM_SLOTS };
  }
  for (const s of ROOM_SLOTS) {
    gameState.roomState.slots[s.id] = null;
  }
  syncRoomDecorationsFromSlots(gameState.roomState);
  saveGame();
  renderGame();
  if (document.getElementById('wardrobe-modal')?.classList.contains('active')) {
    renderWardrobeRoomTab();
  }
  showInlineToast('🧹 Vaciaste todos los sitios del cuarto (tus ítems siguen guardados).');
}

/* Minijuego de Gimnasio */
/* Minijuego de Gimnasio */
let gymRafId = null;
let gymLastTime = 0;
let gymCursorPos = 0;
let gymDir = 1;
let gymStopLock = false;
let gymFinishTimeout = null;
let gymKeyHandler = null;

let activeMinigameCleanup = null;

function cleanupGymListeners() {
  if (typeof activeMinigameCleanup === 'function') {
    try { activeMinigameCleanup(); } catch (_) {}
    activeMinigameCleanup = null;
  }
  if (gymKeyHandler) {
    document.removeEventListener('keydown', gymKeyHandler);
    gymKeyHandler = null;
  }
  if (gymFinishTimeout) {
    clearTimeout(gymFinishTimeout);
    gymFinishTimeout = null;
  }
}

function updateGymCursorVisual() {
  const cur = document.getElementById('gym-cursor');
  const track = cur ? cur.parentElement : null;
  if (!cur || !track) return;
  const maxTravel = Math.max(0, track.clientWidth - cur.offsetWidth);
  if (maxTravel > 0) {
    const px = (gymCursorPos / 92) * maxTravel;
    cur.style.transform = `translate3d(${px}px, 0, 0)`;
  } else {
    cur.style.left = `${gymCursorPos}%`;
  }
}

function openGymMinigame() {
  if (!gameState.dailyActivityUses) gameState.dailyActivityUses = { home: {}, bathroom: {} };
  if ((gameState.dailyActivityUses.gym || 0) >= 1) {
    showInlineToast('Ya entrenaste en el gimnasio hoy. El cuerpo crece cuando descansa.');
    return;
  }
  const currentSlot = TIME_SLOTS[getTimeSlotIndex()] || 'Tarde';
  const shiftMismatch = getGymShiftMismatchMessage(currentSlot);
  if (shiftMismatch) {
    showInlineToast(shiftMismatch);
    return;
  }

  const waGymBoost = !!gameState.whatsappState?.waBoosts?.gymPower;
  const vipPass = hasGymVipPass(gameState);
  const entryFee = getGymSessionEntryFee(gameState);
  const fatigue = gameState.physique.fatigue || 0;
  const highFatigue = fatigue >= 75;
  const cost = getGymSessionEnergyCost(gameState);
  const duration = 90;
  if (gameState.money < entryFee) {
    showInlineToast(`El pase del gimnasio sale $${entryFee} y te faltan $${entryFee - gameState.money}. Trabajá o comprá el Pase Pro.`);
    return;
  }
  if (gameState.energy < cost) {
    showInlineToast(`Necesitás ${cost} de energía para entrenar${highFatigue ? ' (fatiga alta)' : ''}. Descansá o dormí en casa.`);
    return;
  }
  if (!canSpendGameTime(duration, 'hacer la sesión de gimnasio')) return;
  AudioFX.click();
  cleanupGymListeners();
  gymStopLock = false;
  document.getElementById('mg-title').textContent = `💪 GIMNASIO • ${currentSlot.toUpperCase()}`;
  const fatigueBanner = highFatigue
    ? `<div style="background:#fef2f2;border:2px solid #dc2626;border-radius:8px;padding:6px;font-size:10.5px;font-weight:900;color:#991b1b;">⚠️ Fatiga acumulada (${fatigue}/100): esta serie gasta +3⚡ extra y rinde menos. Conviene descansar o dormir hoy.</div>`
    : (vipPass ? `<div style="background:#ecfdf5;border:2px solid #059669;border-radius:8px;padding:5px;font-size:10.5px;font-weight:900;color:#065f46;">🎫 Pase Pro Hierro & Pulmón activo ($0 entrada, -2⚡, -3 fatiga por serie).</div>` : '');
  const feeTag = entryFee > 0 ? ` • Pase diario -$${entryFee}` : ' • Entrada $0';
  document.getElementById('mg-body').innerHTML = `
    <p style="font-size:12px; font-weight:700;">Sesión de 90 min (-${cost}⚡${feeTag}) • Detené el cursor en la zona verde con el botón o apretando <strong>Espacio / Enter</strong>.</p>
    ${fatigueBanner}
    <div class="gym-meter-box">
      <div id="gym-zone-label" style="font-size:11px; font-weight:900; text-align:center;">ZONA ÓPTIMA</div>
      <div class="gym-track">
        <div class="gym-sweetspot"></div>
        <div class="gym-cursor" id="gym-cursor"></div>
      </div>
      <button id="gym-exec-btn" class="main-btn" style="background:#10b981; color:#fff;" onclick="stopGymRep()">¡EJECUTAR SERIE!</button>
    </div>
  `;
  document.getElementById('minigame-modal').classList.add('active');

  gymKeyHandler = (e) => {
    if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') {
      const modal = document.getElementById('minigame-modal');
      if (!modal || !modal.classList.contains('active')) return;
      e.preventDefault();
      stopGymRep();
    }
  };
  document.addEventListener('keydown', gymKeyHandler);

  gymCursorPos = 0;
  gymDir = 1;
  if (gymRafId) cancelAnimationFrame(gymRafId);
  gymLastTime = performance.now();

  const step = (now) => {
    // Limitamos dt a 0.05s para que no salte si el usuario minimiza la app
    const dt = Math.min(0.05, (now - gymLastTime) / 1000);
    gymLastTime = now;
    gymCursorPos += gymDir * 142 * dt;
    if (gymCursorPos >= 92) { gymCursorPos = 92; gymDir = -1; }
    if (gymCursorPos <= 0) { gymCursorPos = 0; gymDir = 1; }
    updateGymCursorVisual();
    gymRafId = requestAnimationFrame(step);
  };
  gymRafId = requestAnimationFrame(step);
}

function stopGymRep() {
  if (gymStopLock) return;
  gymStopLock = true;
  if (gymRafId) {
    cancelAnimationFrame(gymRafId);
    gymRafId = null;
  }
  cleanupGymListeners();
  if (!canSpendGameTime(90, 'terminar la sesión de gimnasio')) { closeMinigame(); return; }

  if (!gameState.dailyActivityUses) gameState.dailyActivityUses = { home: {}, bathroom: {} };
  if ((gameState.dailyActivityUses.gym || 0) >= 1) {
    closeMinigame();
    showInlineToast('Ya entrenaste en el gimnasio hoy. El cuerpo crece cuando descansa.');
    return;
  }

  const coachPerk = hasCoachFriendPerk(gameState);
  const waBoosts = gameState.whatsappState?.waBoosts || {};
  const waPlans = gameState.whatsappState?.waPlans || {};
  const waGymBoost = !!waBoosts.gymPower;
  const waGymPlan = !!waPlans.nico_gym;
  const vipPass = hasGymVipPass(gameState);
  const entryFee = getGymSessionEntryFee(gameState);
  const highFatigue = (gameState.physique.fatigue || 0) >= 75;
  const cost = getGymSessionEnergyCost(gameState);
  if (gameState.money < entryFee) {
    closeMinigame();
    showInlineToast(`El pase del gimnasio sale $${entryFee} y te faltan $${entryFee - gameState.money}.`);
    return;
  }
  if (gameState.energy < cost) {
    closeMinigame();
    showInlineToast(`Necesitás ${cost} de energía para entrenar.`);
    return;
  }

  const hitGood = gymCursorPos >= 33 && gymCursorPos <= 65;
  AudioFX.success();

  const strBonus = (coachPerk ? 1 : 0) + (waGymBoost ? 1 : 0);
  const muscleBonus = waGymBoost ? 1 : 0;
  const supplementBonus = gameState.inventory.includes('creatine') ? 1 : 0;
  const fatiguePenalty = highFatigue ? 1 : 0;
  const recMitigation = Math.floor((gameState.physique.recovery || 45) / 40);
  const fatigueGain = Math.max(6, 12 - (coachPerk ? 1 : 0) - (vipPass ? 2 : 0) - recMitigation);

  spendGameTime(90, 'entrenar en el gimnasio');
  if (entryFee > 0) {
    gameState.money = Math.max(0, gameState.money - entryFee);
    recordFinancialTransaction(coachPerk ? 'Pase diario Gym (descuento Nico)' : 'Pase diario Gimnasio Hierro & Pulmón', -entryFee, 'gym');
  }
  gameState.dailyActivityUses.gym = 1;
  gameState.energy = clampVal(gameState.energy - cost, 0, getMaxEnergy(gameState));
  gameState.physique.strength = clampVal(gameState.physique.strength + Math.max(1, (hitGood ? 3 : 2) + strBonus + supplementBonus - fatiguePenalty), 0, 100);
  gameState.physique.muscleMass = clampVal(gameState.physique.muscleMass + Math.max(1, (hitGood ? 3 : 1) + muscleBonus - fatiguePenalty), 0, 100);
  gameState.physique.shouldersDev = clampVal(gameState.physique.shouldersDev + (hitGood ? 3 : 1), 0, 100);
  gameState.physique.armsDev = clampVal(gameState.physique.armsDev + (hitGood ? 3 : 1), 0, 100);
  gameState.physique.endurance = clampVal(gameState.physique.endurance + (hitGood ? 2 : 1), 0, 100);
  gameState.physique.bodyFat = clampVal(gameState.physique.bodyFat - (hitGood ? 2 : 1), 0, 100);
  gameState.physique.fatigue = clampVal((gameState.physique.fatigue || 0) + fatigueGain, 0, 100);
  gameState.stats.constancia = clampVal((gameState.stats.constancia || 0) + 1, 0, 100);
  gameState.flags.workoutStarted = true;
  if (waGymBoost) waBoosts.gymPower = false;
  if (waGymPlan) {
    delete waPlans.nico_gym;
    if (gameState.relationships?.coach) {
      gameState.relationships.coach.trust = clampVal(gameState.relationships.coach.trust + 3, 0, 100);
      gameState.relationships.coach.affinity = clampVal(gameState.relationships.coach.affinity + 2, -50, 100);
    }
  }

  checkAndApplyMilestones();
  saveGame();
  renderGame();

  const labelEl = document.getElementById('gym-zone-label');
  const execBtn = document.getElementById('gym-exec-btn');
  const curEl = document.getElementById('gym-cursor');
  if (labelEl) {
    labelEl.textContent = hitGood ? '🔥 ¡SERIE LIMPIA! (+Fuerza y Músculo al máximo)' : '👍 Serie completada';
    labelEl.style.color = hitGood ? '#34d399' : '#fde047';
  }
  if (curEl) {
    curEl.style.background = hitGood ? '#34d399' : '#f59e0b';
  }
  if (execBtn) {
    execBtn.disabled = true;
    execBtn.textContent = hitGood ? '🔥 ¡CLAVADA!' : '👍 LISTO';
    execBtn.style.background = hitGood ? '#059669' : '#d97706';
  }

  gymFinishTimeout = setTimeout(() => {
    gymFinishTimeout = null;
    closeMinigame();
    const interrupted = checkAndTriggerContextualEvent();
    if (!interrupted) {
      const extras = [];
      if (waGymBoost) extras.push('rutina de Nico (+2 Fuerza/Músculo)');
      if (waGymPlan) extras.push('desafío de Nico cumplido (+4 Vínculo)');
      if (vipPass) extras.push('Pase Pro');
      if (highFatigue) extras.push('⚠️ fatiga alta (conviene descansar)');
      const msg = extras.length
        ? `💪 ¡Entrenaste con ${extras.join(' · ')}! Energía Máx: ${getMaxEnergy(gameState)}.`
        : (hitGood ? `🔥 ¡Serie limpia! Energía Máx actual: ${getMaxEnergy(gameState)}.` : '👍 Serie completada.');
      if (typeof playHomeActionAnimation === 'function' && !actionLock) {
        playHomeActionAnimation('gymWorkout', hitGood ? '🔥 ¡Serie limpia en el gym!' : '💪 Entrenando en el gym...', 'sparkles', () => {
          showInlineToast(msg);
        });
      } else {
        showInlineToast(msg);
      }
    }
  }, 650);
}

/* Las tareas generales de limpieza se resolvieron en el evento narrativo del Día 3.
   El acceso antiguo se redirige a las actividades domésticas, sin repetir la limpieza. */
function openRoomMinigame() {
  openWorldModal('activities');
}

/* Minijuego de Barbería */
let barberPreviewApp = null;

const BARBER_HAIRCUTS = [
  { id: 'hippie_long', label: 'Largo hippie', note: 'Melena con raya al medio', icon: '🌿' },
  { id: 'fade', label: 'Degradé bajo', note: 'Laterales prolijos', icon: '✂️' },
  { id: 'textured_crop', label: 'Textured crop', note: 'Corto y con textura', icon: '⚡' },
  { id: 'quiff', label: 'Quiff moderno', note: 'Volumen hacia arriba', icon: '↗️' },
  { id: 'side_part', label: 'Raya lateral', note: 'Clásico y elegante', icon: '〽️' },
  { id: 'curtains', label: 'Cortinas', note: 'Raya al medio', icon: '〰️' },
  { id: 'buzz', label: 'Buzz cut', note: 'Muy corto', icon: '🪒' },
  { id: 'slick_back', label: 'Slick back', note: 'Peinado hacia atrás', icon: '💈' },
  { id: 'combed', label: 'Clásico', note: 'Peinado tradicional', icon: '🧴' }
];

const BARBER_BEARDS = [
  { id: 'clean', label: 'Afeitado' },
  { id: 'scruffy', label: 'Sombra' },
  { id: 'trimmed', label: 'Barba corta' },
  { id: 'full', label: 'Barba completa' },
  { id: 'goatee', label: 'Candado' },
  { id: 'mustache', label: 'Bigote' }
];

function getBarberCutPrice(hairState, state = gameState) {
  let base = 30;
  if (hasBarberFriendPerk(state)) base = 20;
  else if (state.day >= 26) base = (hairState === 'combed' || hairState === 'side_part' || hairState === 'buzz') ? 20 : 35;
  else if (hairState === 'fade') base = 45;
  else if (['hippie_long', 'textured_crop', 'quiff', 'curtains', 'slick_back'].includes(hairState)) base = 40;
  if (state.whatsappState?.waBoosts?.barberPromo) return Math.min(20, base);
  return base;
}

function openBarberMinigame() {
  if (!canSpendGameTime(60, 'hacerte el corte')) return;
  AudioFX.click();
  barberPreviewApp = {
    ...gameState.appearance,
    hairState: gameState.appearance.hairState || 'fade',
    beardState: gameState.appearance.beardState || 'clean'
  };
  renderBarberPreviewUI();
  document.getElementById('minigame-modal').classList.add('active');
}

function selectBarberHaircut(hairState) {
  if (!BARBER_HAIRCUTS.some(option => option.id === hairState)) return;
  barberPreviewApp.hairState = hairState;
  renderBarberPreviewUI();
}

function selectBarberBeard(beardState) {
  if (!BARBER_BEARDS.some(option => option.id === beardState)) return;
  barberPreviewApp.beardState = beardState;
  renderBarberPreviewUI();
}

function renderBarberPreviewUI() {
  const price = getBarberCutPrice(barberPreviewApp.hairState);
  const canAfford = gameState.money >= price;
  const haircutButtons = BARBER_HAIRCUTS.map(option => {
    const selected = barberPreviewApp.hairState === option.id;
    return `
      <button type="button" class="mini-action-btn" onclick="selectBarberHaircut('${option.id}')"
        style="white-space:normal; min-height:48px; flex:1 1 44%; text-align:left; background:${selected ? '#fef08a' : '#f8fafc'}; border-color:${selected ? '#ca8a04' : '#111827'}; box-shadow:${selected ? 'inset 0 0 0 1px #ca8a04' : '2px 2px 0 #111827'};">
        <strong>${option.icon} ${option.label}</strong><br><span style="font-size:9px;color:#64748b;">${option.note}</span>
      </button>`;
  }).join('');
  const beardButtons = BARBER_BEARDS.map(option => {
    const selected = barberPreviewApp.beardState === option.id;
    return `
      <button type="button" class="mini-action-btn" onclick="selectBarberBeard('${option.id}')"
        style="background:${selected ? '#fce7f3' : '#f8fafc'}; border-color:${selected ? '#db2777' : '#111827'}; box-shadow:${selected ? 'inset 0 0 0 1px #db2777' : '2px 2px 0 #111827'};">
        ${option.label}
      </button>`;
  }).join('');

  document.getElementById('mg-title').textContent = `✂️ BARBERÍA DE DON TITO ($${price})`;
  document.getElementById('mg-body').innerHTML = `
    <p style="font-size:11px;font-weight:800;">Probá los cortes y la barba antes de confirmar. Servicio: 60 minutos.</p>
    <div style="display:flex; justify-content:center; align-items:flex-end; background:linear-gradient(180deg,#fff7ed,#fef3c7); border:2.5px solid #111827; border-radius:12px; padding:5px; min-height:174px;">
      <div style="width:130px; height:166px;">${renderFedeSVG(barberPreviewApp, 'confident', gameState.physique)}</div>
    </div>
    <div style="font-size:11px;font-weight:900;">💇 CORTES DE PELO</div>
    <div style="display:flex; flex-wrap:wrap; gap:6px;">${haircutButtons}</div>
    <div style="font-size:11px;font-weight:900; margin-top:2px;">🧔 BARBA Y AFEITADO</div>
    <div style="display:flex; flex-wrap:wrap; gap:6px;">${beardButtons}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;background:#f1f5f9;border:2px solid #111827;border-radius:9px;padding:7px 9px;font-size:11px;font-weight:900;">
      <span>ESTILO SELECCIONADO</span><span>${BARBER_HAIRCUTS.find(x => x.id === barberPreviewApp.hairState)?.label || 'Personalizado'} + ${BARBER_BEARDS.find(x => x.id === barberPreviewApp.beardState)?.label || 'Barba'}</span>
    </div>
    <button class="main-btn btn-continue" ${canAfford ? '' : 'disabled'} onclick="confirmBarberCut()">${canAfford ? `CONFIRMAR CORTE Y BARBA ($${price})` : `TE FALTAN $${price - gameState.money}`}</button>
  `;
}

function confirmBarberCut() {
  const price = getBarberCutPrice(barberPreviewApp.hairState);
  if (gameState.money < price) return;
  if (!canSpendGameTime(60, 'confirmar el corte de pelo')) return;
  AudioFX.success();
  spendGameTime(60, 'hacerte el corte');
  gameState.money -= price;
  recordFinancialTransaction('Barbería de Don Tito', -price, 'grooming');
  const waBoosts = gameState.whatsappState?.waBoosts || {};
  const waPlans = gameState.whatsappState?.waPlans || {};
  const usedWaBarber = !!waBoosts.barberPromo;
  const completedTitoPlan = !!waPlans.tito_barber;
  if (usedWaBarber) waBoosts.barberPromo = false;
  if (completedTitoPlan) {
    delete waPlans.tito_barber;
    if (gameState.relationships?.barbero) {
      gameState.relationships.barbero.affinity = clampVal(gameState.relationships.barbero.affinity + 3, -50, 100);
    }
  }
  gameState.appearance.hairState = barberPreviewApp.hairState;
  gameState.appearance.beardState = barberPreviewApp.beardState;
  gameState.appearance.expression = 'happy';
  gameState.equipped.haircut = barberPreviewApp.hairState;
  gameState.equipped.beard = barberPreviewApp.beardState;
  gameState.flags.haircutStyle = barberPreviewApp.hairState;
  gameState.stats.estilo = clampVal(gameState.stats.estilo + 6 + (completedTitoPlan ? 2 : 0), 0, 100);
  gameState.stats.higiene = clampVal(gameState.stats.higiene + 4, 0, 100);
  checkAndApplyMilestones();
  saveGame();
  renderGame();
  closeMinigame();
  if (!checkAndTriggerContextualEvent()) {
    showInlineToast(usedWaBarber || completedTitoPlan
      ? '💈 ¡Corte listo con precio amigo de Don Tito (+2 Estilo, +3 Afinidad)!'
      : '✂️ ¡Corte y barba renovados en la barbería de Don Tito!');
  }
}

function closeMinigame() {
  if (gymRafId) {
    cancelAnimationFrame(gymRafId);
    gymRafId = null;
  }
  cleanupGymListeners();
  gymStopLock = false;
  AudioFX.click();
  document.getElementById('minigame-modal').classList.remove('active');
}

/* ============================================================================
   14. INTERACCIÓN CON NPCs (SOLO EN FREE_TIME) Y CONTACTO REMOTO
   ============================================================================ */
function openNPCInteraction(npcId) {
  if (gameState.phase !== 'FREE_TIME' || gameState.day >= 30) return;

  const present = getPresentNPCs(gameState);
  if (!present.includes(npcId)) {
    showInlineToast('Esa persona no está aquí ahora.');
    return;
  }

  const npc = typeof getRelationshipContactMeta === 'function' ? getRelationshipContactMeta(npcId) : NPCS_DB[npcId];
  const rel = gameState.relationships[npcId];
  if (!npc || !rel) return;
  if (!gameState.chattedToday[npcId] && !canSpendGameTime(30, `charlar con ${npc.name}`)) return;
  AudioFX.click();

  const alreadyChatted = !!gameState.chattedToday[npcId];

  let contextLine = rel.opinion;
  if (alreadyChatted) {
    if (npcId === 'barbero') contextLine = '“¡Ya charlamos por hoy, campeón! Metele pila que venís bárbaro.”';
    else if (npcId === 'coach') contextLine = '“Hoy ya hablamos, Fede. ¡Ahora a concentrarse en la técnica!”';
    else if (npcId === 'santi') contextLine = '“Ya nos vimos bastante las caras por hoy, Fede. Guardá aire para el 30.”';
    else contextLine = `“¡Ya nos pusimos al día hoy, Fede! Seguimos hablando después.”`;
  } else if (npcId === 'santi') {
    if (rel.affinity >= 15) {
      contextLine = '“Che Fede... qué raro cruzarte tan seguido afuera de la pieza. Igual te banco el cambio de ritmo.”';
    } else if (rel.affinity <= -20) {
      contextLine = '“¿Qué hacés por acá, Fede? No me digas que te estás preparando para hacer papelón el 30 jajaja.”';
    } else if (gameState.glowUp >= 58) {
      contextLine = '“Miralo a Fede paseando como dueño de la cuadra... vamos a ver si te dura en el reencuentro.”';
    } else {
      contextLine = '“¡Ey, Fede! Qué raro verte fuera de la cueva... pensé que no salías hasta fin de mes.”';
    }
  } else if (npcId === 'cami') {
    if (gameState.flags.camiRecognizedEarly && rel.affinity >= 20) {
      contextLine = '“Qué bueno cruzarme con vos otra vez, Fede. Se nota que venís con todo.”';
    } else if (rel.suspicion >= 1) {
      contextLine = '“Che Fede... qué loco, hace unos días juraría que te vi en el gym de tarde, pero no se dio vuelta.”';
    } else if (rel.affinity < 18) {
      contextLine = '“Ah, hola Fede. Qué sorpresa verte por acá... ¿cómo andás después de tanto tiempo?”';
    } else if (rel.affinity < 38) {
      contextLine = '“¡Hola Fede! Qué bueno cruzarte en persona y charlar un rato.”';
    } else {
      contextLine = '“¡Fede! Qué linda casualidad encontrarte acá... te noto distinto, con mucha mejor onda.”';
    }
  } else if (npcId === 'coach' && gameState.routines.gymShift === 'Mañana') {
    contextLine = '“¿Cambiaste al turno mañana, Fede? Acá se entrena re tranquilo.”';
  }

  document.getElementById('mg-title').textContent = `💬 ${npc.name} (${rel.status})`;

  if (alreadyChatted) {
    document.getElementById('mg-body').innerHTML = `
      <div style="display:flex; gap:10px; align-items:center; background:#f8fafc; border:2px solid #111827; border-radius:12px; padding:8px;">
        <div class="mg-npc-ava">${renderNPCSVG(npc.id)}</div>
        <div style="font-size:11.5px; font-weight:800;">
          <div>${npc.role}</div>
          <div style="color:#1e293b; margin-top:3px;">${contextLine}</div>
        </div>
      </div>
      <p style="font-size:11px; color:#64748b; font-weight:800; text-align:center;">Ya charlaste con ${npc.name} hoy.</p>
      <button class="main-btn btn-continue" onclick="closeMinigame()">VOLVER</button>
    `;
  } else if (npcId === 'santi') {
    document.getElementById('mg-body').innerHTML = `
      <div style="display:flex; gap:10px; align-items:center; background:#f8fafc; border:2px solid #111827; border-radius:12px; padding:8px;">
        <div class="mg-npc-ava">${renderNPCSVG(npc.id)}</div>
        <div style="font-size:11.5px; font-weight:800;">
          <div>${npc.role}</div>
          <div style="color:#1e293b; margin-top:3px;">${contextLine}</div>
          <div style="font-size:9.5px;color:#64748b;margin-top:3px;">Duración estimada: 30 min</div>
        </div>
      </div>
      <button class="choice-card choice-a" style="width:100%;" onclick="replyToNPC('santi', 'sincere')">
        <div class="choice-label">Frenarlo con seguridad y marcar cancha (+Confianza)</div>
      </button>
      <button class="choice-card choice-b" style="width:100%;" onclick="replyToNPC('santi', 'casual')">
        <div class="choice-label">Tirarle una chicana tranquila y bajar un cambio (+Social / Tregua)</div>
      </button>
    `;
  } else {
    document.getElementById('mg-body').innerHTML = `
      <div style="display:flex; gap:10px; align-items:center; background:#f8fafc; border:2px solid #111827; border-radius:12px; padding:8px;">
        <div class="mg-npc-ava">${renderNPCSVG(npc.id)}</div>
        <div style="font-size:11.5px; font-weight:800;">
          <div>${npc.role}</div>
          <div style="color:#1e293b; margin-top:3px;">${contextLine}</div>
          <div style="font-size:9.5px;color:#64748b;margin-top:3px;">Duración estimada: 30 min</div>
        </div>
      </div>
      <button class="choice-card choice-a" style="width:100%;" onclick="replyToNPC('${npcId}', 'sincere')">
        <div class="choice-label">Hablar con sinceridad sobre cómo venís cambiando (+Confianza y Vínculo)</div>
      </button>
      <button class="choice-card choice-b" style="width:100%;" onclick="replyToNPC('${npcId}', 'casual')">
        <div class="choice-label">Charla relajada sobre el día y el reencuentro (+Social)</div>
      </button>
    `;
  }
  document.getElementById('minigame-modal').classList.add('active');
}

function replyToNPC(npcId, mode) {
  if (gameState.chattedToday[npcId]) return;
  const npcMeta = typeof getRelationshipContactMeta === 'function' ? getRelationshipContactMeta(npcId) : NPCS_DB[npcId];
  if (!canSpendGameTime(30, `charlar con ${npcMeta?.name || 'esa persona'}`)) return;
  AudioFX.success();
  spendGameTime(30, 'charlar en persona');
  gameState.chattedToday[npcId] = true;

  const rel = gameState.relationships[npcId];
  const locName = LOCATION_CATALOG[gameState.location]?.name || gameState.location;
  const presMod = getPresentationModifier(gameState);

  if (npcId === 'santi') {
    if (mode === 'sincere') {
      rel.affinity = clampVal(rel.affinity - 2 + Math.max(0, presMod.deltaAffinity), -50, 100);
      rel.opinion = 'Notó que ya no te achicás frente a él.';
      gameState.stats.confianza = clampVal(gameState.stats.confianza + 4, 0, 100);
      gameState.stats.constancia = clampVal(gameState.stats.constancia + 1, 0, 100);
      addNPCMemory('santi', `Le paraste el carro con seguridad en ${locName}.`, gameState);
    } else {
      rel.affinity = clampVal(rel.affinity + 5 + Math.max(0, presMod.deltaAffinity), -50, 100);
      rel.trust = clampVal((rel.trust || 0) + 4, 0, 100);
      rel.opinion = 'Le bajaste la espuma sin perder la sonrisa.';
      gameState.stats.social = clampVal(gameState.stats.social + 3 + presMod.deltaSocial, 0, 100);
      addNPCMemory('santi', `Cruce con cintura y humor en ${locName}.`, gameState);
    }
    checkAndApplyMilestones();
    saveGame();
    renderGame();
    closeMinigame();
    showInlineToast(mode === 'sincere'
      ? '🔥 Le marcaste límites a Santi en persona (+4 Confianza).'
      : '🤝 Lo descolocaste con calma y bajaron un cambio (+Social / Tregua).');
    return;
  }

  if (mode === 'sincere') {
    rel.affinity = clampVal(rel.affinity + 5 + presMod.deltaAffinity, -50, 100);
    rel.trust = clampVal(rel.trust + 7, 0, 100);
    rel.opinion = 'Valora tu sinceridad y tranquilidad.';
    gameState.stats.confianza = clampVal(gameState.stats.confianza + 3, 0, 100);
    if (presMod.deltaSocial > 0) gameState.stats.social = clampVal(gameState.stats.social + presMod.deltaSocial, 0, 100);
    addNPCMemory(npcId, `Tuvieron una charla sincera en ${locName}.`, gameState);
    if (npcId === 'cami') gameState.relationshipState.camiAffinity += (presMod.tier === 'sharp' ? 2 : 1);
  } else {
    rel.affinity = clampVal(rel.affinity + 4 + presMod.deltaAffinity, -50, 100);
    rel.trust = clampVal(rel.trust + 3, 0, 100);
    rel.opinion = 'Le gustó la buena onda de la charla.';
    gameState.stats.social = clampVal(gameState.stats.social + 3 + presMod.deltaSocial, 0, 100);
    addNPCMemory(npcId, `Charlaron con buena onda en ${locName}.`, gameState);
  }
  if (npcId === 'cami' && gameState.location === 'cafeteria') {
    gameState.flags.camiMetAtCafe = true;
    gameState.flags.camiStoppedGoingSameGym = false;
  }
  checkAndApplyMilestones();
  saveGame();
  renderGame();
  closeMinigame();
  const talkToast = presMod.note
    ? `💬 Charlaste con ${npcMeta?.name || npcId}. ${presMod.note}`
    : `💬 Charlaste con ${npcMeta?.name || npcId}.`;
  showInlineToast(talkToast);
}

function openRemoteContact(npcId, mode) {
  if (npcId === 'santi') return;
  if (mode === 'text') {
    if (!WHATSAPP_NPC_VOICES[npcId]) return;
    if (document.getElementById('world-modal')?.classList.contains('active')) closeModal('world-modal');
    openWhatsAppConversation('private', npcId);
    return;
  }
  if (mode !== 'call') return;
  if (gameState.contactedToday[npcId]) {
    showInlineToast('Ya te comunicaste con esa persona hoy.');
    return;
  }
  const npc = typeof getRelationshipContactMeta === 'function' ? getRelationshipContactMeta(npcId) : NPCS_DB[npcId];
  const rel = gameState.relationships[npcId];
  if (!npc || !rel) return;
  if (!canSpendGameTime(25, 'hacer la llamada')) return;
  AudioFX.click();
  spendGameTime(25, 'hacer la llamada');
  gameState.contactedToday[npcId] = true;
  saveGame();
  closeModal('world-modal');
  let callSpeech = `“¡Hola Fede! Qué sorpresa tu llamado. Me alegra escucharte bien.”`;
  if (npcId === 'cami') {
    callSpeech = `“¡Fede! Qué raro vos llamando jaja... ¡qué bueno escuchar tu voz! ¿Cuándo nos vemos sin excusas?”`;
  } else if (npcId === 'barbero') {
    callSpeech = `“¡Fede querido! Acá ando afilando las tijeras. Pasate cuando quieras por la barbería.”`;
  } else if (npcId === 'gonza') {
    callSpeech = `“¡Hermano!! Pensé que te había tragado la cueva jajaja. ¡Qué bien se te escucha!”`;
  } else if (npcId === 'mama') {
    callSpeech = `“¡Hijo lindo! Qué alegría que llames. ¿Comiste bien hoy? Acordate de descansar y abrir la ventana.”`;
  } else if (npcId === 'papa') {
    callSpeech = `“¿Todo en orden, Fede? Me gusta escucharte enfocado. Seguí metiéndole constancia sin aflojar.”`;
  }

  document.getElementById('mg-title').textContent = `📞 LLAMADA CON ${npc.name.toUpperCase()}`;
  document.getElementById('mg-body').innerHTML = `
    <div style="display:flex; gap:10px; align-items:center; background:#f8fafc; border:2px solid #111827; border-radius:12px; padding:8px;">
      <div class="mg-npc-ava">${typeof renderNpcAvatarHTML === 'function' ? renderNpcAvatarHTML(npc.id, npc.id === 'mama' ? '💐' : (npc.id === 'papa' ? '🛠️' : '📞'), 'is-call') : renderNPCSVG(npc.id)}</div>
      <div style="font-size:11.5px; font-weight:800;">
        <div>📞 Llamada en curso...</div>
        <div style="color:#1e293b; margin-top:4px;">${callSpeech}</div>
      </div>
    </div>
    <button class="main-btn btn-continue" onclick="finishRemoteCall('${npcId}')">CORTAR CON BUENA ONDA (+Vínculo)</button>
  `;
  document.getElementById('minigame-modal').classList.add('active');
}

function finishRemoteCall(npcId) {
  AudioFX.success();
  const rel = gameState.relationships[npcId];
  const npc = typeof getRelationshipContactMeta === 'function' ? getRelationshipContactMeta(npcId) : NPCS_DB[npcId];
  if (rel) {
    rel.affinity = clampVal(rel.affinity + 4, -50, 100);
    rel.trust = clampVal(rel.trust + 4, 0, 100);
    addNPCMemory(npcId, 'Lo llamó por teléfono para charlar un rato.', gameState);
  }
  gameState.stats.social = clampVal(gameState.stats.social + 2, 0, 100);
  checkAndApplyMilestones();
  saveGame();
  closeMinigame();
  renderGame();
  showInlineToast(`📞 Gran llamada con ${npc?.name || npcId}.`);
}

function exportSaveToFile() {
  try {
    saveGame();
    const payload = JSON.stringify(gameState, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fede-glowup-dia-${String(gameState.day || 1).padStart(2, '0')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    AudioFX.success();
    showInlineToast('💾 Partida exportada en formato JSON.');
  } catch (e) {
    showInlineToast('No se pudo exportar la partida.');
  }
}

function triggerImportSaveInput() {
  const input = document.getElementById('import-save-input');
  if (!input) return;
  input.value = '';
  input.click();
}

function importSaveFromFile(inputEl) {
  const file = inputEl?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ''));
      if (!parsed || typeof parsed !== 'object' || (!('day' in parsed) && !('stats' in parsed) && !('relationships' in parsed))) {
        showInlineToast('El archivo no corresponde a una partida válida de Fede.');
        return;
      }
      gameState = migrateSaveObject(parsed);
      saveGame();
      document.getElementById('title-screen')?.classList.remove('active');
      closeModal('menu-modal');
      if (typeof resetStageRenderCache === 'function') resetStageRenderCache();
      renderGame();
      AudioFX.success();
      showInlineToast(`📂 Partida cargada: Día ${gameState.day}/30 • ${gameState.glowUp}% Glow Up.`);
    } catch (e) {
      showInlineToast('No se pudo leer el archivo JSON de guardado.');
    }
  };
  reader.onerror = () => {
    showInlineToast('Error al leer el archivo seleccionado.');
  };
  reader.readAsText(file);
}

/* ============================================================================
   SMARTPHONE: REDES, MENSAJES Y SERVICIOS DIGITALES
   ============================================================================ */

/* ============================================================================
   15. DÍA 30: MULTI-SECUENCIA CON TRANSICIONES, ANIMACIONES, BESO Y 8 FINALES
   ============================================================================ */
function getDay30CamiChemistry(state = gameState) {
  const rel = state.relationships.cami || { affinity: 2, trust: 18, suspicion: 0 };
  const s = state.stats;
  const stage = typeof getFedeVisualStage === 'function' ? getFedeVisualStage(state.appearance, state.physique) : 'inicio';
  let score = 0;

  score += clampVal(rel.affinity, -20, 75) * 0.65;
  score += clampVal(rel.trust, 0, 100) * 0.30;
  score += state.glowUp * 0.25;
  score += s.confianza * 0.14 + s.social * 0.10 + s.higiene * 0.08 + s.estilo * 0.08;

  if (state.flags.camiRecognizedEarly) score += 7;
  if (state.flags.camiCoffeeInvite) score += 7;
  if (state.flags.messagedCamiEarly) score += 4;
  if (state.flags.confirmedAsadoInGroup) score += 3;
  if (state.flags.preparedDay30Moment) score += 4;
  else if (state.glowUp >= 55 && s.confianza >= 40) score += 4;

  const duelState = state.flags.santiDuel;
  if (state.flags.day30DramaOutcome === 'witty' || state.flags.day30DramaOutcome === 'sharp') {
    score += 5;
  } else if (duelState && duelState.played && duelState.wins >= 2) {
    score += duelState.perfectWin ? 7 : 5;
  } else if (state.flags.day30DramaSuccess) {
    score += 5;
  }

  if (state.flags.day30CamiGreeting === 'honest' || state.flags.day30CamiGreeting === 'flirt') {
    score += 6;
  } else if (rel.affinity >= 32 && s.social >= 38) {
    score += 6;
  }

  if (state.flags.day30BalconyTalk === 'confess') {
    score += 9;
  } else if (state.flags.day30BalconyTalk === 'laugh') {
    score += 6;
  } else if (rel.trust >= 44 && rel.affinity >= 36) {
    score += 9;
  } else if (rel.trust >= 32 && rel.affinity >= 26) {
    score += 6;
  }

  if (state.appearance.accessory === 'watch') score += 2;
  if ((state.dailyAppearanceBonus || 0) >= 8) score += 2;

  if (stage === 'inicio') score -= 16;
  if (state.appearance.clothingState === 'stained_tee') score -= 22;
  if (['hippie_long', 'messy_greasy'].includes(state.appearance.hairState) && !state.flags.haircutStyle) score -= 8;
  if (s.higiene < 38) score -= 12;
  if (rel.affinity < 18) score -= 12;
  if (state.glowUp < 45) score -= 10;
  if (s.confianza < 35) score -= 8;
  if (s.estilo < 34) score -= 8;
  if ((state.relationships?.santi?.affinity || 0) < -10 && state.glowUp < 52) score -= 4;

  return Math.round(score);
}

function evaluateDay30CamiRomance(state = gameState) {
  const rel = state.relationships?.cami || { affinity: 2, trust: 18, suspicion: 0 };
  const s = state.stats || {};
  const app = state.appearance || {};
  const phys = state.physique || {};
  const stage = typeof getFedeVisualStage === 'function' ? getFedeVisualStage(app, phys) : 'inicio';
  const stageNames = {
    inicio: 'Inicio',
    relleno: 'Relleno',
    intermedio: 'En forma',
    glow_up: 'Glow Up'
  };
  const stageLabel = stageNames[stage] || stage;
  const hair = app.hairState || '';
  const hairGroomed = Boolean(state.flags?.haircutStyle) || (Boolean(hair) && !['hippie_long', 'messy_greasy'].includes(hair));
  const cleanClothes = Boolean(app.clothingState && app.clothingState !== 'stained_tee');
  const hasGlowUpBody = ['intermedio', 'glow_up'].includes(stage);
  const hygiene = Math.round(s.higiene || 0);
  const style = Math.round(s.estilo || 0);
  const affinity = Math.round(rel.affinity || 0);
  const trust = Math.round(rel.trust || 0);
  const hasHygieneAndStyle = hygiene >= 44 && style >= 36;
  const hasPresentation = cleanClothes && hairGroomed && hasHygieneAndStyle;
  const hasBond = affinity >= 36 && trust >= 44;
  const chem = getDay30CamiChemistry(state);
  const hasChemistryAndBond = hasBond && chem >= 72;
  const eligibleForKiss = hasGlowUpBody && hasPresentation && hasChemistryAndBond;

  let tier = 'distant';
  if (eligibleForKiss) tier = 'spark';
  else if (affinity >= 26 && trust >= 32 && chem >= 54) tier = 'warm';
  else if (affinity >= 16) tier = 'friendly';

  const blockers = [];
  if (!hasGlowUpBody) blockers.push(`físico En forma o Glow Up (estás en ${stageLabel})`);
  if (!cleanClothes) blockers.push('ropa limpia');
  if (!hairGroomed) blockers.push('corte prolijo');
  if (!hasHygieneAndStyle) blockers.push('higiene y estilo');
  if (!hasBond) blockers.push('afinidad y confianza con Cami');
  else if (chem < 72) blockers.push('química con Cami');

  const pillars = {
    physique: {
      ok: hasGlowUpBody,
      stage,
      stageLabel
    },
    presentation: {
      ok: hasPresentation,
      cleanClothes,
      hairGroomed,
      hasHygieneAndStyle,
      hygiene,
      style
    },
    bond: {
      ok: hasChemistryAndBond,
      hasBond,
      affinity,
      trust,
      chem
    }
  };

  return {
    stage,
    stageLabel,
    hairGroomed,
    cleanClothes,
    hasGlowUpBody,
    hasHygieneAndStyle,
    hasPresentation,
    hasBond,
    hasChemistryAndBond,
    affinity,
    trust,
    hygiene,
    style,
    chem,
    eligibleForKiss,
    tier,
    blockers,
    pillars
  };
}

function processDailyParentsAndSanti(day) {
  if (!gameState.flags.parentCheckInDays) gameState.flags.parentCheckInDays = {};
  if (!gameState.flags.santiGroupDays) gameState.flags.santiGroupDays = {};
  if (typeof ensurePrivateThread !== 'function' || typeof appendWhatsAppMessage !== 'function') return;

  // Mamá: comida casera / apoyo si tenés el cuarto en orden y te cuidás
  if ([3, 8, 15, 22, 27].includes(day) && !gameState.flags.parentCheckInDays[`mama_${day}`]) {
    gameState.flags.parentCheckInDays[`mama_${day}`] = true;
    const thread = ensurePrivateThread('mama');
    const doingWell = gameState.roomState.roomCleanliness >= 2 && gameState.stats.higiene >= 35;
    if (doingWell) {
      gameState.foodStock.ingredients = (gameState.foodStock.ingredients || 0) + 1;
      gameState.foodStock.snacks = (gameState.foodStock.snacks || 0) + 1;
      gameState.energy = clampVal(gameState.energy + 12, 0, getMaxEnergy(gameState));
      gameState.stats.confianza = clampVal(gameState.stats.confianza + 2, 0, 100);
      gameState.relationships.mama.affinity = clampVal((gameState.relationships.mama.affinity || 0) + 2, -50, 100);
      appendWhatsAppMessage(thread, {
        sender: 'Mamá', day,
        replyContext: 'mama_tupper',
        requiresReply: true,
        text: 'Pasé a ver tu cuarto y qué lindo verlo ordenado, hijo. Te dejé un tupper de comida casera y algo para merendar (+1 ingrediente, +1 snack, +12 Energía, +2 Confianza). 💛'
      }, 'mama');
    } else {
      appendWhatsAppMessage(thread, {
        sender: 'Mamá', day,
        replyContext: 'mama_messy',
        requiresReply: true,
        text: 'Fede, abrí la ventana y ordená un poco esa pieza… cuando te veo cuidándote te mando comida casera, pero así no, hijo.'
      }, 'mama');
    }
  }

  // Papá: apoyo económico / reconocimiento si sostenés disciplina; sermón si aflojás
  if ([5, 11, 19, 26].includes(day) && !gameState.flags.parentCheckInDays[`papa_${day}`]) {
    gameState.flags.parentCheckInDays[`papa_${day}`] = true;
    const thread = ensurePrivateThread('papa');
    const disciplined = gameState.money >= 130 || gameState.stats.constancia >= 30 || gameState.glowUp >= 35;
    if (disciplined) {
      gameState.money += 30;
      gameState.stats.confianza = clampVal(gameState.stats.confianza + 3, 0, 100);
      gameState.stats.constancia = clampVal(gameState.stats.constancia + 2, 0, 100);
      gameState.relationships.papa.affinity = clampVal((gameState.relationships.papa.affinity || 0) + 2, -50, 100);
      if (typeof recordFinancialTransaction === 'function') {
        recordFinancialTransaction('Transferencia de: Papá (apoyo rutina)', 30, 'transfer');
      }
      if (typeof pushPhoneNotification === 'function') {
        pushPhoneNotification({
          app: 'bank', kind: 'bank', id: 'transfer', icon: '💸',
          title: 'Transferencia de: Papá', body: '+$30 acreditados en tu Home Banking.',
          time: typeof formatClock === 'function' ? formatClock() : ''
        });
      }
      appendWhatsAppMessage(thread, {
        sender: 'Papá', day,
        replyContext: 'papa_transfer',
        requiresReply: true,
        text: 'Veo que te pusiste en serio con la rutina y las cuentas. Ahí te pasé $30 para que no aflojes (+3 Confianza, +2 Constancia).',
        transferReceipt: { from: 'Papá', amount: 30 }
      }, 'papa');
    } else {
      gameState.stats.confianza = clampVal(gameState.stats.confianza - 2, 0, 100);
      appendWhatsAppMessage(thread, {
        sender: 'Papá', day,
        replyContext: 'papa_scold',
        requiresReply: true,
        text: 'Otro tramo del mes y no veo hechos, Fede. Con excusas no se sale de la pieza. Arreglá la rutina y después hablamos (-2 Confianza).'
      }, 'papa');
    }
  }

  // Santi antes del Día 30 en el grupo de la Promo 2016
  if ([7, 13, 21].includes(day) && !gameState.flags.santiGroupDays[day] && typeof getPromoGroupMessages === 'function') {
    gameState.flags.santiGroupDays[day] = true;
    const grpThread = gameState.whatsappState.groupChat;
    if (day === 7) {
      appendWhatsAppMessage(grpThread, { id: `santi-grp-7`, sender: 'Santi', day, text: 'Che, ¿al final Fede existe todavía o solo manda frases desde la cama? jajaja' });
    } else if (day === 13) {
      appendWhatsAppMessage(grpThread, { id: `santi-grp-13`, sender: 'Santi', day, text: 'Qué lindo cuando uno cae al café sin esconderse detrás de frases 😉 @cami.2016' });
      if (gameState.glowUp < 42) {
        appendWhatsAppMessage(grpThread, { id: `cami-grp-13`, sender: 'Cami', day, text: 'Jaja sí, estuvo lindo el café.' });
      }
    } else if (day === 21) {
      appendWhatsAppMessage(grpThread, { id: `santi-grp-21`, sender: 'Santi', day, text: 'Tranquilo Fede, el 30 si no llegás te mandamos foto igual.' });
    }
    gameState.whatsappState.unreadMessages.promo = (gameState.whatsappState.unreadMessages.promo || 0) + 1;
  }

  // Sorpresas ocultas del recorrido
  if (!gameState.flags.surpriseEvents) gameState.flags.surpriseEvents = {};
  const se = gameState.flags.surpriseEvents;

  if (day >= 10 && !se.mamaSawSelfie && (gameState.socialPosts || []).some(p => p.type === 'selfie')) {
    se.mamaSawSelfie = true;
    const mThread = ensurePrivateThread('mama');
    gameState.energy = clampVal(gameState.energy + 15, 0, getMaxEnergy(gameState));
    gameState.stats.confianza = clampVal((gameState.stats.confianza || 0) + 2, 0, 100);
    appendWhatsAppMessage(mThread, {
      sender: 'Mamá', day,
      replyContext: 'mama_selfie',
      requiresReply: true,
      text: 'Hijo, me apareció tu foto en Instagram 💕 Qué lindo saliste… igual abrigáte que está fresco y comé bien, eh. Te guardé postre en la heladera (+15 Energía, +2 Confianza).'
    }, 'mama');
  }

  if (day >= 16 && !se.camiMysteryDM && (gameState.stats.confianza || 0) >= 40) {
    const posts = gameState.socialPosts || [];
    const quoteCount = posts.filter(p => p.type === 'caption').length;
    const selfieCount = posts.filter(p => p.type === 'selfie').length;
    if (quoteCount >= 2 && selfieCount === 0) {
      se.camiMysteryDM = true;
      const cThread = ensurePrivateThread('cami');
      gameState.relationships.cami.trust = clampVal((gameState.relationships.cami.trust || 0) + 4, 0, 100);
      gameState.relationships.cami.affinity = clampVal((gameState.relationships.cami.affinity || 0) + 2, -50, 100);
      appendWhatsAppMessage(cThread, {
        sender: 'Cami', day,
        replyContext: 'cami_mystery',
        requiresReply: true,
        text: 'Che… medio raro lo tuyo. Todo el mundo sube fotos y vos tirás puras frases. Me dejaste con la intriga de verte el 30 👀'
      }, 'cami');
    }
  }

  if (day >= 18 && !se.papaProudSecret && (gameState.glowUp || 0) >= 58 && gameState.roomState.roomCleanliness >= 2 && (gameState.stats.constancia || 0) >= 40) {
    se.papaProudSecret = true;
    const pThread = ensurePrivateThread('papa');
    gameState.money += 50;
    gameState.stats.confianza = clampVal((gameState.stats.confianza || 0) + 5, 0, 100);
    gameState.relationships.papa.affinity = clampVal((gameState.relationships.papa.affinity || 0) + 5, -50, 100);
    if (typeof recordFinancialTransaction === 'function') {
      recordFinancialTransaction('Transferencia de: Papá (apoyo extra)', 50, 'transfer');
    }
    if (typeof pushPhoneNotification === 'function') {
      pushPhoneNotification({
        app: 'bank', kind: 'bank', id: 'transfer', icon: '💸',
        title: 'Transferencia de: Papá', body: '+$50 acreditados en tu Home Banking.',
        time: typeof formatClock === 'function' ? formatClock() : ''
      });
    }
    appendWhatsAppMessage(pThread, {
      sender: 'Papá', day,
      replyContext: 'papa_proud',
      requiresReply: true,
      text: 'No soy de decir estas cosas seguido, Fede… pero te vi cambiar este mes sin andar presumiendo. Me hacés sentir orgulloso, pibe. Comprate algo bueno para el 30 (+5 Confianza).',
      transferReceipt: { from: 'Papá', amount: 50 }
    }, 'papa');
  }

  if (day >= 24 && !se.marcosSantiTea && (gameState.glowUp || 0) >= 55 && (gameState.stats.confianza || 0) >= 48 && gameState.whatsappState?.groupChat) {
    se.marcosSantiTea = true;
    const grpThread = gameState.whatsappState.groupChat;
    appendWhatsAppMessage(grpThread, {
      id: `marcos-tea-${day}`,
      sender: 'Marcos', day,
      text: 'Data no menor: ayer Santi preguntó tres veces por privado si Fede confirmó para el 30… está más pendiente que el contador 😂'
    });
    appendWhatsAppMessage(grpThread, {
      id: `gonza-tea-${day}`,
      sender: 'Gonza', day,
      text: 'Alguien tiene miedo de perder el trono del grupo 👀'
    });
    gameState.whatsappState.unreadMessages.promo = (gameState.whatsappState.unreadMessages.promo || 0) + 1;
  }

  saveGame();
}

function ensureDay30StageLayers() {
  const stage = document.getElementById('stage-area');
  if (!stage) return null;
  if (!document.getElementById('day30-curtain')) {
    const curtain = document.createElement('div');
    curtain.id = 'day30-curtain';
    stage.appendChild(curtain);
  }
  if (!document.getElementById('day30-flash')) {
    const flash = document.createElement('div');
    flash.id = 'day30-flash';
    stage.appendChild(flash);
  }
  return stage;
}

function spawnRomanticFX(symbols = ['💖', '✨', '💋']) {
  const fxLayer = document.getElementById('fx-layer');
  if (!fxLayer) return;
  fxLayer.innerHTML = '';
  for (let i = 0; i < 12; i++) {
    const el = document.createElement('div');
    el.className = 'fx-heart';
    el.textContent = symbols[i % symbols.length];
    el.style.left = `${20 + Math.random() * 60}%`;
    el.style.bottom = `${26 + Math.random() * 34}%`;
    el.style.animationDelay = `${i * 0.12}s`;
    fxLayer.appendChild(el);
  }
  setTimeout(() => { fxLayer.innerHTML = ''; }, 2400);
}

function triggerCameraFlash() {
  ensureDay30StageLayers();
  const flash = document.getElementById('day30-flash');
  if (!flash) return;
  flash.classList.remove('flash-go');
  void flash.offsetWidth;
  flash.classList.add('flash-go');
  setTimeout(() => flash.classList.remove('flash-go'), 800);
}

function playDay30Transition(tag, title, nextStep, soundName = 'whoosh', afterFn = null) {
  if (actionLock) return;
  actionLock = true;
  ensureDay30StageLayers();
  const curtain = document.getElementById('day30-curtain');
  curtain.innerHTML = `<div class="d30-curtain-tag">${tag}</div><div class="d30-curtain-title">${title}</div>`;
  curtain.classList.add('active');
  if (AudioFX[soundName]) AudioFX[soundName]();

  setTimeout(() => {
    gameState.day30Step = nextStep;
    saveGame();
    renderDay30Episode();
    if (typeof afterFn === 'function') afterFn();
    setTimeout(() => {
      curtain.classList.remove('active');
      actionLock = false;
    }, 340);
  }, 520);
}

function triggerDay30StageAnim(clsName, durationMs = 1200) {
  const stage = ensureDay30StageLayers();
  if (!stage) return;
  stage.classList.remove(
    'd30-walk-in', 'd30-drama-shake', 'd30-kiss-anim',
    'd30-near-kiss-anim', 'd30-hug-anim', 'd30-reject-anim'
  );
  void stage.offsetWidth;
  stage.classList.add(clsName);
  if (durationMs > 0) {
    setTimeout(() => stage.classList.remove(clsName), durationMs);
  }
}

function renderDay30Episode() {
  if (typeof openComicFinaleViewer === 'function') {
    const startIdx = Math.max(0, Math.min(16, Number(gameState?.day30Step || 0)));
    openComicFinaleViewer(startIdx, { mode: 'campaign' });
    return;
  }
  if (typeof showFinalResolution === 'function') {
    showFinalResolution();
  }
}

function nextDay30Step(s) {
  if (actionLock) return;
  if (s === 3) {
    playDay30Transition('ACTO 4/11 • LA PUERTA', 'ENTRAN CAMI Y SANTI...', 3, 'whoosh', () => {
      triggerDay30StageAnim('d30-walk-in', 950);
    });
  } else if (s === 4) {
    playDay30Transition('ACTO 5/11 • TENSIÓN', 'CARA A CARA CON SANTI', 4, 'impact', () => {
      triggerDay30StageAnim('d30-drama-shake', 680);
    });
  } else {
    playDay30Transition('REENCUENTRO 2016', 'SIGUIENTE ESCENA', s, 'whoosh');
  }
}

function day30ChooseHomeExit(mode) {
  if (actionLock) return;
  gameState.flags.day30ExitMood = mode;
  if (mode === 'mirror') {
    gameState.stats.confianza = clampVal(gameState.stats.confianza + 3, 0, 100);
  } else if (mode === 'family') {
    if (gameState.relationships.mama) gameState.relationships.mama.affinity = clampVal(gameState.relationships.mama.affinity + 4, -50, 100);
    if (gameState.relationships.papa) gameState.relationships.papa.affinity = clampVal(gameState.relationships.papa.affinity + 4, -50, 100);
  } else {
    gameState.stats.constancia = clampVal(gameState.stats.constancia + 2, 0, 100);
  }
  playDay30Transition('ACTO 2/11 • EL SALÓN', 'DIEZ AÑOS DESPUÉS...', 1, 'whoosh');
}

function day30ChooseEntrance(mode) {
  if (actionLock) return;
  gameState.flags.day30EntranceMode = mode;
  if (mode === 'bold' && (gameState.stats.confianza >= 38 || gameState.glowUp >= 55)) {
    gameState.stats.confianza = clampVal(gameState.stats.confianza + 3, 0, 100);
  } else if (mode === 'chill') {
    gameState.stats.social = clampVal(gameState.stats.social + 2, 0, 100);
  }
  const title = mode === 'bold' ? 'ENTRADA TRIUNFAL' : (mode === 'chill' ? 'ENTRANDO AL SALÓN' : 'POR EL COSTADO...');
  playDay30Transition('ACTO 3/11 • LOS PIBES', title, 2, mode === 'bold' ? 'success' : 'whoosh', () => {
    triggerDay30StageAnim('d30-walk-in', 1150);
    spawnActionFX('sparkles');
  });
}

function day30ChooseDrama(mode) {
  if (actionLock) return;
  gameState.flags.day30DramaOutcome = mode;
  const santiRel = gameState.relationships?.santi;
  const santiTruce = (santiRel?.affinity || 0) >= 15;
  const preBurn = gameState.flags.santiPreMeetOutcome === 'burn';
  let success = false;
  if (mode === 'sharp' && (gameState.stats.confianza >= 36 || gameState.stats.intelecto >= 30 || santiTruce)) {
    success = true;
    gameState.stats.confianza = clampVal(gameState.stats.confianza + 4, 0, 100);
    gameState.relationships.marcos.affinity = clampVal(gameState.relationships.marcos.affinity + 6, -50, 100);
    gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 4, -50, 100);
    if (santiRel) santiRel.affinity = clampVal(santiRel.affinity + (santiTruce ? 3 : -4), -50, 100);
    showInlineToast(santiTruce
      ? '🤝 Cerraste la tregua con Santi con altura. Toda la mesa aplaudió.'
      : '🧠 Lo dejaste mudo con clase. Hasta Marcos asintió admirado.');
  } else if (mode === 'witty' && (gameState.stats.social >= 34 || santiTruce)) {
    success = true;
    gameState.stats.social = clampVal(gameState.stats.social + 4, 0, 100);
    gameState.relationships.gonza.affinity = clampVal(gameState.relationships.gonza.affinity + 6, -50, 100);
    gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 4, -50, 100);
    if (santiRel) santiRel.affinity = clampVal(santiRel.affinity + (santiTruce ? 1 : -3), -50, 100);
    showInlineToast('😂 Toda la mesa se estalló de risa y Santi quedó pintado.');
  } else if (mode === 'confront' && (gameState.physique.strength >= 42 || gameState.stats.constancia >= 36 || gameState.glowUp >= 55 || preBurn)) {
    success = true;
    gameState.stats.confianza = clampVal(gameState.stats.confianza + 5, 0, 100);
    gameState.relationships.gonza.affinity = clampVal(gameState.relationships.gonza.affinity + 5, -50, 100);
    gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 5, -50, 100);
    if (santiRel) santiRel.affinity = clampVal(santiRel.affinity - 6, -50, 100);
    showInlineToast('🥊 Te plantaste firme sin perder los estribos. Santi retrocedió solo.');
  } else if (mode === 'ignore') {
    success = true;
    gameState.stats.constancia = clampVal(gameState.stats.constancia + 3, 0, 100);
    showInlineToast('🧊 Cero drama. Seguiste en la tuya con tranquilidad.');
  } else {
    gameState.relationships.gonza.affinity = clampVal(gameState.relationships.gonza.affinity + 2, -50, 100);
    if (santiRel) santiRel.affinity = clampVal(santiRel.affinity - 3, -50, 100);
    showInlineToast('😅 Te costó un poco el cruce, pero Gonza te respaldó al toque.');
  }
  gameState.flags.day30DramaSuccess = success;
  checkAndApplyMilestones();
  playDay30Transition(
    'ACTO 6/11 • CAMI',
    success ? 'RESPUESTA FIRME ✨' : 'CAMI SE ACERCA...',
    5,
    success ? 'success' : 'whoosh',
    () => {
      if (!success) triggerDay30StageAnim('d30-drama-shake', 650);
    }
  );
}

function day30ChooseCamiGreeting(mode) {
  if (actionLock) return;
  gameState.flags.day30CamiGreeting = mode;
  if (mode === 'honest') {
    gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 6, -50, 100);
    gameState.relationships.cami.trust = clampVal(gameState.relationships.cami.trust + 6, 0, 100);
  } else if (mode === 'flirt') {
    gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 5, -50, 100);
    gameState.stats.confianza = clampVal(gameState.stats.confianza + 2, 0, 100);
  } else {
    gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 2, -50, 100);
    gameState.stats.social = clampVal(gameState.stats.social + 3, 0, 100);
  }
  playDay30Transition('ACTO 7/11 • EL GIRO', 'SUENA UNA LENTA DE 2016', 6, 'romantic');
}

function day30ChooseClimax(mode) {
  if (actionLock) return;
  gameState.flags.day30ClimaxChoice = mode;
  if (mode === 'balcony') {
    gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 4, -50, 100);
    playDay30Transition('ACTO 8/11 • TERRAZA', 'BAJO LAS LUCES DE LA NOCHE', 7, 'romantic', () => {
      triggerDay30StageAnim('d30-walk-in', 950);
    });
  } else if (mode === 'group') {
    gameState.flags.day30KissOutcome = 'group_night';
    gameState.relationships.gonza.affinity = clampVal(gameState.relationships.gonza.affinity + 6, -50, 100);
    gameState.relationships.lucas.affinity = clampVal(gameState.relationships.lucas.affinity + 6, -50, 100);
    gameState.stats.social = clampVal(gameState.stats.social + 4, 0, 100);
    playDay30Transition('ACTO 10/11 • EL BRINDIS', '¡FOTO DE LA PROMO 2016!', 9, 'shutter', () => {
      triggerCameraFlash();
      spawnActionFX('sparkles');
    });
  } else {
    gameState.flags.day30KissOutcome = 'missed_chance';
    playDay30Transition('ACTO 10/11 • EL BRINDIS', 'LA NOCHE SIGUE ADENTRO', 9, 'whoosh');
  }
}

function day30ChooseBalconyTalk(mode) {
  if (actionLock) return;
  gameState.flags.day30BalconyTalk = mode;
  if (mode === 'confess') {
    gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 6, -50, 100);
    gameState.relationships.cami.trust = clampVal(gameState.relationships.cami.trust + 5, 0, 100);
  } else if (mode === 'laugh') {
    gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 4, -50, 100);
  } else {
    gameState.relationships.cami.trust = clampVal(gameState.relationships.cami.trust + 6, 0, 100);
  }
  playDay30Transition(
    'ACTO 9/11 • EL MOMENTO',
    mode === 'respect' ? 'CARIÑO SINCERO' : 'A UN PASO DE DISTANCIA...',
    8,
    mode === 'respect' ? 'whoosh' : 'romantic'
  );
}

function day30ChooseKissMoment(choice) {
  if (actionLock) return;
  actionLock = true;
  const rom = evaluateDay30CamiRomance(gameState);
  const chem = rom.chem;
  const speakerEl = document.getElementById('speaker-name');
  const speechEl = document.getElementById('speech-text');
  const controlsArea = document.getElementById('ep-controls-area');
  let outcomeTag = 'VOLVIENDO ADENTRO';

  if (choice === 'kiss') {
    if (rom.eligibleForKiss) {
      gameState.flags.day30KissOutcome = 'kiss';
      gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 12, -50, 100);
      gameState.relationships.cami.trust = clampVal(gameState.relationships.cami.trust + 8, 0, 100);
      gameState.stats.confianza = clampVal(gameState.stats.confianza + 6, 0, 100);
      AudioFX.romantic();
      triggerDay30StageAnim('d30-kiss-anim', 2250);
      spawnRomanticFX(['💋', '💖', '✨']);
      speakerEl.textContent = 'CAMI';
      speechEl.textContent = '“Diez años tarde, Fede... pero valió cada día.” 💋';
      outcomeTag = '💋 PRIMER BESO';
      showInlineToast('💋 ¡BESO LOGRADO! Tu Glow Up y el vínculo con Cami cerraron la noche en la terraza.');
    } else if (rom.tier === 'warm' && chem >= 58) {
      gameState.flags.day30KissOutcome = 'near_kiss';
      gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 4, -50, 100);
      AudioFX.whatsapp();
      triggerDay30StageAnim('d30-near-kiss-anim', 2150);
      spawnRomanticFX(['⚡', '💛', '✨']);
      speakerEl.textContent = 'CAMI';
      speechEl.textContent = !rom.hasGlowUpBody
        ? '“Pará, caradura jajaja... vas muy bien, pero te quiero ver todavía más firme antes del próximo paso. El sábado seguimos.” 😉'
        : (!rom.hasPresentation
          ? '“Me caés re bien, Fede... la próxima vení un toque más arreglado y hablamos.” 😉'
          : '“Pará, caradura jajaja... te ves tremendo, pero construyamos un poco más juntos. El sábado no te escapás.” 😉');
      outcomeTag = '⚡ CASI BESO';
      showInlineToast(`⚡ Casi se da, pero faltó terminar de pulir: ${rom.blockers.slice(0, 2).join(' y ') || 'un poco más de química'}.`);
    } else {
      gameState.flags.day30KissOutcome = 'rejected';
      gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity - 3, -50, 100);
      AudioFX.impact();
      triggerDay30StageAnim('d30-reject-anim', 1950);
      speakerEl.textContent = 'CAMI';
      speechEl.textContent = !rom.hasGlowUpBody
        ? `“Fede, pará... me da gusto que te estés moviendo, pero todavía estás en etapa ${rom.stageLabel}. No me nace un beso así.”`
        : (!rom.hasPresentation
          ? '“Fede, te re pusiste las pilas con el gym, pero así desarreglado o con esa ropa no me sale... hoy mejor solo charlamos.”'
          : '“Fede, sos otro por fuera, pero casi ni construimos confianza ni charlas este mes. Hoy no, ¿sí?”');
      outcomeTag = '😅 PASO A PASO';
      showInlineToast(`😬 Cami te frenó: faltó ${rom.blockers.slice(0, 3).join(', ') || 'físico, presencia y vínculo con Cami'}.`);
    }
  } else if (choice === 'tease') {
    if (rom.eligibleForKiss || (rom.tier === 'warm' && chem >= 54)) {
      gameState.flags.day30KissOutcome = 'tease';
      gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 7, -50, 100);
      AudioFX.romantic();
      triggerDay30StageAnim('d30-near-kiss-anim', 2150);
      spawnRomanticFX(['😉', '💖', '✨']);
      speakerEl.textContent = 'CAMI';
      speechEl.textContent = '“Qué seguro estás ahora, eh... trato hecho.” 😉';
      outcomeTag = '😉 CITA CONFIRMADA';
      showInlineToast('😉 Cami sonrió mordiendo el anzuelo: ¡cita confirmada!');
    } else {
      gameState.flags.day30KissOutcome = 'hug';
      gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 3, -50, 100);
      AudioFX.success();
      triggerDay30StageAnim('d30-hug-anim', 2050);
      spawnRomanticFX(['🤗', '💛']);
      speakerEl.textContent = 'CAMI';
      speechEl.textContent = '“Primero volvamos a vernos más seguido como amigos, Fede... abrazo y adentro.”';
    }
  } else {
    gameState.flags.day30KissOutcome = 'hug';
    gameState.relationships.cami.affinity = clampVal(gameState.relationships.cami.affinity + 4, -50, 100);
    gameState.relationships.cami.trust = clampVal(gameState.relationships.cami.trust + 6, 0, 100);
    AudioFX.success();
    triggerDay30StageAnim('d30-hug-anim', 2050);
    spawnRomanticFX(['🤗', '💛', '✨']);
    speakerEl.textContent = 'CAMI';
    speechEl.textContent = '“Qué bien me hace verte así, Fede. Gracias por venir.”';
  }

  controlsArea.innerHTML = `<div style="text-align:center; font-weight:900; font-size:12px; color:#be185d; padding:12px;">✨ Viviendo el momento...</div>`;
  saveGame();

  const outcome = gameState.flags.day30KissOutcome;
  const proceedToToast = () => {
    actionLock = false;
    playDay30Transition('ACTO 10/11 • EL BRINDIS', outcomeTag, 9, 'shutter', () => {
      triggerCameraFlash();
      spawnActionFX('sparkles');
    });
  };
  if (outcome === 'kiss') {
    showDay30TerraceKissCG(outcomeTag, speechEl.textContent, 6800, proceedToToast);
  } else if (outcome === 'near_kiss' || outcome === 'tease') {
    showDay30TerraceNearKissCG(outcomeTag, speechEl.textContent, 4400, proceedToToast);
  } else {
    setTimeout(proceedToToast, 2250);
  }
}

function showDay30TerraceKissCG(badgeText, quoteText, durationMs = 6800, onDone = null) {
  const stage = document.getElementById('stage-area');
  if (!stage || typeof renderDay30TerraceKissScene !== 'function') {
    if (typeof onDone === 'function') onDone();
    return;
  }
  const existing = document.getElementById('day30-cg-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'day30-cg-overlay';
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeBadge = esc(badgeText || '💋 PRIMER BESO EN LA TERRAZA');
  const safeQuote = esc(quoteText || '');

  // Secuencia multi-beat: Beat 1 (A un centímetro) -> Beat 2 (Beso completo) -> Toggle Primer plano
  let currentBeat = 'near_kiss';
  const renderBeat = (beat) => {
    currentBeat = beat;
    const isNear = beat === 'near_kiss';
    const isClose = beat === 'closeup';
    const sceneHTML = renderDay30TerraceKissScene(gameState.appearance, gameState.physique, '', { variant: beat });
    const liveBadge = isNear ? '🌙 A UN CENTÍMETRO...' : (isClose ? '💕 PRIMER PLANO • EL BESO' : safeBadge);
    const liveQuote = isNear
      ? '“Fede... no me mires así si no vas a hacer nada...”'
      : safeQuote;
    const toggleBtn = isNear
      ? `<button type="button" class="d30-cg-toggle-btn" data-action="to-kiss">💋 Acercarse y besarla ▶</button>`
      : `<button type="button" class="d30-cg-toggle-btn" data-action="toggle-zoom">${isClose ? '🌙 Ver terraza completa' : '🔍 Ver primer plano'}</button>`;
    const hintText = isNear
      ? 'Tocá para continuar al beso ▶'
      : 'Tocá la escena para seguir al brindis ▶';

    overlay.innerHTML = `
      <div class="d30-cg-live-stage ${isNear ? 'is-near-beat' : 'is-kiss-beat'}">${sceneHTML}</div>
      <div class="d30-cg-caption">
        <div class="d30-cg-badge">${liveBadge}</div>
        <div class="d30-cg-quote">${liveQuote}</div>
        <div class="d30-cg-actions">
          ${toggleBtn}
          <button type="button" class="d30-cg-continue-btn" data-action="continue">${isNear ? 'Besar ahora' : 'Continuar ▶'}</button>
        </div>
        <div class="d30-cg-hint">${hintText}</div>
      </div>
    `;
  };

  renderBeat('near_kiss');
  stage.appendChild(overlay);

  let finished = false;
  let canSkip = false;
  let beat2Timer = null;
  let beat3Timer = null;
  let autoTimer = null;

  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(beat2Timer);
    clearTimeout(beat3Timer);
    clearTimeout(autoTimer);
    overlay.classList.add('is-closing');
    setTimeout(() => {
      overlay.remove();
      if (typeof onDone === 'function') onDone();
    }, 340);
  };

  const enterKissBeat = () => {
    if (finished || currentBeat !== 'near_kiss') return;
    clearTimeout(beat2Timer);
    if (typeof AudioFX !== 'undefined' && AudioFX.romantic) AudioFX.romantic();
    renderBeat('kiss');
    beat3Timer = setTimeout(() => {
      if (!finished && currentBeat === 'kiss') renderBeat('closeup');
    }, 2400);
  };

  setTimeout(() => { canSkip = true; }, 650);
  beat2Timer = setTimeout(enterKissBeat, 1850);
  autoTimer = setTimeout(finish, durationMs);

  overlay.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (btn) {
      e.stopPropagation();
      const act = btn.getAttribute('data-action');
      if (act === 'to-kiss') {
        enterKissBeat();
        return;
      }
      if (act === 'toggle-zoom') {
        clearTimeout(beat3Timer);
        renderBeat(currentBeat === 'closeup' ? 'kiss' : 'closeup');
        return;
      }
      if (act === 'continue') {
        if (currentBeat === 'near_kiss') enterKissBeat();
        else finish();
        return;
      }
    }
    if (!canSkip) return;
    if (currentBeat === 'near_kiss') enterKissBeat();
    else finish();
  });
}

function showDay30TerraceNearKissCG(badgeText, quoteText, durationMs = 4400, onDone = null) {
  const stage = document.getElementById('stage-area');
  if (!stage || typeof renderDay30TerraceKissScene !== 'function') {
    if (typeof onDone === 'function') onDone();
    return;
  }
  const existing = document.getElementById('day30-cg-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'day30-cg-overlay';
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeBadge = esc(badgeText || '⚡ CASI BESO EN LA TERRAZA');
  const safeQuote = esc(quoteText || '');
  const sceneHTML = renderDay30TerraceKissScene(gameState.appearance, gameState.physique, '', { variant: 'near_kiss' });
  overlay.innerHTML = `
    <div class="d30-cg-live-stage is-near-beat">${sceneHTML}</div>
    <div class="d30-cg-caption">
      <div class="d30-cg-badge">${safeBadge}</div>
      <div class="d30-cg-quote">${safeQuote}</div>
      <div class="d30-cg-hint">Tocá para continuar ▶</div>
    </div>
  `;
  stage.appendChild(overlay);

  let finished = false;
  let canSkip = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(autoTimer);
    overlay.classList.add('is-closing');
    setTimeout(() => {
      overlay.remove();
      if (typeof onDone === 'function') onDone();
    }, 340);
  };
  setTimeout(() => { canSkip = true; }, 700);
  overlay.addEventListener('click', () => { if (canSkip) finish(); });
  const autoTimer = setTimeout(finish, durationMs);
}

const TERRACE_GALLERY_STAGE_MODES = [
  { id: 'current', label: '✨ Tu Fede actual' },
  { id: 'intermedio', label: '🔥 En forma' },
  { id: 'glow_up', label: '👑 Glow Up' }
];
const TERRACE_GALLERY_OUTFIT_MODES = [
  { id: 'current', label: '👕 Tu ropa' },
  { id: 'stained_tee', label: 'Inicial' },
  { id: 'clean_tee', label: 'Remera' },
  { id: 'casual_shirt', label: 'Camisa' },
  { id: 'smart_jacket', label: 'Chaqueta' },
  { id: 'reunion_outfit', label: 'Gala' }
];
const TERRACE_GALLERY_HAIR_MODES = [
  { id: 'current', label: '💇 Tu corte' },
  { id: 'hippie_long', label: 'Largo' },
  { id: 'fade', label: 'Fade' },
  { id: 'textured_crop', label: 'Crop' },
  { id: 'quiff', label: 'Quiff' },
  { id: 'side_part', label: 'Raya' },
  { id: 'curtains', label: 'Cortinas' },
  { id: 'buzz', label: 'Buzz' },
  { id: 'slick_back', label: 'Slick' },
  { id: 'combed', label: 'Clásico' }
];
const TERRACE_GALLERY_BEARD_MODES = [
  { id: 'current', label: '🧔 Tu barba' },
  { id: 'clean', label: 'Afeitado' },
  { id: 'scruffy', label: 'Sombra' },
  { id: 'trimmed', label: 'Corta' },
  { id: 'full', label: 'Completa' },
  { id: 'goatee', label: 'Candado' },
  { id: 'mustache', label: 'Bigote' }
];
const TERRACE_GALLERY_GLASSES_MODES = [
  { id: 'current', label: '👓 Tu Fede' },
  { id: 'on', label: 'Con lentes' },
  { id: 'off', label: 'Sin lentes' }
];
const TERRACE_GALLERY_FRAMING_MODES = [
  { id: 'kiss', label: '💋 Beso completo' },
  { id: 'closeup', label: '💕 Primer plano' },
  { id: 'near_kiss', label: '⚡ A un centímetro' }
];

let galleryPreviewStageMode = 'current';
let galleryPreviewOutfitMode = 'current';
let galleryPreviewHairMode = 'current';
let galleryPreviewBeardMode = 'current';
let galleryPreviewGlassesMode = 'current';
let galleryPreviewFramingMode = 'kiss';

function getGalleryRealStageInfo() {
  const realStage = typeof getFedeVisualStage === 'function'
    ? getFedeVisualStage(gameState.appearance, gameState.physique)
    : 'inicio';
  const stageNames = {
    inicio: 'Inicio',
    relleno: 'Relleno',
    intermedio: 'En forma',
    glow_up: 'Glow Up'
  };
  const canKissNow = ['intermedio', 'glow_up'].includes(realStage);
  return {
    realStage,
    realStageLabel: stageNames[realStage] || realStage,
    canKissNow
  };
}

function getGalleryTerraceOptions() {
  const { realStage, realStageLabel, canKissNow } = getGalleryRealStageInfo();
  const isCurrentBlockedStage = !canKissNow;
  const effectiveStageMode = (!canKissNow && galleryPreviewStageMode === 'current')
    ? 'intermedio'
    : galleryPreviewStageMode;
  const overrideStage = effectiveStageMode === 'current' ? realStage : effectiveStageMode;
  const overrideOutfit = galleryPreviewOutfitMode === 'current' ? null : galleryPreviewOutfitMode;
  const overrideHair = galleryPreviewHairMode === 'current' ? null : galleryPreviewHairMode;
  const overrideBeard = galleryPreviewBeardMode === 'current' ? null : galleryPreviewBeardMode;
  const overrideGlasses = galleryPreviewGlassesMode === 'current'
    ? null
    : (galleryPreviewGlassesMode === 'on');

  const modeLabel = effectiveStageMode === 'current'
    ? `Tu Fede (${realStageLabel})`
    : (effectiveStageMode === 'glow_up' ? '👑 Glow Up' : '🔥 En forma');
  const outfitLabel = TERRACE_GALLERY_OUTFIT_MODES.find(m => m.id === galleryPreviewOutfitMode)?.label || 'Tu ropa';
  const hairLabel = TERRACE_GALLERY_HAIR_MODES.find(m => m.id === galleryPreviewHairMode)?.label || 'Tu corte';
  const beardLabel = TERRACE_GALLERY_BEARD_MODES.find(m => m.id === galleryPreviewBeardMode)?.label || 'Tu barba';
  const glassesLabel = galleryPreviewGlassesMode === 'current'
    ? (gameState.appearance?.glasses ? 'Con lentes' : 'Sin lentes')
    : (galleryPreviewGlassesMode === 'on' ? 'Con lentes' : 'Sin lentes');

  return {
    realStage,
    realStageLabel,
    canKissNow,
    isCurrentBlockedStage,
    effectiveStageMode,
    overrideStage,
    overrideOutfit,
    overrideHair,
    overrideBeard,
    overrideGlasses,
    framing: galleryPreviewFramingMode,
    modeLabel,
    outfitLabel,
    hairLabel,
    beardLabel,
    glassesLabel
  };
}

function setGalleryStagePreview(stageId) {
  if (!TERRACE_GALLERY_STAGE_MODES.some(m => m.id === stageId)) return;
  const { canKissNow } = getGalleryRealStageInfo();
  if (stageId === 'current' && !canKissNow) return;
  galleryPreviewStageMode = stageId;
  renderCgGalleryContent();
}

function setGalleryOutfitPreview(outfitId) {
  if (!TERRACE_GALLERY_OUTFIT_MODES.some(m => m.id === outfitId)) return;
  galleryPreviewOutfitMode = outfitId;
  renderCgGalleryContent();
}

function setGalleryHairPreview(hairId) {
  if (!TERRACE_GALLERY_HAIR_MODES.some(m => m.id === hairId)) return;
  galleryPreviewHairMode = hairId;
  renderCgGalleryContent();
}

function setGalleryBeardPreview(beardId) {
  if (!TERRACE_GALLERY_BEARD_MODES.some(m => m.id === beardId)) return;
  galleryPreviewBeardMode = beardId;
  renderCgGalleryContent();
}

function setGalleryGlassesPreview(modeId) {
  if (!TERRACE_GALLERY_GLASSES_MODES.some(m => m.id === modeId)) return;
  galleryPreviewGlassesMode = modeId;
  renderCgGalleryContent();
}

function setGalleryFramingPreview(framingId) {
  if (!TERRACE_GALLERY_FRAMING_MODES.some(m => m.id === framingId)) return;
  galleryPreviewFramingMode = framingId;
  renderCgGalleryContent();
}

function resetGallerySimulator() {
  const { canKissNow } = getGalleryRealStageInfo();
  galleryPreviewStageMode = canKissNow ? 'current' : 'intermedio';
  galleryPreviewOutfitMode = 'current';
  galleryPreviewHairMode = 'current';
  galleryPreviewBeardMode = 'current';
  galleryPreviewGlassesMode = 'current';
  galleryPreviewFramingMode = 'kiss';
  renderCgGalleryContent();
}

function renderCgGalleryContent() {
  const grid = document.getElementById('gallery-grid');
  if (!grid) return;
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const opts = getGalleryTerraceOptions();
  const renderOpts = {
    overrideStage: opts.overrideStage,
    overrideOutfit: opts.overrideOutfit,
    overrideHair: opts.overrideHair,
    overrideBeard: opts.overrideBeard,
    overrideGlasses: opts.overrideGlasses
  };
  const rom = evaluateDay30CamiRomance(gameState);

  const activeBadge = opts.framing === 'near_kiss'
    ? '⚡ A UN CENTÍMETRO'
    : (opts.framing === 'closeup' ? '💕 PRIMER PLANO' : (opts.canKissNow ? '💋 BESO EN LA TERRAZA' : '🎬 SIMULACIÓN • BESO'));
  const mainSceneHTML = typeof renderDay30TerraceKissScene === 'function'
    ? renderDay30TerraceKissScene(gameState.appearance, gameState.physique, activeBadge, { ...renderOpts, variant: opts.framing })
    : '';
  const closeupKissHTML = typeof renderDay30TerraceKissScene === 'function'
    ? renderDay30TerraceKissScene(gameState.appearance, gameState.physique, '💕 PRIMER PLANO', { ...renderOpts, variant: 'closeup' })
    : '';
  const nearKissHTML = typeof renderDay30TerraceKissScene === 'function'
    ? renderDay30TerraceKissScene(gameState.appearance, gameState.physique, '⚡ A UN CENTÍMETRO', { ...renderOpts, variant: 'near_kiss' })
    : '';

  const makeBtns = (list, activeId, fnName, cls) => list.map(item =>
    `<button type="button" class="${cls} ${activeId === item.id ? 'is-active' : ''}" onclick="${fnName}('${item.id}')">${esc(item.label)}</button>`
  ).join('');

  const stageButtonsHTML = opts.canKissNow
    ? makeBtns([
      { id: 'current', label: `✨ Tu Fede actual (${opts.realStageLabel})` },
      { id: 'intermedio', label: '🔥 En forma' },
      { id: 'glow_up', label: '👑 Glow Up' }
    ], opts.effectiveStageMode, 'setGalleryStagePreview', 'cg-stage-btn')
    : `<button type="button" class="cg-stage-btn is-locked-stage" disabled title="Llegá a En forma o Glow Up para desbloquear el beso real">🔒 Tu Fede (${esc(opts.realStageLabel)}: no besa)</button>`
      + makeBtns([
        { id: 'intermedio', label: '🔥 En forma' },
        { id: 'glow_up', label: '👑 Glow Up' }
      ], opts.effectiveStageMode, 'setGalleryStagePreview', 'cg-stage-btn');

  const blockedNotice = !opts.canKissNow
    ? `<div class="cg-sim-notice">ℹ️ Tu Fede actual está en <strong>${esc(opts.realStageLabel)}</strong> (así no sale el beso). Abajo ves una simulación de tu ropa, corte, barba y lentes sobre un cuerpo apto (<strong>En forma</strong> o <strong>Glow Up</strong>).</div>`
    : '';

  const pPhys = rom.pillars.physique;
  const pPres = rom.pillars.presentation;
  const pBond = rom.pillars.bond;
  const presDetails = [
    pPres.cleanClothes ? '✅ Ropa limpia' : '🔒 Ropa manchada',
    pPres.hairGroomed ? '✅ Corte' : '🔒 Sin corte',
    pPres.hasHygieneAndStyle ? `✅ H/E ${pPres.hygiene}/${pPres.style}` : `🔒 H/E ${pPres.hygiene}/44 • ${pPres.style}/36`
  ].join(' · ');

  grid.innerHTML = `
    <div class="cg-gallery-section-title">🎬 Simulador de Final • Terraza con Cami</div>
    <p class="cg-gallery-lead">Combiná <strong>físico, prenda, corte, barba, lentes y encuadre</strong> para ver cómo se vería tu beso en la terraza. Solo los cuerpos <strong>En forma</strong> y <strong>Glow Up</strong> desbloquean el beso real.</p>
    ${blockedNotice}
    <button class="cg-gallery-item cg-gallery-featured" type="button" onclick="openCgLightbox('${opts.framing}')">
      <div class="cg-gallery-live-thumb">${mainSceneHTML}</div>
      <span>${esc(activeBadge)} — ${esc(opts.modeLabel)} • ${esc(opts.outfitLabel)} • ${esc(opts.hairLabel)} • ${esc(opts.beardLabel)} • ${esc(opts.glassesLabel)} (tocá para ampliar)</span>
    </button>

    <div class="cg-sim-panel">
      <div class="cg-sim-head">
        <span class="cg-sim-title">🎨 Personalizá tu escena</span>
        <button type="button" class="cg-reset-btn" onclick="resetGallerySimulator()">${opts.canKissNow ? '↺ Mi Fede actual' : '↺ Mi ropa y cara'}</button>
      </div>
      <div class="cg-sim-group">
        <span class="cg-sim-label">💪 Físico (solo cuerpos aptos para besar)</span>
        <div class="cg-sim-pills" role="group" aria-label="Elegir físico">${stageButtonsHTML}</div>
      </div>
      <div class="cg-sim-group">
        <span class="cg-sim-label">👕 Prenda (camisa/torso)</span>
        <div class="cg-sim-pills" role="group" aria-label="Elegir prenda">${makeBtns(TERRACE_GALLERY_OUTFIT_MODES, galleryPreviewOutfitMode, 'setGalleryOutfitPreview', 'cg-outfit-btn')}</div>
      </div>
      <div class="cg-sim-group">
        <span class="cg-sim-label">💇 Corte de pelo</span>
        <div class="cg-sim-pills" role="group" aria-label="Elegir corte">${makeBtns(TERRACE_GALLERY_HAIR_MODES, galleryPreviewHairMode, 'setGalleryHairPreview', 'cg-outfit-btn')}</div>
      </div>
      <div class="cg-sim-group">
        <span class="cg-sim-label">🧔 Barba</span>
        <div class="cg-sim-pills" role="group" aria-label="Elegir barba">${makeBtns(TERRACE_GALLERY_BEARD_MODES, galleryPreviewBeardMode, 'setGalleryBeardPreview', 'cg-outfit-btn')}</div>
      </div>
      <div class="cg-sim-row-split">
        <div class="cg-sim-group">
          <span class="cg-sim-label">👓 Lentes</span>
          <div class="cg-sim-pills" role="group" aria-label="Alternar lentes">${makeBtns(TERRACE_GALLERY_GLASSES_MODES, galleryPreviewGlassesMode, 'setGalleryGlassesPreview', 'cg-outfit-btn')}</div>
        </div>
        <div class="cg-sim-group">
          <span class="cg-sim-label">📷 Encuadre</span>
          <div class="cg-sim-pills" role="group" aria-label="Elegir encuadre">${makeBtns(TERRACE_GALLERY_FRAMING_MODES, galleryPreviewFramingMode, 'setGalleryFramingPreview', 'cg-outfit-btn')}</div>
        </div>
      </div>
    </div>

    <div class="cg-gallery-subgrid">
      <button class="cg-gallery-item" type="button" onclick="openCgLightbox('closeup')">
        <div class="cg-gallery-live-thumb">${closeupKissHTML}</div>
        <span>💕 Primer plano del beso (${esc(opts.modeLabel)})</span>
      </button>
      <button class="cg-gallery-item" type="button" onclick="openCgLightbox('near_kiss')">
        <div class="cg-gallery-live-thumb">${nearKissHTML}</div>
        <span>⚡ A un centímetro (Casi beso / Cita)</span>
      </button>
    </div>

    <div class="cg-pillars-wrap">
      <div class="cg-pillars-title">${rom.eligibleForKiss ? '✅ ¡Cumplís los 3 pilares para el beso del Día 30!' : '🔒 3 pilares necesarios para el beso del Día 30'}</div>
      <div class="cg-pillars-grid">
        <div class="cg-pillar-card ${pPhys.ok ? 'is-ok' : 'is-locked'}">
          <strong>${pPhys.ok ? '✅' : '🔒'} Físico</strong>
          <span>${esc(pPhys.stageLabel)}</span>
          <small>${pPhys.ok ? 'Apto para el beso' : 'Requiere En forma o Glow Up'}</small>
        </div>
        <div class="cg-pillar-card ${pPres.ok ? 'is-ok' : 'is-locked'}">
          <strong>${pPres.ok ? '✅' : '🔒'} Vestimenta</strong>
          <span>${pPres.ok ? 'Presentación lista' : 'Faltan detalles'}</span>
          <small>${esc(presDetails)}</small>
        </div>
        <div class="cg-pillar-card ${pBond.ok ? 'is-ok' : 'is-locked'}">
          <strong>${pBond.ok ? '✅' : '🔒'} Relación con Cami</strong>
          <span>Química ${pBond.chem}/72</span>
          <small>Afin. ${pBond.affinity}/36 · Conf. ${pBond.trust}/44</small>
        </div>
      </div>
    </div>
  `;
}

function openCgGalleryModal() {
  const menu = document.getElementById('menu-modal');
  if (menu) menu.classList.remove('active');
  const modal = document.getElementById('gallery-modal');
  if (!modal) return;
  const { canKissNow } = getGalleryRealStageInfo();
  galleryPreviewStageMode = canKissNow ? 'current' : 'intermedio';
  galleryPreviewOutfitMode = 'current';
  galleryPreviewHairMode = 'current';
  galleryPreviewBeardMode = 'current';
  galleryPreviewGlassesMode = 'current';
  galleryPreviewFramingMode = 'kiss';
  renderCgGalleryContent();
  modal.classList.add('active');
}

function openCgLightbox(variant = 'kiss') {
  const old = document.getElementById('cg-lightbox');
  if (old) old.remove();
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const opts = getGalleryTerraceOptions();
  const badgeLabel = variant === 'near_kiss'
    ? '⚡ A UN CENTÍMETRO • TERRAZA'
    : (variant === 'closeup' ? '💕 PRIMER PLANO • PROMO 2016' : '💋 PROMO 2016 • TERRAZA');
  const titleText = variant === 'near_kiss'
    ? '⚡ A un centímetro de Cami en la terraza'
    : (variant === 'closeup'
      ? `💕 Primer plano del beso (${opts.modeLabel} • ${opts.outfitLabel} • ${opts.hairLabel} • ${opts.beardLabel} • ${opts.glassesLabel})`
      : `💋 Beso en la terraza (${opts.modeLabel} • ${opts.outfitLabel} • ${opts.hairLabel} • ${opts.beardLabel} • ${opts.glassesLabel})`);
  const sceneHTML = typeof renderDay30TerraceKissScene === 'function'
    ? renderDay30TerraceKissScene(gameState.appearance, gameState.physique, badgeLabel, {
      overrideStage: opts.overrideStage,
      overrideOutfit: opts.overrideOutfit,
      overrideHair: opts.overrideHair,
      overrideBeard: opts.overrideBeard,
      overrideGlasses: opts.overrideGlasses,
      variant
    })
    : '';
  const lb = document.createElement('div');
  lb.id = 'cg-lightbox';
  lb.innerHTML = `
    <div class="cg-lb-scene">${sceneHTML}</div>
    <div class="cg-lb-title">${esc(titleText)}</div>
    <div class="cg-lb-hint">Tocá en cualquier lado para cerrar</div>
  `;
  lb.addEventListener('click', () => lb.remove());
  document.body.appendChild(lb);
}

function day30FinishToast() {
  if (actionLock) return;
  const kiss = gameState.flags.day30KissOutcome === 'kiss';
  playDay30Transition('ACTO 11/11 • EPÍLOGO', 'DE VUELTA EN CASA', 10, kiss ? 'whatsapp' : 'whoosh');
}

function toggleEndingKissCloseup(btn) {
  const cgFrame = document.getElementById('ending-cg-frame');
  const cgLive = document.getElementById('ending-cg-live');
  if (!cgFrame || !cgLive || typeof renderDay30TerraceKissScene !== 'function') return;
  const nextVariant = cgFrame.dataset.variant === 'closeup' ? 'kiss' : 'closeup';
  cgFrame.dataset.variant = nextVariant;
  cgLive.innerHTML = renderDay30TerraceKissScene(gameState.appearance, gameState.physique, '', { variant: nextVariant });
  if (btn) btn.textContent = nextVariant === 'closeup' ? '🌙 Escena completa' : '🔍 Primer plano';
}

function showFinalResolution() {
  if ((typeof gameState === 'undefined' || !gameState) && typeof createDefaultState === 'function') {
    gameState = createDefaultState();
  }
  AudioFX.success();
  checkAndApplyMilestones();
  const g = gameState.glowUp;
  const s = gameState.stats;
  const p = gameState.physique;
  const camiAff = gameState.relationships.cami.affinity;
  const archetypeLabel = typeof getBodyArchetypeLabel === 'function' ? getBodyArchetypeLabel(p) : deriveBodyArchetype(p).toUpperCase();
  const kissOutcome = gameState.flags.day30KissOutcome || 'group_night';
  const cleanRoom = gameState.roomState.roomCleanliness >= 2 && gameState.roomState.windowState === 'open';
  const stained = gameState.appearance.clothingState === 'stained_tee';
  const familyProud = (gameState.relationships?.mama?.affinity || 0) >= 62 && (gameState.relationships?.papa?.affinity || 0) >= 58;
  const santiTruce = (gameState.relationships?.santi?.affinity || 0) >= 15;
  const duel = gameState.flags?.santiDuel || null;
  const duelPlayed = !!(duel && duel.played);
  const duelPerfect = duelPlayed && duel.wins === 3;
  const duelLost = duelPlayed && duel.wins < 2;

  let badge = '';
  let title = '';
  let story = '';
  let endingId = '';

  if (kissOutcome === 'kiss' && g >= 74 && s.confianza >= 45) {
    endingId = 'legend_romance';
    badge = '👑 FINAL DORADO • LEYENDA Y BESO';
    title = 'EL REGRESO DEL REY DE LA PROMO';
    story = `Entraste por la puerta como alguien completamente distinto al Fede del Día 1 (${g}% Glow Up, físico ${archetypeLabel}).\n\nFrente a la banda dejaste claro quién sos hoy, y allá afuera en la terraza, bajo las luces de la noche, Cami y vos cerraron diez años de espera con un beso inolvidable. Ya quedaron en salir esta semana.`;
  } else if (duelPerfect && g >= 55) {
    endingId = 'duel_perfect_sweeper';
    badge = '🏆 FINAL INVICTO • 3-0 AL VIP';
    title = 'BARRIDA EN EL PATIO';
    story = `Vasos, pulso y desempate: le ganaste 3 a 0 a Santi delante de toda la Promo 2016 (${g}% Glow Up).\n\nNo solo volviste irreconocible — mantuviste la calma, lo dejaste sin excusas y el grupo entero todavía se ríe viendo el video.`;
  } else if (kissOutcome === 'kiss') {
    endingId = 'romance_kiss';
    badge = '💋 FINAL ROMANCE • BESO EN LA TERRAZA';
    title = 'DIEZ AÑOS DESPUÉS, ERA HOY';
    story = `Capaz no obsesionaste cada número, pero hiciste lo más difícil: fuiste auténtico, te animaste a salir de tu encierro y no te achicaste cuando importaba.\n\nEse beso en la terraza con Cami cambió por completo el tono de lo que viene después del Día 30.`;
  } else if (stained || (g < 35 && gameState.roomState.fliesLevel >= 3)) {
    endingId = 'comedy_chaos';
    badge = '🍕 FINAL CÓMICO • CAOS AUTÉNTICO';
    title = 'CAÍ CON LA REMERA MANCHADA';
    story = `Llegaste al reencuentro con ${g}% de Glow Up${stained ? ' y la mismísima remera manchada del Día 1' : ''}. Lejos de ocultarte, te reíste de vos mismo y Gonza te abrazó como si nada hubiera cambiado.\n\nNo fue la transformación de película... ¡pero saliste de la cueva y ahora empieza tu revancha!`;
  } else if (p.muscleMass >= 44 && p.strength >= 46 && (hasCoachFriendPerk(gameState) || hasLucasFriendPerk(gameState))) {
    endingId = 'titan_gym';
    badge = '💪 FINAL TITAN • HIERRO Y PULMÓN';
    title = 'MEMORIA MUSCULAR ACTIVADA';
    story = `Con ${p.muscleMass} de músculo, ${p.strength} de fuerza y ${p.endurance} de resistencia, el impacto físico al cruzar el salón fue inmediato. Lucas, Nico y Gonza ya te están armando desafío nuevo para el mes que viene.`;
  } else if (s.intelecto >= 32 && gameState.money >= 220 && s.constancia >= 36) {
    endingId = 'strategist';
    badge = '🧠 FINAL ESTRATEGA • PROYECTO PROPIO';
    title = 'DE LA CUEVA AL MUNDO REAL';
    story = `Sin hacer ruido, ordenaste tus finanzas ($${gameState.money} en el bolsillo), estudiaste, trabajaste y fuiste constante. Llegaste sereno, con proyectos reales que contar y el respeto silencioso de toda la Promo.`;
  } else if (gameState.relationships.cami.suspicion >= 2 && !gameState.flags.camiRecognizedEarly && !gameState.flags.postedPhoto && g >= 52) {
    endingId = 'ghost_mystery';
    badge = '🕵️ FINAL MISTERIOSO • MODO NINJA';
    title = 'EL FANTASMA DE LA PROMO';
    story = `Escapaste del gimnasio, esquivaste selfies durante treinta días y apareciste irreconocible la noche del reencuentro. Cami y los chicos todavía no pueden creer el nivel de suspenso que mantuviste todo el mes.`;
  } else if (g >= 60 && (hasBarberFriendPerk(gameState) || s.estilo >= 45)) {
    endingId = 'style_king';
    badge = '💈 FINAL BARRIO & ESTILO • FACHÓN';
    title = 'PURO ESTILO Y PRESENCIA';
    story = `Entre los consejos de Don Tito, la ropa limpia y tu nueva postura, pasaste de estar apagado a ser de los más prolijos de la noche. ${kissOutcome === 'near_kiss' || kissOutcome === 'tease' ? 'Además dejaste una cita pendiente con Cami para esta semana.' : ''}`;
  } else {
    endingId = 'honest_start';
    badge = '🌱 FINAL HUMANO • KILÓMETRO CERO';
    title = 'EL PRIMER PASO REAL';
    story = `Con ${g}% de Glow Up, quizá esta no sea todavía tu versión definitiva... pero ya no sos el Fede encerrado a oscuras del Día 1. Hiciste amigos, diste la cara y dejaste la base lista para todo lo que viene.`;
  }

  if (familyProud) {
    story += `\n\nEn casa, Mamá y Papá notaron cada avance tuyo este mes sin necesidad de palabras de más.`;
  }
  if (santiTruce) {
    story += `\n\nIncluso con Santi terminaste cerrando la noche sin drama y con respeto mutuo.`;
  } else if (gameState.flags.santiPreMeetOutcome && gameState.flags.day30DramaSuccess) {
    story += `\n\nY con Santi no quedó ninguna duda: después de pararle el carro en el mes, también lo frenaste cara a cara en la fiesta.`;
  }

  if (duelPlayed) {
    if (duelPerfect) {
      story += `\n\nEn el duelo del patio cerraste un 3-0 perfecto contra Santi. Invicto absoluto.`;
    } else if (duel.wins >= 2) {
      story += `\n\nEn el duelo del patio te llevaste la serie ${duel.wins}-${duel.losses} frente a toda la banda.`;
    } else {
      story += `\n\nSanti festejó el ${duel.losses}-${duel.wins} en el grupo, pero la Promo te bancó igual y ya te queda servida la revancha.`;
    }
  }

  gameState.flags.endingId = endingId;
  if (typeof recordUnlockedEnding === 'function') {
    recordUnlockedEnding(endingId, { glowUp: g, perfectDuel: duelPerfect, duelLost });
  }
  saveGame();

  const camiStatusMap = {
    kiss: '💋 Primer beso con Cami + cita esta semana',
    near_kiss: '⚡ Casi beso en la terraza + cita el sábado',
    tease: '😉 Cita pendiente con Cami esta semana',
    hug: '🤗 Vínculo cálido y sincero con Cami',
    friends_honest: '🤝 Charla honesta en plan amigos — respeto mutuo',
    bbq_dodge: '🥩 Prioridad asado — cero papelones',
    rejected: '😅 Cami te frenó sin vueltas',
    group_night: '🍻 Noche centrada en los amigos',
    missed_chance: '😶 Te quedaste con ganas de hablarle más'
  };

  const stamps = [];
  let secretUnlocked = false;
  try { secretUnlocked = localStorage.getItem('fede_secret_100_unlocked') === '1'; } catch (_) {}
  const canShowSecret = g >= 95 || gameState.flags?.secret100Unlocked || secretUnlocked;
  if (canShowSecret) {
    stamps.push(g >= 100 ? '👑 100% LEYENDA' : '👑 LEYENDA 95%+');
  }
  const secretBtn = document.getElementById('ending-secret100-btn');
  if (secretBtn) {
    secretBtn.style.display = canShowSecret ? 'flex' : 'none';
  }
  if (kissOutcome === 'kiss') stamps.push('💋 Beso en la terraza');
  if (cleanRoom) stamps.push('🏠 Cuarto sin moscas');
  if (familyProud) stamps.push('🏡 Orgullo de Casa');
  if (duelPerfect) stamps.push('🏆 Invicto vs Santi (3-0)');
  else if (duelPlayed && duel.wins >= 2) stamps.push(`⚔️ Duelo ganado (${duel.wins}-${duel.losses})`);
  else if (duelLost) stamps.push(`🔥 Revancha pendiente (${duel.wins}-${duel.losses})`);
  if (santiTruce) stamps.push('🤝 Tregua con Santi');
  else if (gameState.flags.day30DramaSuccess) stamps.push('🥊 Paraste a Santi');
  if (gameState.flags.santiPreMeetOutcome || gameState.flags.santiPreSecondOutcome) stamps.push('👀 Cruce previo con Santi');
  if (hasBarberFriendPerk(gameState)) stamps.push('✂️ VIP de Don Tito');
  if (hasCoachFriendPerk(gameState)) stamps.push('🏋️ Socio de Nico');
  if (hasLucasFriendPerk(gameState)) stamps.push('🏃 Compañero de Lucas');
  if (hasGonzaFriendPerk(gameState)) stamps.push('☕ Café con Gonza');
  if (hasGymVipPass(gameState)) stamps.push('🎫 Pase Pro del Gym');
  if (gameState.flags.postedPhoto) stamps.push('📸 Activo en Insta2016');
  else if ((gameState.socialPosts || []).length >= 1) stamps.push('✍️ Frases en Insta2016');
  if (!gameState.flags.postedPhoto && !gameState.flags.camiRecognizedEarly) stamps.push('🕶️ Misterioso');
  if (gameState.relationships.cami.suspicion >= 2 && !gameState.flags.camiRecognizedEarly) stamps.push('🕵️ Ninja del Gym');
  if (gameState.money >= 250) stamps.push('💼 Ahorrista');
  if (stained) stamps.push('👕 Remera legendaria');
  if (!stamps.length) stamps.push('🌱 Sobreviviente del Mes');

  document.getElementById('ending-badge').textContent = badge;
  document.getElementById('ending-title').textContent = title;
  document.getElementById('ending-cami-badge').textContent = camiStatusMap[kissOutcome] || '🎓 Noche de Promo 2016';
  document.getElementById('ending-story').textContent = story;
  document.getElementById('end-glow').textContent = `${g}%`;
  document.getElementById('end-mus').textContent = p.muscleMass;
  document.getElementById('end-cami').textContent = camiAff;
  const endDuelEl = document.getElementById('end-duel');
  if (endDuelEl) endDuelEl.textContent = duelPlayed ? `${duel.wins}-${duel.losses}` : '—';
  const cgFrame = document.getElementById('ending-cg-frame');
  const cgLive = document.getElementById('ending-cg-live');
  const cgCap = document.getElementById('ending-cg-caption');
  if (cgFrame && cgLive && cgCap) {
    const endStage = typeof getFedeVisualStage === 'function' ? getFedeVisualStage(gameState.appearance, gameState.physique) : 'inicio';
    const canShowGlowUpKiss = typeof FinaleRules !== 'undefined' && typeof FinaleRules.isGlowUpBodyStage === 'function'
      ? FinaleRules.isGlowUpBodyStage(endStage)
      : (endStage === 'intermedio' || endStage === 'glow_up');
    if (canShowGlowUpKiss && kissOutcome === 'kiss' && typeof renderDay30TerraceKissScene === 'function') {
      cgLive.innerHTML = renderDay30TerraceKissScene(gameState.appearance, gameState.physique, '', { variant: 'kiss' });
      cgCap.innerHTML = `<span>💋 Primer beso en la terraza — Promo 2016</span> <button type="button" class="ending-cg-zoom-btn" onclick="toggleEndingKissCloseup(this)">🔍 Primer plano</button>`;
      cgFrame.dataset.variant = 'kiss';
      cgFrame.style.display = 'block';
    } else if (canShowGlowUpKiss && (kissOutcome === 'near_kiss' || kissOutcome === 'tease') && typeof renderDay30TerraceKissScene === 'function') {
      cgLive.innerHTML = renderDay30TerraceKissScene(gameState.appearance, gameState.physique, '', { variant: 'near_kiss' });
      cgCap.textContent = '⚡ A un centímetro en la terraza — Cita pendiente con Cami';
      cgFrame.dataset.variant = 'near_kiss';
      cgFrame.style.display = 'block';
    } else {
      cgFrame.style.display = 'none';
      cgLive.innerHTML = '';
    }
  }
  document.getElementById('ending-before-svg').innerHTML = renderFedeSVG(INITIAL_APPEARANCE, 'idle', INITIAL_PHYSIQUE);
  document.getElementById('ending-fede-svg').innerHTML = renderFedeSVG(gameState.appearance, kissOutcome === 'kiss' ? 'happy' : 'confident', gameState.physique);
  document.getElementById('ending-badges-row').innerHTML = stamps.map(st => `<span class="ending-stamp-pill">${st}</span>`).join('');
  document.getElementById('ending-screen').classList.add('active');
}


function playDay1IntroSequence() {
  playInteractiveWhatsApp({
    title: 'PROMO 2016 🔥🍻',
    sub: 'Gonza, Lucas, Cami y 14 más',
    initialMessages: [
      { sender: 'Gonza', text: '¡GENTE! ¡Confirmado el asado y reencuentro de la Promo 2016! 🍻🔥' },
      { sender: 'Lucas', text: '¿En serio?! ¿Cuándo es?' },
      { sender: 'Gonza', text: 'En 30 DÍAS EXACTOS. ¡Nadie puede faltar!' },
      { sender: 'Lucas', text: '¿Se acuerdan cuando Fede nos armaba las rutinas y no faltaba nunca al gym?' },
      { sender: 'Gonza', text: 'Sí, esa disciplina no se borra, hermano. La memoria muscular sigue ahí 💪' },
      { sender: 'Cami', text: '¡Qué emoción! Yo voy seguro 😍 ¿Alguien sabe si va Fede?', highlight: true }
    ],
    options: [
      {
        label: '😂 Humor: "Si hay asado gratis y no hay que correr maratón, capaz aparezco..."',
        onSelect(appendMsg, showContinue) {
          gameState.flags.day1GroupReply = 'humor';
          gameState.stats.social = clampVal(gameState.stats.social + 3, 0, 100);
          appendMsg({ sender: 'Vos (Fede)', text: 'Si hay asado gratis y no hay que correr una maratón, capaz aparezco...', me: true });
          setTimeout(() => appendMsg({ sender: 'Gonza', text: 'Jajaja este hdp, ¡obvio que vas! Ya te anoté en la lista 🔥' }), 550);
          setTimeout(() => {
            appendMsg({ sender: 'Cami', text: '¡Genial Fede! Nos vemos en 30 días 😄' });
            addNPCMemory('cami', 'Confirmó entre chistes en el grupo que va al reencuentro.', gameState);
            saveGame();
            showContinue();
          }, 1150);
        }
      },
      {
        label: '😎 Serio: "Voy. Nos vemos en 30 días, gente."',
        onSelect(appendMsg, showContinue) {
          gameState.flags.day1GroupReply = 'serious';
          gameState.stats.confianza = clampVal(gameState.stats.confianza + 3, 0, 100);
          appendMsg({ sender: 'Vos (Fede)', text: 'Voy. Nos vemos en 30 días, gente.', me: true });
          setTimeout(() => appendMsg({ sender: 'Gonza', text: '¡ASÍ SE HABLA, HERMANO! Sin vueltas 💪' }), 550);
          setTimeout(() => {
            appendMsg({ sender: 'Cami', text: '¡Qué bueno saber de vos, Fede! Allá te vemos 🙌' });
            addNPCMemory('cami', 'Confirmó serio y directo en el chat grupal.', gameState);
            saveGame();
            showContinue();
          }, 1150);
        }
      },
      {
        label: '🙅 Negarse (NO ir): "Paso chicos, ando tapado y cero ganas de salir..."',
        onSelect(appendMsg, showContinue, renderOptions) {
          gameState.flags.day1GroupReply = 'forced_yes';
          appendMsg({ sender: 'Vos (Fede)', text: 'Paso chicos, ando re tapado y la verdad cero ganas de salir...', me: true });
          setTimeout(() => appendMsg({ sender: 'Gonza', text: 'NI EN PEDO. Tenés 30 días para acomodarte, no acepto un no 😤' }), 550);
          setTimeout(() => appendMsg({ sender: 'Lucas', text: 'Dale Fede, no seas cueva, hace años no nos juntamos todos.' }), 1100);
          setTimeout(() => {
            appendMsg({ sender: 'Cami', text: 'Dale Fede porfa 🥺 no es lo mismo si faltás vos.', highlight: true });
            renderOptions([
              {
                label: '🙃 Rendirse: "Bueno, está bien... ¡VOY! Me obligaron jajaja"',
                onSelect(appendMsg2, showContinue2) {
                  appendMsg2({ sender: 'Vos (Fede)', text: 'Bueno, está bien... ¡VOY! Qué pesados que son jajaja', me: true });
                  addNPCMemory('gonza', 'Quiso bajarse del asado pero lo obligaron entre todos a ir.', gameState);
                  addNPCMemory('cami', 'Lo convencieron entre todos de ir al reencuentro.', gameState);
                  saveGame();
                  setTimeout(() => {
                    appendMsg2({ sender: 'Gonza', text: '¡ESO!! Anotado en la lista oficial 🔥🍻' });
                    showContinue2();
                  }, 550);
                }
              }
            ]);
          }, 1700);
        }
      },
      {
        label: '👀 Misterioso: "Capaz caigo de sorpresa... o mando a mi doble."',
        onSelect(appendMsg, showContinue) {
          gameState.flags.day1GroupReply = 'mystery';
          gameState.relationships.cami.suspicion += 1;
          appendMsg({ sender: 'Vos (Fede)', text: 'Capaz caigo de sorpresa... o mando a mi doble 👀', me: true });
          setTimeout(() => appendMsg({ sender: 'Lucas', text: 'Jajaja misterioso como siempre. ¡Te esperamos igual!' }), 550);
          setTimeout(() => {
            appendMsg({ sender: 'Cami', text: '¡Más te vale ir vos en persona, Fede! 😄' });
            addNPCMemory('cami', 'Dejó una respuesta misteriosa sobre ir al asado.', gameState);
            saveGame();
            showContinue();
          }, 1150);
        }
      }
    ]
  }, () => {
    const black = document.getElementById('blackout-cinematic');
    document.getElementById('blackout-text').textContent = 'NO PUEDE SER.';
    document.getElementById('blackout-sub').textContent = '30 días para el reencuentro. Y Cami preguntó por vos.';
    black.classList.add('active');
    AudioFX.impact();

    setTimeout(() => {
      black.classList.remove('active');
      const stage = document.getElementById('stage-area');
      stage.classList.add('cam-zoom-face');
      setTimeout(() => {
        stage.classList.remove('cam-zoom-face');
        gameState.seenCinematics.day1 = true;
        saveGame();
        renderGame();
      }, 950);
    }, 1500);
  });
}
