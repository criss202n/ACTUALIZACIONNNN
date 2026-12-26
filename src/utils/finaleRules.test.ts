import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const FinaleRules = require('../../public/assets/aistudio/finale_rules.js');

describe('FinaleRules — romance gating & presentation rules', () => {
  it('blocks kiss for heavy Fede (inicio) in preview/Admin mode', () => {
    const res = FinaleRules.resolveFinaleRomanceOutcome({
      mode: 'preview',
      stage: 'inicio',
      cleanClothes: true,
      hairGroomed: true
    });
    assert.equal(res.eligibleForKiss, false);
    assert.equal(res.variant, 'blocked_body');
    assert.equal(res.kissOutcome, 'hug');
    assert.equal(res.panel13Mode, 'pov_warm');
    assert.equal(res.panel14Mode, 'no_kiss_plate');
  });

  it('blocks kiss for relleno Fede in campaign mode even with perfect bond', () => {
    const res = FinaleRules.resolveFinaleRomanceOutcome({
      mode: 'campaign',
      stage: 'relleno',
      cleanClothes: true,
      hairGroomed: true,
      romance: { eligibleForKiss: true, hasPresentation: true, tier: 'spark' }
    });
    assert.equal(res.eligibleForKiss, false);
    assert.equal(res.variant, 'blocked_body');
    assert.equal(res.kissOutcome, 'hug');
  });

  it('blocks kiss in preview mode when fit Fede has dirty clothes or messy hair', () => {
    const dirty = FinaleRules.resolveFinaleRomanceOutcome({
      mode: 'preview',
      stage: 'glow_up',
      cleanClothes: false,
      hairGroomed: true
    });
    assert.equal(dirty.eligibleForKiss, false);
    assert.equal(dirty.variant, 'blocked_presentation');

    const messy = FinaleRules.resolveFinaleRomanceOutcome({
      mode: 'preview',
      stage: 'intermedio',
      cleanClothes: true,
      hairGroomed: false
    });
    assert.equal(messy.eligibleForKiss, false);
    assert.equal(messy.variant, 'blocked_presentation');
  });

  it('allows kiss in preview mode for fit & groomed Fede', () => {
    const res = FinaleRules.resolveFinaleRomanceOutcome({
      mode: 'preview',
      stage: 'glow_up',
      cleanClothes: true,
      hairGroomed: true
    });
    assert.equal(res.eligibleForKiss, true);
    assert.equal(res.variant, 'kiss');
    assert.equal(res.kissOutcome, 'kiss');
    assert.equal(res.panel13Mode, 'layered_near_kiss');
    assert.equal(res.panel14Mode, 'kiss_layers');
  });

  it('respects campaign bond tiers for fit Fede', () => {
    const kiss = FinaleRules.resolveFinaleRomanceOutcome({
      mode: 'campaign',
      stage: 'glow_up',
      romance: { eligibleForKiss: true, hasPresentation: true, tier: 'spark' }
    });
    assert.equal(kiss.variant, 'kiss');
    assert.equal(kiss.kissOutcome, 'kiss');

    const warm = FinaleRules.resolveFinaleRomanceOutcome({
      mode: 'campaign',
      stage: 'intermedio',
      romance: { eligibleForKiss: false, hasPresentation: true, tier: 'warm' }
    });
    assert.equal(warm.variant, 'near_kiss');
    assert.equal(warm.eligibleForKiss, false);

    const friendly = FinaleRules.resolveFinaleRomanceOutcome({
      mode: 'campaign',
      stage: 'intermedio',
      romance: { eligibleForKiss: false, hasPresentation: true, tier: 'friendly' }
    });
    assert.equal(friendly.variant, 'hug');
    assert.equal(friendly.eligibleForKiss, false);

    const low = FinaleRules.resolveFinaleRomanceOutcome({
      mode: 'campaign',
      stage: 'intermedio',
      romance: { eligibleForKiss: false, hasPresentation: true, tier: 'distant' }
    });
    assert.equal(low.variant, 'rejected');
    assert.equal(low.eligibleForKiss, false);
  });
});

describe('FinaleRules — visual plate selectors', () => {
  it('selects heavy mirror plate for inicio/relleno and layered for intermedio/glow_up', () => {
    assert.equal(FinaleRules.resolveFinaleMirrorMode('inicio'), 'heavy_plate');
    assert.equal(FinaleRules.resolveFinaleMirrorMode('relleno'), 'heavy_plate');
    assert.equal(FinaleRules.resolveFinaleMirrorMode('intermedio'), 'layered');
    assert.equal(FinaleRules.resolveFinaleMirrorMode('glow_up'), 'layered');
  });

  it('selects matching native selfie plate for heavy, gala+long+glasses, clean_tee+fade, and clean 4-friends fallback', () => {
    assert.match(FinaleRules.resolveFinaleSelfiePlate('inicio'), /plate_17_selfie_heavy_canon/);
    assert.match(FinaleRules.resolveFinaleSelfiePlate('relleno'), /plate_17_selfie_heavy_canon/);
    assert.match(FinaleRules.resolveFinaleSelfiePlate('intermedio'), /plate_17_selfie_clean_fade_canon/);
    assert.match(FinaleRules.resolveFinaleSelfiePlate('glow_up', { outfit: 'reunion_outfit', hair: 'long', beard: 'scruffy', glasses: true }), /plate_17_selfie_gala_long_canon/);
    assert.match(FinaleRules.resolveFinaleSelfiePlate('glow_up', { outfit: 'clean_tee', hair: 'fade', beard: 'clean', glasses: false }), /plate_17_selfie_clean_fade_canon/);
    assert.match(FinaleRules.resolveFinaleSelfiePlate('glow_up', { outfit: 'stained_tee', hair: 'buzz', beard: 'full', glasses: true }), /plate_17_selfie_4friends_canon/);
  });
});

