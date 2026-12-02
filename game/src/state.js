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
  return { crop: null, growth: 0, moisture: 1, weed: false, pest: false, dryDays: 0 };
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
  const rng = mulberry32(seed == null ? (Date.now() % 2147483647) : seed);
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) plots.push(emptyPlot());
  const seeds = {};
  const harvest = {};
  for (const id of CROP_ORDER) {
    seeds[id] = START_SEEDS[id] || 0;
    harvest[id] = 0;
  }
  return {
    seed,
    day: 1,
    coins: START_COINS,
    seeds,
    harvest,
    plots,
    canWater: CAN_MAX,
    tool: 'sunberry',
    forecast: rollForecast(rng),
    phase: 'title', // title | play | won | lost
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, weedsPulled: 0, pestsShooed: 0 },
    message: '',
    messageAt: 0,
    // Transient visual effects, owned by the renderer.
    fx: [],
    night: false,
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
