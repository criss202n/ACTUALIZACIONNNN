import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Econ = require('../../public/assets/aistudio/economy_minigames_rules.js');

describe('Economy & Gym pricing rules', () => {
  it('sets tighter starting money and cafe/treat constants', () => {
    assert.equal(Econ.ECONOMY_CONFIG.STARTING_MONEY, 85);
    assert.equal(Econ.ECONOMY_CONFIG.GYM_SESSION_FEE, 12);
    assert.equal(Econ.ECONOMY_CONFIG.CAFE_REST_PRICE, 18);
    assert.equal(Econ.ECONOMY_CONFIG.TREAT_FRIENDS_PRICE, 45);
  });

  it('charges $12 at the gym without perks, $6 with Coach Nico perk, and $0 with VIP Pass', () => {
    assert.equal(Econ.getGymSessionEntryFee({ inventory: [], relationships: {}, stats: {} }), 12);
    assert.equal(
      Econ.getGymSessionEntryFee({ inventory: [], relationships: { coach: { affinity: 30 } }, stats: {} }),
      6
    );
    assert.equal(
      Econ.getGymSessionEntryFee({ inventory: ['gym_vip_pass'], relationships: {}, stats: {} }),
      0
    );
  });

  it('syncs gym energy cost cleanly across VIP pass, Coach Nico, WA boost, and fatigue', () => {
    assert.equal(Econ.getGymSessionEnergyCost({ inventory: [], physique: { fatigue: 10 }, relationships: {}, stats: {} }), 15);
    assert.equal(
      Econ.getGymSessionEnergyCost({
        inventory: ['gym_vip_pass'],
        physique: { fatigue: 10 },
        relationships: { coach: { affinity: 30 } },
        stats: {},
        whatsappState: { waBoosts: { gymPower: true } }
      }),
      8
    );
    assert.equal(
      Econ.getGymSessionEnergyCost({ inventory: [], physique: { fatigue: 80 }, relationships: {}, stats: {} }),
      18
    );
  });
});

describe('Work minigame payouts & daily shift limits', () => {
  it('calculates base, Marcos WA bonus, and skill bonus tiers across all 4 jobs', () => {
    const baseState = { roomState: { decorations: [] }, whatsappState: { waBoosts: { freelanceBonus: 20 } } };

    const freelanceGood = Econ.calculateWorkPayout('freelance', 'good', baseState);
    assert.equal(freelanceGood.totalPay, 75); // 55 base + 20 WA
    assert.equal(freelanceGood.energyCost, 18);

    const freelancePerfect = Econ.calculateWorkPayout('freelance', 'perfect', {
      roomState: { decorations: ['ergonomic_chair'] },
      whatsappState: { waBoosts: { freelanceBonus: 20 } }
    });
    assert.equal(freelancePerfect.totalPay, 105); // 55 + 20 + 30
    assert.equal(freelancePerfect.energyCost, 16);
    assert.equal(freelancePerfect.statRewards.constancia, 3);
    assert.equal(freelancePerfect.statRewards.intelecto, 2);

    const deliveryPerfect = Econ.calculateWorkPayout('delivery', 'perfect', baseState);
    assert.equal(deliveryPerfect.totalPay, 90); // 60 + 30
    assert.equal(deliveryPerfect.statRewards.endurance, 4);
    assert.equal(deliveryPerfect.statRewards.bodyFatDelta, -3);

    const baristaPerfect = Econ.calculateWorkPayout('barista', 'perfect', baseState);
    assert.equal(baristaPerfect.totalPay, 120); // 80 + 40
    assert.equal(baristaPerfect.statRewards.social, 4);

    const promoPerfect = Econ.calculateWorkPayout('promo', 'perfect', baseState);
    assert.equal(promoPerfect.totalPay, 155); // 105 + 50
    assert.equal(promoPerfect.statRewards.confianza, 3);
  });

  it('tracks once-per-day limit per job type', () => {
    assert.equal(Econ.hasWorkedJobToday('barista', { dailyActivityUses: { jobs: {} } }), false);
    assert.equal(Econ.hasWorkedJobToday('barista', { dailyActivityUses: { jobs: { barista: 1 } } }), true);
    assert.equal(Econ.hasWorkedJobToday('freelance', { dailyActivityUses: { jobs: { barista: 1 } } }), false);
  });

  it('maps minigame scores & pitch outcomes accurately to reward tiers', () => {
    assert.equal(Econ.evaluateWorkScoreToTier(3, 3), 'perfect');
    assert.equal(Econ.evaluateWorkScoreToTier(2, 3), 'great');
    assert.equal(Econ.evaluateWorkScoreToTier(1, 3), 'good');
    assert.equal(Econ.evaluatePromoPitch(true, true), 'perfect');
    assert.equal(Econ.evaluatePromoPitch(true, false), 'great');
    assert.equal(Econ.evaluatePromoPitch(false, false), 'good');
  });
});

