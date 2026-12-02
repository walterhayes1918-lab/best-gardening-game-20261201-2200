// render.js — Sunpatch Garden: all Canvas 2D drawing. One draw(world) per frame.
// Layout mirrors world.js plotRect: garden x 262..1268, plots 228x160, gaps 23/21.
import {
  W, H, HUD_H, SIDE_W, BOTTOM_H, GARDEN, PLOT_COLS, PLOT_ROWS, PLOT_W, PLOT_H,
  PLOT_GAP_X, PLOT_GAP_Y, CROPS, CROP_KEYS, SEASONS, DAYS_PER_SEASON, TOOLS,
  WATER_TANK, dayLabel,
} from './config.js';
import { plotAt, stageOf, isRipe, scoreOf, seasonGoal } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// --- background ----------------------------------------------------------

function drawSky(ctx, world) {
  const s = SEASONS[world.seasonIdx];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, s.skyTop);
  g.addColorStop(0.55, s.skyBot);
  g.addColorStop(1, s.grass);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Sun with rays.
  const sx = 1120, sy = 74;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.fillStyle = s.sun;
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(7, -58); ctx.lineTo(-7, -58); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff8d0';
  ctx.beginPath(); ctx.arc(-8, -8, 12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Clouds drift with world time (deterministic for a fixed time).
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 397 + world.time * 9) % 1500) - 110;
    const cy = 34 + i * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 38, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36, cy + 7, 34, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling hills behind the garden.
  ctx.fillStyle = s.grassDark;
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(320, 96, 640, 142);
  ctx.quadraticCurveTo(960, 184, 1280, 128);
  ctx.lineTo(1280, 210); ctx.lineTo(0, 210); ctx.closePath(); ctx.fill();

  // Wooden fence along the back of the garden.
  ctx.fillStyle = '#b98a56';
  ctx.fillRect(GARDEN.x - 14, 150, GARDEN.w + 28, 8);
  ctx.fillStyle = '#a87c4c';
  for (let x = GARDEN.x - 6; x < GARDEN.x + GARDEN.w + 6; x += 46) {
    ctx.fillRect(x, 138, 12, 34);
    ctx.beginPath(); ctx.moveTo(x, 138); ctx.lineTo(x + 6, 130); ctx.lineTo(x + 12, 138); ctx.closePath(); ctx.fill();
  }

  // Grass field under everything.
  ctx.fillStyle = s.grass;
  ctx.fillRect(0, 168, W, H - 168);
  // Grass tufts (seeded positions, stable per season).
  ctx.strokeStyle = 'rgba(0,0,0,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const gx = (i * 173 + 41) % 1280;
    const gy = 200 + ((i * 89) % 500);
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8); ctx.moveTo(gx + 4, gy); ctx.lineTo(gx + 7, gy - 9); ctx.stroke();
  }
}

// --- garden beds ---------------------------------------------------------

