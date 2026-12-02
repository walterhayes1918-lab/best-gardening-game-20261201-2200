// world.js — Sunpatch Garden rules and state: plots, growth, water, weeds, pests,
// seasons, scoring. Pure logic; render.js draws it, input.js drives it.
import {
  CROPS, CROP_KEYS, SEASONS, DAYS_PER_SEASON, WATER_TANK, WATER_COST, WATER_ADD,
  MOISTURE_DECAY, MOISTURE_MIN_GROW, WEED_CHANCE, PEST_CHANCE, RAIN_CHANCE,
  START_COINS, START_SEEDS, PLOT_COLS, PLOT_ROWS,
} from './config.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

export function plotAt(world, col, row) { return world.plots[row * PLOT_COLS + col]; }

export function plotRect(col, row) {
  // Matches render.js garden layout exactly.
  const { GARDEN, PLOT_W, PLOT_H, PLOT_GAP_X, PLOT_GAP_Y } = layoutConsts();
  return {
    x: GARDEN.x + col * (PLOT_W + PLOT_GAP_X),
    y: GARDEN.y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W, h: PLOT_H,
  };
}
function layoutConsts() {
  // Imported lazily to avoid a cycle with render's layout math.
  return { GARDEN: { x: 262, y: 92, w: 1006, h: 544 }, PLOT_W: 228, PLOT_H: 160, PLOT_GAP_X: 23, PLOT_GAP_Y: 21 };
}

export function createWorld(seed) {
  const rng = makeRng(seed >>> 0);
  const plots = [];
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i++) {
    plots.push({ crop: null, progress: 0, moisture: 0, weed: false, pest: false, withered: false, born: 0 });
  }
  return {
    seed, rng,
    screen: 'title', // title | play | pause | season | over
    paused: false,
    day: 1, seasonIdx: 0, dayInSeason: 1,
    coins: START_COINS,
    earnedThisSeason: 0, earnedTotal: 0,
    harvests: 0,
    water: WATER_TANK,
    seeds: { ...START_SEEDS },
    selectedCrop: 'lettuce',
    tool: 'plant',
    plots,
    particles: [], floaters: [],
    message: 'Welcome to Sunpatch Garden! Plant a seed to begin.',
    messageT: 0,
    time: 0,
    shake: 0,
    rainToday: false,
    seasonResult: null, // { won, stars, earned, goal, seasonName } when screen === 'season'
    gameResult: null,   // { won, score } when screen === 'over'
    stats: { planted: 0, watered: 0, weedsCleared: 0, pestsCleared: 0 },
    mouse: { x: 640, y: 360, down: false, overPlot: -1 },
    wateringFx: 0, // frames of droplet burst still showing
  };
}

export function cropOf(plot) { return plot.crop ? CROPS[plot.crop] : null; }

// Growth stage 0..4: 0 seed, 1 sprout, 2 growing, 3 nearly ripe, 4 mature/harvestable.
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const p = plot.progress;
  if (p < 0.12) return 0;
  if (p < 0.38) return 1;
  if (p < 0.72) return 2;
  if (p < 1) return 3;
  return 4;
}

export function isRipe(plot) { return plot.crop && plot.progress >= 1 && !plot.withered; }

export function seasonGoal(world) { return SEASONS[world.seasonIdx].goal; }

export function scoreOf(world) { return world.earnedTotal + world.harvests * 5; }

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color || '#fff', t: 0, life: 1.4 });
}

export function addParticles(world, x, y, kind, n) {
  for (let i = 0; i < n; i++) {
    const a = world.rng.range(0, Math.PI * 2);
    const sp = world.rng.range(20, 90);
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      t: 0, life: world.rng.range(0.5, 1.0), kind, size: world.rng.range(2, 5),
    });
  }
}

function setMessage(world, text) { world.message = text; world.messageT = 4; }

// --- tools ---------------------------------------------------------------

