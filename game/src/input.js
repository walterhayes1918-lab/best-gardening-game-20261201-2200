// input.js — Sunpatch Garden: mouse + keyboard. Hit-tests plots, shop cards,
// tool rows and the End Day button against the render layout.
import { W, H, HUD_H, SIDE_W, BOTTOM_H, GARDEN, PLOT_COLS, PLOT_ROWS, PLOT_W, PLOT_H, PLOT_GAP_X, PLOT_GAP_Y, TOOLS, CROP_KEYS } from './config.js';
import { useTool, buySeed, endDay, advanceSeason, restart } from './world.js';
import { sfx, setMuted, isMuted } from './audio.js';

function plotIndexAt(x, y) {
  if (x < GARDEN.x || y < GARDEN.y) return -1;
  const col = Math.floor((x - GARDEN.x) / (PLOT_W + PLOT_GAP_X));
  const row = Math.floor((y - GARDEN.y) / (PLOT_H + PLOT_GAP_Y));
  if (col < 0 || col >= PLOT_COLS || row < 0 || row >= PLOT_ROWS) return -1;
  const px = GARDEN.x + col * (PLOT_W + PLOT_GAP_X);
  const py = GARDEN.y + row * (PLOT_H + PLOT_GAP_Y);
  if (x > px + PLOT_W || y > py + PLOT_H) return -1;
  return row * PLOT_COLS + col;
}

// Sidebar hit areas mirror render.js drawSidebar exactly.
function toolIndexAt(x, y) {
  if (x < 14 || x > SIDE_W - 14) return -1;
  const top = HUD_H + 12 + 26;
  if (y < top || y >= top + TOOLS.length * 42) return -1;
  const i = Math.floor((y - top) / 42);
  return (y - top - i * 42) < 37 ? i : -1;
}

function shopIndexAt(x, y) {
  if (x < 14 || x > SIDE_W - 14) return -1;
  const top = HUD_H + 12 + 26 + TOOLS.length * 42 + 10 + 26;
  if (y < top || y >= top + CROP_KEYS.length * 58) return -1;
  const i = Math.floor((y - top) / 58);
  return (y - top - i * 58) < 56 ? i : -1;
}

function inEndDayBtn(world, x, y) {
  const b = world.endDayBtn;
  return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

export function attachInput(canvas, world) {
  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = toLocal(e);
    world.mouse.x = p.x; world.mouse.y = p.y;
    world.mouse.overPlot = plotIndexAt(p.x, p.y);
  });

  canvas.addEventListener('mousedown', (e) => {
    const p = toLocal(e);
    world.mouse.x = p.x; world.mouse.y = p.y; world.mouse.down = true;
    handleClick(world, p.x, p.y);
  });
  window.addEventListener('mouseup', () => { world.mouse.down = false; });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'm') { setMuted(!isMuted()); world.message = isMuted() ? 'Sound muted.' : 'Sound on.'; world.messageT = 2; return; }
    if (k === 'r') { restart(world); return; }
    if (world.screen === 'title' && (k === ' ' || k === 'enter')) { world.screen = 'play'; sfx.day(); e.preventDefault(); return; }
    if (world.screen === 'season' && (k === ' ' || k === 'enter')) { advanceSeason(world); e.preventDefault(); return; }
    if (world.screen === 'over' && (k === ' ' || k === 'enter' || k === 'r')) { restart(world); return; }
    if (k === 'p' || k === 'escape') {
      if (world.screen === 'play') { world.screen = 'pause'; }
      else if (world.screen === 'pause') { world.screen = 'play'; }
      return;
    }
    if (world.screen !== 'play') return;
    if (k === ' ') { endDay(world); e.preventDefault(); return; }
    const toolIdx = ['1', '2', '3', '4', '5'].indexOf(k);
    if (toolIdx >= 0) { world.tool = TOOLS[toolIdx].key; sfx.buy(); return; }
    // Seed quick-pick: q/w/e/r select a crop.
    const cropIdx = ['q', 'w', 'e', 'r'].indexOf(k);
    if (cropIdx >= 0) { world.selectedCrop = CROP_KEYS[cropIdx]; world.tool = 'plant'; }
  });
}

function handleClick(world, x, y) {
  if (world.screen === 'title') { world.screen = 'play'; sfx.day(); return; }
  if (world.screen === 'season') { advanceSeason(world); return; }
  if (world.screen === 'over') { restart(world); return; }
  if (world.screen === 'pause') { world.screen = 'play'; return; }
  if (world.screen !== 'play') return;

  const toolIdx = toolIndexAt(x, y);
  if (toolIdx >= 0) { world.tool = TOOLS[toolIdx].key; sfx.buy(); return; }
  const shopIdx = shopIndexAt(x, y);
  if (shopIdx >= 0) { buySeed(world, CROP_KEYS[shopIdx]); return; }
  if (inEndDayBtn(world, x, y)) { endDay(world); return; }
  const plotIdx = plotIndexAt(x, y);
  if (plotIdx >= 0) useTool(world, plotIdx);
}
