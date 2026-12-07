// Procedural Web Audio: engine hum, pulse, discovery chime, UI blips, ambience.
let ctx = null, master = null, engineOsc = null, engineGain = null, muted = false;

function ensure() {
  if (ctx) return true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 52;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
    engineOsc.connect(lp); lp.connect(engineGain); engineGain.connect(master);
    engineOsc.start();
    return true;
  } catch (e) { return false; }
}
export function audioUnlock() { if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {}); }
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.35; }
export function engineLevel(on, speed01) {
  if (!ensure() || !engineGain) return;
  const target = muted ? 0 : on ? 0.05 + 0.06 * speed01 : 0.015;
  engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
  engineOsc.frequency.setTargetAtTime(48 + 40 * speed01, ctx.currentTime, 0.1);
}
function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ensure() || muted) return;
  try {
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  } catch (e) { /* audio must never block gameplay */ }
}
export function sfx(name) {
  if (name === 'pulse') { tone(180, 0.9, 'sine', 0.22, 0, 720); tone(90, 0.9, 'triangle', 0.12, 0.05, 360); }
  else if (name === 'discovery') { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'sine', 0.16, i * 0.09)); }
  else if (name === 'land') { tone(220, 0.35, 'triangle', 0.18, 0, 110); }
  else if (name === 'click') { tone(880, 0.07, 'square', 0.08); }
  else if (name === 'scan') { tone(1200, 0.18, 'sine', 0.1, 0, 900); }
  else if (name === 'win') { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.7, 'sine', 0.16, i * 0.12)); }
  else if (name === 'lose') { [330, 262, 196, 131].forEach((f, i) => tone(f, 0.6, 'triangle', 0.14, i * 0.16)); }
  else if (name === 'upgrade') { tone(660, 0.25, 'square', 0.1, 0, 990); }
}