export function plantSeed(world, idx) {
  const plot = world.plots[idx];
  if (!plot) return false;
  if (plot.crop || plot.withered) { setMessage(world, 'That bed is already in use — hoe it clear first.'); sfx.error(); return false; }
  const key = world.selectedCrop;
  if ((world.seeds[key] || 0) <= 0) {
    setMessage(world, `No ${CROPS[key].name} seeds left — buy more in the shop!`);
    sfx.error(); return false;
  }
  world.seeds[key]--;
  plot.crop = key; plot.progress = 0; plot.moisture = Math.max(plot.moisture, 25); plot.born = world.time;
  world.stats.planted++;
  const r = plotRect(idx % PLOT_COLS, Math.floor(idx / PLOT_COLS));
  addParticles(world, r.x + r.w / 2, r.y + r.h / 2, 'leaf', 8);
  setMessage(world, `${CROPS[key].name} planted! Water it to help it grow.`);
  sfx.plant();
  return true;
}

export function waterPlot(world, idx) {
  const plot = world.plots[idx];
  if (!plot) return false;
  if (world.water < WATER_COST) {
    setMessage(world, 'The well is dry! End the day to refill it.');
    sfx.error(); return false;
  }
  world.water -= WATER_COST;
  plot.moisture = Math.min(100, plot.moisture + WATER_ADD);
  world.stats.watered++;
  const r = plotRect(idx % PLOT_COLS, Math.floor(idx / PLOT_COLS));
  addParticles(world, r.x + r.w / 2, r.y + r.h * 0.4, 'drop', 16);
  world.wateringFx = 12;
  sfx.water();
  return true;
}

export function hoePlot(world, idx) {
  const plot = world.plots[idx];
  if (!plot) return false;
  if (plot.weed) {
    plot.weed = false; world.stats.weedsCleared++;
    setMessage(world, 'Weeds cleared — the bed breathes again.');
    sfx.hoe(); return true;
  }
  if (plot.withered) {
    plot.crop = null; plot.progress = 0; plot.withered = false; plot.pest = false;
    setMessage(world, 'Withered crop cleared. The bed is ready again.');
    sfx.hoe(); return true;
  }
  if (!plot.crop) { setMessage(world, 'Nothing to hoe here.'); return false; }
  setMessage(world, 'That crop is healthy — no hoeing needed.');
  return false;
}

export function harvestPlot(world, idx) {
  const plot = world.plots[idx];
  if (!plot || !isRipe(plot)) {
    if (plot && plot.crop && !plot.withered) setMessage(world, 'Not ripe yet — keep watering!');
    else if (plot && plot.withered) setMessage(world, 'Withered! Hoe it clear and replant.');
    else setMessage(world, 'Nothing ripe to harvest here.');
    sfx.error(); return false;
  }
  const crop = CROPS[plot.crop];
  let value = crop.sell;
  if (crop.favSeason === world.seasonIdx) value = Math.round(value * 1.5);
  world.coins += value;
  world.earnedThisSeason += value;
  world.earnedTotal += value;
  world.harvests++;
  const r = plotRect(idx % PLOT_COLS, Math.floor(idx / PLOT_COLS));
  addParticles(world, r.x + r.w / 2, r.y + r.h / 2, 'spark', 18);
  addFloater(world, r.x + r.w / 2, r.y + 30, `+${value} coins`, '#ffd94a');
  plot.crop = null; plot.progress = 0; plot.moisture = Math.max(0, plot.moisture - 20); plot.pest = false;
  setMessage(world, `Harvested ${crop.name} for ${value} coins${crop.favSeason === world.seasonIdx ? ' (season favourite!)' : ''}.`);
  sfx.harvest(); sfx.coin();
  return true;
}

export function sprayPlot(world, idx) {
  const plot = world.plots[idx];
  if (!plot) return false;
  if (!plot.pest) { setMessage(world, 'No pests on this bed.'); return false; }
  plot.pest = false; world.stats.pestsCleared++;
  const r = plotRect(idx % PLOT_COLS, Math.floor(idx / PLOT_COLS));
  addParticles(world, r.x + r.w / 2, r.y + r.h / 2, 'puff', 10);
  setMessage(world, 'Pest chased off! The crop is safe.');
  sfx.spray();
  return true;
}

export function buySeed(world, key) {
  const crop = CROPS[key];
  if (world.coins < crop.cost) {
    setMessage(world, `Not enough coins for ${crop.name} seeds (${crop.cost}).`);
    sfx.error(); return false;
  }
  world.coins -= crop.cost;
  world.seeds[key] = (world.seeds[key] || 0) + 1;
  world.selectedCrop = key;
  setMessage(world, `Bought 1 ${crop.name} seed.`);
  sfx.buy();
  return true;
}

