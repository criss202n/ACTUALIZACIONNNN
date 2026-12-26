function resetGameDirect() {
  AudioFX.click();
  localStorage.removeItem(SAVE_KEY);
  for (const k of LEGACY_KEYS) localStorage.removeItem(k);
  gameState = createDefaultState();
  saveGame();
  document.querySelectorAll('.overlay-screen').forEach(el => el.classList.remove('active'));
  if (typeof resetStageRenderCache === 'function') resetStageRenderCache();
  renderGame();
  if (typeof playPrologueCinematic === 'function') {
    playPrologueCinematic(() => playDay1IntroSequence());
  } else {
    playDay1IntroSequence();
  }
  if (typeof flushPendingPhoneNotifications === 'function') {
    setTimeout(() => flushPendingPhoneNotifications(), 1200);
  }
}

function syncTitleScreenState() {
  const continueBtn = document.getElementById('btn-continue-save');
  const hasSavedGame = Boolean(localStorage.getItem(SAVE_KEY));
  if (continueBtn) {
    if (hasSavedGame && typeof gameState !== 'undefined' && gameState && (gameState.day > 1 || gameState.phase !== 'INTRO' || gameState.seenCinematics?.day1)) {
      continueBtn.style.display = 'block';
      continueBtn.textContent = `↻ CONTINUAR (DÍA ${gameState.day}/30 • ${gameState.glowUp}%)`;
    } else {
      continueBtn.style.display = 'none';
    }
  }
  if (typeof updateTitleEndingsBadge === 'function') updateTitleEndingsBadge();
}

function openThanksScreen() {
  if (typeof AudioFX !== 'undefined' && AudioFX.success) AudioFX.success();
  const endingEl = document.getElementById('ending-screen');
  if (endingEl) endingEl.classList.remove('active');
  const thanksEl = document.getElementById('thanks-screen');
  if (!thanksEl) return;
  const previewEl = document.getElementById('thanks-fede-preview');
  if (previewEl && typeof renderFedeSVG === 'function') {
    const app = (typeof gameState !== 'undefined' && gameState?.appearance) ? gameState.appearance : INITIAL_APPEARANCE;
    const phys = (typeof gameState !== 'undefined' && gameState?.physique) ? gameState.physique : INITIAL_PHYSIQUE;
    previewEl.innerHTML = renderFedeSVG(app, 'idle', phys);
  }
  const metaEl = document.getElementById('thanks-endings-label');
  if (metaEl) {
    const unlocked = (typeof getUnlockedEndingsCount === 'function') ? getUnlockedEndingsCount() : 0;
    const total = (typeof FINALE_ENDINGS_CATALOG !== 'undefined' && Array.isArray(FINALE_ENDINGS_CATALOG))
      ? FINALE_ENDINGS_CATALOG.length
      : 10;
    metaEl.textContent = `FINALES DESBLOQUEADOS: ${unlocked}/${total}`;
  }
  thanksEl.classList.add('active');
  thanksEl.scrollTop = 0;
}

function backToEndingFromThanks() {
  if (typeof AudioFX !== 'undefined' && AudioFX.click) AudioFX.click();
  document.getElementById('thanks-screen')?.classList.remove('active');
  document.getElementById('ending-screen')?.classList.add('active');
}

function returnToTitleFromEnding() {
  if (typeof AudioFX !== 'undefined' && AudioFX.click) AudioFX.click();
  if (typeof saveGame === 'function' && typeof gameState !== 'undefined' && gameState) saveGame();
  document.querySelectorAll('.overlay-screen').forEach(el => el.classList.remove('active'));
  const titleEl = document.getElementById('title-screen');
  if (titleEl) {
    syncTitleScreenState();
    titleEl.classList.add('active');
    titleEl.scrollTop = 0;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('title-fede-preview').innerHTML = renderFedeSVG(INITIAL_APPEARANCE, 'idle', INITIAL_PHYSIQUE);

  const debugSlot = document.getElementById('debug-tools-slot');
  if (DEBUG_MODE && debugSlot) {
    debugSlot.innerHTML = `<button class="main-btn btn-secondary" onclick="closeModal('menu-modal'); checkAndTriggerContextualEvent();">⚡ EVENTO CONTEXTUAL AHORA</button>`;
  }

  const hasSave = loadGame();
  if (!hasSave && (typeof gameState === 'undefined' || !gameState) && typeof createDefaultState === 'function') {
    gameState = createDefaultState();
  }
  const continueBtn = document.getElementById('btn-continue-save');
  if (hasSave && (gameState.day > 1 || gameState.phase !== 'INTRO' || gameState.seenCinematics.day1)) {
    continueBtn.style.display = 'block';
    continueBtn.textContent = `↻ CONTINUAR (DÍA ${gameState.day}/30 • ${gameState.glowUp}%)`;
  }

  document.getElementById('btn-start-new').onclick = () => {
    if (Boolean(localStorage.getItem(SAVE_KEY))) {
      openResetConfirmModal();
      return;
    }
    AudioFX.click();
    gameState = createDefaultState();
    saveGame();
    document.getElementById('title-screen').classList.remove('active');
    renderGame();
    if (typeof playPrologueCinematic === 'function') {
      playPrologueCinematic(() => playDay1IntroSequence());
    } else {
      playDay1IntroSequence();
    }
    if (typeof flushPendingPhoneNotifications === 'function') {
      setTimeout(() => flushPendingPhoneNotifications(), 1200);
    }
  };

  continueBtn.onclick = () => {
    AudioFX.click();
    document.getElementById('title-screen').classList.remove('active');
    renderGame();
    if (typeof flushPendingPhoneNotifications === 'function') {
      setTimeout(() => flushPendingPhoneNotifications(), 500);
    }
  };

  const titleLogo = document.getElementById('title-logo-trigger');
  if (titleLogo && typeof registerAdminSecretTap === 'function') {
    titleLogo.addEventListener('click', registerAdminSecretTap);
  }
  const menuTitle = document.getElementById('menu-title-trigger');
  if (menuTitle && typeof registerAdminSecretTap === 'function') {
    menuTitle.addEventListener('click', registerAdminSecretTap);
  }

  document.getElementById('btn-open-phone').onclick = openPhone;
  document.getElementById('btn-open-wardrobe').onclick = openWardrobeModal;
  document.getElementById('btn-open-stats').onclick = openStatsModal;
  document.getElementById('btn-open-menu').onclick = () => {
    AudioFX.click();
    if (typeof updateAudioMuteButton === 'function') updateAudioMuteButton();
    document.getElementById('menu-modal').classList.add('active');
  };
  if (typeof updateAudioMuteButton === 'function') updateAudioMuteButton();
  if (typeof updateTitleEndingsBadge === 'function') updateTitleEndingsBadge();
});