function drawCrop(ctx, plot, cx, cy, t) {
  const crop = CROPS[plot.crop];
  const stage = stageOf(plot);
  const sway = Math.sin(t * 1.6 + cx * 0.02) * (stage >= 2 ? 2.5 : 1);
  ctx.save();
  ctx.translate(cx + sway, cy);

  if (plot.withered) {
    // Drooping brown plant.
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-14, -18, -26, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(12, -22, 24, -12); ctx.stroke();
    ctx.fillStyle = '#a98a4f';
    ctx.beginPath(); ctx.ellipse(-26, -8, 10, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(24, -12, 10, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  if (stage === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = '#e8d9a0';
    for (const dx of [-16, 0, 16]) { ctx.beginPath(); ctx.arc(dx, -4, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    return;
  }
  if (stage === 1) {
    // Sprout: two small leaves.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-8, -10, 9, 5, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, -10, 9, 5, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = crop.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.stroke();
    ctx.restore();
    return;
  }

  const scale = stage === 2 ? 0.85 : stage === 3 ? 1.1 : 1.35;
  ctx.scale(scale, scale);
  if (plot.crop === 'lettuce') {
    ctx.fillStyle = crop.dark;
    ctx.beginPath(); ctx.arc(-16, -14, 20, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -14, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.arc(-10, -20, 20, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, -20, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(0, -24, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(-8, -32, 8, 0, Math.PI * 2); ctx.fill();
  } else if (plot.crop === 'carrot') {
    ctx.fillStyle = crop.leaf;
    for (const a of [-0.7, -0.25, 0.25, 0.7]) {
      ctx.beginPath(); ctx.ellipse(Math.sin(a) * 16, -26 - Math.abs(Math.cos(a)) * 8, 7, 16, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.moveTo(-13, -12); ctx.lineTo(13, -12); ctx.lineTo(0, 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d96a12'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, -2); ctx.lineTo(6, -2); ctx.moveTo(-5, 6); ctx.lineTo(4, 6); ctx.stroke();
  } else if (plot.crop === 'tomato') {
    ctx.strokeStyle = crop.dark; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-14, -22, 16, 8, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(15, -28, 16, 8, 0.5, 0, Math.PI * 2); ctx.fill();
    const n = stage >= 4 ? 3 : stage === 3 ? 2 : 1;
    ctx.fillStyle = crop.fruit;
    const spots = [[-12, -12], [12, -14], [0, -30]];
    for (let i = 0; i < n; i++) {
      ctx.beginPath(); ctx.arc(spots[i][0], spots[i][1], stage >= 4 ? 11 : 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath(); ctx.arc(spots[i][0] - 3, spots[i][1] - 3, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  } else if (plot.crop === 'pumpkin') {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-20, -18, 18, 9, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(20, -20, 18, 9, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(0, -8, 30, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d96a12'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -8, 18, 24, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -8, 7, 24, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = crop.dark; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.quadraticCurveTo(4, -38, 10, -36); ctx.stroke();
  }
  ctx.restore();

  if (stage === 4) {
    // Ripe sparkle.
    const tw = 0.5 + 0.5 * Math.sin(t * 5 + cx);
    ctx.save();
    ctx.globalAlpha = 0.4 + 0.6 * tw;
    ctx.fillStyle = '#fff6a0';
    const sx = cx + 34, sy = cy - 44;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 8); ctx.lineTo(sx + 2.5, sy - 2.5); ctx.lineTo(sx + 8, sy); ctx.lineTo(sx + 2.5, sy + 2.5);
    ctx.lineTo(sx, sy + 8); ctx.lineTo(sx - 2.5, sy + 2.5); ctx.lineTo(sx - 8, sy); ctx.lineTo(sx - 2.5, sy - 2.5);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawPlot(ctx, world, idx) {
  const col = idx % PLOT_COLS, row = Math.floor(idx / PLOT_COLS);
  const x = GARDEN.x + col * (PLOT_W + PLOT_GAP_X);
  const y = GARDEN.y + row * (PLOT_H + PLOT_GAP_Y);
  const plot = world.plots[idx];
  const hovered = world.mouse.overPlot === idx && world.screen === 'play';

  // Bed frame (wood) + soil.
  ctx.fillStyle = '#8a6b42';
  rr(ctx, x - 6, y - 6, PLOT_W + 12, PLOT_H + 12, 12); ctx.fill();
  ctx.fillStyle = '#a87c4c';
  rr(ctx, x - 6, y - 6, PLOT_W + 12, 10, 5); ctx.fill();
  const moist = plot.moisture / 100;
  const soil = plot.moisture > MOISTURE_SOIL ? '#5a3f28' : '#7d5636';
  ctx.fillStyle = soil;
  rr(ctx, x, y, PLOT_W, PLOT_H, 9); ctx.fill();
  // Soil speckles for texture.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 14; i++) {
    const sx = x + 14 + ((i * 67 + 11) % (PLOT_W - 28));
    const sy = y + 12 + ((i * 41 + 7) % (PLOT_H - 24));
    ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // Soil rows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 3;
  for (let r = 1; r < 4; r++) {
    ctx.beginPath(); ctx.moveTo(x + 12, y + (PLOT_H / 4) * r); ctx.lineTo(x + PLOT_W - 12, y + (PLOT_H / 4) * r); ctx.stroke();
  }
  // Moisture sheen.
  if (plot.moisture > 15) {
    ctx.fillStyle = `rgba(90,140,220,${0.05 + moist * 0.10})`;
    rr(ctx, x, y, PLOT_W, PLOT_H, 9); ctx.fill();
  }

  // A bed holds a row of plants, not one lonely sprout.
  if (plot.crop) {
    const stage = stageOf(plot);
    const baseY = y + PLOT_H - 30;
    if (stage <= 1) {
      for (const dx of [-58, 0, 58]) drawCrop(ctx, plot, x + PLOT_W / 2 + dx, baseY, world.time);
    } else if (plot.crop === 'pumpkin') {
      drawCrop(ctx, plot, x + PLOT_W / 2 - 48, baseY, world.time);
      drawCrop(ctx, plot, x + PLOT_W / 2 + 48, baseY, world.time);
    } else {
      drawCrop(ctx, plot, x + PLOT_W / 2 - 62, baseY + 4, world.time);
      drawCrop(ctx, plot, x + PLOT_W / 2, baseY, world.time);
      drawCrop(ctx, plot, x + PLOT_W / 2 + 62, baseY + 4, world.time);
    }
  }

  // Weeds: spiky tufts at the corners.
  if (plot.weed) {
    ctx.strokeStyle = '#2f6b2a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const [wx, wy] of [[x + 26, y + 30], [x + PLOT_W - 26, y + PLOT_H - 30], [x + 40, y + PLOT_H - 26]]) {
      ctx.beginPath();
      ctx.moveTo(wx, wy); ctx.lineTo(wx - 8, wy - 18);
      ctx.moveTo(wx, wy); ctx.lineTo(wx, wy - 22);
      ctx.moveTo(wx, wy); ctx.lineTo(wx + 8, wy - 18);
      ctx.stroke();
    }
    text(ctx, 'WEEDS!', x + PLOT_W / 2, y + 18, 13, '#ffe08a', 'center');
  }

  // Pest: dark aphid with a warning bubble.
  if (plot.pest) {
    const px = x + PLOT_W - 42, py = y + 34 + Math.sin(world.time * 6) * 2;
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath(); ctx.ellipse(px, py, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px - 10, py - 2, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2;
    for (let l = 0; l < 3; l++) {
      ctx.beginPath(); ctx.moveTo(px - 4 + l * 4, py + 6); ctx.lineTo(px - 8 + l * 5, py + 14); ctx.stroke();
    }
    ctx.fillStyle = '#ff5a4a';
    ctx.beginPath(); ctx.arc(px + 14, py - 16, 11, 0, Math.PI * 2); ctx.fill();
    text(ctx, '!', px + 14, py - 15, 14, '#fff', 'center');
  }

  // Withered label.
  if (plot.withered) text(ctx, 'WITHERED — hoe it!', x + PLOT_W / 2, y + 18, 13, '#ffcf9a', 'center');

  // Growth progress bar under a growing crop.
  if (plot.crop && !plot.withered && plot.progress < 1) {
    const bw = 120;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    rr(ctx, x + (PLOT_W - bw) / 2, y + PLOT_H - 14, bw, 8, 4); ctx.fill();
    ctx.fillStyle = '#8ed96a';
    rr(ctx, x + (PLOT_W - bw) / 2, y + PLOT_H - 14, bw * plot.progress, 8, 4); ctx.fill();
  }
  if (isRipe(plot)) {
    ctx.fillStyle = 'rgba(255,217,74,0.92)';
    rr(ctx, x + PLOT_W / 2 - 52, y + PLOT_H - 34, 104, 22, 11); ctx.fill();
    text(ctx, 'READY!', x + PLOT_W / 2, y + PLOT_H - 23, 13, '#5a3a00', 'center');
  }

  // Hover outline.
  if (hovered) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    rr(ctx, x - 3, y - 3, PLOT_W + 6, PLOT_H + 6, 12); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,217,74,0.9)'; ctx.lineWidth = 2;
    rr(ctx, x - 6, y - 6, PLOT_W + 12, PLOT_H + 12, 14); ctx.stroke();
  }
}
const MOISTURE_SOIL = 40;

// --- HUD -----------------------------------------------------------------

function drawHUD(ctx, world) {
  const season = SEASONS[world.seasonIdx];
  // Bar.
  ctx.fillStyle = 'rgba(38,52,28,0.92)';
  ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(0, HUD_H - 3, W, 3);

  // Coins.
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath(); ctx.arc(30, 32, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.beginPath(); ctx.arc(30, 32, 10, 0, Math.PI * 2); ctx.fill();
  text(ctx, '¢', 30, 33, 15, '#ffd94a', 'center');
  text(ctx, `${world.coins}`, 52, 33, 26, '#fff', 'left');
  text(ctx, 'coins', 52, 52, 11, '#cfe3b8', 'left');

  // Day + season.
  text(ctx, dayLabel(world), 168, 26, 20, '#fff', 'left');
  text(ctx, `Season ${world.seasonIdx + 1} of 4`, 168, 48, 12, '#cfe3b8', 'left');

  // Season calendar strip: 5 day cells.
  const calX = 330, calY = 14, cell = 34;
  text(ctx, 'CALENDAR', calX, 10, 10, '#cfe3b8', 'left');
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const cx = calX + (d - 1) * (cell + 6);
    const isToday = d === world.dayInSeason;
    const done = d < world.dayInSeason;
    ctx.fillStyle = isToday ? '#ffd94a' : done ? '#7cc46a' : 'rgba(255,255,255,0.16)';
    rr(ctx, cx, calY + 8, cell, cell, 7); ctx.fill();
    if (done) text(ctx, '✓', cx + cell / 2, calY + 26, 15, '#fff', 'center');
    else text(ctx, `${d}`, cx + cell / 2, calY + 26, 15, isToday ? '#5a3a00' : '#fff', 'center');
  }
  text(ctx, season.name, calX + DAYS_PER_SEASON * (cell + 6) + 8, 33, 16, '#ffe9a8', 'left');

  // Goal progress bar.
  const gx = 620, gw = 300;
  text(ctx, 'SEASON GOAL', gx, 14, 11, '#cfe3b8', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, gx, 24, gw, 20, 10); ctx.fill();
  const frac = Math.min(1, world.earnedThisSeason / seasonGoal(world));
  ctx.fillStyle = frac >= 1 ? '#7cc46a' : '#ffd94a';
  rr(ctx, gx, 24, Math.max(20, gw * frac), 20, 10); ctx.fill();
  text(ctx, `${world.earnedThisSeason} / ${seasonGoal(world)}`, gx + gw / 2, 35, 14, '#fff', 'center');
  text(ctx, frac >= 1 ? 'GOAL MET!' : 'coins earned', gx, 54, 11, '#cfe3b8', 'left');

  // Water tank.
  const wx = 950;
  text(ctx, 'WELL', wx, 14, 11, '#cfe3b8', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, wx, 24, 110, 20, 10); ctx.fill();
  ctx.fillStyle = '#5fb2ef';
  rr(ctx, wx, 24, Math.max(20, 110 * (world.water / WATER_TANK)), 20, 10); ctx.fill();
  text(ctx, `${Math.round(world.water)}`, wx + 55, 35, 14, '#fff', 'center');
  text(ctx, 'refills each morning', wx, 54, 11, '#cfe3b8', 'left');

  // Harvests.
  ctx.fillStyle = '#ff9a1f';
  ctx.beginPath(); ctx.arc(1108, 32, 15, 0, Math.PI * 2); ctx.fill();
  text(ctx, '🧺', 1108, 33, 15, '#fff', 'center');
  text(ctx, `${world.harvests}`, 1130, 33, 24, '#fff', 'left');
  text(ctx, 'harvests', 1130, 52, 11, '#cfe3b8', 'left');

  // Score.
  text(ctx, `SCORE ${scoreOf(world)}`, 1236, 33, 18, '#ffe9a8', 'right');
}

// --- sidebar ---------------------------------------------------------------

function drawToolIcon(ctx, key, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (key === 'plant') {
    ctx.strokeStyle = '#3f8f2f'; ctx.fillStyle = '#69b84a';
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -8); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-6, -8, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, -8, 7, 4, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6b42';
    ctx.beginPath(); ctx.moveTo(-10, 8); ctx.lineTo(10, 8); ctx.stroke();
  } else if (key === 'water') {
    // Watering can.
    ctx.fillStyle = '#5fb2ef'; ctx.strokeStyle = '#2f7dc2';
    ctx.beginPath(); ctx.ellipse(0, 2, 11, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, -2); ctx.quadraticCurveTo(-18, -10, -16, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-16, -14); ctx.lineTo(-20, -10); ctx.stroke();
    ctx.fillStyle = '#7cc7f5';
    ctx.beginPath(); ctx.arc(12, -4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5fb2ef';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-20 + i * 3, -6); ctx.lineTo(-21 + i * 3, 4); ctx.stroke(); }
  } else if (key === 'hoe') {
    ctx.strokeStyle = '#8a6b42';
    ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(8, -8); ctx.stroke();
    ctx.strokeStyle = '#9aa0a6';
    ctx.beginPath(); ctx.moveTo(8, -8); ctx.lineTo(14, -2); ctx.lineTo(10, 2); ctx.lineTo(4, -4); ctx.closePath(); ctx.stroke();
  } else if (key === 'harvest') {
    ctx.strokeStyle = '#8a6b42';
    ctx.beginPath(); ctx.arc(0, 4, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(10, 4); ctx.stroke();
    ctx.fillStyle = '#e8442e';
    ctx.beginPath(); ctx.arc(-4, -4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5, -6, 5, 0, Math.PI * 2); ctx.fill();
  } else if (key === 'spray') {
    ctx.fillStyle = '#9aa0a6';
    ctx.fillRect(-6, -8, 12, 16);
    ctx.fillStyle = '#5fb2ef';
    ctx.fillRect(-8, 8, 16, 4);
    ctx.strokeStyle = '#5fb2ef';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-6 + i * 6, -8); ctx.lineTo(-8 + i * 6, -16); ctx.stroke(); }
  }
  ctx.restore();
}

function drawSidebar(ctx, world) {
  ctx.fillStyle = 'rgba(38,52,28,0.88)';
  ctx.fillRect(0, HUD_H, SIDE_W, H - HUD_H - BOTTOM_H);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(SIDE_W - 3, HUD_H, 3, H - HUD_H - BOTTOM_H);

  let y = HUD_H + 12;
  text(ctx, 'TOOLS  (keys 1–5)', 18, y + 8, 13, '#ffe9a8', 'left');
  y += 26;
  TOOLS.forEach((tool, i) => {
    const ty = y + i * 42;
    const active = world.tool === tool.key;
    ctx.fillStyle = active ? '#ffd94a' : 'rgba(255,255,255,0.10)';
    rr(ctx, 14, ty, SIDE_W - 28, 37, 9); ctx.fill();
    drawToolIcon(ctx, tool.key, 38, ty + 19, 24);
    text(ctx, tool.name, 60, ty + 13, 15, active ? '#5a3a00' : '#fff', 'left');
    text(ctx, tool.hint, 60, ty + 28, 11, active ? '#7a5a20' : '#cfe3b8', 'left');
    ctx.fillStyle = active ? '#5a3a00' : 'rgba(255,255,255,0.5)';
    rr(ctx, SIDE_W - 46, ty + 9, 20, 19, 5); ctx.fill();
    text(ctx, tool.hotkey, SIDE_W - 36, ty + 19, 13, active ? '#ffd94a' : '#fff', 'center');
  });

  y += TOOLS.length * 42 + 10;
  text(ctx, 'SEED SHOP  (click to buy & select)', 18, y + 8, 13, '#ffe9a8', 'left');
  y += 26;
  CROP_KEYS.forEach((key) => {
    const crop = CROPS[key];
    const cy = y;
    const selected = world.selectedCrop === key;
    const afford = world.coins >= crop.cost;
    ctx.fillStyle = selected ? 'rgba(255,217,74,0.25)' : 'rgba(255,255,255,0.08)';
    rr(ctx, 14, cy, SIDE_W - 28, 56, 9); ctx.fill();
    if (selected) { ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 2; rr(ctx, 14, cy, SIDE_W - 28, 56, 9); ctx.stroke(); }
    // Mini crop icon: draw a tiny mature plant.
    ctx.save(); ctx.translate(40, cy + 32); ctx.scale(0.55, 0.55);
    drawCrop(ctx, { crop: key, progress: 1, withered: false }, 0, 0, world.time);
    ctx.restore();
    text(ctx, crop.name, 66, cy + 15, 15, '#fff', 'left');
    text(ctx, crop.blurb + (crop.favSeason === world.seasonIdx ? '  ★×1.5' : ''), 66, cy + 32, 11, crop.favSeason === world.seasonIdx ? '#ffd94a' : '#cfe3b8', 'left');
    text(ctx, `${crop.cost}¢`, 66, cy + 47, 12, afford ? '#ffd94a' : '#ff8a7a', 'left');
    text(ctx, `×${world.seeds[key] || 0}`, SIDE_W - 30, cy + 18, 17, '#fff', 'right');
    text(ctx, `sell ${crop.sell}¢`, SIDE_W - 30, cy + 40, 11, '#cfe3b8', 'right');
    y += 58;
  });

  // Inventory summary.
  const iy = y + 4;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  rr(ctx, 14, iy, SIDE_W - 28, 54, 9); ctx.fill();
  text(ctx, 'HARVEST BASKET', 26, iy + 14, 12, '#ffe9a8', 'left');
  text(ctx, `${world.harvests} crops picked · ${world.earnedTotal}¢ earned`, 26, iy + 34, 13, '#fff', 'left');
  text(ctx, world.rainToday ? '☂ Rain fell last night' : '☀ No rain last night', 26, iy + 50, 12, '#cfe3b8', 'left');
}

// --- bottom bar ------------------------------------------------------------

function drawBottom(ctx, world) {
  ctx.fillStyle = 'rgba(38,52,28,0.92)';
  ctx.fillRect(0, H - BOTTOM_H, W, BOTTOM_H);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(0, H - BOTTOM_H, W, 3);
  const msg = world.messageT > 0 || world.screen === 'play' ? world.message : 'Click a bed to use your tool.';
  text(ctx, msg, 20, H - BOTTOM_H + 26, 16, '#fff', 'left');
  text(ctx, '1–5 tools · Space end day · P pause · R restart · M mute', 20, H - BOTTOM_H + 56, 13, '#cfe3b8', 'left');

  // End Day button.
  const bx = W - 210, by = H - BOTTOM_H + 14, bw = 190, bh = 52;
  ctx.fillStyle = world.screen === 'play' ? '#ffd94a' : 'rgba(255,255,255,0.18)';
  rr(ctx, bx, by, bw, bh, 12); ctx.fill();
  text(ctx, 'END DAY  ⏰', bx + bw / 2, by + bh / 2, 20, world.screen === 'play' ? '#5a3a00' : '#ccc', 'center');
  world.endDayBtn = { x: bx, y: by, w: bw, h: bh };
}

// --- ambient critters ------------------------------------------------------

function drawCritters(ctx, world) {
  // Butterflies.
  for (let i = 0; i < 2; i++) {
    const bx = 420 + i * 380 + Math.sin(world.time * 0.5 + i * 2) * 60;
    const by = 210 + Math.sin(world.time * 0.9 + i * 3) * 24;
    const flap = Math.sin(world.time * 12 + i) * 0.5;
    ctx.save(); ctx.translate(bx, by);
    ctx.fillStyle = i ? '#ff9ecf' : '#ffd94a';
    ctx.beginPath(); ctx.ellipse(-5, 0, 7, 5 + flap * 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5, 0, 7, 5 + flap * 4, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Bee near a ripe crop.
  const ripe = world.plots.findIndex((p) => isRipe(p));
  if (ripe >= 0) {
    const col = ripe % PLOT_COLS, row = Math.floor(ripe / PLOT_COLS);
    const bx = GARDEN.x + col * (PLOT_W + PLOT_GAP_X) + PLOT_W / 2 + Math.sin(world.time * 3) * 26;
    const by = GARDEN.y + row * (PLOT_H + PLOT_GAP_Y) + 20 + Math.cos(world.time * 2.4) * 10;
    ctx.fillStyle = '#ffcf2e';
    ctx.beginPath(); ctx.ellipse(bx, by, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx - 2, by - 4); ctx.lineTo(bx - 2, by + 4); ctx.moveTo(bx + 2, by - 4); ctx.lineTo(bx + 2, by + 4); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.ellipse(bx - 2, by - 7, 5, 3, -0.4, 0, Math.PI * 2); ctx.stroke();
  }
}

// --- particles & floaters --------------------------------------------------

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const a = 1 - p.t / p.life;
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(95,178,239,${a})`;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * 0.6, p.size, 0, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,246,160,${a})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'leaf') {
      ctx.fillStyle = `rgba(105,184,74,${a})`;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size, p.size * 0.5, p.vx * 0.01, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255,255,255,${a * 0.8})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size + 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const f of world.floaters) {
    const a = 1 - f.t / f.life;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = 'bold 20px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

// --- cursor (watering can in hand) ------------------------------------------

function drawCursor(ctx, world) {
  if (world.screen !== 'play') return;
  const { x, y } = world.mouse;
  if (world.tool === 'water') {
    ctx.save();
    ctx.translate(x, y);
    // Watering can, tilted as if held.
    ctx.rotate(-0.25);
    ctx.fillStyle = '#4a90d9'; ctx.strokeStyle = '#2f6db0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, -4); ctx.quadraticCurveTo(-36, -16, -34, -26); ctx.stroke();
    ctx.fillStyle = '#7cc7f5';
    ctx.beginPath(); ctx.arc(24, -6, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Droplets while watering.
    if (world.mouse.down || world.wateringFx > 0) {
      ctx.fillStyle = 'rgba(95,178,239,0.9)';
      for (let i = 0; i < 6; i++) {
        const dx = -34 + i * 5 + Math.sin(world.time * 8 + i) * 2;
        const dy = -14 + ((world.time * 120 + i * 22) % 46);
        ctx.beginPath(); ctx.ellipse(dx, dy, 2.5, 4, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else {
    // Small hand pointer ring for other tools.
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  }
}

// --- overlays ---------------------------------------------------------------

function dim(ctx, alpha) { ctx.fillStyle = `rgba(20,32,16,${alpha})`; ctx.fillRect(0, 0, W, H); }

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(255,251,235,0.97)';
  rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 18); ctx.stroke();
}

function drawTitle(ctx, world) {
  dim(ctx, 0.45);
  panel(ctx, 300, 90, 680, 500);
  text(ctx, '☀ SUNPATCH GARDEN ☀', 640, 140, 40, '#3f8f2f', 'center');
  text(ctx, 'Grow it. Water it. Sell it. Beat the season!', 640, 182, 18, '#7a5a20', 'center');
  const lines = [
    '🌱  Plant seeds in the beds — 4 crops, each with its own pace and price.',
    '💧  Water with the can (tool 2). Crops only grow while the soil is damp.',
    '🌿  Hoe weeds and spray aphids before they ruin your harvest.',
    '🗓  Each season lasts 5 days. Earn the goal coins before it ends!',
    '⭐  Season favourites sell for ×1.5 — plant what the season loves.',
  ];
  lines.forEach((l, i) => text(ctx, l, 340, 232 + i * 34, 17, '#4a3220', 'left'));
  text(ctx, 'Tools: 1 Plant · 2 Water · 3 Hoe · 4 Harvest · 5 Spray', 640, 424, 16, '#3f8f2f', 'center');
  text(ctx, 'Space = End Day · P = Pause · M = Mute', 640, 452, 15, '#7a5a20', 'center');
  const pulse = 0.85 + 0.15 * Math.sin(world.time * 4);
  ctx.save(); ctx.globalAlpha = pulse;
  ctx.fillStyle = '#e8442e';
  rr(ctx, 470, 486, 340, 56, 14); ctx.fill();
  text(ctx, 'CLICK OR PRESS SPACE TO START', 640, 515, 18, '#fff', 'center');
  ctx.restore();
  text(ctx, 'A tiny garden, a whole season of choices.', 640, 568, 13, '#8a6b42', 'center');
}

function drawPause(ctx, world) {
  dim(ctx, 0.5);
  panel(ctx, 440, 250, 400, 180);
  text(ctx, '⏸  PAUSED', 640, 300, 34, '#3f8f2f', 'center');
  text(ctx, 'Press P or click to keep gardening', 640, 350, 16, '#7a5a20', 'center');
  text(ctx, 'R restarts the season · M mutes sound', 640, 382, 14, '#8a6b42', 'center');
}

function drawSeason(ctx, world) {
  const r = world.seasonResult;
  dim(ctx, 0.45);
  panel(ctx, 340, 130, 600, 440);
  text(ctx, `${r.seasonName} Complete!`, 640, 180, 38, '#3f8f2f', 'center');
  const stars = '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars);
  text(ctx, stars, 640, 232, 44, '#ffb400', 'center');
  text(ctx, `You earned ${r.earned} coins — goal was ${r.goal}.`, 640, 292, 20, '#4a3220', 'center');
  text(ctx, 'Season bonus: +15 coins', 640, 326, 18, '#7a5a20', 'center');
  text(ctx, `Next up: ${SEASONS[world.seasonIdx].name} — goal ${seasonGoal(world)} coins.`, 640, 360, 17, '#4a3220', 'center');
  text(ctx, `Favourite crop: ${CROPS[CROP_KEYS.find((k) => CROPS[k].favSeason === world.seasonIdx)].name} sells ×1.5`, 640, 392, 15, '#3f8f2f', 'center');
  const pulse = 0.85 + 0.15 * Math.sin(world.time * 4);
  ctx.save(); ctx.globalAlpha = pulse;
  ctx.fillStyle = '#3f8f2f';
  rr(ctx, 470, 430, 340, 56, 14); ctx.fill();
  text(ctx, 'CONTINUE  →', 640, 459, 20, '#fff', 'center');
  ctx.restore();
  text(ctx, 'Press Space or click', 640, 516, 14, '#8a6b42', 'center');
}

function drawOver(ctx, world) {
  const r = world.gameResult;
  dim(ctx, 0.55);
  panel(ctx, 320, 110, 640, 500);
  if (r.won) {
    text(ctx, '🎉  GARDEN MASTER!  🎉', 640, 168, 36, '#3f8f2f', 'center');
    text(ctx, 'You beat all four seasons!', 640, 210, 18, '#7a5a20', 'center');
  } else {
    text(ctx, '🥀  SEASON FAILED', 640, 168, 36, '#c0392b', 'center');
    text(ctx, 'The season ended before its goal was met.', 640, 210, 18, '#7a5a20', 'center');
  }
  text(ctx, `FINAL SCORE  ${r.score}`, 640, 268, 30, '#4a3220', 'center');
  text(ctx, `Coins earned: ${world.earnedTotal}  ·  Harvests: ${world.harvests}`, 640, 316, 18, '#4a3220', 'center');
  text(ctx, `Crops planted: ${world.stats.planted}  ·  Weeds cleared: ${world.stats.weedsCleared}`, 640, 348, 16, '#7a5a20', 'center');
  text(ctx, `Pests chased off: ${world.stats.pestsCleared}  ·  Waterings: ${world.stats.watered}`, 640, 378, 16, '#7a5a20', 'center');
  const pulse = 0.85 + 0.15 * Math.sin(world.time * 4);
  ctx.save(); ctx.globalAlpha = pulse;
  ctx.fillStyle = '#3f8f2f';
  rr(ctx, 470, 430, 340, 56, 14); ctx.fill();
  text(ctx, 'PLAY AGAIN  (R)', 640, 459, 20, '#fff', 'center');
  ctx.restore();
  text(ctx, 'Thanks for playing Sunpatch Garden!', 640, 530, 14, '#8a6b42', 'center');
  text(ctx, 'Tip: plant the season favourite and water every morning.', 640, 556, 14, '#8a6b42', 'center');
}

// --- main draw --------------------------------------------------------------

export function draw(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((world.rng.next() - 0.5) * world.shake * 6, (world.rng.next() - 0.5) * world.shake * 6);
  }
  drawSky(ctx, world);
  drawCritters(ctx, world);
  for (let i = 0; i < world.plots.length; i++) drawPlot(ctx, world, i);
  drawParticles(ctx, world);
  drawHUD(ctx, world);
  drawSidebar(ctx, world);
  drawBottom(ctx, world);
  ctx.restore();

  if (world.screen === 'title') drawTitle(ctx, world);
  else if (world.screen === 'pause') drawPause(ctx, world);
  else if (world.screen === 'season') drawSeason(ctx, world);
  else if (world.screen === 'over') drawOver(ctx, world);

  drawCursor(ctx, world);
}