export function useTool(world, idx) {
  switch (world.tool) {
    case 'plant': return plantSeed(world, idx);
    case 'water': return waterPlot(world, idx);
    case 'hoe': return hoePlot(world, idx);
    case 'harvest': return harvestPlot(world, idx);
    case 'spray': return sprayPlot(world, idx);
    default: return false;
  }
}

// --- time ----------------------------------------------------------------

export function tick(world, dt) {
  world.time += dt;
  const season = SEASONS[world.seasonIdx];
  for (const plot of world.plots) {
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY * dt);
    if (plot.crop && !plot.withered && plot.progress < 1) {
      if (plot.moisture > MOISTURE_MIN_GROW) {
        let rate = dt / CROPS[plot.crop].grow * season.growthMul;
        if (plot.weed) rate *= 0.5;
        if (plot.pest) rate *= 0.4;
        plot.progress = Math.min(1, plot.progress + rate);
      }
    }
  }
  // particles
  for (const p of world.particles) {
    p.t += dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt;
  }
  world.particles = world.particles.filter((p) => p.t < p.life);
  for (const f of world.floaters) { f.t += dt; f.y -= 34 * dt; }
  world.floaters = world.floaters.filter((f) => f.t < f.life);
  if (world.messageT > 0) world.messageT -= dt;
  if (world.wateringFx > 0) world.wateringFx--;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 3);
}

export function endDay(world) {
  if (world.screen !== 'play') return;
  world.rainToday = world.rng.chance(RAIN_CHANCE);
  if (world.rainToday) {
    for (const plot of world.plots) plot.moisture = Math.min(100, plot.moisture + 40);
  }
  // Pests left overnight wither their crop.
  for (const plot of world.plots) {
    if (plot.pest && plot.crop) {
      plot.withered = true; plot.pest = false;
    }
  }
  // New weeds: 1-2 random plots.
  if (world.rng.chance(WEED_CHANCE)) {
    const n = world.rng.int(1, 2);
    for (let i = 0; i < n; i++) {
      const plot = world.rng.pick(world.plots);
      if (!plot.weed) plot.weed = true;
    }
  }
  // New pest on a random planted plot.
  if (world.rng.chance(PEST_CHANCE)) {
    const planted = world.plots.filter((p) => p.crop && !p.withered && !p.pest);
    if (planted.length) {
      const plot = world.rng.pick(planted);
      plot.pest = true;
      world.shake = 1;
      sfx.pest();
      setMessage(world, 'Aphids! A pest has appeared — spray it before morning!');
    }
  }
  world.water = WATER_TANK;
  world.day++;
  world.dayInSeason++;
  sfx.day();

  if (world.dayInSeason > DAYS_PER_SEASON) {
    // Season over: judge the goal.
    const goal = seasonGoal(world);
    const won = world.earnedThisSeason >= goal;
    const over = world.earnedThisSeason - goal;
    const stars = !won ? 0 : over >= goal * 0.6 ? 3 : over >= goal * 0.25 ? 2 : 1;
    world.seasonResult = {
      won, stars, earned: world.earnedThisSeason, goal,
      seasonName: SEASONS[world.seasonIdx].name,
    };
    if (won) {
      world.coins += 15; // season bonus
      if (world.seasonIdx >= SEASONS.length - 1) {
        world.gameResult = { won: true, score: scoreOf(world) + 50 };
        world.screen = 'over';
        sfx.win();
      } else {
        world.screen = 'season';
        sfx.win();
      }
    } else {
      world.gameResult = { won: false, score: scoreOf(world) };
      world.screen = 'over';
      sfx.lose();
    }
    world.earnedThisSeason = 0;
    world.dayInSeason = 1;
    if (world.screen === 'season') world.seasonIdx++;
    return;
  }
  setMessage(world, world.rainToday
    ? `Day ${world.day} — overnight rain watered the beds!`
    : `Day ${world.day} — the well is refilled. Time to garden!`);
}

export function advanceSeason(world) {
  // Called from the season-complete screen.
  world.screen = 'play';
  world.seasonResult = null;
  setMessage(world, `${SEASONS[world.seasonIdx].name} begins! New goal: ${seasonGoal(world)} coins.`);
}

export function restart(world) {
  const fresh = createWorld(world.seed);
  // Keep the same seed so a restarted run stays deterministic for shots.
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
  world.screen = 'play';
}
