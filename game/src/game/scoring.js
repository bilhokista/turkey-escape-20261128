// Points, the combo multiplier and the best score. Distance pays steadily; corn and daring tricks
// (close shaves, hops, leapfrogs over a diving farmer, shaking him off) build a combo that
// multiplies the next trick. A hit breaks the combo. The best score is kept in localStorage.
import { BEST_KEY, RANKS, SCORE } from '../core/config.js';

export function createScoring() {
  const s = {
    score: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    corn: 0,
    tricks: 0,
    closeCalls: 0,
    metres: 0,
    lastZ: 0,
  };

  function reset(startZ) {
    Object.assign(s, { score: 0, combo: 0, comboTimer: 0, multiplier: 1, corn: 0, tricks: 0, closeCalls: 0, metres: 0, lastZ: startZ });
  }

  function bump() {
    s.combo += 1;
    s.comboTimer = SCORE.comboWindow;
    s.multiplier = Math.min(SCORE.comboMax, 1 + Math.floor(s.combo / 3));
  }

  /** Pay for new ground: only the furthest point reached counts. */
  function addDistance(maxZ) {
    if (maxZ <= s.lastZ) return;
    const gained = maxZ - s.lastZ;
    s.metres += gained;
    s.score += gained * SCORE.perMetre;
    s.lastZ = maxZ;
  }

  /** A trick: `base` points times the multiplier, then the combo grows. Returns points paid. */
  function trick(base) {
    const paid = Math.round(base * s.multiplier);
    s.score += paid;
    s.tricks += 1;
    bump();
    return paid;
  }

  /** A corn cob. Returns points paid. */
  function corn() {
    s.corn += 1;
    const paid = SCORE.corn * s.multiplier;
    s.score += paid;
    bump();
    return paid;
  }

  /** Flat points with no combo (stage clears, the escape bonus). */
  function bonus(points) {
    s.score += points;
    return points;
  }

  function breakCombo() {
    s.combo = 0;
    s.multiplier = 1;
    s.comboTimer = 0;
  }

  function tick(dt) {
    if (s.comboTimer > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) breakCombo();
    }
  }

  return { state: s, reset, addDistance, trick, corn, bonus, breakCombo, tick };
}

/** The title a score earns. */
export function rankFor(score) {
  let rank = RANKS[0];
  for (const r of RANKS) if (score >= r.min) rank = r;
  return rank.name;
}

export function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage may be off (a private window): the best lasts this visit only.
  }
}
