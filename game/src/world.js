// The game's rules and state, with no drawing and no browser in it: the chef, the
// flying bowls, the waiting customers, the nights and bosses, the power-ups, the
// missions and the score. step() advances one fixed step and returns what happened
// as bit flags, so the caller can react (sound, announcements) without the world
// knowing about screens or sound. Nothing here allocates after createWorld returns.

import { BOSS, BOWL_FLIGHT, CHEF, FIELD, LIVES, NIGHTS, POWERUPS, RAMEN, STOOLS } from './config.js';
import { createBelt, frontCustomer } from './belt.js';
import { STATE_HAPPY, STATE_LEAVING, STATE_SEATED, createCritic, createRivalChef, nextOrder } from './customers.js';
import { intBetween } from './random.js';
import { applyPowerup, applyServe, checkMissions, comboMult, nightBonus, slowActive } from './scoring.js';
import { ramenShort } from './ramen.js';

export const EVENT_SERVE = 1;
export const EVENT_WRONG = 2;
export const EVENT_BREAK = 4;
export const EVENT_OVER = 8;
export const EVENT_NIGHT = 16;
export const EVENT_POWER = 32;
export const EVENT_MISSION = 64;
export const EVENT_THROW = 128;

/** Customers to serve to clear each night (night 5 is the 20-in-60-seconds rush). */
export function quotaFor(night) {
  if (night === 5) return BOSS.rush.quota;
  return 5 + night;
}

