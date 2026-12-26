/* ============================================================================
   FEDE: OPERACIÓN GLOW UP — COLECCIÓN DE FINALES, REPLAY Y TARJETA PNG
   Persiste en localStorage separado del guardado de campaña para no perder
   progreso al presionar "Jugar otra vez".
   ============================================================================ */

const FINALE_META_KEY = 'fede_glowup_meta_v1';

const FINALE_ENDINGS_CATALOG = [
  {
    id: 'legend_romance',
    icon: '👑',
    badge: 'Final Dorado',
    title: 'El Regreso del Rey',
    hint: 'Beso con Cami en la terraza, 74%+ Glow Up y Confianza ≥ 45.'
  },
  {
    id: 'duel_perfect_sweeper',
    icon: '🏆',
    badge: 'Invicto 3-0',
    title: 'Barrida al VIP',
    hint: 'Ganale las 3 rondas seguidas a Santi en el duelo del patio (3-0).'
  },
  {
    id: 'romance_kiss',
    icon: '💋',
    badge: 'Final Romance',
    title: 'Diez Años Después',
    hint: 'Cerrá la noche con el beso en la terraza junto a Cami.'
  },
  {
    id: 'titan_gym',
    icon: '💪',
    badge: 'Final Titán',
    title: 'Memoria Muscular Activada',
    hint: 'Llegá con Músculo ≥ 44, Fuerza ≥ 46 y vínculo fuerte con Nico o Lucas.'
  },
  {
    id: 'strategist',
    icon: '🧠',
    badge: 'Final Estratega',
    title: 'De la Cueva al Mundo Real',
    hint: 'Intelecto ≥ 32, Constancia ≥ 36 y al menos $220 ahorrados.'
  },
  {
    id: 'ghost_mystery',
    icon: '🕵️',
    badge: 'Final Misterioso',
    title: 'El Fantasma de la Promo',
    hint: '52%+ Glow Up sin subir fotos ni dejarte ver antes del Día 30.'
  },
  {
    id: 'style_king',
    icon: '💈',
    badge: 'Final Estilo',
    title: 'Puro Estilo y Presencia',
    hint: '60%+ Glow Up y Estilo ≥ 45 (o amistad con Don Tito).'
  },
  {
    id: 'santi_rematch_spark',
    icon: '🔥',
    badge: 'Revancha',
    title: 'Pendiente con Santi',
    hint: 'Terminá el duelo contra Santi con 0 o 1 ronda ganada.'
  },
  {
    id: 'comedy_chaos',
    icon: '🍕',
    badge: 'Final Cómico',
    title: 'Caí con la Remera Manchada',
    hint: 'Llegá al reencuentro con la remera manchada del Día 1 o muy bajo Glow Up.'
  },
  {
    id: 'honest_start',
    icon: '🌱',
    badge: 'Final Humano',
    title: 'El Primer Paso Real',
    hint: 'Completá los 30 días y salí de la cueva a dar la cara.'
  }
];

function createDefaultFinaleMeta() {
  return {
    unlocked: {}, // { endingId: { count, bestGlowUp, unlockedAt } }
    bestDuelWins: 0,
    duelSweeps: 0,
    runsCompleted: 0,
    lastEndingId: null
  };
}

function loadFinaleMeta() {
  try {
    const raw = localStorage.getItem(FINALE_META_KEY);
    if (!raw) return createDefaultFinaleMeta();
    const parsed = JSON.parse(raw);
    return {
      ...createDefaultFinaleMeta(),
      ...(parsed || {}),
      unlocked: parsed && typeof parsed.unlocked === 'object' ? parsed.unlocked : {}
    };
  } catch (_) {
    return createDefaultFinaleMeta();
  }
}

function saveFinaleMeta(meta) {
  try {
    localStorage.setItem(FINALE_META_KEY, JSON.stringify(meta));
  } catch (_) {}
}

function getUnlockedEndingsCount() {
  const meta = loadFinaleMeta();
  return FINALE_ENDINGS_CATALOG.filter(e => !!meta.unlocked[e.id]).length;
}