describe('FinaleRules — dynamic copy, duel header & WhatsApp timeline', () => {
  it('updates Panel 10 dialogue to reflect actual duel victory', () => {
    const winMeta = FinaleRules.resolveDynamicPanelMeta({
      idx: 9,
      baseScene: { label: '10 / 17 • Patio', speaker: 'Fede', cls: '', text: 'fallback' },
      summary: { played: true, wins: 3, losses: 0, perfectWin: true },
      rounds: [true, true, true],
      romanceOutcome: { variant: 'kiss', eligibleForKiss: true }
    });
    assert.match(winMeta.text, /tres a cero/i);
    assert.doesNotMatch(winMeta.text, /fiaca/i);
  });

  it('replaces Panel 13 and Panel 14 titles & copy when kiss is blocked by body', () => {
    const blocked = { variant: 'blocked_body', eligibleForKiss: false };
    const p13 = FinaleRules.resolveDynamicPanelMeta({
      idx: 12,
      baseScene: { label: '13 / 17 • A un centímetro', speaker: 'Cami', cls: 'cami', text: '«Fede…»' },
      romanceOutcome: blocked
    });
    assert.equal(p13.label, '13 / 17 • En la terraza');

    const p14 = FinaleRules.resolveDynamicPanelMeta({
      idx: 13,
      baseScene: { label: '14 / 17 • El beso', speaker: 'Día 30', cls: 'cami', text: 'Diez años después, era hoy.' },
      romanceOutcome: blocked
    });
    assert.equal(p14.label, '14 / 17 • Sin vueltas');
    assert.match(p14.text, /ni ahí un beso/i);
  });

  it('returns MARCADOR PARCIAL when duel is incomplete and MARCADOR FINAL when played', () => {
    assert.equal(FinaleRules.resolvePosterHeader({ played: false }), 'PATIO DE LA PROMO • MARCADOR PARCIAL');
    assert.equal(FinaleRules.resolvePosterHeader({ played: true }), 'PATIO DE LA PROMO • MARCADOR FINAL');
  });

  it('keeps post-credits WhatsApp timeline consistent (no selfie mention on P15, no "Llegué a casa" on P17)', () => {
    const p15Lost = FinaleRules.resolvePostCreditsWhatsApp({
      idx: 14,
      summary: { played: true, wins: 1, losses: 2 },
      romanceOutcome: { variant: 'kiss', eligibleForKiss: true }
    });
    assert.doesNotMatch(p15Lost.body, /foto|selfie/i);

    const p17Kiss = FinaleRules.resolvePostCreditsWhatsApp({
      idx: 16,
      summary: { played: true, wins: 3, losses: 0 },
      romanceOutcome: { variant: 'kiss', eligibleForKiss: true }
    });
    assert.doesNotMatch(p17Kiss.body, /llegué a casa/i);
    assert.match(p17Kiss.body, /selfie/i);
  });
});

import {
  buildAppearanceFingerprint,
  buildScenePrompt,
  resolveBaseCanvasPath,
  validateGeneratePanelRequest
} from '../../server/finalePanelPrompts';

