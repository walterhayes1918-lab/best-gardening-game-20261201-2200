// config.js — Sunpatch Garden: all tuning, crops, seasons and layout constants.
export const W = 1280;
export const H = 720;

export const HUD_H = 64;
export const SIDE_W = 250;
export const BOTTOM_H = 80;

// Garden area (plots live here).
export const GARDEN = { x: 262, y: 92, w: 1006, h: 544 };
export const PLOT_COLS = 4;
export const PLOT_ROWS = 3;
export const PLOT_W = 228;
export const PLOT_H = 160;
export const PLOT_GAP_X = 23;
export const PLOT_GAP_Y = 21;

// Crops: cost to buy one seed, sell price, seconds of watered growth to mature.
export const CROPS = {
  lettuce: {
    key: 'lettuce', name: 'Lettuce', cost: 3, sell: 8, grow: 38,
    leaf: '#69b84a', dark: '#3f8f2f', fruit: '#8ed96a', favSeason: 0,
    blurb: 'Fast & cheap',
  },
  carrot: {
    key: 'carrot', name: 'Carrot', cost: 5, sell: 15, grow: 68,
    leaf: '#4da63a', dark: '#2f7d2a', fruit: '#ff8c2e', favSeason: 1,
    blurb: 'Steady earner',
  },
  tomato: {
    key: 'tomato', name: 'Tomato', cost: 8, sell: 26, grow: 108,
    leaf: '#3f8f2f', dark: '#2a6b22', fruit: '#e8442e', favSeason: 1,
    blurb: 'Summer star',
  },
  pumpkin: {
    key: 'pumpkin', name: 'Pumpkin', cost: 12, sell: 45, grow: 158,
    leaf: '#4da63a', dark: '#2f7d2a', fruit: '#ff9a1f', favSeason: 2,
    blurb: 'Slow & rich',
  },
};
export const CROP_KEYS = ['lettuce', 'carrot', 'tomato', 'pumpkin'];

// Seasons: 5 days each. growthMul scales growth speed; goal is coins to earn in the season.
export const SEASONS = [
  { name: 'Spring', short: 'SPR', goal: 50, growthMul: 1.0, skyTop: '#8ec9ee', skyBot: '#dff3d8', grass: '#7cc46a', grassDark: '#5da84e', sun: '#ffd94a' },
  { name: 'Summer', short: 'SUM', goal: 90, growthMul: 1.25, skyTop: '#5fb2ef', skyBot: '#cfeeda', grass: '#6cbd55', grassDark: '#4f9c3e', sun: '#ffcf2e' },
  { name: 'Autumn', short: 'AUT', goal: 130, growthMul: 0.9, skyTop: '#e8a56b', skyBot: '#f6e3b8', grass: '#a8a04e', grassDark: '#8a8340', sun: '#ff9a3c' },
  { name: 'Winter', short: 'WIN', goal: 170, growthMul: 0.6, skyTop: '#a8bfd4', skyBot: '#e8eef4', grass: '#9db98a', grassDark: '#7d9a6c', sun: '#fff3c4' },
];
export const DAYS_PER_SEASON = 5;

// Water: tank capacity, cost per watering, moisture added, moisture decay per second.
export const WATER_TANK = 100;
export const WATER_COST = 12;
export const WATER_ADD = 65;
export const MOISTURE_DECAY = 1.1; // per second
export const MOISTURE_MIN_GROW = 15;

// Daily events (rolled with the world's seeded RNG at End Day).
export const WEED_CHANCE = 0.55; // per day, 1-2 weeds
export const PEST_CHANCE = 0.45; // per day, one aphid on a planted plot
export const RAIN_CHANCE = 0.25; // per day, all plots +40 moisture

export const START_COINS = 24;
export const START_SEEDS = { lettuce: 3, carrot: 2, tomato: 1, pumpkin: 0 };

// Tools: 1 plant, 2 water, 3 hoe, 4 harvest, 5 spray.
export const TOOLS = [
  { key: 'plant', name: 'Plant', hotkey: '1', hint: 'Plant selected seed' },
  { key: 'water', name: 'Water', hotkey: '2', hint: 'Water a plot' },
  { key: 'hoe', name: 'Hoe', hotkey: '3', hint: 'Clear weeds / withered' },
  { key: 'harvest', name: 'Harvest', hotkey: '4', hint: 'Pick ripe crops' },
  { key: 'spray', name: 'Spray', hotkey: '5', hint: 'Chase off pests' },
];

export function seasonOf(world) { return SEASONS[world.seasonIdx]; }
export function dayLabel(world) {
  return `Day ${world.day} · ${SEASONS[world.seasonIdx].name}`;
}
