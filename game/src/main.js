// main.js — Sunpatch Garden boot + game loop.
import { W, H } from './config.js';
import { createWorld, tick } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = parseInt(params.get('seed') || '1', 10) || 1;

let world;
if (shotName) {
  // Deterministic screenshot mode: stage the world, then render it frozen.
  world = stageShot(shotName, seed);
  document.title = `Sunpatch Garden — ${shotName}`;
} else {
  world = createWorld((Date.now() % 2147483647) >>> 0);
}

attachInput(canvas, world);

// Hide the native cursor over the garden while playing: the game draws its own
// tool cursor (the watering can in hand). Keep it on overlays.
function updateCursor() {
  canvas.style.cursor = world.screen === 'play' ? 'none' : 'default';
}
updateCursor();
setInterval(updateCursor, 300);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shotName && world.screen === 'play' && !world.paused) tick(world, dt);
  if (!shotName) world.time += dt;
  draw(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
