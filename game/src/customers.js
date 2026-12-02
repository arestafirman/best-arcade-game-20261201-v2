// The 6 customer kinds and the 3 boss customers. A customer is a plain record; this
// file knows how to make one (seeded), what it ordered, and how its patience works.
// Drawing lives in render.js; movement and seating live in belt.js.

import { BOSS, CUSTOMERS, NIGHT_IMPATIENCE, RAMEN } from './config.js';
import { intBetween, pick } from './random.js';

export const STATE_WALK = 0;
export const STATE_SEATED = 1;
export const STATE_LEAVING = 2;
export const STATE_HAPPY = 3;

let nextId = 1;

/**
 * Make a customer of kind `typeIndex` (or a random kind when -1) walking in from the
 * right edge. `night` scales impatience; `forceOrder` fixes the ramen it wants.
 */
export function createCustomer(random, night, typeIndex = -1, forceOrder = -1) {
  const def = CUSTOMERS[typeIndex < 0 ? intBetween(random, 0, CUSTOMERS.length) : typeIndex];
  const order = forceOrder >= 0 ? forceOrder : intBetween(random, 0, RAMEN.length);
  const impatience = 1 + NIGHT_IMPATIENCE * (night - 1);
  const maxPatience = def.patience / impatience;
  return {
    id: nextId++,
    typeIndex: CUSTOMERS.indexOf(def),
    name: def.name,
    kind: def.kind,
    x: 1300,
    seat: -1,
    state: STATE_WALK,
    patience: 1,
    maxPatience,
    order,
    orderLeft: 1,
    orderTotal: 1,
    speed: def.speed * (1 + 0.05 * (night - 1)),
    size: def.size,
    bob: random() * Math.PI * 2,
    isBoss: false,
    bossKind: null,
    served: false,
  };
}

/** The Food Critic boss: orders 3 bowls, one type at a time, huge tip if pleased. */
export function createCritic(random, night) {
  const c = createCustomer(random, night, 0);
  const def = BOSS.critic;
  c.name = def.name;
  c.kind = 'critic';
  c.isBoss = true;
  c.bossKind = 'critic';
  c.orderLeft = def.orders;
  c.orderTotal = def.orders;
  c.maxPatience = def.patience;
  c.speed = def.speed;
  c.size = def.size;
  c.shirt = def.shirt;
  c.skin = def.skin;
  c.accent = def.accent;
  return c;
}

/** The Rival Chef boss: parks at the right end and lures customers away. */
export function createRivalChef() {
  return {
    id: nextId++,
    typeIndex: 4,
    name: BOSS.rival.name,
    kind: 'rivalchef',
    x: 1240,
    seat: -1,
    state: STATE_SEATED,
    patience: 1,
    maxPatience: 999,
    order: -1,
    orderLeft: 0,
    orderTotal: 0,
    speed: 0,
    size: 1.1,
    bob: 0,
    isBoss: true,
    bossKind: 'rival',
    served: false,
  };
}

/** A fresh order type for a multi-bowl customer (critic), different from the last. */
export function nextOrder(random, lastOrder) {
  let order = intBetween(random, 0, RAMEN.length);
  while (order === lastOrder) order = intBetween(random, 0, RAMEN.length);
  return order;
}

/** Which customer kind this is, for the mission tracker and the ghost check. */
export function isGhost(customer) {
  return customer.kind === 'ghost';
}

/** A random customer kind weighted toward the ordinary crowd (ghost stays rare). */
export function randomKind(random) {
  const roll = random();
  if (roll < 0.07) return 5; // ghost
  if (roll < 0.16) return 4; // rival chef (as a customer)
  return intBetween(random, 0, 4);
}

export { pick };