export function createWorld(random) {
  const belt = createBelt(random);
  const state = {
    score: 0, tips: 0, lives: LIVES, night: 1, streak: 0, maxCombo: 0,
    servedTotal: 0, servedThisNight: 0, quota: quotaFor(1),
    elapsed: 0, nightElapsed: 0, rushUntil: 0, stealTimer: 0,
    customers: [], bowls: [], tokens: [], floaters: [], particles: [],
    effects: { goldenEgg: false, luckyChopsticks: false, doubleTipUntil: 0, slowUntil: 0 },
    missionsDone: [], perfectNights: 0, ghostServed: 0, powerups: 0,
    brokenBowls: 0, brokenThisNight: 0, servesSinceToken: 0,
    boss: null, criticServed: false,
    over: false, victory: false, overReason: '',
    banner: '', bannerSub: '', bannerUntil: 0,
    message: '', messageUntil: 0,
    selectedRamen: 0,
  };

  function reset() {
    state.score = 0; state.tips = 0; state.lives = LIVES; state.night = 1;
    state.streak = 0; state.maxCombo = 0; state.servedTotal = 0; state.servedThisNight = 0;
    state.quota = quotaFor(1); state.elapsed = 0; state.nightElapsed = 0;
    state.rushUntil = 0; state.stealTimer = 0;
    state.customers.length = 0; state.bowls.length = 0; state.tokens.length = 0;
    state.floaters.length = 0; state.particles.length = 0;
    state.effects.goldenEgg = false; state.effects.luckyChopsticks = false;
    state.effects.doubleTipUntil = 0; state.effects.slowUntil = 0;
    state.missionsDone.length = 0; state.perfectNights = 0; state.ghostServed = 0;
    state.powerups = 0; state.brokenBowls = 0; state.brokenThisNight = 0;
    state.servesSinceToken = 0; state.boss = null; state.criticServed = false;
    state.over = false; state.victory = false; state.overReason = '';
    state.banner = ''; state.bannerSub = ''; state.bannerUntil = 0;
    state.message = ''; state.messageUntil = 0; state.selectedRamen = 0;
    belt.reset();
    showBanner('MALAM 1', 'Warung buka! Sajikan 6 pelanggan.', 3);
  }

  function showBanner(text, sub, seconds) {
    state.banner = text;
    state.bannerSub = sub;
    state.bannerUntil = state.elapsed + seconds;
  }

  function showMessage(text, seconds = 2.5) {
    state.message = text;
    state.messageUntil = state.elapsed + seconds;
  }

  function addFloater(x, y, text, color, size = 22) {
    state.floaters.push({ x, y, text, color, size, life: 1.4 });
  }

  function addSteam(x, y) {
    if (state.particles.length < 120) state.particles.push({ x, y, life: 1, size: 4 + random() * 5 });
  }

  function loseLife(reason) {
    state.lives -= 1;
    state.brokenBowls += 1;
    state.brokenThisNight += 1;
    state.streak = 0;
    showMessage(reason, 2.5);
    if (state.lives <= 0) endGame(false, '3 mangkuk pecah — warung tutup!');
  }

  function endGame(victory, reason) {
    state.over = true;
    state.victory = victory;
    state.overReason = reason;
  }

  function clearNight() {
    const bonus = nightBonus(state.night);
    state.score += bonus;
    if (state.brokenThisNight === 0) state.perfectNights += 1;
    checkMissions(state.worldRef);
    if (state.night >= NIGHTS) {
      endGame(true, 'Semua 7 malam selesai — WARUNG LEGENDA!');
      showBanner('WARUNG LEGENDA!', `Bonus malam +${bonus}`, 3);
      return;
    }
    state.night += 1;
    state.servedThisNight = 0;
    state.brokenThisNight = 0;
    state.nightElapsed = 0;
    state.quota = quotaFor(state.night);
    state.boss = null;
    if (state.night === 3) {
      const critic = createCritic(random, state.night);
      critic.seat = 3;
      state.customers.push(critic);
      state.boss = { kind: 'critic', ref: critic };
      showBanner('BOS: FOOD CRITIC!', 'Dia pesan 3 mangkuk sekaligus. Jangan salah!', 4);
    } else if (state.night === 5) {
      state.rushUntil = 60;
      state.boss = { kind: 'rush' };
      showBanner('BOS: MIDNIGHT RUSH!', '20 pelanggan dalam 60 detik!', 4);
    } else if (state.night === 7) {
      const rival = createRivalChef();
      state.customers.push(rival);
      state.stealTimer = BOSS.rival.stealEvery;
      state.boss = { kind: 'rival', ref: rival };
      showBanner('BOS: RIVAL CHEF!', 'Dia mencuri pelangganmu tiap 12 detik!', 4);
    } else {
      showBanner(`MALAM ${state.night}`, `Sajikan ${state.quota} pelanggan. Bonus +${bonus}`, 3);
    }
  }

  function throwBowl() {
    if (state.over || state.bowls.length > 0) return false;
    const target = frontCustomer(state.customers);
    const bowl = {
      ramen: state.selectedRamen,
      sx: CHEF.handX, sy: CHEF.handY,
      tx: target ? target.x : 640,
      ty: target ? 400 : 470,
      t: 0, dur: BOWL_FLIGHT,
      target,
      x: CHEF.handX, y: CHEF.handY,
    };
    state.bowls.push(bowl);
    return true;
  }

  function resolveBowl(bowl) {
    const target = bowl.target;
    if (target && target.state === STATE_SEATED) {
      if (bowl.ramen === target.order) {
        const result = applyServe(state.worldRef, target, bowl.ramen, target.patience);
        target.orderLeft -= 1;
        state.servesSinceToken += 1;
        addFloater(target.x, 330, `+${result.points}`, '#ffd166', 24);
        addFloater(target.x, 356, `+$${result.tip} TIP`, '#7ed957', 18);
        if (result.mult >= 3) addFloater(640, 200, `KOMBO x${result.mult}!`, '#ff2e88', 34);
        if (target.orderLeft > 0) {
          target.order = nextOrder(random, target.order);
          target.patience = Math.min(1, target.patience + 0.25);
          showMessage(`Critic mau 1 lagi: ${ramenShort(target.order)}!`, 2);
        } else {
          target.state = STATE_HAPPY;
          target.served = true;
          if (target.isBoss && target.bossKind === 'critic') {
            state.score += BOSS.critic.bonus;
            state.criticServed = true;
            addFloater(target.x, 300, `CRITIC PUAS! +${BOSS.critic.bonus}`, '#ffd166', 26);
          }
        }
        if (state.servesSinceToken >= 4) {
          state.servesSinceToken = 0;
          const kind = POWERUPS[intBetween(random, 0, POWERUPS.length)];
          state.tokens.push({ kind: kind.id, label: kind.label, color: kind.color, x: 320 + random() * 640, y: 300, vx: -26, life: 8 });
        }
        return EVENT_SERVE;
      }
      if (state.effects.luckyChopsticks) {
        state.effects.luckyChopsticks = false;
        showMessage('LUCKY CHOPSTICKS menyelamatkanmu!', 2.5);
        return EVENT_WRONG;
      }
      target.state = STATE_LEAVING;
      state.streak = 0;
      showMessage(`SALAH RAMEN — dia pesan ${ramenShort(target.order)}!`, 2.5);
      return EVENT_WRONG;
    }
    loseLife('MANGKUK JATUH — konter licin!');
    return EVENT_BREAK;
  }

  /**
   * One fixed step. `action` is { throw: bool, ramen: number } from the input.
   * With `harmless` set (the title screen's backdrop) customers arrive and sit but
   * nobody loses patience, scores or breaks a bowl.
   */
  function step(dt, action, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (!harmless) state.nightElapsed += dt;
    if (action) {
      state.selectedRamen = action.ramen;
      if (action.throw && throwBowl()) events |= EVENT_THROW;
    }

    const rush = state.boss && state.boss.kind === 'rush' && state.nightElapsed < BOSS.rush.seconds;
    belt.step(dt, state.worldRef, state.night, rush);

    if (!harmless && !state.over) {
      // Patience drains; the impatient walk out and a bowl breaks.
      const slow = slowActive(state.worldRef) ? 0.5 : 1;
      for (const c of [...state.customers]) {
        if (c.state !== STATE_SEATED || (c.isBoss && c.bossKind === 'rival')) continue;
        c.patience -= (dt / c.maxPatience) * slow;
        if (c.patience <= 0) {
          c.patience = 0;
          c.state = STATE_LEAVING;
          loseLife(c.isBoss ? 'CRITIC PERGI KECEWA!' : 'DIA PERGI LAPAR — kesabaran habis!');
          events |= EVENT_BREAK;
          if (state.over) break;
        }
      }
      // Rival chef steals the rightmost waiting customer every 12 seconds.
      if (state.boss && state.boss.kind === 'rival' && !state.over) {
        state.stealTimer -= dt;
        if (state.stealTimer <= 0) {
          state.stealTimer = BOSS.rival.stealEvery;
          let victim = null;
          for (const c of state.customers) {
            if (c.state === STATE_SEATED && !c.isBoss && (victim === null || c.x > victim.x)) victim = c;
          }
          if (victim) {
            victim.state = STATE_LEAVING;
            showMessage('KOKI SAINGAN MENCURI PELANGGAN!', 2.5);
          }
        }
      }
      // Night cleared?
      if (!state.over && state.servedThisNight >= state.quota) {
        clearNight();
        events |= EVENT_NIGHT;
      }
    }

    // Flying bowls: arc, token pickup, arrival.
    for (const bowl of [...state.bowls]) {
      bowl.t += dt / bowl.dur;
      const t = Math.min(1, bowl.t);
      const mx = (bowl.sx + bowl.tx) / 2;
      const my = Math.min(bowl.sy, bowl.ty) - 130;
      bowl.x = (1 - t) * (1 - t) * bowl.sx + 2 * (1 - t) * t * mx + t * t * bowl.tx;
      bowl.y = (1 - t) * (1 - t) * bowl.sy + 2 * (1 - t) * t * my + t * t * bowl.ty;
      for (const token of [...state.tokens]) {
        const dx = bowl.x - token.x;
        const dy = bowl.y - token.y;
        if (dx * dx + dy * dy < 48 * 48) {
          const line = applyPowerup(state.worldRef, token.kind);
          addFloater(token.x, token.y - 20, line, token.color, 22);
          state.tokens.splice(state.tokens.indexOf(token), 1);
          events |= EVENT_POWER;
        }
      }
      if (bowl.t >= 1) {
        state.bowls.splice(state.bowls.indexOf(bowl), 1);
        if (!state.over) events |= resolveBowl(bowl);
      }
    }

    // Tokens drift and expire; steam rises from the counter; floaters float up.
    for (const token of [...state.tokens]) {
      token.x += token.vx * dt;
      token.life -= dt;
      if (token.life <= 0 || token.x < 120) state.tokens.splice(state.tokens.indexOf(token), 1);
    }
    if (state.customers.length > 0 && random() < 0.25) {
      const c = state.customers[Math.floor(random() * state.customers.length)];
      if (c.state === STATE_SEATED) addSteam(c.x, 420);
    }
    for (const p of [...state.particles]) {
      p.life -= dt * 0.7;
      p.y -= 26 * dt;
      if (p.life <= 0) state.particles.splice(state.particles.indexOf(p), 1);
    }
    for (const f of [...state.floaters]) {
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) state.floaters.splice(state.floaters.indexOf(f), 1);
    }

    if (state.over) events |= EVENT_OVER;
    return events;
  }

  // The world object the belt and scoring read: live views of the same state.
  const world = {
    state, reset, step, throwBowl, showBanner, showMessage, addFloater,
    get customers() { return state.customers; },
    get over() { return state.over; },
  };
  state.worldRef = world;
  reset();
  return world;
}