function recordUnlockedEnding(endingId, snapshot = {}) {
  if (!endingId) return;
  const meta = loadFinaleMeta();
  const prev = meta.unlocked[endingId] || { count: 0, bestGlowUp: 0, unlockedAt: new Date().toISOString() };
  meta.unlocked[endingId] = {
    count: (prev.count || 0) + 1,
    bestGlowUp: Math.max(prev.bestGlowUp || 0, Number(snapshot.glowUp) || 0),
    unlockedAt: prev.unlockedAt || new Date().toISOString()
  };
  if (snapshot.perfectDuel) {
    const p = meta.unlocked.duel_perfect_sweeper || { count: 0, bestGlowUp: 0, unlockedAt: new Date().toISOString() };
    meta.unlocked.duel_perfect_sweeper = {
      count: (p.count || 0) + 1,
      bestGlowUp: Math.max(p.bestGlowUp || 0, Number(snapshot.glowUp) || 0),
      unlockedAt: p.unlockedAt
    };
  }
  if (snapshot.duelLost) {
    const r = meta.unlocked.santi_rematch_spark || { count: 0, bestGlowUp: 0, unlockedAt: new Date().toISOString() };
    meta.unlocked.santi_rematch_spark = {
      count: (r.count || 0) + 1,
      bestGlowUp: Math.max(r.bestGlowUp || 0, Number(snapshot.glowUp) || 0),
      unlockedAt: r.unlockedAt
    };
  }
  meta.runsCompleted = (meta.runsCompleted || 0) + 1;
  meta.lastEndingId = endingId;
  saveFinaleMeta(meta);
  updateTitleEndingsBadge();
}

function recordDuelResult(duel) {
  if (!duel || !duel.played) return;
  const meta = loadFinaleMeta();
  if ((duel.wins || 0) > (meta.bestDuelWins || 0)) meta.bestDuelWins = duel.wins;
  if (duel.perfectWin) {
    meta.duelSweeps = (meta.duelSweeps || 0) + 1;
    if (!meta.unlocked.duel_perfect_sweeper) {
      meta.unlocked.duel_perfect_sweeper = {
        count: 1,
        bestGlowUp: Number((typeof gameState !== 'undefined' ? gameState?.glowUp : 0) || 0),
        unlockedAt: new Date().toISOString()
      };
    }
  } else if (duel.wins < 2 && !meta.unlocked.santi_rematch_spark) {
    meta.unlocked.santi_rematch_spark = {
      count: 1,
      bestGlowUp: Number((typeof gameState !== 'undefined' ? gameState?.glowUp : 0) || 0),
      unlockedAt: new Date().toISOString()
    };
  }
  saveFinaleMeta(meta);
  updateTitleEndingsBadge();
}

function updateTitleEndingsBadge() {
  const btn = document.getElementById('btn-open-endings-gallery');
  if (!btn) return;
  const unlocked = getUnlockedEndingsCount();
  btn.textContent = `🏆 FINALES DESBLOQUEADOS (${unlocked}/${FINALE_ENDINGS_CATALOG.length})`;
}

function openEndingsGalleryModal() {
  const modal = document.getElementById('endings-gallery-modal');
  if (!modal) return;
  if (typeof AudioFX !== 'undefined' && AudioFX.click) AudioFX.click();
  renderEndingsGalleryModal();
  modal.classList.add('active');
}

function renderEndingsGalleryModal() {
  const box = document.getElementById('endings-gallery-body');
  if (!box) return;
  const meta = loadFinaleMeta();
  const unlockedCount = getUnlockedEndingsCount();
  const tiles = FINALE_ENDINGS_CATALOG.map(item => {
    const info = meta.unlocked[item.id];
    const isOpen = !!info;
    return `
      <div class="ending-tile ${isOpen ? 'is-unlocked' : 'is-locked'}">
        <div class="ending-tile-head">
          <span>${isOpen ? item.icon : '🔒'}</span>
          <span class="ending-tile-status">${isOpen ? `OK ×${info.count}` : 'Bloqueado'}</span>
        </div>
        <div class="ending-tile-title">${isOpen ? item.title : 'Final oculto'}</div>
        <div class="ending-tile-hint">${isOpen ? `${item.badge} · Mejor ${info.bestGlowUp}%` : item.hint}</div>
      </div>
    `;
  }).join('');

  box.innerHTML = `
    <div class="endings-summary-bar">
      <span>Desbloqueados: ${unlockedCount}/${FINALE_ENDINGS_CATALOG.length}</span>
      <span>Mejor duelo: ${meta.bestDuelWins || 0}/3</span>
    </div>
    <div class="endings-gallery-grid">${tiles}</div>
  `;
}

function replayDay30FromEnding() {
  const endEl = document.getElementById('ending-screen');
  if (endEl) endEl.classList.remove('active');
  if (typeof openComicFinaleViewer === 'function') {
    openComicFinaleViewer(0, { mode: (typeof gameState !== 'undefined' && gameState?.day >= 30) ? 'campaign' : 'preview' });
  }
}

function replaySantiDuelOnly() {
  const endEl = document.getElementById('ending-screen');
  if (endEl) endEl.classList.remove('active');
  if (typeof gameState !== 'undefined' && gameState?.flags) {
    gameState.flags.santiDuel = null;
  }
  if (typeof openComicFinaleViewer === 'function') {
    openComicFinaleViewer(5, {
      mode: (typeof gameState !== 'undefined' && gameState?.day >= 30) ? 'campaign' : 'preview',
      resetDuel: true
    });
  }
}

function loadCanvasImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