describe('Park Run minigame reward scaling', () => {
  it('scales endurance and body fat drops across bronze, silver, and gold tiers', () => {
    const cleanState = { physique: { fatigue: 10, recovery: 50 }, relationships: {}, stats: {}, whatsappState: { waPlans: {} } };
    const bronze = Econ.calculateParkRunRewards(1, cleanState);
    assert.equal(bronze.tier, 'bronze');
    assert.equal(bronze.enduranceGain, 2);
    assert.equal(bronze.bodyFatDrop, 1);

    const silver = Econ.calculateParkRunRewards(2, cleanState);
    assert.equal(silver.tier, 'silver');
    assert.equal(silver.enduranceGain, 3);
    assert.equal(silver.bodyFatDrop, 2);

    const gold = Econ.calculateParkRunRewards(3, {
      ...cleanState,
      relationships: { lucas: { affinity: 35 } },
      whatsappState: { waPlans: { lucas_park: true } }
    });
    assert.equal(gold.tier, 'gold');
    assert.equal(gold.enduranceGain, 6); // 4 base + 1 Lucas perk + 1 Lucas WA plan
    assert.equal(gold.bodyFatDrop, 3);
    assert.equal(gold.constanciaGain, 3);
  });
});

describe('Flujo en Red (PC server circuit) puzzle engine', () => {
  it('rotates straight, corner, and tee pipe ports 90deg clockwise accurately', () => {
    assert.deepEqual(Econ.getPipePorts('straight', 0), [true, false, true, false]);
    assert.deepEqual(Econ.getPipePorts('straight', 1), [false, true, false, true]);
    assert.deepEqual(Econ.getPipePorts('corner', 0), [true, true, false, false]); // N, E
    assert.deepEqual(Econ.getPipePorts('corner', 1), [false, true, true, false]); // E, S
    assert.deepEqual(Econ.getPipePorts('corner', 2), [false, false, true, true]); // S, W
    assert.deepEqual(Econ.getPipePorts('corner', 3), [true, false, false, true]); // N, W
    assert.deepEqual(Econ.getPipePorts('tee', 2), [true, false, true, true]);     // N, S, W
  });

  it('generates solvable 3x3 puzzles that never start already solved across 20 deterministic seeds', () => {
    const makeSeededRng = (seed: number) => {
      let s = seed >>> 0;
      return () => {
        s = (1664525 * s + 1013904223) >>> 0;
        return s / 0x100000000;
      };
    };

    for (let seed = 1; seed <= 20; seed++) {
      let board = Econ.createServerCircuitPuzzle(makeSeededRng(seed * 977));
      assert.equal(board.tiles.length, 9);
      assert.ok(board.inRow >= 0 && board.inRow <= 2);
      assert.ok(board.outRow >= 0 && board.outRow <= 2);

      const initialEval = Econ.evaluateServerCircuit(board);
      assert.equal(initialEval.connectedToOut, false, `seed ${seed} started already solved`);

      // Rotate each tile until its orientation matches board.solvedRots[idx]
      for (let idx = 0; idx < 9; idx++) {
        let safety = 0;
        while (board.tiles[idx].rot !== board.solvedRots[idx] && safety < 4) {
          const prevSteps = board.tiles[idx].visualSteps || 0;
          const res = Econ.rotateServerTile(board, idx);
          assert.ok(res);
          board = res.board;
          assert.equal(board.tiles[idx].visualSteps, prevSteps + 1);
          safety++;
        }
      }

      const solvedEval = Econ.evaluateServerCircuit(board);
      assert.equal(solvedEval.connectedToOut, true, `seed ${seed} failed to connect at solvedRots`);
      assert.ok(solvedEval.energizedIndices.includes(board.inRow * 3));
      assert.ok(solvedEval.energizedIndices.includes(board.outRow * 3 + 2));
    }
  });

  it('computes BFS energized nodes accurately from left input port', () => {
    const board = {
      inRow: 1,
      outRow: 1,
      tiles: [
        { shape: 'corner', rot: 0, visualSteps: 0 },
        { shape: 'straight', rot: 1, visualSteps: 1 },
        { shape: 'corner', rot: 2, visualSteps: 2 },
        { shape: 'straight', rot: 1, visualSteps: 1 }, // (1,0) E-W -> energized from IN
        { shape: 'corner', rot: 2, visualSteps: 2 },   // (1,1) S-W -> connects to (1,0) E and (2,1) N
        { shape: 'straight', rot: 1, visualSteps: 1 }, // (1,2) E-W -> disconnected
        { shape: 'straight', rot: 0, visualSteps: 0 },
        { shape: 'straight', rot: 0, visualSteps: 0 }, // (2,1) N-S -> energized from (1,1)
        { shape: 'corner', rot: 0, visualSteps: 0 }
      ]
    };

    const evalRes = Econ.evaluateServerCircuit(board);
    assert.equal(evalRes.connectedToOut, false);
    assert.deepEqual(evalRes.energizedIndices.sort((a: number, b: number) => a - b), [3, 4, 7]);
  });

  it('maps solved server circuit streaks to Bronze (good), Silver (great), and Gold (perfect)', () => {
    assert.equal(Econ.evaluateServerStreakToTier(0), 'good');
    assert.equal(Econ.evaluateServerStreakToTier(1), 'great');
    assert.equal(Econ.evaluateServerStreakToTier(2), 'great');
    assert.equal(Econ.evaluateServerStreakToTier(3), 'perfect');
    assert.equal(Econ.evaluateServerStreakToTier(6), 'perfect');
  });
});

