// Sunnypatch Garden — game state.
// A state is plain data: the season, the wallet, the seed pouch, the
// harvest basket and one record per garden bed. Nothing here touches the
// DOM or the canvas, so the rules can be tested on their own.

import {
  CAN_MAX,
  COLS,
  CROPS,
  CROP_ORDER,
  PLOT_COUNT,
  ROWS,
  SEASON_DAYS,
  START_COINS,
  START_SEEDS,
} from './config.js';

// Small deterministic PRNG, so a screenshot preset can replay the same
// forecast and the same garden every time.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function emptyPlot() {
  // Beds start moist (2), not damp (1): a seed planted on day 1 grows at
  // full speed, so the advertised "ripe in 2 days" holds without the player
  // having to water first. A dry dawn still dries the bed, as before.
  return { crop: null, growth: 0, moisture: 2, weed: false, pest: false, dryDays: 0 };
}

export function rollForecast(rng) {
  const days = [];
  for (let i = 0; i < SEASON_DAYS; i++) {
    const roll = rng();
    if (roll < 0.5) days.push('sunny');
    else if (roll < 0.8) days.push('cloudy');
    else days.push('rainy');
  }
  return days;
}

export function createGame(seed) {
  // Resolve the seed once and derive both random streams from it, so a
  // seeded run replays identically: the forecast and every dawn's weeds
  // and pests. seed=0 is a real seed (0 >>> 0 is 0), not a fallback.
  const baseSeed = seed == null ? (Date.now() % 2147483647) : (seed >>> 0);
  const rng = mulberry32(baseSeed);
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) plots.push(emptyPlot());
  const seeds = {};
  const harvest = {};
  for (const id of CROP_ORDER) {
    seeds[id] = START_SEEDS[id] || 0;
    harvest[id] = 0;
  }
  return {
    seed: baseSeed,
    day: 1,
    coins: START_COINS,
    seeds,
    harvest,
    plots,
    canWater: CAN_MAX,
    tool: 'sunberry',
    forecast: rollForecast(rng),
    // A second stream for the dawn rolls, kept on the state so every dawn
    // draws from it in order instead of seeding a fresh generator from
    // the wall clock. Replaying a seed replays the weeds and pests too.
    dawnRng: mulberry32((baseSeed ^ 0x9e3779b9) >>> 0),
    phase: 'title', // title | play | won | lost
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, weedsPulled: 0, pestsShooed: 0 },
    message: '',
    messageAt: 0,
    // Transient visual effects, owned by the renderer.
    fx: [],
    night: false,
    // True while the help card covers the garden; the input layer blocks
    // game keys until it closes again.
    helpOpen: false,
    hoverPlot: -1,
    mouseX: 0,
    mouseY: 0,
  };
}

export function weatherToday(state) {
  // Past the last day the season is over; keep showing the final day.
  const day = Math.min(state.day, SEASON_DAYS);
  return state.forecast[day - 1];
}

export function wealth(state) {
  return state.coins;
}

export function harvestValue(state) {
  let total = 0;
  for (const id of CROP_ORDER) total += state.harvest[id] * CROPS[id].sellPrice;
  return total;
}

export function plotAt(state, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return state.plots[row * COLS + col];
}

export function neighbours(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  const out = [];
  if (col > 0) out.push(index - 1);
  if (col < COLS - 1) out.push(index + 1);
  if (row > 0) out.push(index - COLS);
  if (row < ROWS - 1) out.push(index + COLS);
  return out;
}
