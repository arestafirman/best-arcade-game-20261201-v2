// The counter belt: the stools, who sits where, who walks in, and how fast the
// crowd arrives. Customers enter from the right, walk left to the leftmost free
// stool, sit, and wait. Nobody here knows about score or bowls — only seats.

import { BOSS, FIELD, STOOLS } from './config.js';
import { STATE_LEAVING, STATE_SEATED, STATE_WALK, createCustomer, randomKind } from './customers.js';

/** Seconds between arrivals at night 1, shrinking as the nights get later. */
export function spawnInterval(night, rush) {
  if (rush) return 0.7;
  return Math.max(0.85, 2.3 - 0.18 * (night - 1));
}

/** The leftmost free stool index, or -1 when the counter is full. */
export function freeStool(customers) {
  for (let i = 0; i < STOOLS.length; i += 1) {
    let taken = false;
    for (const c of customers) {
      if ((c.state === STATE_WALK || c.state === STATE_SEATED) && c.seat === i) {
        taken = true;
        break;
      }
    }
    if (!taken) return i;
  }
  return -1;
}

/** The seated customer nearest the chef (smallest x): the one a thrown bowl goes to. */
export function frontCustomer(customers) {
  let front = null;
  for (const c of customers) {
    if (c.state !== STATE_SEATED || c.isBoss && c.bossKind === 'rival') continue;
    if (front === null || c.x < front.x) front = c;
  }
  return front;
}

/** How many customers are seated right now (bosses included). */
export function seatedCount(customers) {
  let n = 0;
  for (const c of customers) if (c.state === STATE_SEATED) n += 1;
  return n;
}

export function createBelt(random) {
  const state = { spawnTimer: 1.2 };

  function reset() {
    state.spawnTimer = 1.2;
  }

  /**
   * Advance the belt one step: spawn arrivals, walk customers to their stools,
   * walk leavers off the right edge. Returns the customers that left the screen,
   * so the world can drop them.
   */
  function step(dt, world, night, rush) {
    const customers = world.customers;
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0 && !world.over) {
      const stool = freeStool(customers);
      if (stool >= 0) {
        const c = createCustomer(random, night, randomKind(random));
        c.seat = stool;
        customers.push(c);
      }
      state.spawnTimer += spawnInterval(night, rush);
    }
    const gone = [];
    for (const c of customers) {
      c.bob += dt * 6;
      if (c.state === STATE_WALK) {
        const targetX = STOOLS[c.seat];
        c.x -= c.speed * dt;
        if (c.x <= targetX) {
          c.x = targetX;
          c.state = STATE_SEATED;
        }
      } else if (c.state === STATE_LEAVING || c.state === 3) {
        // Leaving (angry or happy): walk back out to the right.
        c.x += c.speed * 1.4 * dt;
        if (c.x > FIELD.width + 90) gone.push(c);
      }
    }
    if (gone.length > 0) {
      for (const g of gone) {
        const i = customers.indexOf(g);
        if (i >= 0) customers.splice(i, 1);
      }
    }
    return gone;
  }

  return { state, reset, step };
}

export { BOSS };
