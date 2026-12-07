// Keyboard and mouse state: movement keys, the mouse aim point, and one-frame action presses.
export function makeInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const input = {
    keys, pressed,
    mouse: { x: 640, y: 424, down: false, rightDown: false, clicked: false, rightReleased: false },
    moveX: 0, moveY: 0,
    sprint: false,
    anyKey: false,
  };

  function toView(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }

  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    input.anyKey = true;
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove', (e) => { const p = toView(e); input.mouse.x = p.x; input.mouse.y = p.y; });
  canvas.addEventListener('mousedown', (e) => {
    const p = toView(e); input.mouse.x = p.x; input.mouse.y = p.y;
    if (e.button === 0) { input.mouse.down = true; input.mouse.clicked = true; }
    if (e.button === 2) input.mouse.rightDown = true;
    input.anyKey = true;
  });
  addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouse.down = false;
    if (e.button === 2) { input.mouse.rightDown = false; input.mouse.rightReleased = true; }
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  input.poll = () => {
    let x = 0, y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y) || 1;
    input.moveX = x / len; input.moveY = y / len;
    input.sprint = keys.has('shift');
  };
  input.consume = (k) => { const hit = pressed.has(k); pressed.delete(k); return hit; };
  input.endFrame = () => { pressed.clear(); input.mouse.clicked = false; input.mouse.rightReleased = false; input.anyKey = false; };
  return input;
}
