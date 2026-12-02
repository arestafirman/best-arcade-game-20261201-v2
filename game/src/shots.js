// The screenshot scenes behind ?shot=cover|combo|boss|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (always throw the ramen the front customer ordered), so the frame is
// what a short game really looks like and the same seed always gives the same frame.

import { BOSS, POWERUPS, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { STATE_SEATED, createCustomer } from './customers.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const COVER_SECONDS = 30;
const COMBO_SECONDS = 22;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** The front customer's order is what the chef throws; throw only when seated. */
function autopilot(world) {
  const state = world.state;
  if (state.bowls.length > 0) return { throw: false, ramen: state.selectedRamen };
  let front = null;
  for (const c of state.customers) {
    if (c.state === STATE_SEATED && !(c.isBoss && c.bossKind === 'rival') && (front === null || c.x < front.x)) front = c;
  }
  if (front === null) return { throw: false, ramen: state.selectedRamen };
  return { throw: true, ramen: front.order };
}

/** Play `seconds` of the game with the autopilot, or until it ends. */
function playFor(world, seconds, pilot) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const action = pilot ? pilot(world) : { throw: false, ramen: world.state.selectedRamen };
    if (world.step(STEP, action, false) & EVENT_OVER) break;
  }
}

/** Seat extra customers directly at free stools so the cover frame is crowded. */
function crowdCounter(world, count, random) {
  const state = world.state;
  const taken = new Set(state.customers.map((c) => c.seat));
  let seat = 0;
  for (let n = 0; n < count && seat < 8; n += 1) {
    while (seat < 8 && taken.has(seat)) seat += 1;
    if (seat >= 8) break;
    taken.add(seat);
    const c = createCustomer(random, state.night, -1);
    c.seat = seat;
    c.x = [200, 320, 440, 560, 680, 800, 920, 1040][seat];
    c.state = STATE_SEATED;
    state.customers.push(c);
    seat += 1;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. Names: cover (dense mid-play), combo (x5 + ghost + golden
 * egg), boss (the Food Critic), end (game over). Anything else is cover.
 */
export function stageShot(name, world, random) {
  const state = world.state;
  world.reset();
  if (name === 'combo') {
    playFor(world, COMBO_SECONDS, autopilot);
    // Force the combo frame: a long streak, a ghost at the front, golden egg on.
    state.streak = 8;
    state.maxCombo = 8;
    state.effects.goldenEgg = true;
    state.effects.doubleTipUntil = state.elapsed + 20;
    const ghost = createCustomer(random, state.night, 5);
    ghost.seat = 1;
    ghost.x = 320;
    ghost.state = STATE_SEATED;
    state.customers.push(ghost);
    const egg = POWERUPS.find((p) => p.id === 'egg');
    state.tokens.push({ kind: 'egg', label: egg.label, color: egg.color, x: 700, y: 300, vx: -26, life: 8 });
    state.floaters.push({ x: 640, y: 200, text: 'KOMBO x5!', color: '#ff2e88', size: 34, life: 1.4 });
    crowdCounter(world, 3, random);
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'boss') {
    // Jump straight to night 3 and stage the critic mid-order.
    state.night = 3;
    state.quota = 8;
    state.servedThisNight = 2;
    const critic = createCustomer(random, 3, 0);
    critic.name = BOSS.critic.name;
    critic.kind = 'critic';
    critic.isBoss = true;
    critic.bossKind = 'critic';
    critic.orderLeft = 3;
    critic.orderTotal = 3;
    critic.maxPatience = BOSS.critic.patience;
    critic.patience = 0.32;
    critic.seat = 3;
    critic.x = 560;
    critic.state = STATE_SEATED;
    state.customers.push(critic);
    state.boss = { kind: 'critic', ref: critic };
    state.banner = 'BOS: FOOD CRITIC!';
    state.bannerSub = 'Dia pesan 3 mangkuk sekaligus. Jangan salah!';
    state.bannerUntil = state.elapsed + 4;
    // A lived-in HUD: the critic arrives mid-shift, not at an empty warung.
    state.score = 2450;
    state.tips = 86;
    state.servedTotal = 9;
    state.streak = 3;
    state.maxCombo = 3;
    crowdCounter(world, 2, random);
    // A bowl already in the air toward the critic.
    state.bowls.push({
      ramen: critic.order, sx: 168, sy: 408, tx: critic.x, ty: 400,
      t: 0.45, dur: 0.45, target: critic, x: 400, y: 320,
    });
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'end') {
    // A real shift first (the autopilot serves for a while, so the final score
    // is a real one), then a hurried player who stops throwing: patience runs
    // out, bowls break, the warung closes. Play until the game ends.
    playFor(world, 20, autopilot);
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      if (world.step(STEP, { throw: false, ramen: 0 }, false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: state.score };
  }
  // cover: dense mid-play on night 2, a bowl in the air, HUD complete.
  playFor(world, COVER_SECONDS, autopilot);
  if (state.night < 2) {
    state.night = 2;
    state.quota = 7;
    state.servedThisNight = 3;
  }
  crowdCounter(world, 3, random);
  const front = state.customers.find((c) => c.state === STATE_SEATED);
  if (front && state.bowls.length === 0) {
    state.bowls.push({
      ramen: front.order, sx: 168, sy: 408, tx: front.x, ty: 400,
      t: 0.5, dur: 0.45, target: front, x: 380, y: 300,
    });
  }
  state.banner = '';
  state.message = '';
  return { screen: SCREEN_PLAY, best: state.score };
}

export { SAMPLE };
