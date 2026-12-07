// Planet surface exploration: probe movement, survey points, minerals, hazards.
import { CFG, ARCHETYPES } from './config.js';
import { clamp, dist } from './random.js';
import { addLog, setBanner, setToast, grantDiscovery, endGame } from './state.js';
import { burst } from './ship.js';

const SURVEY_TEXT = {
  mineral: ['Vein assay complete — rich ore, clean cut.', 'Core sample logged — strata older than the star.'],
  ruin: ['Glyphs translated — a warning, and a welcome, in one line.', 'Ruin mapped — its builders left in a hurry, mid-sentence.'],
  signal: ['Signal echo captured — it hums the same five notes as the Spires.', 'Faint echo triangulated — the Source is closer than feared.'],
};

export function stepSurface(state, dt, input) {
  const sf = state.surface;
  if (!sf) return;
  const accel = 420;
  if (input.up) sf.pvy -= accel * dt;
  if (input.down) sf.pvy += accel * dt;
  if (input.left) sf.pvx -= accel * dt;
  if (input.right) sf.pvx += accel * dt;
  sf.pvx *= Math.pow(0.25, dt); sf.pvy *= Math.pow(0.25, dt);
  const sp = Math.hypot(sf.pvx, sf.pvy);
  if (sp > 260) { sf.pvx *= 260 / sp; sf.pvy *= 260 / sp; }
  sf.px = clamp(sf.px + sf.pvx * dt, 30, CFG.surfaceSize - 30);
  sf.py = clamp(sf.py + sf.pvy * dt, 30, CFG.surfaceSize - 30);
  state.energy = Math.max(0, state.energy - 0.55 * dt);
  // Hazard zones drain hull.
  for (const h of sf.hazards) {
    if (dist(sf.px, sf.py, h.x, h.y) < h.r) {
      state.hull = Math.max(0, state.hull - 6 * dt);
      if (state.hull <= 0) endGame(state, false, 'hull');
    }
  }
  // Minerals: walk over to collect (+credits, +data).
  for (const m of sf.minerals) {
    if (!m.taken && dist(sf.px, sf.py, m.x, m.y) < 26) {
      m.taken = true;
      state.credits += 12; state.data += 15;
      if (state.cargo < state.cargoMax) state.cargo += 1;
      addLog(state, 'Mineral cache collected (+12 cr, +15 data)');
      burst(state, sf.px, sf.py, '#e8d27a', 8);
    }
  }
  if (state.energy <= 0) { liftOff(state, true); }
}

export function surfaceInteract(state) {
  const sf = state.surface;
  if (!sf) return;
  for (const p of sf.points) {
    if (!p.done && dist(sf.px, sf.py, p.x, p.y) < p.r + 34) {
      p.done = true; sf.surveyed += 1;
      const node = state.galaxy.nodes[sf.nodeId];
      const lines = SURVEY_TEXT[p.kind];
      const line = lines[sf.surveyed % lines.length];
      addLog(state, `Survey ${sf.surveyed}/3 — ${line}`);
      state.data += 40;
      burst(state, p.x, p.y, '#8dff6a', 14);
      if (sf.surveyed >= 3 && !node.surveyDone) {
        node.surveyDone = true;
        const d = grantDiscovery(state, node);
        if (d) setBanner(state, `SURVEY COMPLETE — ${d.name}`);
        else setBanner(state, 'SURVEY COMPLETE — site fully charted');
        state.credits += 25;
      } else {
        setToast(state, `Survey point logged (+40 data) — ${3 - sf.surveyed} left`);
      }
      return;
    }
  }
  setToast(state, 'No survey marker in range — follow the ◇ markers');
}

export function liftOff(state, forced) {
  const cost = forced ? 0 : 5;
  if (state.fuel < cost) { setToast(state, 'Not enough fuel to lift off!'); return false; }
  state.fuel -= cost;
  const node = state.surface ? state.galaxy.nodes[state.surface.nodeId] : null;
  state.mode = 'galaxy';
  state.surface = null;
  state.surfaceNode = null;
  if (node) {
    state.ship.x = node.x + node.r + 60; state.ship.y = node.y;
    state.ship.vx = 40; state.ship.vy = 0;
  }
  if (!forced) addLog(state, 'Lift-off — back to the void');
  return true;
}
