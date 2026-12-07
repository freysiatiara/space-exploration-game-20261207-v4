// ECHOES OF THE VOID — main loop, screen flow, input wiring.
import { CFG } from './config.js';
import { clamp, dist } from './random.js';
import { newState, addLog, setToast, endGame, buyUpgrade, nearestNode } from './state.js';
import { stepShip, stepParticles } from './ship.js';
import { firePulse, stepPulse, stepScan, interact } from './scanner.js';
import { stepSurface, surfaceInteract, liftOff } from './surface.js';
import { createInput } from './input.js';
import { drawGalaxy, drawSurface, drawHUD, drawTitle, drawEnd } from './render.js';
import { applyShot } from './shots.js';
import { loadBest, saveBest } from './save.js';
import { audioUnlock, setMuted, engineLevel, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const input = createInput();
let state = newState();
state.best = loadBest();

if (shotName) {
  applyShot(state, shotName);
  state.cam.x = state.ship.x; state.cam.y = state.ship.y;
  if (state.mode === 'surface') { state.cam.x = state.surface.px; state.cam.y = state.surface.py; }
}

function restart() {
  const best = state.best;
  state = newState();
  state.best = best;
  addLog(state, 'Expedition launched — the Signal is waiting.');
}

function handleClick() {
  const c = input.consumeClick();
  if (!c) return;
  audioUnlock();
  if (state.phase === 'title') { state.phase = 'play'; addLog(state, 'Expedition launched — the Signal is waiting.'); sfx('click'); return; }
  if (state.phase !== 'play' || state.paused) return;
  if (state.upgradeOpen) return; // upgrades use keys 1-4
  if (state.mode !== 'galaxy') return;
  // Click a node to set it as nav target.
  let best = null, bd = 70;
  for (const n of state.galaxy.nodes) {
    if (!n.revealed) continue;
    const sx = n.x - state.cam.x + 640, sy = n.y - state.cam.y + 360;
    const d = dist(input.clickX, input.clickY, sx, sy);
    if (d < bd + n.r) { bd = d; best = n; }
  }
  if (best) {
    state.navTarget = best.id;
    setToast(state, `Course set — ${best.name}`);
    sfx('click');
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleClick();
  // Global keys.
  if (input.wasPressed('KeyM')) { state.muted = !state.muted; setMuted(state.muted); setToast(state, state.muted ? 'Sound muted' : 'Sound on'); }
  if (input.wasPressed('KeyR') && state.phase !== 'title') restart();
  if (input.wasPressed('Enter') && state.phase === 'title') { state.phase = 'play'; audioUnlock(); addLog(state, 'Expedition launched — the Signal is waiting.'); }
  if (input.wasPressed('KeyP') && state.phase === 'play') { state.paused = !state.paused; }
  if (state.phase === 'play' && !state.paused) {
    state.time += dt;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) endGame(state, false, 'time');
    if (state.phase === 'play') {
      state.pulseCooldown = Math.max(0, state.pulseCooldown - dt);
      // Energy slowly regenerates; hull does not.
      state.energy = Math.min(CFG.energyMax, state.energy + 1.1 * dt);
      if (input.wasPressed('Space') && state.mode === 'galaxy') {
        if (firePulse(state)) sfx('pulse');
      }
      if (input.wasPressed('KeyU') && state.mode === 'galaxy') { state.upgradeOpen = !state.upgradeOpen; sfx('click'); }
      if (state.upgradeOpen) {
        if (input.wasPressed('Digit1')) buyUpgrade(state, 'scanner') && sfx('upgrade');
        if (input.wasPressed('Digit2')) buyUpgrade(state, 'engine') && sfx('upgrade');
        if (input.wasPressed('Digit3')) buyUpgrade(state, 'cargo') && sfx('upgrade');
        if (input.wasPressed('Digit4')) buyUpgrade(state, 'hull') && sfx('upgrade');
        if (input.wasPressed('Escape')) state.upgradeOpen = false;
      } else if (state.mode === 'galaxy') {
        stepShip(state, dt, input);
        if (shotName) state.ship.thrusting = true; // staged frame: keep the flame on
        if (!shotName) stepPulse(state, dt); // staged frame: freeze the pulse ring
        // Hold E near a node to scan it.
        const near = nearestNode(state, CFG.scanRange + 30);
        if (near && input.scanning && !state.scan) { state.scan = { nodeId: near.id, progress: 0 }; sfx('scan'); }
        if (state.scan && input.scanning) stepScan(state, dt, true); else state.scan = null;
        if (input.wasPressed('KeyF')) interact(state);
        if (input.wasPressed('KeyE') && near && near.kind === 'base') interact(state);
        if (input.wasPressed('KeyL')) interact(state);
      } else {
        stepSurface(state, dt, input);
        if (input.wasPressed('KeyE')) surfaceInteract(state);
        if (input.wasPressed('KeyT')) liftOff(state, false);
      }
      stepParticles(state, dt);
      // Camera follows ship / probe.
      const tx = state.mode === 'galaxy' ? state.ship.x : state.surface.px;
      const ty = state.mode === 'galaxy' ? state.ship.y : state.surface.py;
      state.cam.x += (tx - state.cam.x) * Math.min(1, dt * 4);
      state.cam.y += (ty - state.cam.y) * Math.min(1, dt * 4);
      const sp = Math.hypot(state.ship.vx, state.ship.vy);
      engineLevel(state.mode === 'galaxy' && state.ship.thrusting, clamp(sp / CFG.maxSpeed, 0, 1));
    }
  }
  if (state.phase === 'end' && state.endStats) saveBest(state.endStats.data);
  // Draw.
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'end') drawEnd(ctx, state);
  else {
    if (state.mode === 'galaxy') drawGalaxy(ctx, state);
    else drawSurface(ctx, state);
    drawHUD(ctx, state);
  }
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Expose a tiny debug hook for automated playtests (read-only state snapshot).
window.__echoes = {
  get state() { return state; },
  restart,
};
