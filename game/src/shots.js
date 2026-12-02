// Sunnypatch Garden — screenshot presets.
// `?shot=cover` (and friends) stages the garden into a state real play
// can reach, so the screenshots are honest renders of the game's own code.
// Nothing here is a mock: the same state, rules and renderer run the game.

import { CAN_MAX } from './config.js';
import { emptyPlot } from './state.js';

function setPlot(state, index, patch) {
  Object.assign(state.plots[index], patch);
}

// A mixed mid-season bed: crops at every stage, a weed, a pest, damp soil.
export function presetCover(state) {
  state.day = 6;
  state.coins = 58;
  state.seeds = { sunberry: 4, starcarrot: 3, moonmelon: 2, cloudpumpkin: 1 };
  state.harvest = { sunberry: 2, starcarrot: 1, moonmelon: 0, cloudpumpkin: 0 };
  state.canWater = 9;
  state.tool = 'can';
  const beds = [
    { crop: 'sunberry', growth: 100, moisture: 2 },
    { crop: 'starcarrot', growth: 62, moisture: 3 },
    { crop: 'moonmelon', growth: 38, moisture: 2 },
    { crop: 'cloudpumpkin', growth: 78, moisture: 1 },
    { crop: 'sunberry', growth: 12, moisture: 3 },
    { crop: 'starcarrot', growth: 100, moisture: 2 },
    { crop: 'moonmelon', growth: 55, moisture: 2 },
    { crop: 'sunberry', growth: 30, moisture: 1 },
    { crop: null, growth: 0, moisture: 2, weed: true },
    { crop: 'cloudpumpkin', growth: 22, moisture: 3 },
    { crop: 'sunberry', growth: 85, moisture: 2 },
    { crop: 'starcarrot', growth: 8, moisture: 2 },
    { crop: 'moonmelon', growth: 100, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: 'sunberry', growth: 48, moisture: 3 },
    { crop: 'starcarrot', growth: 100, moisture: 2, pest: true },
    { crop: 'moonmelon', growth: 70, moisture: 2 },
    { crop: 'cloudpumpkin', growth: 45, moisture: 1 },
    { crop: null, growth: 0, moisture: 2 },
    { crop: 'sunberry', growth: 100, moisture: 2 },
  ];
  state.plots = beds.map((b) => Object.assign(emptyPlot(), b));
  state.phase = 'play';
  return state;
}

// Early morning, day 2: first sprouts, the season ahead.
export function presetMorning(state) {
  state.day = 2;
  state.coins = 34;
  state.seeds = { sunberry: 2, starcarrot: 1, moonmelon: 1, cloudpumpkin: 0 };
  state.harvest = { sunberry: 0, starcarrot: 0, moonmelon: 0, cloudpumpkin: 0 };
  state.canWater = CAN_MAX;
  state.tool = 'sunberry';
  const beds = [
    { crop: 'sunberry', growth: 55, moisture: 2 },
    { crop: 'starcarrot', growth: 34, moisture: 2 },
    { crop: 'moonmelon', growth: 20, moisture: 3 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: 'sunberry', growth: 50, moisture: 2 },
    { crop: 'starcarrot', growth: 30, moisture: 1 },
    { crop: null, growth: 0, moisture: 2, weed: true },
    { crop: null, growth: 0, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
    { crop: null, growth: 0, moisture: 1 },
  ];
  state.plots = beds.map((b) => Object.assign(emptyPlot(), b));
  state.phase = 'play';
  return state;
}

// Harvest time, day 9: ripe beds glowing, basket full, glove in hand.
export function presetHarvest(state) {
  state.day = 9;
  state.coins = 84;
  state.seeds = { sunberry: 5, starcarrot: 2, moonmelon: 1, cloudpumpkin: 1 };
  state.harvest = { sunberry: 6, starcarrot: 3, moonmelon: 2, cloudpumpkin: 0 };
  state.canWater = 7;
  state.tool = 'harvest';
  const beds = [
    { crop: 'sunberry', growth: 100, moisture: 2 },
    { crop: 'sunberry', growth: 100, moisture: 2 },
    { crop: 'moonmelon', growth: 100, moisture: 1 },
    { crop: 'cloudpumpkin', growth: 92, moisture: 2 },
    { crop: 'starcarrot', growth: 100, moisture: 2 },
    { crop: 'starcarrot', growth: 100, moisture: 3 },
    { crop: 'moonmelon', growth: 100, moisture: 2 },
    { crop: 'sunberry', growth: 66, moisture: 2 },
    { crop: 'cloudpumpkin', growth: 100, moisture: 1 },
    { crop: 'starcarrot', growth: 45, moisture: 2 },
    { crop: 'sunberry', growth: 100, moisture: 2 },
    { crop: 'moonmelon', growth: 80, moisture: 3 },
    { crop: null, growth: 0, moisture: 2 },
    { crop: 'starcarrot', growth: 100, moisture: 2 },
    { crop: 'sunberry', growth: 20, moisture: 1 },
    { crop: 'moonmelon', growth: 100, moisture: 2 },
    { crop: 'cloudpumpkin', growth: 60, moisture: 2 },
    { crop: null, growth: 0, moisture: 1, weed: true },
    { crop: 'sunberry', growth: 100, moisture: 2 },
    { crop: 'starcarrot', growth: 100, moisture: 2 },
  ];
  state.plots = beds.map((b) => Object.assign(emptyPlot(), b));
  state.phase = 'play';
  return state;
}

// The season won: goal reached on day 11, the garden in full bloom.
export function presetWin(state) {
  presetCover(state);
  state.day = 11;
  state.coins = 132;
  state.stats = { planted: 41, watered: 96, harvested: 38, earned: 212, weedsPulled: 9, pestsShooed: 4 };
  state.phase = 'won';
  return state;
}

export const SHOT_PRESETS = {
  cover: presetCover,
  morning: presetMorning,
  harvest: presetHarvest,
  win: presetWin,
};

export function applyShotPreset(state, name) {
  const preset = SHOT_PRESETS[name];
  if (!preset) return false;
  preset(state);
  return true;
}
