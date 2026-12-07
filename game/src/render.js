// All drawing: galaxy, surface, HUD, panels, title/end screens.
import { CFG, ARCHETYPES, RARITY } from './config.js';
import { clamp, dist, fmtTime } from './random.js';
import { discoveryById } from './galaxy.js';
import { UPGRADES, upgradeCost } from './state.js';

const W = 1280, H = 720;
const NEBULA_COLORS = ['rgba(90,60,160,0.16)', 'rgba(30,110,140,0.15)', 'rgba(160,60,90,0.14)', 'rgba(60,90,180,0.15)'];

export function worldToScreen(state, x, y) {
  return { x: x - state.cam.x + W / 2, y: y - state.cam.y + H / 2 };
}
function bar(ctx, x, y, w, h, frac, color, bg = '#1c2433') {
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}
function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.font = (bold ? '700 ' : '') + size + 'px system-ui, sans-serif';
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function drawGalaxy(ctx, state) {
  const g = state.galaxy;
  ctx.fillStyle = '#04060f'; ctx.fillRect(0, 0, W, H);
  // Nebulae (screen-space, parallax by cam).
  for (const nb of g.nebulae) {
    const p = worldToScreen(state, nb.x, nb.y);
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, nb.r);
    grad.addColorStop(0, NEBULA_COLORS[nb.hue]); grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(p.x, p.y, nb.r, 0, 6.29); ctx.fill();
  }
  // Stars.
  for (const s of g.stars) {
    const p = worldToScreen(state, s.x, s.y);
    if (p.x < -4 || p.x > W + 4 || p.y < -4 || p.y > H + 4) continue;
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(state.time * 1.4 + s.tw);
    ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(p.x, p.y, s.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Route lines: home base links to nearest neighbours (charted lanes).
  ctx.strokeStyle = 'rgba(127,212,255,0.10)'; ctx.lineWidth = 1;
  const home = g.nodes[0];
  for (const n of g.nodes) {
    if (!n.revealed || n.id === 0) continue;
    const a = worldToScreen(state, home.x, home.y), b = worldToScreen(state, n.x, n.y);
    if (dist(home.x, home.y, n.x, n.y) < 1500) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  // Hazards.
  for (const h of g.hazards) {
    const p = worldToScreen(state, h.x, h.y);
    if (p.x < -30 || p.x > W + 30 || p.y < -30 || p.y > H + 30) continue;
    ctx.fillStyle = '#6b6257'; ctx.beginPath(); ctx.arc(p.x, p.y, h.r, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#8a8072'; ctx.beginPath(); ctx.arc(p.x - h.r * 0.3, p.y - h.r * 0.3, h.r * 0.45, 0, 6.29); ctx.fill();
  }
  // Nodes.
  for (const n of g.nodes) {
    if (!n.revealed) continue;
    const p = worldToScreen(state, n.x, n.y);
    if (p.x < -120 || p.x > W + 120 || p.y < -120 || p.y > H + 120) continue;
    drawNode(ctx, state, n, p);
  }
  // Echo pulse ring.
  if (state.pulse) {
    const c = worldToScreen(state, state.ship.x, state.ship.y);
    const frac = state.pulse.r / state.pulse.max;
    ctx.strokeStyle = `rgba(201,139,255,${0.9 * (1 - frac)})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(c.x, c.y, state.pulse.r, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = `rgba(127,212,255,${0.5 * (1 - frac)})`; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(c.x, c.y, state.pulse.r * 0.92, 0, 6.29); ctx.stroke();
  }
  // Nav target line.
  if (state.navTarget !== null) {
    const n = g.nodes[state.navTarget];
    if (n) {
      const a = worldToScreen(state, state.ship.x, state.ship.y), b = worldToScreen(state, n.x, n.y);
      ctx.strokeStyle = 'rgba(255,179,71,0.75)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
      text(ctx, `${n.name} · ${Math.round(dist(state.ship.x, state.ship.y, n.x, n.y))}u`, (a.x + b.x) / 2, (a.y + b.y) / 2 - 10, 13, '#ffb347', 'center');
    }
  }
  // Ship + flame particles.
  for (const pt of state.particles) {
    const p = worldToScreen(state, pt.x, pt.y);
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(p.x, p.y, pt.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawShip(ctx, state);
  // Scan progress ring on the node being scanned.
  if (state.scan) {
    const n = g.nodes[state.scan.nodeId];
    const p = worldToScreen(state, n.x, n.y);
    ctx.strokeStyle = '#7fd4ff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(p.x, p.y, n.r + 16, -Math.PI / 2, -Math.PI / 2 + state.scan.progress * 6.283); ctx.stroke();
    text(ctx, `SCANNING ${Math.round(state.scan.progress * 100)}%`, p.x, p.y - n.r - 30, 14, '#7fd4ff', 'center', true);
  }
}

function drawNode(ctx, state, n, p) {
  // Glow.
  const glow = ctx.createRadialGradient(p.x, p.y, n.r * 0.4, p.x, p.y, n.r * 2.1);
  glow.addColorStop(0, n.color + '55'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, n.r * 2.1, 0, 6.29); ctx.fill();
  if (n.kind === 'base') {
    ctx.fillStyle = '#223349'; ctx.fillRect(p.x - 34, p.y - 12, 68, 24);
    ctx.fillStyle = '#7fd4ff'; ctx.fillRect(p.x - 34, p.y - 12, 68, 4);
    ctx.fillStyle = '#ffb347'; ctx.fillRect(p.x - 8, p.y - 22, 16, 10);
  } else if (n.kind === 'belt' || n.kind === 'comet') {
    ctx.strokeStyle = n.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, n.r + 14, (n.r + 14) * 0.35, -0.4, 0, 6.29); ctx.stroke();
    ctx.fillStyle = n.color; ctx.beginPath(); ctx.arc(p.x, p.y, n.r * 0.55, 0, 6.29); ctx.fill();
  } else {
    const grad = ctx.createRadialGradient(p.x - n.r * 0.35, p.y - n.r * 0.35, 2, p.x, p.y, n.r);
    grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.25, n.color); grad.addColorStop(1, '#0a0a18');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(p.x, p.y, n.r, 0, 6.29); ctx.fill();
    if (n.kind === 'ruin' || n.kind === 'source') {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.strokeRect(p.x - 7, p.y - 7, 14, 14);
      ctx.beginPath(); ctx.moveTo(p.x - 7, p.y); ctx.lineTo(p.x + 7, p.y); ctx.stroke();
    }
    if (n.fragment && !n.scanned) {
      ctx.fillStyle = '#ffb347'; ctx.font = '700 18px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('◆', p.x, p.y - n.r - 12);
    }
  }
  // Label + status: clamped inside the viewport, clear of the minimap.
  // No label when the node is fully off-screen; a half-visible node at an
  // edge still gets its (clamped) label.
  if (p.x >= -n.r && p.x <= W + n.r && p.y >= -n.r && p.y <= H + n.r) {
  ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  const sub = n.scanned ? '✓ charted' : n.kind === 'source' ? 'SEALED — needs 3 fragments' : null;
  ctx.font = '11px system-ui, sans-serif';
  const subW = sub ? ctx.measureText(sub).width : 0;
  ctx.font = '700 13px system-ui, sans-serif';
  const half = Math.max(ctx.measureText(n.name).width, subW) / 2 + 6;
  let lx = clamp(p.x, half + 8, W - half - 8);
  let ly = p.y + n.r + 18, sy = p.y + n.r + 34;
  if (state.mode === 'galaxy') {
    // Minimap bg rect in drawHUD: x 1106..1272, y 566..700.
    const mm = { x: 1106, y: 566, w: 166, h: 134 };
    const hits = (x0, y0, x1, y1) => x0 < mm.x + mm.w && x1 > mm.x && y0 < mm.y + mm.h && y1 > mm.y;
    if (hits(lx - half, ly - 9, lx + half, sy + 9)) {
      if (p.y - n.r - 43 >= 72) { ly = p.y - n.r - 34; sy = p.y - n.r - 18; }
      else lx = clamp(mm.x - 8 - half, half + 8, W - half - 8);
    }
  }
  // Never let the label run into the bottom hints bar / viewport edge.
  if (sy + 9 > H - 30 && p.y - n.r - 43 >= 72) { ly = p.y - n.r - 34; sy = p.y - n.r - 18; }
  // Skip the label entirely if it would still intrude into the HUD top
  // bar (node peeking in from the top edge) or the bottom hints bar.
  if (ly - 9 >= 72 && sy + 9 <= H - 26) {
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(n.name, lx, ly);
  ctx.fillStyle = n.scanned ? '#8dff6a' : n.visited ? '#e8d27a' : '#dfe9f5';
  ctx.fillText(n.name, lx, ly);
  if (sub) text(ctx, sub, lx, sy, 11, n.scanned ? '#8dff6a' : '#c98bff', 'center');
  }
  }
}

function drawShip(ctx, state) {
  const c = worldToScreen(state, state.ship.x, state.ship.y);
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(state.ship.angle);
  if (state.ship.thrusting) {
    ctx.fillStyle = '#ff7a2f';
    ctx.beginPath(); ctx.moveTo(-12, -5); ctx.lineTo(-26 - Math.random() * 10, 0); ctx.lineTo(-12, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.moveTo(-12, -3); ctx.lineTo(-20 - Math.random() * 6, 0); ctx.lineTo(-12, 3); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#dfe9f5';
  ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-12, -11); ctx.lineTo(-7, 0); ctx.lineTo(-12, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7fd4ff'; ctx.beginPath(); ctx.arc(4, 0, 4, 0, 6.29); ctx.fill();
  ctx.restore();
  // Ship ring when idle near a node.
  ctx.strokeStyle = 'rgba(127,212,255,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(c.x, c.y, 24, 0, 6.29); ctx.stroke();
}

export function drawSurface(ctx, state) {
  const sf = state.surface;
  const node = state.galaxy.nodes[sf.nodeId];
  const arch = ARCHETYPES[node.arch];
  ctx.fillStyle = arch.sky; ctx.fillRect(0, 0, W, H);
  // Camera centred on probe.
  const camX = clamp(sf.px - W / 2, 0, CFG.surfaceSize - W);
  const camY = clamp(sf.py - H / 2, 0, CFG.surfaceSize - H);
  const sx = (x) => x - camX, sy = (y) => y - camY;
  // Ground with speckles (deterministic from node id).
  ctx.fillStyle = arch.ground; ctx.fillRect(0, 0, W, H);
  let a = (CFG.seed + node.id * 331) >>> 0;
  const rnd = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < 260; i += 1) {
    const x = rnd() * CFG.surfaceSize, y = rnd() * CFG.surfaceSize;
    if (x < camX - 10 || x > camX + W + 10 || y < camY - 10 || y > camY + H + 10) continue;
    ctx.fillStyle = rnd() < 0.5 ? arch.ground2 : arch.accent;
    ctx.globalAlpha = 0.35 + rnd() * 0.4;
    ctx.beginPath(); ctx.arc(sx(x), sy(y), 1 + rnd() * 3, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Hazard zones (storm / lava / ice cracks).
  for (const h of sf.hazards) {
    const hx0 = sx(h.x), hy0 = sy(h.y);
    if (hx0 < -h.r || hx0 > W + h.r || hy0 < -h.r || hy0 > H + h.r) continue;
    // Clamp the whole circle inside the visible frame (clear of the HUD
    // top bar 0..66 and the bottom hints bar 694..720) so the HAZARD
    // label at its centre can never clip at an edge.
    const hx = clamp(hx0, h.r + 8, W - h.r - 8);
    const hy = clamp(hy0, 66 + h.r + 8, H - 26 - h.r - 8);
    ctx.fillStyle = 'rgba(255,80,50,0.20)';
    ctx.beginPath(); ctx.arc(hx, hy, h.r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,120,70,0.8)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hx, hy, h.r, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, '⚠ HAZARD', hx, hy, 12, '#ff8a6a', 'center', true);
  }
  // Minerals.
  for (const m of sf.minerals) {
    if (m.taken) continue;
    ctx.fillStyle = '#e8d27a';
    ctx.beginPath(); ctx.moveTo(sx(m.x), sy(m.y) - 8); ctx.lineTo(sx(m.x) + 6, sy(m.y) + 5); ctx.lineTo(sx(m.x) - 6, sy(m.y) + 5); ctx.closePath(); ctx.fill();
  }
  // Survey points.
  const glyphs = { mineral: '⛏', ruin: '▣', signal: '≋' };
  for (const p of sf.points) {
    const px = sx(p.x), py = sy(p.y);
    ctx.strokeStyle = p.done ? '#8dff6a' : arch.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px, py, p.r + 6 * Math.sin(state.time * 2 + p.x), 0, 6.29); ctx.stroke();
    ctx.fillStyle = p.done ? '#8dff6a' : arch.accent;
    ctx.font = '700 22px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(p.done ? '✓' : glyphs[p.kind], px, py);
    text(ctx, p.done ? 'surveyed' : `${p.kind.toUpperCase()} — press E`, px, py + p.r + 20, 12, '#ffffff', 'center', true);
  }
  // Probe.
  const px = sx(sf.px), py = sy(sf.py);
  ctx.fillStyle = 'rgba(127,212,255,0.25)'; ctx.beginPath(); ctx.arc(px, py, 30, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#dfe9f5'; ctx.beginPath(); ctx.arc(px, py, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(px, py, 6, 0, 6.29); ctx.fill();
  ctx.fillStyle = arch.accent; ctx.beginPath(); ctx.arc(px, py, 3, 0, 6.29); ctx.fill();
  text(ctx, `${node.name} — ${arch.label} · survey ${sf.surveyed}/3`, 20, 96, 15, '#ffffff', 'left', true);
  text(ctx, 'WASD move · E survey · T lift off', 20, 120, 13, '#b8c4d0');
}

export function drawHUD(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(4,8,18,0.82)'; ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#7fd4ff'; ctx.fillRect(0, 64, W, 2);
  text(ctx, 'ECHOES OF THE VOID', 18, 20, 19, '#ffffff', 'left', true);
  text(ctx, state.mode === 'surface' ? 'SURFACE SURVEY' : 'GALAXY CHART', 18, 44, 12, '#7fd4ff');
  const bx = 330;
  bar(ctx, bx, 14, 130, 14, state.fuel / CFG.fuelMax, state.fuel < 25 ? '#ff5a4d' : '#ffb347');
  text(ctx, `FUEL ${Math.floor(state.fuel)}`, bx, 44, 12, '#ffb347', 'left', true);
  bar(ctx, bx + 150, 14, 130, 14, state.energy / CFG.energyMax, '#7fd4ff');
  text(ctx, `ENERGY ${Math.floor(state.energy)}`, bx + 150, 44, 12, '#7fd4ff', 'left', true);
  bar(ctx, bx + 300, 14, 130, 14, state.hull / (CFG.hullMax + 25 * state.upgrades.hull), '#8dff6a');
  text(ctx, `HULL ${Math.floor(state.hull)}`, bx + 300, 44, 12, '#8dff6a', 'left', true);
  text(ctx, `DATA ${Math.floor(state.data)}`, 800, 20, 15, '#ffffff', 'left', true);
  text(ctx, `◈ ${state.credits} cr`, 800, 44, 13, '#e8d27a');
  text(ctx, `CARGO ${state.cargo}/${state.cargoMax}`, 920, 20, 13, '#c98bff', 'left', true);
  text(ctx, `◆ ${state.fragments}/${CFG.fragmentsToWin} fragments`, 920, 44, 13, '#ffb347');
  text(ctx, `⏱ ${fmtTime(state.timeLeft)}`, 1140, 20, 16, state.timeLeft < 60 ? '#ff5a4d' : '#ffffff', 'left', true);
  text(ctx, `DISC ${state.discoveries.length}/18`, 1140, 44, 13, '#8dff6a');
  // Discovery log (right panel, galaxy mode).
  if (state.mode === 'galaxy') {
    ctx.fillStyle = 'rgba(4,8,18,0.78)'; ctx.fillRect(W - 300, 84, 284, 196);
    ctx.strokeStyle = 'rgba(127,212,255,0.4)'; ctx.strokeRect(W - 300.5, 84.5, 284, 196);
    text(ctx, '— EXPLORATION LOG —', W - 158, 102, 13, '#7fd4ff', 'center', true);
    let y = 124;
    const entries = state.log.slice(0, 6);
    if (entries.length === 0) text(ctx, 'No discoveries yet. Fire an', W - 286, y, 12, '#b8c4d0');
    if (entries.length === 0) text(ctx, 'echo pulse (SPACE) and fly on.', W - 286, y + 16, 12, '#b8c4d0');
    for (const e of entries) {
      const line = e.text.length > 40 ? e.text.slice(0, 40) + '…' : e.text;
      text(ctx, line, W - 286, y, 12, '#dfe9f5');
      y += 18;
    }
    // Minimap.
    const mw = 150, mh = 100, mx = W - 166, my = 574;
    ctx.fillStyle = 'rgba(4,8,18,0.78)'; ctx.fillRect(mx - 8, my - 8, mw + 16, mh + 26);
    for (const n of state.galaxy.nodes) {
      if (!n.revealed) continue;
      ctx.fillStyle = n.color;
      ctx.beginPath(); ctx.arc(mx + (n.x / CFG.worldW) * mw, my + (n.y / CFG.worldH) * mh, n.id === 0 ? 4 : 3, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(mx + (state.ship.x / CFG.worldW) * mw, my + (state.ship.y / CFG.worldH) * mh, 4, 0, 6.29); ctx.fill();
    text(ctx, 'GALAXY MAP', mx + mw / 2, my + mh + 8, 11, '#7fd4ff', 'center', true);
  }
  // Bottom hints.
  const hints = state.mode === 'surface'
    ? 'WASD move · E survey marker · T lift off (5 fuel) · P pause · M mute'
    : 'WASD / arrows thrust · SHIFT brake · SPACE echo pulse · hold E scan · F land / dock · click a star to auto-fly · U upgrades · P pause · M mute';
  ctx.fillStyle = 'rgba(4,8,18,0.7)'; ctx.fillRect(0, H - 26, W, 26);
  text(ctx, hints, 14, H - 13, 12, '#b8c4d0');
  // Banner + toast.
  if (performance.now() < state.bannerUntil && state.banner) {
    // Fully opaque: a node label behind the banner must never show through.
    ctx.fillStyle = '#040812'; ctx.fillRect(W / 2 - 260, 84, 520, 40);
    ctx.strokeStyle = '#ffb347'; ctx.strokeRect(W / 2 - 260.5, 84.5, 520, 40);
    text(ctx, state.banner, W / 2, 105, 16, '#ffb347', 'center', true);
  }
  if (performance.now() < state.toastUntil && state.toast) {
    text(ctx, state.toast, W / 2, H - 44, 15, '#ffffff', 'center', true);
  }
  if (state.pulseCooldown > 0 && !state.pulse) text(ctx, `echo recharging ${state.pulseCooldown.toFixed(1)}s`, W / 2, 140, 12, '#c98bff', 'center');
  if (state.upgradeOpen) drawUpgrades(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED', W / 2, H / 2 - 10, 44, '#ffffff', 'center', true);
    text(ctx, 'Press P to resume · R to restart', W / 2, H / 2 + 34, 16, '#b8c4d0', 'center');
  }
}

function drawUpgrades(ctx, state) {
  ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0a1224'; ctx.fillRect(W / 2 - 300, 130, 600, 400);
  ctx.strokeStyle = '#7fd4ff'; ctx.lineWidth = 2; ctx.strokeRect(W / 2 - 300.5, 130.5, 600, 400);
  text(ctx, 'SHIP UPGRADES — Kestrel Dock uplink', W / 2, 158, 20, '#ffffff', 'center', true);
  text(ctx, `Data available: ${Math.floor(state.data)}  ·  press 1–4 to buy, U / Esc to close`, W / 2, 184, 13, '#7fd4ff', 'center');
  let y = 226;
  UPGRADES.forEach((u, i) => {
    const lvl = state.upgrades[u.key];
    const cost = lvl >= 3 ? 'MAX' : `${upgradeCost(lvl)} data`;
    ctx.fillStyle = i === state.selectedUpgrade ? 'rgba(127,212,255,0.18)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(W / 2 - 280, y - 24, 560, 56);
    text(ctx, `${i + 1}. ${u.name}  ${'●'.repeat(lvl)}${'○'.repeat(3 - lvl)}`, W / 2 - 264, y - 6, 16, '#ffffff', 'left', true);
    text(ctx, u.desc, W / 2 - 264, y + 16, 12, '#b8c4d0');
    text(ctx, cost, W / 2 + 264, y, 15, lvl >= 3 ? '#8dff6a' : '#ffb347', 'right', true);
    y += 68;
  });
  text(ctx, 'Upgrades persist for the whole expedition.', W / 2, 500, 12, '#b8c4d0', 'center');
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = '#04060f'; ctx.fillRect(0, 0, W, H);
  // Ringed planet backdrop.
  const px = 960, py = 300;
  const grad = ctx.createRadialGradient(px - 60, py - 60, 10, px, py, 190);
  grad.addColorStop(0, '#c98bff'); grad.addColorStop(0.5, '#5a3a8a'); grad.addColorStop(1, '#0a0a18');
  ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(px, py, 170, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(201,139,255,0.7)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(px, py, 250, 52, -0.35, 0, 6.29); ctx.stroke();
  for (let i = 0; i < 160; i += 1) {
    const a = (i * 137.5) % 360, r = 60 + ((i * 53) % 620);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(40 + ((a * 3.1 + r) % 1200), 30 + ((i * 97) % 660), 2, 2);
  }
  // Ship silhouette.
  ctx.save(); ctx.translate(300, 520); ctx.rotate(-0.4);
  ctx.fillStyle = '#dfe9f5';
  ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(-22, -20); ctx.lineTo(-13, 0); ctx.lineTo(-22, 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a2f'; ctx.beginPath(); ctx.moveTo(-22, -8); ctx.lineTo(-48, 0); ctx.lineTo(-22, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(4,6,15,0.55)'; ctx.fillRect(0, 0, 620, H);
  text(ctx, 'ECHOES', 60, 150, 64, '#ffffff', 'left', true);
  text(ctx, 'OF THE VOID', 60, 214, 64, '#c98bff', 'left', true);
  text(ctx, 'A signal is calling from the uncharted dark.', 60, 268, 17, '#dfe9f5');
  text(ctx, 'Chart it. Decode it. Come home.', 60, 294, 17, '#7fd4ff');
  text(ctx, '◆ 18 locations  ·  18 discoveries  ·  3 echo fragments', 60, 340, 14, '#b8c4d0');
  text(ctx, '◆ Echo Scanner pulse reveals the hidden', 60, 364, 14, '#b8c4d0');
  text(ctx, '◆ Fuel, hull and an 8-minute clock decide everything', 60, 388, 14, '#b8c4d0');
  text(ctx, '▶  Press ENTER or click to launch', 60, 452, 20, '#ffb347', 'left', true);
  text(ctx, 'WASD thrust · SPACE echo pulse · hold E scan · F land / dock · U upgrades', 60, 492, 14, '#b8c4d0');
  text(ctx, 'P pause · R restart · M mute · click a star to auto-fly', 60, 516, 14, '#b8c4d0');
  if (state.best > 0) text(ctx, `Best expedition so far: ${state.best} data`, 60, 556, 14, '#8dff6a');
  text(ctx, 'An original game — no assets leave this file.', 60, 660, 12, '#5a6a80');
}

export function drawEnd(ctx, state) {
  ctx.fillStyle = state.won ? 'rgba(6,20,12,0.92)' : 'rgba(20,6,8,0.92)';
  ctx.fillRect(0, 0, W, H);
  const title = state.won ? 'THE SIGNAL ANSWERED' : 'MISSION LOST';
  const sub = state.won
    ? 'The lighthouse at the edge of the chart was never a warning — it was an invitation, and you answered it.'
    : state.lostReason === 'fuel' ? 'Fuel spent, drifting in the dark. The Signal keeps calling without you.'
    : state.lostReason === 'hull' ? 'Hull breached. The Kestrel becomes one more wreck on the chart.'
    : 'The clock ran out. The uncharted dark keeps its secrets — this time.';
  text(ctx, title, W / 2, 130, 46, state.won ? '#8dff6a' : '#ff5a4d', 'center', true);
  text(ctx, sub, W / 2, 180, 15, '#dfe9f5', 'center');
  const s = state.endStats;
  const rows = [
    ['Discoveries', `${s.discoveries} / 18`],
    ['Echo fragments', `${s.fragments} / 3`],
    ['Data banked', `${s.data}`],
    ['Credits', `${s.credits}`],
    ['Time in the void', `${Math.floor(s.timeUsed / 60)}:${String(s.timeUsed % 60).padStart(2, '0')}`],
    ['Fuel remaining', `${s.fuelLeft}`],
  ];
  let y = 240;
  for (const [k, v] of rows) {
    text(ctx, k, W / 2 - 180, y, 16, '#b8c4d0');
    text(ctx, v, W / 2 + 180, y, 16, '#ffffff', 'right', true);
    y += 32;
  }
  // Discovery checklist.
  text(ctx, '— DISCOVERIES —', W / 2, y + 8, 14, '#7fd4ff', 'center', true);
  y += 34;
  const cols = 2;
  state.discoveries.forEach((id, i) => {
    const d = discoveryById(id);
    const cx = W / 2 + (i % cols === 0 ? -300 : 40);
    const cy = y + Math.floor(i / cols) * 22;
    text(ctx, `✦ ${d.name}`, cx, cy, 12, RARITY[d.rarity].color);
  });
  const endY = y + Math.ceil(Math.max(state.discoveries.length, 1) / cols) * 22 + 24;
  text(ctx, 'Press R to fly again', W / 2, Math.min(endY, H - 40), 18, '#ffb347', 'center', true);
}
