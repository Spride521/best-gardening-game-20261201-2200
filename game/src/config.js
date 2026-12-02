// Sunnypatch Garden — tuning and crop catalogue.
// Every number that shapes the season lives here, so the economy can be
// retuned without touching the garden logic or the renderer.

export const SEASON_DAYS = 14;
export const GOAL_COINS = 250;
export const START_COINS = 30;
export const CAN_MAX = 12;
export const COLS = 5;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;

// A crop ripens when its growth reaches 100. Each dawn it gains
// 100 / growDays points at full speed while its soil is moist (2) or
// soaked (3), about half that when damp (1), nothing when dry (0).
// Two dry dawns in a row wither it.
export const CROPS = {
  sunberry: {
    id: 'sunberry',
    name: 'Sunberry',
    seedCost: 3,
    sellPrice: 7,
    growDays: 2,
    berry: '#e14b7a',
    berryDark: '#b2345f',
    leaf: '#3f9e4d',
    vine: '#2e7d3a',
    blurb: 'Fast and cheerful. Ripe in 2 days.',
  },
  starcarrot: {
    id: 'starcarrot',
    name: 'Starcarrot',
    seedCost: 5,
    sellPrice: 13,
    growDays: 3,
    berry: '#ff8c2e',
    berryDark: '#d96e12',
    leaf: '#57a83c',
    vine: '#3c7a2c',
    blurb: 'Sweet roots. Ripe in 3 days.',
  },
  moonmelon: {
    id: 'moonmelon',
    name: 'Moonmelon',
    seedCost: 10,
    sellPrice: 28,
    growDays: 5,
    berry: '#2fb8a6',
    berryDark: '#1d8a7c',
    leaf: '#2f7d4f',
    vine: '#256b40',
    blurb: 'Big and juicy. Ripe in 5 days.',
  },
  cloudpumpkin: {
    id: 'cloudpumpkin',
    name: 'Cloudpumpkin',
    seedCost: 15,
    sellPrice: 42,
    growDays: 6,
    berry: '#ff7a1a',
    berryDark: '#d95e05',
    leaf: '#3c8a3c',
    vine: '#2e6b2e',
    blurb: 'The season showpiece. Ripe in 6 days.',
  },
};

export const CROP_ORDER = ['sunberry', 'starcarrot', 'moonmelon', 'cloudpumpkin'];

// Weather shapes the season: rain waters every bed for free, sun dries
// the soil twice as fast, cloud is in between.
export const WEATHER = {
  sunny: { icon: '☀️', label: 'Sunny', dry: 2, rain: 0 },
  cloudy: { icon: '⛅', label: 'Cloudy', dry: 1, rain: 0 },
  rainy: { icon: '🌧️', label: 'Rainy', dry: 0, rain: 2 },
};

export const WEATHER_KEYS = ['sunny', 'cloudy', 'rainy'];

// Chances rolled once per dawn, per plot.
export const WEED_EMPTY_CHANCE = 0.12;
export const WEED_PLANTED_CHANCE = 0.06;
export const WEED_SPREAD_CHANCE = 0.1;
export const PEST_CHANCE = 0.1;
export const MAX_PESTS = 2;
export const PEST_BITE = 8;

export const START_SEEDS = { sunberry: 3, starcarrot: 2, moonmelon: 1, cloudpumpkin: 0 };
