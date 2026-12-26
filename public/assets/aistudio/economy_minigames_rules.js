/* ============================================================================
   REGLAS PURAS DE ECONOMÍA, COSTOS Y MINIJUEGOS DE TRABAJO / TROTE
   ============================================================================ */
(function initEconomyMinigameRules(root) {
  const ECONOMY_CONFIG = {
    STARTING_MONEY: 85,
    GYM_SESSION_FEE: 12,
    GYM_COACH_PERK_FEE: 6,
    CAFE_REST_PRICE: 18,
    TREAT_FRIENDS_PRICE: 45
  };

  const WORK_JOB_DEFS = {
    freelance: {
      id: 'freelance',
      title: 'Trabajo desde la PC',
      shortLabel: 'PC Freelance',
      location: 'casa',
      basePay: 55,
      bonusByTier: { good: 0, great: 15, perfect: 30 },
      baseEnergy: 18,
      chairEnergy: 16,
      minutes: 120,
      fatigue: 5
    },
    delivery: {
      id: 'delivery',
      title: 'Reparto / Pasear Perros',
      shortLabel: 'Reparto Express',
      location: 'parque',
      basePay: 60,
      bonusByTier: { good: 0, great: 15, perfect: 30 },
      baseEnergy: 20,
      minutes: 150,
      fatigue: 8
    },
    barista: {
      id: 'barista',
      title: 'Ayudante de Barra',
      shortLabel: 'Barra Café',
      location: 'cafeteria',
      basePay: 80,
      bonusByTier: { good: 0, great: 20, perfect: 40 },
      baseEnergy: 22,
      minutes: 210,
      fatigue: 7
    },
    promo: {
      id: 'promo',
      title: 'Promotor / Encargo Comercial',
      shortLabel: 'Promotor Mall',
      location: 'centro_comercial',
      basePay: 105,
      bonusByTier: { good: 0, great: 25, perfect: 50 },
      baseEnergy: 24,
      minutes: 180,
      fatigue: 6
    }
  };

  function hasInventoryItem(state, itemId) {
    return Array.isArray(state && state.inventory) && state.inventory.includes(itemId);
  }

  function hasCoachPerkActive(state) {
    const coachRel = state && state.relationships && state.relationships.coach;
    const conf = (state && state.stats && state.stats.confianza) || 0;
    return Boolean((coachRel && coachRel.affinity >= 28) || conf >= 35);
  }

  function hasLucasPerkActive(state) {
    const lucasRel = state && state.relationships && state.relationships.lucas;
    const conf = (state && state.stats && state.stats.confianza) || 0;
    return Boolean((lucasRel && lucasRel.affinity >= 32) || conf >= 38);
  }

  function getGymSessionEntryFee(state) {
    if (hasInventoryItem(state, 'gym_vip_pass')) return 0;
    if (hasCoachPerkActive(state)) return ECONOMY_CONFIG.GYM_COACH_PERK_FEE;
    return ECONOMY_CONFIG.GYM_SESSION_FEE;
  }

  function getGymSessionEnergyCost(state) {
    const waGymBoost = Boolean(state && state.whatsappState && state.whatsappState.waBoosts && state.whatsappState.waBoosts.gymPower);
    const vipPass = hasInventoryItem(state, 'gym_vip_pass');
    const coachPerk = hasCoachPerkActive(state);
    const fatigue = (state && state.physique && state.physique.fatigue) || 0;
    const highFatigue = fatigue >= 75;
    const base = Math.max(7, (coachPerk ? 13 : 15) - (waGymBoost ? 3 : 0) - (vipPass ? 2 : 0));
    return base + (highFatigue ? 3 : 0);
  }

  function hasWorkedJobToday(jobId, state) {
    return Boolean((state && state.dailyActivityUses && state.dailyActivityUses.jobs && state.dailyActivityUses.jobs[jobId]) >= 1);
  }

  function getWorkJobSpec(jobId, state) {
    const def = WORK_JOB_DEFS[jobId];
    if (!def) return null;
    const hasErgonomicChair = Boolean(state && state.roomState && Array.isArray(state.roomState.decorations) && state.roomState.decorations.includes('ergonomic_chair'));
    const energyCost = jobId === 'freelance' && hasErgonomicChair ? def.chairEnergy : def.baseEnergy;
    const waBonus = jobId === 'freelance' ? Number((state && state.whatsappState && state.whatsappState.waBoosts && state.whatsappState.waBoosts.freelanceBonus) || 0) : 0;
    const maxBonus = def.bonusByTier.perfect;
    return {
      ...def,
      energyCost,
      waBonus,
      maxBonus,
      minTotalPay: def.basePay + waBonus,
      maxTotalPay: def.basePay + waBonus + maxBonus
    };
  }

  function normalizeWorkTier(tier) {
    if (tier === 'perfect' || tier === 'great') return tier;
    return 'good';
  }

  function calculateWorkPayout(jobId, rawTier, state) {
    const spec = getWorkJobSpec(jobId, state);
    if (!spec) return null;
    const tier = normalizeWorkTier(rawTier);
    const skillBonus = spec.bonusByTier[tier] || 0;
    const totalPay = spec.basePay + spec.waBonus + skillBonus;

    const statRewards = {};
    if (jobId === 'freelance') {
      statRewards.constancia = tier === 'perfect' ? 3 : 2;
      if (tier !== 'good') statRewards.intelecto = tier === 'perfect' ? 2 : 1;
    } else if (jobId === 'delivery') {
      statRewards.endurance = tier === 'perfect' ? 4 : 3;
      statRewards.bodyFatDelta = tier === 'perfect' ? -3 : -2;
    } else if (jobId === 'barista') {
      statRewards.social = tier === 'perfect' ? 4 : 3;
      if (tier === 'perfect') statRewards.confianza = 1;
    } else if (jobId === 'promo') {
      statRewards.confianza = tier === 'perfect' ? 3 : 2;
      if (tier !== 'good') statRewards.social = tier === 'perfect' ? 2 : 1;
    }

    return {
      jobId,
      tier,
      basePay: spec.basePay,
      waBonus: spec.waBonus,
      skillBonus,
      totalPay,
      energyCost: spec.energyCost,
      minutes: spec.minutes,
      fatigue: spec.fatigue,
      statRewards
    };
  }

  function evaluateWorkScoreToTier(score, maxScore) {
    const ratio = maxScore > 0 ? score / maxScore : 0;
    if (score >= maxScore || ratio >= 0.85) return 'perfect';
    if (ratio >= 0.5) return 'great';
    return 'good';
  }

  function evaluatePromoPitch(hitSweetSpot, answeredWell) {
    if (hitSweetSpot && answeredWell) return 'perfect';
    if (hitSweetSpot || answeredWell) return 'great';
    return 'good';
  }

  function calculateParkRunRewards(hits, state) {
    const safeHits = Math.max(0, Math.min(3, Number(hits) || 0));
    const tier = safeHits >= 3 ? 'gold' : (safeHits === 2 ? 'silver' : 'bronze');
    const fatigue = (state && state.physique && state.physique.fatigue) || 0;
    const highFatigue = fatigue >= 80;
    const lucasPerk = hasLucasPerkActive(state);
    const completedLucasPlan = Boolean(state && state.whatsappState && state.whatsappState.waPlans && state.whatsappState.waPlans.lucas_park);
    const recMitigation = Math.floor(((state && state.physique && state.physique.recovery) || 45) / 40);

    const baseEndurance = tier === 'gold' ? 4 : (tier === 'silver' ? 3 : 2);
    const enduranceGain = Math.max(1, baseEndurance - (highFatigue ? 1 : 0)) + (lucasPerk ? 1 : 0) + (completedLucasPlan ? 1 : 0);
    const bodyFatDrop = tier === 'gold' ? 3 : (tier === 'silver' ? 2 : 1);
    const constanciaGain = (tier === 'gold' ? 2 : 1) + (completedLucasPlan ? 1 : 0);
    const energyCost = highFatigue ? 16 : 14;
    const fatigueGain = Math.max(5, 8 - recMitigation);

    return {
      hits: safeHits,
      tier,
      highFatigue,
      energyCost,
      duration: 60,
      enduranceGain,
      bodyFatDrop,
      constanciaGain,
      fatigueGain,
      completedLucasPlan
    };
  }

  const PIPE_BASE_PORTS = {
    straight: [true, false, true, false], // N, E, S, W
    corner: [true, true, false, false],   // N, E
    tee: [true, true, true, false]        // N, E, S
  };

  function getPipePorts(shape, rot) {
    const base = PIPE_BASE_PORTS[shape] || PIPE_BASE_PORTS.straight;
    const steps = ((rot % 4) + 4) % 4;
    let ports = base.slice();
    for (let i = 0; i < steps; i++) {
      ports = [ports[3], ports[0], ports[1], ports[2]];
    }
    return ports; // [N, E, S, W]
  }

  function evaluateServerCircuit(board) {
    if (!board || !Array.isArray(board.tiles) || board.tiles.length !== 9) {
      return { energizedIndices: [], connectedToOut: false };
    }
    const inIdx = (board.inRow || 0) * 3;
    const outIdx = (board.outRow || 0) * 3 + 2;
    const startPorts = getPipePorts(board.tiles[inIdx].shape, board.tiles[inIdx].rot);
    if (!startPorts[3]) {
      return { energizedIndices: [], connectedToOut: false };
    }

    const visited = new Set([inIdx]);
    const queue = [inIdx];
    const deltas = [
      { dr: -1, dc: 0, fromPort: 0, toPort: 2 }, // N -> S
      { dr: 0, dc: 1, fromPort: 1, toPort: 3 },  // E -> W
      { dr: 1, dc: 0, fromPort: 2, toPort: 0 },  // S -> N
      { dr: 0, dc: -1, fromPort: 3, toPort: 1 }  // W -> E
    ];

    while (queue.length > 0) {
      const idx = queue.shift();
      const r = Math.floor(idx / 3);
      const c = idx % 3;
      const ports = getPipePorts(board.tiles[idx].shape, board.tiles[idx].rot);
      for (const d of deltas) {
        if (!ports[d.fromPort]) continue;
        const nr = r + d.dr;
        const nc = c + d.dc;
        if (nr < 0 || nr > 2 || nc < 0 || nc > 2) continue;
        const nIdx = nr * 3 + nc;
        if (visited.has(nIdx)) continue;
        const nPorts = getPipePorts(board.tiles[nIdx].shape, board.tiles[nIdx].rot);
        if (nPorts[d.toPort]) {
          visited.add(nIdx);
          queue.push(nIdx);
        }
      }
    }

    const outPorts = getPipePorts(board.tiles[outIdx].shape, board.tiles[outIdx].rot);
    const connectedToOut = visited.has(outIdx) && Boolean(outPorts[1]);
    return {
      energizedIndices: Array.from(visited),
      connectedToOut
    };
  }

  function findSolutionOrientation(shape, requiredPorts) {
    for (let r = 0; r < 4; r++) {
      const p = getPipePorts(shape, r);
      if (requiredPorts.every((req, i) => !req || p[i])) {
        return r;
      }
    }
    return 0;
  }

  function createServerCircuitPuzzle(rngFn) {
    const rand = typeof rngFn === 'function' ? rngFn : Math.random;
    const inRow = Math.floor(rand() * 3);
    const outRow = Math.floor(rand() * 3);

    // Build a valid simple path from (inRow, 0) to (outRow, 2) inside 3x3
    let path = null;
    for (let attempt = 0; attempt < 25 && !path; attempt++) {
      const visited = new Set([inRow * 3]);
      const curPath = [[inRow, 0]];
      const dfs = (r, c) => {
        if (c === 2 && r === outRow && curPath.length >= 4) return true;
        if (c === 2 && r === outRow) return false;
        const dirs = [
          [0, 1],
          [-1, 0],
          [1, 0],
          [0, -1]
        ].sort(() => rand() - 0.5);
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr > 2 || nc < 0 || nc > 2) continue;
          const key = nr * 3 + nc;
          if (visited.has(key)) continue;
          visited.add(key);
          curPath.push([nr, nc]);
          if (dfs(nr, nc)) return true;
          curPath.pop();
          visited.delete(key);
        }
        return false;
      };
      if (dfs(inRow, 0)) path = curPath;
    }

    if (!path) {
      // Deterministic safe fallback L-path
      path = [[inRow, 0], [inRow, 1]];
      let r = inRow;
      while (r !== outRow) {
        r += outRow > r ? 1 : -1;
        path.push([r, 1]);
      }
      path.push([outRow, 2]);
    }

    const pathSet = new Map();
    path.forEach(([r, c], i) => pathSet.set(r * 3 + c, i));

    const tiles = new Array(9);
    const solvedRots = new Array(9);
    const decoyShapes = ['corner', 'straight', 'tee'];

    for (let idx = 0; idx < 9; idx++) {
      const r = Math.floor(idx / 3);
      const c = idx % 3;
      const pPos = pathSet.get(idx);
      if (pPos !== undefined) {
        const req = [false, false, false, false];
        if (pPos === 0) {
          req[3] = true; // enters from W
        } else {
          const [pr, pc] = path[pPos - 1];
          if (pr < r) req[0] = true;
          else if (pc > c) req[1] = true;
          else if (pr > r) req[2] = true;
          else if (pc < c) req[3] = true;
        }
        if (pPos === path.length - 1) {
          req[1] = true; // exits to E
        } else {
          const [nr, nc] = path[pPos + 1];
          if (nr < r) req[0] = true;
          else if (nc > c) req[1] = true;
          else if (nr > r) req[2] = true;
          else if (nc < c) req[3] = true;
        }
        const isStraight = (req[0] && req[2]) || (req[1] && req[3]);
        const shape = isStraight ? 'straight' : 'corner';
        const solRot = findSolutionOrientation(shape, req);
        solvedRots[idx] = solRot;
        tiles[idx] = { shape, rot: solRot, visualSteps: solRot, onPath: true };
      } else {
        const shape = decoyShapes[Math.floor(rand() * decoyShapes.length)];
        const rot = Math.floor(rand() * 4);
        solvedRots[idx] = rot;
        tiles[idx] = { shape, rot, visualSteps: rot, onPath: false };
      }
    }

    // Scramble path tiles so puzzle is guaranteed non-trivial and not already solved
    const pathIndices = path.map(([r, c]) => r * 3 + c);
    const scrambleCount = Math.min(pathIndices.length, 3 + Math.floor(rand() * 2));
    const chosen = pathIndices.slice().sort(() => rand() - 0.5).slice(0, scrambleCount);
    for (const idx of chosen) {
      const t = tiles[idx];
      const maxSteps = t.shape === 'straight' ? 1 : 3;
      const offset = 1 + Math.floor(rand() * maxSteps);
      t.rot = (t.rot + offset) % 4;
      t.visualSteps = t.rot;
    }

    const board = { inRow, outRow, tiles, solutionPathIndices: pathIndices, solvedRots };
    if (evaluateServerCircuit(board).connectedToOut) {
      const inIdx = inRow * 3;
      tiles[inIdx].rot = (tiles[inIdx].rot + 1) % 4;
      tiles[inIdx].visualSteps = tiles[inIdx].rot;
    }
    return board;
  }

  function rotateServerTile(board, index) {
    if (!board || !Array.isArray(board.tiles) || !board.tiles[index]) return null;
    const nextTiles = board.tiles.map((t, i) => (
      i === index
        ? { ...t, rot: (t.rot + 1) % 4, visualSteps: (t.visualSteps || 0) + 1 }
        : { ...t }
    ));
    const nextBoard = { ...board, tiles: nextTiles };
    return {
      board: nextBoard,
      evaluation: evaluateServerCircuit(nextBoard)
    };
  }

  function evaluateServerStreakToTier(solvedCount) {
    const count = Math.max(0, Number(solvedCount) || 0);
    if (count >= 3) return 'perfect';
    if (count >= 1) return 'great';
    return 'good';
  }

  const api = {
    ECONOMY_CONFIG,
    WORK_JOB_DEFS,
    getGymSessionEntryFee,
    getGymSessionEnergyCost,
    hasWorkedJobToday,
    getWorkJobSpec,
    calculateWorkPayout,
    evaluateWorkScoreToTier,
    evaluatePromoPitch,
    calculateParkRunRewards,
    getPipePorts,
    evaluateServerCircuit,
    createServerCircuitPuzzle,
    rotateServerTile,
    evaluateServerStreakToTier
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    Object.assign(root, api);
  }
})(typeof window !== 'undefined' ? window : globalThis);
