// Ship physics: inertia thrust, drag, fuel burn, asteroid collisions.
import { CFG } from './config.js';
import { clamp, dist } from './random.js';
import { endGame, setToast } from './state.js';

export function stepShip(state, dt, input) {
  const s = state.ship;
  const engineMul = 1 - 0.22 * state.upgrades.engine;
  let thrusting = false;
  if (input.up || input.down || input.left || input.right) {
    if (state.fuel > 0) {
      thrusting = true;
      const a = CFG.thrust * engineMul;
      if (input.up) { s.vy -= a * dt; s.angle = -Math.PI / 2; }
      if (input.down) { s.vy += a * dt; s.angle = Math.PI / 2; }
      if (input.left) { s.vx -= a * dt; s.angle = Math.PI; }
      if (input.right) { s.vx += a * dt; s.angle = 0; }
      if ((input.up || input.down) && (input.left || input.right)) s.angle = Math.atan2(s.vy, s.vx);
      state.fuel = Math.max(0, state.fuel - CFG.thrustFuel * engineMul * dt);
      spawnFlame(state, s);
    }
  }
  if (input.brake) { s.vx *= Math.pow(0.12, dt); s.vy *= Math.pow(0.12, dt); }
  s.vx *= Math.pow(1 - CFG.drag, dt); s.vy *= Math.pow(1 - CFG.drag, dt);
  const sp = Math.hypot(s.vx, s.vy);
  if (sp > CFG.maxSpeed) { s.vx *= CFG.maxSpeed / sp; s.vy *= CFG.maxSpeed / sp; }
  s.x = clamp(s.x + s.vx * dt, 40, CFG.worldW - 40);
  s.y = clamp(s.y + s.vy * dt, 40, CFG.worldH - 40);
  if (sp > 20) s.angle = Math.atan2(s.vy, s.vx);
  s.thrusting = thrusting;
  // Nav-target autopilot: gentle thrust toward the clicked node.
  if (state.navTarget && !thrusting) {
    const n = state.galaxy.nodes[state.navTarget];
    if (n) {
      const d = dist(s.x, s.y, n.x, n.y);
      if (d < n.r + 90) { state.navTarget = null; setToast(state, `${n.name} in range — press E`); }
      else if (state.fuel > 0) {
        const ang = Math.atan2(n.y - s.y, n.x - s.x);
        s.vx += Math.cos(ang) * CFG.thrust * 0.55 * dt;
        s.vy += Math.sin(ang) * CFG.thrust * 0.55 * dt;
        s.angle = ang; s.thrusting = true;
        state.fuel = Math.max(0, state.fuel - CFG.thrustFuel * 0.55 * engineMul * dt);
        spawnFlame(state, s);
      }
    } else state.navTarget = null;
  }
  // Asteroid hits.
  for (const h of state.galaxy.hazards) {
    h.x += h.vx * dt; h.y += h.vy * dt;
    if (h.x < 60 || h.x > CFG.worldW - 60) h.vx *= -1;
    if (h.y < 60 || h.y > CFG.worldH - 60) h.vy *= -1;
    if (dist(s.x, s.y, h.x, h.y) < h.r + CFG.shipRadius - 2) {
      state.hull = Math.max(0, state.hull - 22 * dt);
      s.vx += (s.x - h.x) * 2.2; s.vy += (s.y - h.y) * 2.2;
      burst(state, s.x, s.y, '#ff6a4d', 6);
      if (state.hull <= 0) endGame(state, false, 'hull');
    }
  }
  // Fuel out while drifting far from any node = stranded.
  if (state.fuel <= 0 && sp < 8) {
    const near = state.galaxy.nodes.some((n) => n.revealed && dist(s.x, s.y, n.x, n.y) < n.r + 120);
    if (!near) endGame(state, false, 'fuel');
  }
}

function spawnFlame(state, s) {
  const back = s.angle + Math.PI;
  state.particles.push({
    x: s.x + Math.cos(back) * 16, y: s.y + Math.sin(back) * 16,
    vx: Math.cos(back) * 90 + (Math.random() - 0.5) * 40,
    vy: Math.sin(back) * 90 + (Math.random() - 0.5) * 40,
    life: 0.45, max: 0.45, color: Math.random() < 0.5 ? '#ffb347' : '#ff7a2f', r: 3.2,
  });
  if (state.particles.length > 260) state.particles.splice(0, state.particles.length - 260);
}
export function burst(state, x, y, color, n) {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * Math.PI * 2;
    state.particles.push({ x, y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, life: 0.7, max: 0.7, color, r: 3 });
  }
}
export function stepParticles(state, dt) {
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
}
