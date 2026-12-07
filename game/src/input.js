// Keyboard + mouse input, edge-triggered keys.
export function createInput() {
  const keys = {};
  const pressed = {}; // edge: true only on the frame the key went down
  const input = {
    up: false, down: false, left: false, right: false, brake: false, scanning: false,
    click: null, clickX: 0, clickY: 0,
    wasPressed(code) { const v = !!pressed[code]; pressed[code] = false; return v; },
    consumeClick() { const c = input.click; input.click = null; return c; },
    endFrame() { for (const k in pressed) pressed[k] = false; },
  };
  function sync() {
    input.up = !!(keys.KeyW || keys.ArrowUp);
    input.down = !!(keys.KeyS || keys.ArrowDown);
    input.left = !!(keys.KeyA || keys.ArrowLeft);
    input.right = !!(keys.KeyD || keys.ArrowRight);
    input.brake = !!keys.ShiftLeft || !!keys.ShiftRight || !!keys.KeyX;
    input.scanning = !!keys.KeyE;
  }
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!keys[e.code]) pressed[e.code] = true;
    keys[e.code] = true; sync();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; sync(); });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; sync(); });
  window.addEventListener('mousedown', (e) => {
    const r = e.target.getBoundingClientRect ? e.target.getBoundingClientRect() : { left: 0, top: 0, width: 1280, height: 720 };
    input.click = true;
    input.clickX = (e.clientX - r.left) * (1280 / r.width);
    input.clickY = (e.clientY - r.top) * (1280 / r.height);
  });
  return input;
}