describe('AI Finale personalization — fingerprinting, validation & prompt rules', () => {
  it('matches client and server appearance fingerprints identically', () => {
    const app = {
      stage: 'glow_up' as const,
      outfit: 'clean_tee',
      hair: 'fade',
      beard: 'clean',
      glasses: false,
      hasWatch: true,
      eligibleForKiss: true
    };
    assert.equal(
      FinaleRules.computeFinaleAppearanceFingerprint('selfie_17', app),
      buildAppearanceFingerprint('selfie_17', app)
    );
  });

  it('produces distinct fingerprints when body, watch, outfit, hair, beard, or glasses change', () => {
    const base = {
      stage: 'glow_up' as const,
      outfit: 'clean_tee',
      hair: 'fade',
      beard: 'clean',
      glasses: false,
      hasWatch: false,
      eligibleForKiss: true
    };
    const fpBase = buildAppearanceFingerprint('selfie_17', base);
    assert.notEqual(fpBase, buildAppearanceFingerprint('selfie_17', { ...base, stage: 'inicio', eligibleForKiss: false }));
    assert.notEqual(fpBase, buildAppearanceFingerprint('selfie_17', { ...base, hasWatch: true }));
    assert.notEqual(fpBase, buildAppearanceFingerprint('selfie_17', { ...base, glasses: true }));
    assert.notEqual(fpBase, buildAppearanceFingerprint('selfie_17', { ...base, beard: 'full' }));
    assert.notEqual(fpBase, buildAppearanceFingerprint('selfie_17', { ...base, outfit: 'smart_jacket' }));
  });

  it('blocks kiss_14 and near_kiss_13 on the server when body is heavy even if client sends eligibleForKiss=true', () => {
    const res14 = validateGeneratePanelRequest({
      sceneId: 'kiss_14',
      appearance: { stage: 'inicio', outfit: 'clean_tee', hair: 'fade', beard: 'clean', glasses: false, hasWatch: false, eligibleForKiss: true }
    });
    assert.equal(res14.ok, false);
    if (!res14.ok) assert.equal(res14.status, 400);

    const res13 = validateGeneratePanelRequest({
      sceneId: 'near_kiss_13',
      appearance: { stage: 'relleno', outfit: 'clean_tee', hair: 'fade', beard: 'clean', glasses: false, hasWatch: false, eligibleForKiss: true }
    });
    assert.equal(res13.ok, false);
    if (!res13.ok) assert.equal(res13.status, 400);
  });

  it('uses clean 4-friends selfie base canvas and enforces exact appearance rules in prompts', () => {
    assert.match(resolveBaseCanvasPath('selfie_17', 'glow_up'), /plate_17_selfie_4friends_canon_1798237074317\.jpg/);
    assert.match(resolveBaseCanvasPath('mirror_01', 'inicio'), /plate_01_espejo_heavy/);

    const heavyPrompt = buildScenePrompt({
      sceneId: 'selfie_17',
      appearance: {
        stage: 'inicio',
        outfit: 'stained_tee',
        hair: 'long',
        beard: 'full',
        glasses: true,
        hasWatch: false,
        eligibleForKiss: false
      }
    });
    assert.match(heavyPrompt, /overweight\/heavy/i);
    assert.match(heavyPrompt, /full dark brown beard/i);
    assert.match(heavyPrompt, /WEARS classic rectangular dark-rimmed eyeglasses/i);

    const glowPrompt = buildScenePrompt({
      sceneId: 'selfie_17',
      appearance: {
        stage: 'glow_up',
        outfit: 'clean_tee',
        hair: 'fade',
        beard: 'clean',
        glasses: false,
        hasWatch: true,
        eligibleForKiss: true
      }
    });
    assert.match(glowPrompt, /NO jacket, NO blazer/i);
    assert.match(glowPrompt, /COMPLETELY CLEAN-SHAVEN/i);
    assert.match(glowPrompt, /NO eyeglasses/i);
    assert.match(glowPrompt, /dark wristwatch/i);
  });

  it('maps selfie_17 body stages to 17_selfie and 17_selfie_heavy layered folders', () => {
    assert.equal(FinaleRules.resolveFinaleSelfiePanelId('inicio'), '17_selfie_heavy');
    assert.equal(FinaleRules.resolveFinaleSelfiePanelId('relleno'), '17_selfie_heavy');
    assert.equal(FinaleRules.resolveFinaleSelfiePanelId('intermedio'), '17_selfie');
    assert.equal(FinaleRules.resolveFinaleSelfiePanelId('glow_up'), '17_selfie');
  });

  it('auto-generation policy respects hybrid caching and blocks kiss panels when ineligible', () => {
    assert.equal(FinaleRules.shouldAutoGenerateAIPanel('selfie_17', { stage: 'inicio', eligibleForKiss: false }), false);
    assert.equal(FinaleRules.shouldAutoGenerateAIPanel('selfie_17', { stage: 'glow_up', hasWatch: true, eligibleForKiss: true }), false);
    assert.equal(FinaleRules.shouldAutoGenerateAIPanel('mirror_01', { stage: 'inicio', eligibleForKiss: false }), true);
    assert.equal(FinaleRules.shouldAutoGenerateAIPanel('kiss_14', { stage: 'inicio', eligibleForKiss: false }), false);
    assert.equal(FinaleRules.shouldAutoGenerateAIPanel('near_kiss_13', { stage: 'glow_up', eligibleForKiss: false }), false);
    assert.equal(FinaleRules.shouldAutoGenerateAIPanel('kiss_14', { stage: 'glow_up', eligibleForKiss: true }), true);
    assert.equal(FinaleRules.shouldAutoGenerateAIPanel('mirror_01', { stage: 'intermedio', hasWatch: false, eligibleForKiss: true }), false);
    assert.equal(FinaleRules.shouldAutoGenerateAIPanel('mirror_01', { stage: 'intermedio', hasWatch: true, eligibleForKiss: true }), true);
  });

  it('maps all 4 Santi duel panels to dedicated action illustrations', () => {
    assert.match(FinaleRules.resolveDuelRoundPlate(5), /duel_r1_vasos/);
    assert.match(FinaleRules.resolveDuelRoundPlate(6), /duel_r2_pulso/);
    assert.match(FinaleRules.resolveDuelRoundPlate(7), /duel_r3_brindis/);
    assert.match(FinaleRules.resolveDuelRoundPlate(8), /duel_p9_patio_clean/);
  });
});

