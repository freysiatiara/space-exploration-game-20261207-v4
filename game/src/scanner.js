// Echo Scanner: pulse ring reveals hidden nodes; hold-to-scan lands discoveries.
import { CFG } from './config.js';
import { dist } from './random.js';
import { grantDiscovery, addLog, setBanner, setToast, endGame } from './state.js';
import { burst } from './ship.js';

export function pulseRange(state) { return CFG.pulseMax * (1 + 0.35 * state.upgrades.scanner); }

export function firePulse(state) {
  if (state.pulse || state.pulseCooldown > 0 || state.energy < CFG.pulseCost) {
    if (state.energy < CFG.pulseCost) setToast(state, 'Not enough energy for an echo pulse');
    return false;
  }
  state.energy -= CFG.pulseCost;
  state.pulseCooldown = CFG.pulseCooldown;
  state.pulse = { r: 30, max: pulseRange(state) };
  addLog(state, 'Echo pulse fired — listening for the Signal…');
  return true;
}

export function stepPulse(state, dt) {
  if (!state.pulse) return;
  state.pulse.r += CFG.pulseSpeed * dt;
  // Reveal hidden nodes the ring passes.
  for (const n of state.galaxy.nodes) {
    if (n.hidden && !n.revealed && dist(state.ship.x, state.ship.y, n.x, n.y) <= state.pulse.r) {
      n.revealed = true;
      addLog(state, `ECHO — hidden location revealed: ${n.name}`);
      setBanner(state, `ECHO REVEALED — ${n.name}`);
      burst(state, n.x, n.y, '#c98bff', 18);
    }
  }
  if (state.pulse.r >= state.pulse.max) {
    // Any unrevealed hidden node inside range also counts (ring passed it).
    state.pulse = null;
  }
}

export function stepScan(state, dt, scanning) {
  const node = state.scan ? state.galaxy.nodes[state.scan.nodeId] : null;
  if (!node || !scanning) { state.scan = null; return; }
  if (dist(state.ship.x, state.ship.y, node.x, node.y) > node.r + CFG.scanRange + 40) { state.scan = null; return; }
  state.scan.progress += dt / CFG.scanTime;
  if (state.scan.progress >= 1) {
    state.scan = null;
    node.scanned = true;
    const d = grantDiscovery(state, node);
    burst(state, node.x, node.y, '#7fd4ff', 22);
    if (d) {
      setBanner(state, `DISCOVERED — ${d.name}`);
      if (node.fragment) setToast(state, `ECHO FRAGMENT ${state.fragments}/${CFG.fragmentsToWin} — the Signal grows clearer`);
    }
  }
}

// E pressed near a node: base refuel, source decode, ruin/planet landing.
export function interact(state) {
  if (state.mode === 'surface') return;
  let best = null, bd = 1e9;
  for (const n of state.galaxy.nodes) {
    if (!n.revealed) continue;
    const d = dist(state.ship.x, state.ship.y, n.x, n.y) - n.r;
    if (d < bd) { bd = d; best = n; }
  }
  if (!best || bd > CFG.scanRange + 30) { setToast(state, 'No location in range — fly closer'); return; }
  if (best.kind === 'base') {
    state.fuel = CFG.fuelMax; state.energy = CFG.energyMax;
    state.hull = Math.min(state.hull + 30, CFG.hullMax + 25 * state.upgrades.hull);
    state.credits += 15;
    best.visited = true;
    addLog(state, 'Docked at Kestrel Dock — fuel, energy & hull restored (+15 cr)');
    setBanner(state, 'DOCKED — systems restored');
    return;
  }
  if (best.kind === 'source') {
    if (state.fragments >= CFG.fragmentsToWin) {
      grantDiscovery(state, best);
      addLog(state, 'THE SIGNAL ANSWERED — its source was a lighthouse, not a warning.');
      endGame(state, true, '');
    } else {
      setToast(state, `The Veil is sealed — ${CFG.fragmentsToWin - state.fragments} echo fragment(s) still missing`);
      addLog(state, 'The Veil refuses to open. The Signal wants its fragments first.');
    }
    return;
  }
  // Land on planet / ruin / anomaly / belt / wreck / comet.
  best.visited = true;
  state.mode = 'surface';
  state.surfaceNode = best;
  state.surface = buildSurface(state, best);
  addLog(state, `Landed on ${best.name} — survey the surface (E near markers, T to lift off)`);
  setBanner(state, `LANDED — ${best.name}`);
}

export function buildSurface(state, node) {
  const rng = (() => { let a = (CFG.seed + node.id * 7919) >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
  const points = [];
  const kinds = ['mineral', 'ruin', 'signal'];
  for (let i = 0; i < 3; i += 1) {
    points.push({
      x: 260 + rng() * (CFG.surfaceSize - 520), y: 260 + rng() * (CFG.surfaceSize - 520),
      kind: kinds[i % 3], done: false, r: 26,
    });
  }
  const minerals = [];
  for (let i = 0; i < 7; i += 1) minerals.push({ x: 120 + rng() * (CFG.surfaceSize - 240), y: 120 + rng() * (CFG.surfaceSize - 240), taken: false });
  const hazards = [];
  for (let i = 0; i < 5; i += 1) hazards.push({ x: 200 + rng() * (CFG.surfaceSize - 400), y: 200 + rng() * (CFG.surfaceSize - 400), r: 46 + rng() * 30 });
  return { nodeId: node.id, px: CFG.surfaceSize / 2, py: CFG.surfaceSize / 2, pvx: 0, pvy: 0, points, minerals, hazards, surveyed: 0 };
}
