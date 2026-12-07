// Game state + core rules: resources, discoveries, upgrades, win/lose.
import { CFG } from './config.js';
import { buildGalaxy, discoveryById } from './galaxy.js';
import { clamp, dist } from './random.js';

export function newState() {
  const galaxy = buildGalaxy();
  return {
    phase: 'title', mode: 'galaxy', paused: false, muted: false,
    time: 0, timeLeft: CFG.missionSeconds,
    fuel: CFG.fuelMax, energy: CFG.energyMax, hull: CFG.hullMax,
    data: 0, credits: 40, cargo: 0, cargoMax: 6,
    ship: { x: 320, y: CFG.worldH / 2, vx: 0, vy: 0, angle: 0, thrusting: false },
    cam: { x: 320, y: CFG.worldH / 2 },
    galaxy, navTarget: null,
    pulse: null, pulseCooldown: 0,
    scan: null, // {nodeId, progress}
    surface: null, // {nodeId, px, py, points:[], minerals:[], hazards:[]}
    discoveries: [], log: [], fragments: 0,
    upgrades: { scanner: 0, engine: 0, cargo: 0, hull: 0 },
    upgradeOpen: false, selectedUpgrade: 0,
    banner: '', bannerUntil: 0, toast: '', toastUntil: 0,
    won: false, lostReason: '', endStats: null,
    particles: [], floaters: [],
    best: 0,
  };
}

export function addLog(state, text) {
  state.log.unshift({ t: state.time, text });
  if (state.log.length > 14) state.log.length = 14;
}
export function setBanner(state, text) { state.banner = text; state.bannerUntil = performance.now() + 3600; }
export function setToast(state, text) { state.toast = text; state.toastUntil = performance.now() + 2600; }

export function grantDiscovery(state, node) {
  if (!node.discovery || state.discoveries.includes(node.discovery)) return null;
  const d = discoveryById(node.discovery);
  state.discoveries.push(d.id);
  const gain = Math.round(d.data * (1 + 0.15 * state.upgrades.scanner));
  state.data += gain;
  if (state.cargo < state.cargoMax) state.cargo += 1;
  if (node.fragment) state.fragments += 1;
  addLog(state, `DISCOVERED — ${d.name} (+${gain} data)`);
  setToast(state, `✦ ${d.name}  ·  +${gain} data`);
  return d;
}

export const UPGRADES = [
  { key: 'scanner', name: 'Echo Scanner', desc: '+35% pulse range, +15% discovery data' },
  { key: 'engine', name: 'Ion Engine', desc: '-25% fuel burn per level' },
  { key: 'cargo', name: 'Cargo Racks', desc: '+3 cargo capacity per level' },
  { key: 'hull', name: 'Ablative Plating', desc: '+25 max hull, repair 40 hull now' },
];
export function upgradeCost(level) { return CFG.upgradeCost[Math.min(level, 2)]; }
export function buyUpgrade(state, key) {
  const u = UPGRADES.find((x) => x.key === key);
  const level = state.upgrades[key];
  if (level >= 3) return false;
  const cost = upgradeCost(level);
  if (state.data < cost) { setToast(state, `Need ${cost} data for ${u.name} (have ${Math.floor(state.data)})`); return false; }
  state.data -= cost;
  state.upgrades[key] = level + 1;
  if (key === 'cargo') state.cargoMax += 3;
  if (key === 'hull') { state.hull = clamp(state.hull + 40, 0, CFG.hullMax + 25 * state.upgrades.hull); }
  addLog(state, `UPGRADE — ${u.name} Mk ${level + 1}`);
  setToast(state, `${u.name} Mk ${level + 1} installed`);
  return true;
}

export function nearestNode(state, maxDist) {
  let best = null, bd = maxDist;
  for (const n of state.galaxy.nodes) {
    if (!n.revealed) continue;
    const d = dist(state.ship.x, state.ship.y, n.x, n.y) - n.r;
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

export function endGame(state, won, reason) {
  if (state.phase === 'end') return;
  state.phase = 'end'; state.won = won; state.lostReason = reason;
  state.endStats = {
    discoveries: state.discoveries.length, data: Math.floor(state.data),
    credits: state.credits, fragments: state.fragments,
    timeUsed: Math.floor(state.time), fuelLeft: Math.floor(state.fuel),
  };
  try {
    const prev = Number(localStorage.getItem('echoes-void-best') || 0);
    if (state.endStats.data > prev) localStorage.setItem('echoes-void-best', String(state.endStats.data));
    state.best = Math.max(prev, state.endStats.data);
  } catch (e) { state.best = state.endStats.data; }
}