async function downloadBeforeAfterCard() {
  if (typeof showInlineToast === 'function') showInlineToast('🎨 Generando tu tarjeta Antes y Después…');
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');

    // Fondo cómic nocturno
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(1, '#111827');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Marco exterior amarillo
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 10;
    drawRoundedRect(ctx, 28, 28, canvas.width - 56, canvas.height - 56, 36);
    ctx.stroke();

    // Encabezado
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PROMO 2016 • RESUMEN DEL DÍA 30', 540, 96);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 54px system-ui, -apple-system, sans-serif';
    ctx.fillText('FEDE: OPERACIÓN GLOW UP', 540, 160);

    const endingTitle = document.getElementById('ending-title')?.textContent || 'EL VERDADERO GLOW UP';
    const endingBadge = document.getElementById('ending-badge')?.textContent || 'FINAL DESBLOQUEADO';
    ctx.fillStyle = '#fda4af';
    ctx.font = '800 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(endingBadge, 540, 210);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 32px system-ui, -apple-system, sans-serif';
    ctx.fillText(endingTitle, 540, 256);

    // Paneles visuales Antes / Después usando el personaje real del jugador
    const app = (typeof gameState !== 'undefined' && gameState?.appearance)
      ? gameState.appearance
      : (typeof INITIAL_APPEARANCE !== 'undefined' ? INITIAL_APPEARANCE : {});
    const phys = (typeof gameState !== 'undefined' && gameState?.physique)
      ? gameState.physique
      : (typeof INITIAL_PHYSIQUE !== 'undefined' ? INITIAL_PHYSIQUE : {});
    const stageInfo = (typeof getFedeBodyBuildMeta === 'function') ? getFedeBodyBuildMeta(app, phys) : { stage: 'inicio' };
    const stageMeta = (typeof FEDE_STAGE_META !== 'undefined' && FEDE_STAGE_META[stageInfo.stage])
      ? FEDE_STAGE_META[stageInfo.stage]
      : { prefix: 'inicio', W: 360, H: 700, nativeHair: 'long' };
    const clothKey = (typeof resolveFedeClothingKey === 'function') ? resolveFedeClothingKey(app) : 'casual_shirt';
    const shoeKey = (typeof resolveFedeShoeKey === 'function') ? resolveFedeShoeKey(app) : 'clean_sneakers';
    const hairKey = (typeof resolveFedeHairKey === 'function') ? resolveFedeHairKey(app, stageInfo.stage) : stageMeta.nativeHair;
    const faceSvgMarkup = (typeof renderFedeFaceOverlaySVG === 'function') ? renderFedeFaceOverlaySVG(stageInfo.stage, app) : '';
    const galaSvgMarkup = (typeof renderFedeOutfitAccentSVG === 'function') ? renderFedeOutfitAccentSVG(stageInfo.stage, app) : '';
    const faceSvgUrl = faceSvgMarkup ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(faceSvgMarkup)}` : '';
    const galaSvgUrl = galaSvgMarkup ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(galaSvgMarkup)}` : '';

    const resolvedSelfieApp = (typeof resolveTerraceKissLayers === 'function')
      ? resolveTerraceKissLayers(app, phys, { variant: 'kiss' })
      : {
          outfit: app?.clothingState || app?.outfit,
          hair: app?.hairState || app?.hair,
          beard: app?.beardState || app?.beard,
          glasses: Boolean(app?.glasses || app?.hasGlasses)
        };
    let selfiePlateUrl = (typeof FinaleRules !== 'undefined' && typeof FinaleRules.resolveFinaleSelfiePlate === 'function')
      ? FinaleRules.resolveFinaleSelfiePlate(stageInfo.stage, resolvedSelfieApp)
      : ((stageMeta.prefix === 'intermedio' || stageMeta.prefix === 'glow_up')
        ? '/src/assets/images/plate_17_selfie_4friends_canon_1798237074317.jpg'
        : '/src/assets/images/plate_17_selfie_heavy_canon_1798237074019.jpg');

    const selfiePanelId = (typeof FinaleRules !== 'undefined' && typeof FinaleRules.resolveFinaleSelfiePanelId === 'function')
      ? FinaleRules.resolveFinaleSelfiePanelId(stageInfo.stage)
      : ((stageMeta.prefix === 'intermedio' || stageMeta.prefix === 'glow_up') ? '17_selfie' : '17_selfie_heavy');

    const selfieLayerUrls = (typeof resolvePanelLayerSources === 'function')
      ? (resolvePanelLayerSources(selfiePanelId)?.layers || [])
      : [];

    const [
      imgBefore,
      imgSelfiePlate,
      ...imgSelfieLayers
    ] = await Promise.all([
      loadCanvasImage('/assets/images/fede_inicio_body_stained_tee.webp'),
      loadCanvasImage(selfiePlateUrl),
      ...selfieLayerUrls.map((u) => loadCanvasImage(u))
    ]);

    const cardY = 300;
    const cardH = 560;
    const cardW = 460;

    // Tarjeta Día 1
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, 64, cardY, cardW, cardH, 24);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 6;
    ctx.stroke();

    if (imgBefore) {
      ctx.save();
      drawRoundedRect(ctx, 76, cardY + 62, cardW - 24, cardH - 80, 16);
      ctx.clip();
      const scale = Math.min((cardW - 24) / imgBefore.width, (cardH - 80) / imgBefore.height);
      const dw = imgBefore.width * scale;
      const dh = imgBefore.height * scale;
      ctx.drawImage(imgBefore, 76 + ((cardW - 24) - dw) / 2, cardY + 62 + ((cardH - 80) - dh) / 2, dw, dh);
      ctx.restore();
    }

    ctx.fillStyle = '#ef4444';
    drawRoundedRect(ctx, 84, cardY + 14, 210, 38, 19);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('DÍA 01 • INICIO', 189, cardY + 40);

    // Tarjeta Día 30 (Selfie Promo ilustrada integrada con capas del jugador)
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, 556, cardY, cardW, cardH, 24);
    ctx.fill();
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.save();
    drawRoundedRect(ctx, 568, cardY + 62, cardW - 24, cardH - 80, 16);
    ctx.clip();
    const boxX = 568;
    const boxY = cardY + 62;
    const boxW = cardW - 24;
    const boxH = cardH - 80;
    const baseLayerImg = imgSelfieLayers[0];
    if (baseLayerImg) {
      const ratio = Math.max(boxW / baseLayerImg.width, boxH / baseLayerImg.height);
      const dw = baseLayerImg.width * ratio;
      const dh = baseLayerImg.height * ratio;
      const dx = boxX + (boxW - dw) / 2;
      const dy = boxY + (boxH - dh) / 2;
      for (const layerImg of imgSelfieLayers) {
        if (layerImg) ctx.drawImage(layerImg, dx, dy, dw, dh);
      }
    } else if (imgSelfiePlate) {
      const ratio = Math.max(boxW / imgSelfiePlate.width, boxH / imgSelfiePlate.height);
      const dw = imgSelfiePlate.width * ratio;
      const dh = imgSelfiePlate.height * ratio;
      ctx.drawImage(imgSelfiePlate, boxX + (boxW - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
    }
    ctx.restore();
    ctx.fillStyle = '#16a34a';
    drawRoundedRect(ctx, 576, cardY + 14, 220, 38, 19);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('DÍA 30 • FINAL', 686, cardY + 40);

    // Stats principales
    const glow = (typeof gameState !== 'undefined' ? gameState?.glowUp : 0) ?? 0;
    const mus = (typeof gameState !== 'undefined' ? gameState?.physique?.muscleMass : 0) ?? 0;
    const cami = (typeof gameState !== 'undefined' ? gameState?.relationships?.cami?.affinity : 0) ?? 0;
    const duel = (typeof gameState !== 'undefined' ? gameState?.flags?.santiDuel : null);
    const duelText = duel && duel.played ? `${duel.wins} - ${duel.losses}` : '—';

    const stats = [
      { label: 'GLOW UP', value: `${glow}%`, color: '#fef08a' },
      { label: 'MÚSCULO', value: String(mus), color: '#86efac' },
      { label: 'CAMI', value: String(cami), color: '#fda4af' },
      { label: 'DUELO SANTI', value: duelText, color: '#fb923c' }
    ];

    stats.forEach((st, i) => {
      const bx = 64 + i * 242;
      const by = 900;
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, bx, by, 224, 148, 20);
      ctx.fill();
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '800 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(st.label, bx + 112, by + 48);
      ctx.fillStyle = st.color;
      ctx.font = '900 46px system-ui, -apple-system, sans-serif';
      ctx.fillText(st.value, bx + 112, by + 112);
    });

    // Sellos destacados
    const stamps = [...document.querySelectorAll('#ending-badges-row .ending-stamp-pill')].slice(0, 6).map(el => el.textContent.trim());
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(stamps.length ? stamps.join('  •  ').slice(0, 76) : 'La cueva oficialmente derrotada', 540, 1130);

    // Pie
    const unlockedCount = getUnlockedEndingsCount();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Finales desbloqueados: ${unlockedCount}/${FINALE_ENDINGS_CATALOG.length}  ·  Promo 2016`, 540, 1272);

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `fede-glow-up-dia30-${glow}pct.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (typeof showInlineToast === 'function') showInlineToast('✅ Tarjeta descargada como PNG');
  } catch (err) {
    console.warn('Error generando tarjeta PNG:', err);
    if (typeof showInlineToast === 'function') showInlineToast('⚠️ No se pudo exportar la tarjeta en este navegador.');
  }
}
