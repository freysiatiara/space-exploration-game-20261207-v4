// Screenshot scenes (?shot=cover|planet|discovery|progress): real game states.
import { CFG } from './config.js';
import { grantDiscovery, addLog, setBanner } from './state.js';
import { buildSurface } from './scanner.js';

export function applyShot(state, name) {
  if (name === 'planet') {
    state.phase = 'play'; state.mode = 'surface';
    const node = state.galaxy.nodes[2]; // Voss-9 frost world
    node.visited = true;
    state.surfaceNode = node;
    state.surface = buildSurface(state, node);
    state.surface.px = 760; state.surface.py = 600;
    // Keep all markers clear of hazard zones and their labels inside the frame.
    state.surface.points[0].y = Math.min(state.surface.points[0].y, 820);
    state.surface.points[1].y = Math.min(state.surface.points[1].y, 850);
    state.surface.points[1].x = Math.max(180, state.surface.points[1].x - 170);
    state.surface.points[2].y = 880;
    state.surface.points[2].x = Math.min(1320, state.surface.points[2].x + 170);
    state.surface.points[0].done = true; state.surface.surveyed = 1;
    state.surface.minerals[0].taken = true; state.surface.minerals[1].taken = true;
    state.data = 215; state.credits = 88; state.cargo = 3;
    state.fuel = 62; state.energy = 74; state.hull = 88; state.timeLeft = 301;
    state.discoveries.push('d09');
    addLog(state, 'DISCOVERED — Glass Tide Pools (+55 data)');
    addLog(state, 'Survey 1/3 — Vein assay complete — rich ore.');
    addLog(state, 'Landed on Voss-9 — survey the surface');
    setBanner(state, 'SURVEY 1/3 — Glass Tide Pools logged');
    state.bannerUntil = performance.now() + 60000;
    return;
  }
  if (name === 'discovery') {
    state.phase = 'play'; state.mode = 'galaxy';
    const shrine = state.galaxy.nodes[14];
    shrine.revealed = true;
    state.ship.x = shrine.x - 260; state.ship.y = shrine.y + 40;
    state.ship.angle = 0; state.ship.thrusting = true;
    state.pulse = { r: 420, max: 620 };
    grantDiscovery(state, shrine);
    state.data = 480; state.credits = 120; state.cargo = 4; state.fragments = 1;
    state.fuel = 71; state.energy = 58; state.hull = 92; state.timeLeft = 342;
    state.discoveries.push('d10');
    addLog(state, 'DISCOVERED — Hollow Choir Beacon (+160 data)');
    addLog(state, 'ECHO — hidden location revealed: The Veil');
    setBanner(state, 'DISCOVERED — Signal Choir Fragment I');
    state.bannerUntil = performance.now() + 60000;
    state.galaxy.nodes[17].revealed = true;
    return;
  }
  if (name === 'progress') {
    state.phase = 'play'; state.mode = 'galaxy';
    state.upgradeOpen = true; state.selectedUpgrade = 1;
    state.upgrades.scanner = 1; state.upgrades.engine = 1;
    state.ship.x = state.galaxy.nodes[0].x + 200; state.ship.y = state.galaxy.nodes[0].y;
    state.data = 260; state.credits = 150; state.cargo = 5; state.fragments = 2;
    state.fuel = 100; state.energy = 100; state.hull = 100; state.timeLeft = 288;
    state.discoveries.push('d04', 'd05', 'd07', 'd13', 'd01');
    addLog(state, 'DISCOVERED — Signal Choir Fragment II (+200 data)');
    addLog(state, 'UPGRADE — Echo Scanner Mk 2');
    addLog(state, 'Docked at Kestrel Dock — systems restored');
    setBanner(state, 'DOCKED — systems restored');
    state.bannerUntil = performance.now() + 60000;
    return;
  }
  // cover (default): galaxy mid-flight, pulse mid-ring, ship near a ruin.
  state.phase = 'play'; state.mode = 'galaxy';
  const node = state.galaxy.nodes[9]; // Vell Spires
  state.ship.x = node.x - 300; state.ship.y = node.y + 90;
  state.ship.angle = 0.1; state.ship.thrusting = true;
  state.ship.vx = 180; state.ship.vy = -20;
  state.pulse = { r: 300, max: 620 };
  state.data = 340; state.credits = 96; state.cargo = 3; state.fragments = 1;
  state.fuel = 78; state.energy = 66; state.hull = 94; state.timeLeft = 366;
  state.discoveries.push('d04', 'd07', 'd13');
  addLog(state, 'DISCOVERED — Signal Choir Fragment I (+200 data)');
  addLog(state, 'DISCOVERED — Salt Cathedral (+95 data)');
  addLog(state, 'Echo pulse fired — listening for the Signal…');
  setBanner(state, 'ECHO PULSE — the ring is listening');
  state.bannerUntil = performance.now() + 60000;
}
