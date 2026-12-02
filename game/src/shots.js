// shots.js — deterministic screenshot staging for Sunpatch Garden.
// stageShot(name, seed) builds a fresh world with the seeded RNG, then plays the
// real rules forward (plant / water / grow / harvest / endDay) so every shot is
// a genuine render of the game's own code. Same seed => same frame.
import { createWorld, plantSeed, waterPlot, harvestPlot, tick, buySeed } from './world.js';

function waterAll(world) {
  world.water = 1000; // staging tank: the autopilot waters like a player with a full well
  for (let i = 0; i < world.plots.length; i++) {
    if (world.plots[i].crop && !world.plots[i].withered) waterPlot(world, i);
  }
  world.water = 100;
}

// Run the clock forward in fixed steps so growth is deterministic.
function growFor(world, seconds) {
  const step = 0.5;
  for (let t = 0; t < seconds; t += step) {
    // Keep soil damp so growth actually happens.
    if (Math.round(t) % 12 === 0) waterAll(world);
    tick(world, step);
  }
  world.particles = []; // stray watering droplets would look like noise in a still
}

function plantAt(world, idx, cropKey) {
  world.selectedCrop = cropKey;
  if ((world.seeds[cropKey] || 0) <= 0) buySeed(world, cropKey);
  world.tool = 'plant';
  plantSeed(world, idx);
}

const FULL_GARDEN = ['lettuce', 'carrot', 'tomato', 'pumpkin', 'lettuce', 'carrot', 'tomato', 'lettuce', 'carrot', 'pumpkin', 'lettuce', 'tomato'];

export function stageShot(name, seed) {
  const world = createWorld(seed);
  world.screen = 'play';
  world.time = 6; // fixed time of day: stable sun, clouds, butterflies
  world.coins = 999; // staging budget; each shot sets its display coins at the end

  if (name === 'start') {
    // Title screen over a fresh, hopeful garden.
    ['lettuce', 'carrot', 'tomato', 'lettuce', 'carrot', 'tomato', 'pumpkin', 'lettuce']
      .forEach((c, i) => plantAt(world, [0, 1, 2, 4, 5, 6, 8, 9][i], c));
    waterAll(world);
    growFor(world, 14); // sprouts and young growth
    world.tool = 'plant';
    world.selectedCrop = 'lettuce';
    world.mouse = { x: 640, y: 300, down: false, overPlot: 2 };
    world.coins = 12;
    world.seeds = { lettuce: 1, carrot: 1, tomato: 0, pumpkin: 0 };
    world.message = 'Welcome to Sunpatch Garden! Plant a seed to begin.';
    world.screen = 'title';
    world.time = 6;
    return world;
  }

  if (name === 'play') {
    // Mid-action watering: mixed growth stages, a weed and a pest for pressure.
    FULL_GARDEN.forEach((c, i) => plantAt(world, i, c));
    waterAll(world);
    growFor(world, 26); // sprouts + growing, none ripe yet
    // Weed on plot 3, pest on plot 8 — real pressure, visible on screen.
    world.plots[3].weed = true;
    world.plots[8].pest = true;
    world.day = 2; world.dayInSeason = 2;
    world.coins = 38;
    world.seeds = { lettuce: 2, carrot: 1, tomato: 1, pumpkin: 1 };
    world.message = 'Watering the tomatoes — keep the soil damp!';
    world.tool = 'water';
    world.mouse = { x: 262 + 2 * 251 + 114, y: 92 + 1 * 181 + 60, down: true, overPlot: 6 };
    world.wateringFx = 12;
    // Droplet burst over the plot being watered.
    for (let i = 0; i < 10; i++) {
      world.particles.push({ x: world.mouse.x - 20 + i * 5, y: world.mouse.y + 10 + (i % 3) * 12, vx: 0, vy: 40, t: 0.2, life: 1.0, kind: 'drop', size: 4 });
    }
    world.time = 6;
    return world;
  }

  if (name === 'harvest') {
    // Full garden, most crops ripe, harvest in progress, rich HUD.
    FULL_GARDEN.forEach((c, i) => plantAt(world, i, c));
    waterAll(world);
    growFor(world, 150); // long growth: fast crops ripe, slow ones nearly so
    // Top up the slow ones to ripe for a full harvest scene.
    world.plots[3].progress = 1; world.plots[9].progress = 1;
    world.plots[2].progress = 1; world.plots[6].progress = 1;
    // Harvest two ripe crops for real, so coins + floaters show.
    world.tool = 'harvest';
    harvestPlot(world, 0);
    harvestPlot(world, 1);
    world.day = 4; world.dayInSeason = 4;
    world.coins = 87;
    world.earnedThisSeason = 41;
    world.harvests = 5;
    world.seeds = { lettuce: 1, carrot: 0, tomato: 1, pumpkin: 0 };
    world.message = 'Harvested Carrot for 15 coins.';
    world.tool = 'water';
    world.mouse = { x: 262 + 2 * 251 + 114, y: 92 + 0 * 181 + 80, down: false, overPlot: 2 };
    world.time = 6;
    return world;
  }

  if (name === 'end') {
    // Season-complete screen: Spring goal met, 3 stars, garden behind.
    FULL_GARDEN.forEach((c, i) => plantAt(world, i, c));
    waterAll(world);
    growFor(world, 60);
    world.plots.forEach((p) => { if (p.crop) p.progress = Math.max(p.progress, 0.85); });
    world.coins = 74;
    world.earnedThisSeason = 0; // fresh season: the 62 lives in seasonResult, shown in the panel
    world.earnedTotal = 62;
    world.harvests = 7;
    world.seeds = { lettuce: 2, carrot: 1, tomato: 0, pumpkin: 1 };
    world.seasonResult = { won: true, stars: 3, earned: 62, goal: 50, seasonName: 'Spring' };
    // Post-season state, as endDay leaves it: next season, day 6, day 1 of Summer.
    world.seasonIdx = 1;
    world.day = 6; world.dayInSeason = 1;
    world.screen = 'season';
    world.time = 6;
    return world;
  }

  return world;
}
