/* ============================================================================
   FEDE: OPERACIÓN GLOW UP — REGLAS PURAS DEL FINAL (CINEMÁTICA 17 VIÑETAS)
   • Módulo sin dependencias del DOM para reutilizar en navegador y tests unitarios
   • Regla clave: Fede NO puede besar a Cami con físico heavy (inicio / relleno),
     ni en campaña ni en vista previa / Admin.
   ============================================================================ */

(function (root) {
  const FINALE_PLATES = {
    mirrorHeavy: '/src/assets/images/plate_01_espejo_heavy_1798234097067.jpg',
    patioCami: '/src/assets/images/plate_10_patio_cami_1798234097662.jpg',
    terrazaCamiPov: '/src/assets/images/plate_11_terraza_cami_pov_1798234156268.jpg',
    silencioCamiPov: '/src/assets/images/plate_12_silencio_cami_pov_1798234158259.jpg',
    noKissTerrace: '/src/assets/images/plate_14_no_beso_terraza_1798234158015.jpg',
    selfieBaseClean: '/src/assets/images/plate_17_selfie_4friends_canon_1798237074317.jpg',
    selfieHeavy: '/src/assets/images/plate_17_selfie_heavy_canon_1798237074019.jpg',
    selfieGlowUp: '/src/assets/images/plate_17_selfie_clean_fade_canon_1798237072371.jpg',
    selfieGalaLong: '/src/assets/images/plate_17_selfie_gala_long_canon_1798237071276.jpg'
  };

  const FINALE_DUEL_PLATES = {
    r1Vasos: '/src/assets/images/duel_r1_vasos_1798235153944.jpg',
    r2Pulso: '/src/assets/images/duel_r2_pulso_1798235156646.jpg',
    r3Desempate: '/src/assets/images/duel_r3_brindis_1798306168319.jpg',
    p9Summary: '/src/assets/images/duel_p9_patio_clean_1798235170842.jpg'
  };

  const FINALE_AI_PROMPT_VERSION = 'v1';

  function isGlowUpBodyStage(stage) {
    return stage === 'intermedio' || stage === 'glow_up';
  }

  function resolveFinaleMirrorMode(stage) {
    return isGlowUpBodyStage(stage) ? 'layered' : 'heavy_plate';
  }

  function resolveFinaleSelfiePanelId(stage) {
    return isGlowUpBodyStage(stage) ? '17_selfie' : '17_selfie_heavy';
  }

  function resolveFinaleSelfiePlate(stage, appearance = null) {
    if (!isGlowUpBodyStage(stage)) {
      return FINALE_PLATES.selfieHeavy;
    }
    if (appearance && typeof appearance === 'object') {
      const outfit = normalizeOutfitForAI(appearance.outfit || appearance.clothingState);
      const hair = normalizeHairForAI(appearance.hair || appearance.hairState);
      const beard = normalizeBeardForAI(appearance.beard || appearance.beardState);
      const glasses = Boolean(appearance.glasses || appearance.hasGlasses);

      if ((outfit === 'reunion_outfit' || outfit === 'smart_jacket') && (hair === 'long' || glasses || beard !== 'clean')) {
        return FINALE_PLATES.selfieGalaLong;
      }
      if ((outfit === 'clean_tee' || outfit === 'casual_shirt') && hair !== 'long' && !glasses && beard === 'clean') {
        return FINALE_PLATES.selfieGlowUp;
      }
      return FINALE_PLATES.selfieBaseClean;
    }
    return FINALE_PLATES.selfieGlowUp;
  }

  function resolveFinaleRomanceOutcome(params = {}) {
    const mode = params.mode === 'campaign' ? 'campaign' : 'preview';
    const stage = String(params.stage || 'inicio');
    const cleanClothes = params.cleanClothes !== false;
    const hairGroomed = params.hairGroomed !== false;
    const hasGlowUpBody = isGlowUpBodyStage(stage);

    // Regla central del juego: con físico heavy (inicio / relleno) nunca sale el beso,
    // ni siquiera al entrar por Admin / vista previa.
    if (!hasGlowUpBody) {
      return {
        variant: 'blocked_body',
        kissOutcome: 'hug',
        eligibleForKiss: false,
        panel13Mode: 'pov_warm',
        panel14Mode: 'no_kiss_plate',
        reason: 'body'
      };
    }

    if (mode === 'preview') {
      if (!cleanClothes || !hairGroomed) {
        return {
          variant: 'blocked_presentation',
          kissOutcome: 'near_kiss',
          eligibleForKiss: false,
          panel13Mode: 'pov_warm',
          panel14Mode: 'no_kiss_plate',
          reason: 'presentation'
        };
      }
      return {
        variant: 'kiss',
        kissOutcome: 'kiss',
        eligibleForKiss: true,
        panel13Mode: 'layered_near_kiss',
        panel14Mode: 'kiss_layers',
        reason: 'preview_eligible'
      };
    }

    // Modo campaña: evalúa el vínculo real con Cami
    const rom = typeof params.evaluateRomance === 'function'
      ? params.evaluateRomance()
      : (params.romance || null);

    if (rom && rom.eligibleForKiss) {
      return {
        variant: 'kiss',
        kissOutcome: 'kiss',
        eligibleForKiss: true,
        panel13Mode: 'layered_near_kiss',
        panel14Mode: 'kiss_layers',
        reason: 'campaign_kiss'
      };
    }

    if (rom && !rom.hasPresentation) {
      return {
        variant: 'blocked_presentation',
        kissOutcome: 'near_kiss',
        eligibleForKiss: false,
        panel13Mode: 'pov_warm',
        panel14Mode: 'no_kiss_plate',
        reason: 'presentation'
      };
    }

    const tier = rom ? rom.tier : 'distant';
    if (tier === 'warm') {
      return {
        variant: 'near_kiss',
        kissOutcome: 'near_kiss',
        eligibleForKiss: false,
        panel13Mode: 'pov_warm',
        panel14Mode: 'no_kiss_plate',
        reason: 'warm_bond'
      };
    }
    if (tier === 'friendly') {
      return {
        variant: 'hug',
        kissOutcome: 'hug',
        eligibleForKiss: false,
        panel13Mode: 'pov_warm',
        panel14Mode: 'no_kiss_plate',
        reason: 'friendly_bond'
      };
    }
    return {
      variant: 'rejected',
      kissOutcome: 'rejected',
      eligibleForKiss: false,
      panel13Mode: 'pov_warm',
      panel14Mode: 'no_kiss_plate',
      reason: 'low_bond'
    };
  }

  function resolveDynamicPanelMeta(params = {}) {
    const idx = Number(params.idx ?? 0);
    const baseScene = params.baseScene || {};
    const summary = params.summary || { played: false, playedCount: 0, wins: 0, losses: 0, perfectWin: false };
    const rounds = Array.isArray(params.rounds) ? params.rounds : [null, null, null];
    const romance = params.romanceOutcome || { variant: 'kiss', eligibleForKiss: true };

    let label = baseScene.label || '';
    let speaker = baseScene.speaker || '';
    let cls = baseScene.cls || '';
    let text = baseScene.text || '';

    // Rondas del duelo
    if (idx === 5 && rounds[0] !== null) {
      if (rounds[0]) {
        speaker = 'Gonza';
        cls = 'promo';
        text = '«¡ADENTRO! @santi.vip se empapó solo tirando el primer vaso.»';
      } else {
        speaker = 'Santi @santi.vip';
        cls = 'santi';
        text = '«¡JA! Uno a cero. ¿Seguís oxidado o qué?»';
      }
    } else if (idx === 6 && rounds[1] !== null) {
      if (rounds[1]) {
        speaker = 'Santi @santi.vip';
        cls = 'santi';
        text = '«¡No cuenta… la mesa está inclinada!»';
      } else {
        speaker = 'Lucas';
        cls = 'promo';
        text = '«Uff, te la sacó por nada… ¡igual te queda el desempate!»';
      }
    } else if (idx === 7 && rounds[2] !== null) {
      if (rounds[2]) {
        speaker = 'Cami';
        cls = 'cami';
        text = '«Ok, Santi… ya entendimos que tenés auto. Bajá las llaves.»';
      } else {
        speaker = 'Marcos';
        cls = 'promo';
        text = '«Se tiró el brindis sobrador frente a todos… Santi jugó a hacerse el importante.»';
      }
    } else if (idx === 8 && summary.played) {
      if (summary.perfectWin) {
        speaker = 'Santi @santi.vip';
        cls = 'santi';
        text = '«Tres a cero no existe… está re amañado esto. Me voy.»';
      } else if (summary.wins >= 2) {
        speaker = 'Santi @santi.vip';
        cls = 'santi';
        text = `«${summary.wins}-${summary.losses}… pura suerte. Me voy.»`;
      } else {
        speaker = 'Cami';
        cls = 'cami';
        text = '«Dejalo festejar solo, Fede… vos viniste sin caretas y la Promo te banca igual.»';
      }
    } else if (idx === 9 && summary.played) {
      // Panel 10 coherente con el resultado real del duelo
      if (summary.wins >= 2) {
        speaker = 'Fede';
        cls = '';
        text = summary.perfectWin
          ? '«Al final tres a cero y sin transpirar… igual lo mejor de la noche era sentarme con vos.»'
          : `«Lo del ${summary.wins}-${summary.losses} se dio solo… pero prefería sentarme a charlar con vos.»`;
      } else {
        speaker = 'Fede';
        cls = '';
        text = '«El resultado me dio igual… preferí venir a reírme un rato con vos.»';
      }
    } else if (idx === 12 && !romance.eligibleForKiss) {
      label = '13 / 17 • En la terraza';
      speaker = 'Cami';
      cls = 'cami';
      text = romance.variant === 'blocked_body'
        ? '«Me alegra un montón que te hayas animado a venir hoy, Fede.»'
        : '«Es lindo hablar así de tranquilos… sin la presión del resto.»';
    } else if (idx === 13) {
      switch (romance.variant) {
        case 'kiss':
          label = '14 / 17 • El beso';
          speaker = 'Día 30';
          cls = 'cami';
          text = 'Diez años después, era hoy.';
          break;
        case 'near_kiss':
          label = '14 / 17 • Casi beso';
          speaker = 'Cami';
          cls = 'cami';
          text = '«Me quedo con las ganas hoy… el sábado no te me escapás.»';
          break;
        case 'blocked_body':
          label = '14 / 17 • Sin vueltas';
          speaker = 'Cami';
          cls = 'cami';
          text = '«Me parece bien que hayas dado la cara, Fede… pero hoy ni ahí un beso. Igual gracias por ser sincero.»';
          break;
        case 'blocked_presentation':
          label = '14 / 17 • Casi… pero no';
          speaker = 'Cami';
          cls = 'cami';
          text = '«Se nota el esfuerzo, Fede… pero la próxima vení un poquito más prolijo, ¿sí?»';
          break;
        case 'hug':
          label = '14 / 17 • Un abrazo';
          speaker = 'Cami';
          cls = 'cami';
          text = '«Gracias por haber vuelto, Fede. De verdad.»';
          break;
        default:
          label = '14 / 17 • Sin apuro';
          speaker = 'Cami';
          cls = 'cami';
          text = '«Fue lindo verte hoy, Fede. Vamos despacio y nos seguimos escribiendo.»';
          break;
      }
    } else if (idx === 14 && !romance.eligibleForKiss) {
      speaker = 'Gonza, Lucas y Marcos';
      cls = 'promo';
      text = '«¡Ahí va! Fede ya volvió al ruedo… bajen que sale la foto de la Promo.»';
    } else if (idx === 15 && summary.played && summary.wins < 2) {
      speaker = 'Santi @santi.vip';
      cls = 'santi';
      text = `Mandó 12 stickers festejando el ${summary.losses}-${summary.wins} y nadie le contestó.`;
    }

    return { label, speaker, cls, text };
  }

  function resolvePostCreditsWhatsApp(params = {}) {
    const idx = Number(params.idx);
    const summary = params.summary || { played: false, wins: 0, losses: 0 };
    const romance = params.romanceOutcome || { variant: 'kiss', eligibleForKiss: true };

    if (idx === 14) {
      // Ocurre ANTES de la selfie (panel 17): nunca mencionar foto/selfie todavía
      return {
        app: 'wa',
        kind: 'group',
        id: 'promo',
        icon: '📹',
        title: 'Grupo de la Promo 2016',
        body: summary.played && summary.wins >= 2
          ? 'Marcos: «SUBÍ EL VIDEO DEL DUELO, @santi.vip NO PUEDE NI MIRAR 😂»'
          : (romance.eligibleForKiss
            ? 'Gonza: «Lo que acaba de pasar en la terraza es cine puro 🙌🔥»'
            : 'Gonza: «¡Fede volvió a la vida! Bajen ya al patio que sale selfie 🙌🔥»')
      };
    }
    if (idx === 15) {
      return {
        app: 'wa',
        kind: 'group',
        id: 'promo',
        icon: '🔕',
        title: 'Grupo de la Promo 2016',
        body: summary.played && summary.wins >= 2
          ? 'Santi silenció el grupo por 1 año después de lo del patio.'
          : 'Santi mandó «REVANCHA EL MES QUE VIENE» y clavó el visto.'
      };
    }
    if (idx === 16) {
      // Ocurre EN la selfie del patio (no cuando ya llegó a casa)
      return {
        app: 'wa',
        kind: 'private',
        id: 'cami',
        npcId: 'cami',
        senderName: 'Cami',
        icon: romance.eligibleForKiss ? '💛' : '✨',
        title: 'Nuevo mensaje de Cami',
        body: romance.eligibleForKiss
          ? '«¡Pasame esa selfie ya! No me quiero olvidar de esta noche… ¿nos vemos esta semana? 💛»'
          : '«¡Qué buena foto nos sacamos! Me re alegró verte hoy, seguí así ✨»'
      };
    }
    return null;
  }

  function resolvePosterHeader(summary) {
    return summary && summary.played
      ? 'PATIO DE LA PROMO • MARCADOR FINAL'
      : 'PATIO DE LA PROMO • MARCADOR PARCIAL';
  }

  function normalizeOutfitForAI(outfit) {
    const raw = String(outfit || 'casual_shirt').toLowerCase().trim();
    if (raw === 'stained_tee' || raw === 'stained') return 'stained_tee';
    if (raw === 'clean_tee' || raw === 'clean') return 'clean_tee';
    if (raw === 'casual_shirt' || raw === 'casual') return 'casual_shirt';
    if (raw === 'smart_jacket' || raw === 'jacket') return 'smart_jacket';
    if (raw === 'reunion_outfit' || raw === 'gala_suit' || raw === 'gala') return 'reunion_outfit';
    return 'casual_shirt';
  }

  function normalizeHairForAI(hair) {
    const raw = String(hair || 'quiff').toLowerCase().trim();
    const map = {
      hippie_long: 'long',
      messy_greasy: 'long',
      styled: 'quiff',
      quiff: 'quiff',
      fade: 'fade',
      textured_crop: 'textured_crop',
      side_part: 'side_part',
      curtains: 'curtains',
      buzz: 'buzz',
      slick_back: 'slick_back',
      combed: 'combed',
      long: 'long'
    };
    return map[raw] || 'quiff';
  }

  function normalizeBeardForAI(beard) {
    const raw = String(beard || 'clean').toLowerCase().trim();
    const allowed = { clean: 1, scruffy: 1, trimmed: 1, full: 1, goatee: 1, mustache: 1 };
    return allowed[raw] ? raw : 'clean';
  }

  function computeFinaleAppearanceFingerprint(sceneId, appearance = {}) {
    const validStages = { inicio: 1, relleno: 1, intermedio: 1, glow_up: 1 };
    const stage = validStages[appearance.stage] ? appearance.stage : 'inicio';
    const outfit = normalizeOutfitForAI(appearance.outfit);
    const hair = normalizeHairForAI(appearance.hair);
    const beard = normalizeBeardForAI(appearance.beard);
    const glasses = appearance.glasses ? 'g1' : 'g0';
    const watch = appearance.hasWatch ? 'w1' : 'w0';
    const rom = (appearance.eligibleForKiss && isGlowUpBodyStage(stage)) ? 'kiss' : 'nokiss';
    return `${FINALE_AI_PROMPT_VERSION}:${sceneId}:${stage}:${outfit}:${hair}:${beard}:${glasses}:${watch}:${rom}`;
  }

  function shouldAutoGenerateAIPanel(sceneId, appearance = {}) {
    const stage = String(appearance.stage || 'inicio');
    const isFit = isGlowUpBodyStage(stage);
    const hasWatch = Boolean(appearance.hasWatch);

    // Selfie 17 ahora cuenta con carpetas completas de 19 capas pixel-aligned (17_selfie / 17_selfie_heavy),
    // así que nunca regenera toda la escena automáticamente (solo bajo pedido manual del botón IA).
    if (sceneId === 'selfie_17') return false;

    // Espejo 01: generar con IA si es heavy (para respetar ropa/corte/barba/gafas/reloj reales),
    // si tiene reloj, o si está en etapa glow_up donde el físico es más atlético que las capas base
    if (sceneId === 'mirror_01') {
      return !isFit || stage === 'glow_up' || hasWatch;
    }

    // 13 / 14: estrictamente bloqueadas sin físico glow up; si es elegible, generar si es glow_up
    // o lleva reloj (de lo contrario las capas pixel-aligned ya reflejan ropa/pelo/barba/gafas)
    if (sceneId === 'near_kiss_13' || sceneId === 'kiss_14') {
      if (!appearance.eligibleForKiss || !isFit) return false;
      return stage === 'glow_up' || hasWatch;
    }

    return false;
  }

  function resolveDuelRoundPlate(idx) {
    if (idx === 5) return FINALE_DUEL_PLATES.r1Vasos;
    if (idx === 6) return FINALE_DUEL_PLATES.r2Pulso;
    if (idx === 7) return FINALE_DUEL_PLATES.r3Desempate;
    if (idx === 8) return FINALE_DUEL_PLATES.p9Summary;
    return null;
  }

  const FinaleRules = {
    FINALE_PLATES,
    FINALE_DUEL_PLATES,
    isGlowUpBodyStage,
    resolveFinaleMirrorMode,
    resolveFinaleSelfiePanelId,
    resolveFinaleSelfiePlate,
    resolveFinaleRomanceOutcome,
    resolveDynamicPanelMeta,
    resolvePostCreditsWhatsApp,
    resolvePosterHeader,
    normalizeOutfitForAI,
    normalizeHairForAI,
    normalizeBeardForAI,
    computeFinaleAppearanceFingerprint,
    shouldAutoGenerateAIPanel,
    resolveDuelRoundPlate
  };

  root.FinaleRules = FinaleRules;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FinaleRules;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
