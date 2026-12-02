// Scoring: what a served bowl is worth, the tip on top of it, the combo ladder,
// the 5 daily missions, and what each power-up does. Pure arithmetic over the world
// state — no drawing, no input — so the numbers are the same in play and in shots.

import { COMBO_LADDER, MISSIONS, POWERUPS } from './config.js';
import { STATE_SEATED } from './customers.js';
import { ramenPrice } from './ramen.js';

/** Score multiplier for the current streak (1, 2, 3 or 5). */
export function comboMult(streak) {
  let mult = 1;
  for (const rung of COMBO_LADDER) if (streak >= rung.streak) mult = rung.mult;
  return mult;
}

/** Label shown on the combo banner ("x2", "x3", "x5") or "" below the ladder. */
export function comboLabel(streak) {
  const mult = comboMult(streak);
  return mult > 1 ? `x${mult}` : '';
}

/**
 * Serve a bowl: returns { points, tip, servedOut } and mutates the world state
 * (score, tips, streak, missions, power-up timers). `patience` is 0..1 remaining.
 */
export function applyServe(world, customer, ramenIndex, patience) {
  const state = world.state;
  const price = ramenPrice(ramenIndex);
  const mult = comboMult(state.streak + 1) * (state.effects.goldenEgg ? 3 : 1);
  const points = price * 10 * mult;
  let tip = Math.round(price * (0.3 + 0.7 * patience) * customerTip(customer));
  if (state.effects.doubleTipUntil > state.elapsed) tip *= 2;
  if (customer.isBoss && customer.bossKind === 'critic') tip += 50;

  state.score += points;
  state.tips += tip;
  state.streak += 1;
  if (state.streak > state.maxCombo) state.maxCombo = state.streak;
  state.servedTotal += 1;
  state.servedThisNight += 1;
  state.effects.goldenEgg = false;
  if (customer.kind === 'ghost') state.ghostServed += 1;
  checkMissions(world);
  return { points, tip, mult };
}

/** Tip generosity of this customer kind (ghost tips double, grandpa tips well). */
export function customerTip(customer) {
  if (customer.isBoss && customer.bossKind === 'critic') return 2;
  const table = { office: 1.0, kid: 0.8, grandpa: 1.4, tourist: 1.3, rival: 1.6, ghost: 2.0, critic: 2.0 };
  return table[customer.kind] ?? 1;
}

/** Night-clear bonus: 100 points per night number, plus the rush bonus. */
export function nightBonus(night) {
  return 100 * night;
}

/** Mark missions done from the live counters; returns the ids newly completed. */
export function checkMissions(world) {
  const state = world.state;
  const newly = [];
  const done = state.missionsDone;
  const progress = {
    serve8: state.servedTotal,
    combo5: state.maxCombo,
    tip100: state.tips,
    ghost: state.ghostServed,
    perfect: state.perfectNights,
  };
  for (const m of MISSIONS) {
    if (!done.includes(m.id) && progress[m.id] >= m.target) {
      done.push(m.id);
      newly.push(m.id);
    }
  }
  return newly;
}

/** Apply a collected power-up; returns a short line for the floater. */
export function applyPowerup(world, powerupId) {
  const state = world.state;
  const fx = state.effects;
  state.powerups += 1;
  switch (powerupId) {
    case 'noodles':
      state.lives = Math.min(3, state.lives + 1);
      return '+1 MANGKUK!';
    case 'egg':
      fx.goldenEgg = true;
      return 'GOLDEN EGG! Serve berikut x3';
    case 'tip':
      fx.doubleTipUntil = state.elapsed + 20;
      return 'DOUBLE TIP 20 dtk!';
    case 'slow':
      fx.slowUntil = state.elapsed + 15;
      return 'SLOW TIME 15 dtk!';
    case 'chopsticks':
      fx.luckyChopsticks = true;
      return 'LUCKY CHOPSTICKS! 1x salah dimaafkan';
    case 'fire':
      for (const c of world.customers) if (c.state === STATE_SEATED) c.patience = 1;
      return 'FIRE BROTH! Semua sabar lagi';
    default:
      return POWERUPS.find((p) => p.id === powerupId)?.label ?? powerupId;
  }
}

/** Is the slow-time effect running right now? */
export function slowActive(world) {
  return world.state.effects.slowUntil > world.state.elapsed;
}

/** Is the double-tip effect running right now? */
export function doubleTipActive(world) {
  return world.state.effects.doubleTipUntil > world.state.elapsed;
}