/* ============================================================================
   CICLO DE VIDA MÓVIL Y BOTÓN ATRÁS DE ANDROID (CAPACITOR / CORDOVA)
   ============================================================================ */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (typeof saveGame === 'function' && typeof gameState !== 'undefined') saveGame();
    if (typeof AudioFX !== 'undefined' && AudioFX.suspend) AudioFX.suspend();
  } else {
    if (typeof AudioFX !== 'undefined' && AudioFX.resume) AudioFX.resume();
  }
});

function handleAndroidBackButton() {
  const lightbox = document.getElementById('cg-lightbox');
  if (lightbox) {
    lightbox.remove();
    return true;
  }
  if (document.getElementById('prologue-cinematic')?.classList.contains('active')) {
    if (typeof skipPrologueCinematic === 'function') skipPrologueCinematic();
    return true;
  }
  if (document.getElementById('manual-modal')?.classList.contains('active')) {
    closeModal('manual-modal');
    return true;
  }
  if (document.getElementById('thanks-screen')?.classList.contains('active')) {
    backToEndingFromThanks();
    return true;
  }
  if (document.getElementById('confirm-reset-modal')?.classList.contains('active')) {
    closeModal('confirm-reset-modal');
    return true;
  }
  if (document.getElementById('confirm-sleep-modal')?.classList.contains('active')) {
    closeModal('confirm-sleep-modal');
    return true;
  }
  if (document.getElementById('endings-gallery-modal')?.classList.contains('active')) {
    closeModal('endings-gallery-modal');
    return true;
  }
  if (document.getElementById('comic-finale-viewer')?.classList.contains('active')) {
    if (typeof cfDrawerOpen !== 'undefined' && cfDrawerOpen && typeof toggleComicSceneDrawer === 'function') {
      toggleComicSceneDrawer(false);
    } else if (typeof closeComicFinaleViewer === 'function') {
      closeComicFinaleViewer();
    }
    return true;
  }
  if (document.getElementById('gallery-modal')?.classList.contains('active')) {
    closeModal('gallery-modal');
    return true;
  }
  if (document.getElementById('admin-modal')?.classList.contains('active')) {
    closeModal('admin-modal');
    return true;
  }
  if (document.getElementById('minigame-modal')?.classList.contains('active')) {
    closeMinigame();
    return true;
  }
  if (document.getElementById('phone-modal')?.classList.contains('active')) {
    closePhone();
    return true;
  }
  const closableModals = ['world-modal', 'wardrobe-modal', 'stats-modal', 'menu-modal'];
  for (const id of closableModals) {
    if (document.getElementById(id)?.classList.contains('active')) {
      closeModal(id);
      return true;
    }
  }
  return false;
}

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (document.getElementById('comic-finale-viewer')?.classList.contains('active')) return;
  if (handleAndroidBackButton()) {
    e.preventDefault();
  }
});

// Soporte automático para Cordova
document.addEventListener('backbutton', (e) => {
  if (handleAndroidBackButton()) {
    e.preventDefault();
  }
}, false);

// Soporte automático para Capacitor (@capacitor/app)
window.addEventListener('DOMContentLoaded', () => {
  const capApp = window.Capacitor?.Plugins?.App;
  if (capApp && typeof capApp.addListener === 'function') {
    capApp.addListener('backButton', ({ canGoBack }) => {
      if (handleAndroidBackButton()) return;
      if (!canGoBack && typeof capApp.minimizeApp === 'function') {
        capApp.minimizeApp();
      }
    });
  }
});