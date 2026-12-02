// NIGHT SHIFT RAMEN — every tuning number, colour and content table in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, counterTop: 430, seatY: 470 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const LIVES = 3;
export const NIGHTS = 7;
export const BEST_KEY = 'night-shift-ramen.best';

/** Stool x positions along the counter, left (front of the queue) to right. */
export const STOOLS = [200, 320, 440, 560, 680, 800, 920, 1040];

/** Where the chef stands and where a thrown bowl leaves his hand. */
export const CHEF = { x: 96, handX: 168, handY: 408 };

/** How long a thrown bowl flies, in seconds. */
export const BOWL_FLIGHT = 0.45;

/** Seconds a night's quota counts down from when the rush boss runs. */
export const RUSH_SECONDS = 60;

/** Patience drain is multiplied by this per night above the first. */
export const NIGHT_IMPATIENCE = 0.07;

export const RAMEN = [
  { name: 'Shoyu', short: 'SHOYU', price: 8, broth: '#c98a3d', bowl: '#d94f3d', topping: '#f2c94c', key: '1' },
  { name: 'Miso', short: 'MISO', price: 9, broth: '#8a5a2b', bowl: '#3d7ad9', topping: '#7ed957', key: '2' },
  { name: 'Tonkotsu', short: 'TONKOTSU', price: 12, broth: '#f0e0b8', bowl: '#22242e', topping: '#ff8a5c', key: '3' },
  { name: 'Spicy', short: 'SPICY', price: 10, broth: '#b3271e', bowl: '#7a1f1f', topping: '#ff3b30', key: '4' },
  { name: 'Veggie', short: 'VEGGIE', price: 7, broth: '#7fae4c', bowl: '#2e7d4f', topping: '#b6e388', key: '5' },
];

/** 6 customer kinds: sprite colours, walk speed, patience (seconds) and tip generosity. */
export const CUSTOMERS = [
  { name: 'Pekerja Kantoran', kind: 'office', skin: '#f2c79b', shirt: '#3a5a8c', accent: '#e8e8e8', speed: 132, patience: 15, tip: 1.0, size: 1.0, hat: 'tie' },
  { name: 'Anak Kecil', kind: 'kid', skin: '#ffd9a8', shirt: '#ff9f43', accent: '#ffe66d', speed: 96, patience: 19, tip: 0.8, size: 0.72, hat: 'cap' },
  { name: 'Kakek', kind: 'grandpa', skin: '#e8b98a', shirt: '#6b7c93', accent: '#ffffff', speed: 72, patience: 24, tip: 1.4, size: 0.95, hat: 'beard' },
  { name: 'Turis', kind: 'tourist', skin: '#d9a06b', shirt: '#e94f64', accent: '#ffd166', speed: 108, patience: 13, tip: 1.3, size: 1.02, hat: 'camera' },
  { name: 'Koki Saingan', kind: 'rival', skin: '#f2c79b', shirt: '#8c2f39', accent: '#ffffff', speed: 150, patience: 10, tip: 1.6, size: 1.05, hat: 'tallhat' },
  { name: 'Hantu Lapar', kind: 'ghost', skin: '#eef4ff', shirt: '#dfe9ff', accent: '#9db8ff', speed: 84, patience: 26, tip: 2.0, size: 1.0, hat: 'ghost' },
];

export const BOSS = {
  critic: { name: 'FOOD CRITIC', orders: 3, patience: 30, tip: 50, bonus: 1500, skin: '#f2c79b', shirt: '#1c1c22', accent: '#ffd166', speed: 60, size: 1.15 },
  rush: { name: 'MIDNIGHT RUSH', quota: 20, seconds: RUSH_SECONDS },
  rival: { name: 'RIVAL CHEF', stealEvery: 12 },
};

/** 6 power-ups: id, label, colour and what it does (applied in scoring.js). */
export const POWERUPS = [
  { id: 'noodles', label: 'EXTRA NOODLES', color: '#ffd166', blurb: '+1 mangkuk' },
  { id: 'egg', label: 'GOLDEN EGG', color: '#ffb703', blurb: 'serve berikut x3' },
  { id: 'tip', label: 'DOUBLE TIP', color: '#2ec4b6', blurb: 'tip x2 selama 20 dtk' },
  { id: 'slow', label: 'SLOW TIME', color: '#4cc9f0', blurb: 'pelanggan melambat 15 dtk' },
  { id: 'chopsticks', label: 'LUCKY CHOPSTICKS', color: '#f72585', blurb: '1x salah ramen dimaafkan' },
  { id: 'fire', label: 'FIRE BROTH', color: '#ff5400', blurb: 'semua kesabaran penuh' },
];

/** 5 daily missions shown on the title screen and tracked live. */
export const MISSIONS = [
  { id: 'serve8', label: 'Sajikan 8 pelanggan', target: 8 },
  { id: 'combo5', label: 'Capai kombo x5', target: 5 },
  { id: 'tip100', label: 'Kumpulkan tip $100', target: 100 },
  { id: 'ghost', label: 'Sajikan si Hantu Lapar', target: 1 },
  { id: 'perfect', label: 'Selesaikan 1 malam tanpa mangkuk pecah', target: 1 },
];

/** Combo ladder: streak needed -> score multiplier. */
export const COMBO_LADDER = [
  { streak: 3, mult: 2 },
  { streak: 5, mult: 3 },
  { streak: 8, mult: 5 },
];

export const PALETTE = {
  skyTop: '#0b1026',
  skyMid: '#1b2350',
  skyLow: '#3b2d5e',
  street: '#14101f',
  counterWood: '#7a4a21',
  counterDark: '#5a3413',
  counterTop: '#a06a35',
  neonPink: '#ff2e88',
  neonCyan: '#29e6ff',
  neonYellow: '#ffd166',
  panel: 'rgba(10, 12, 24, 0.78)',
  panelEdge: '#3d4a6b',
  text: '#fff7e6',
  muted: '#b9c0d8',
  good: '#7ed957',
  bad: '#ff3b30',
  gold: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
