// Senja Strikers — keyboard and mouse input, kept in one place.
// Keyboard: WASD or arrows to move, Space/J to pass, K/L to shoot,
// Shift to sprint, P or Esc to pause, M to mute, R to restart at full time.
// Mouse: click the pitch to pass toward that spot, click near the opposing
// goal to shoot at it; click buttons on the menu and full-time screens.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0, down: false };
  const pressed = new Set(); // edge-triggered keys, consumed once per frame
  let paused = false;
  let muted = false;

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  }

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(key);
    keys.add(key);
    if (key === 'p' || key === 'escape') paused = !paused;
    if (key === 'm') muted = !muted;
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function onMouseMove(event) {
    const p = canvasPoint(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
  }

  function onMouseDown(event) {
    const p = canvasPoint(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
    mouse.clickX = p.x;
    mouse.clickY = p.y;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    // Held movement direction, normalised, in pitch space.
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    isSprinting() {
      return keys.has('shift');
    },
    passPressed() {
      return pressed.has(' ') || pressed.has('j');
    },
    shootPressed() {
      return pressed.has('k') || pressed.has('l');
    },
    restartPressed() {
      return pressed.has('r') || pressed.has('enter');
    },
    anyKeyPressed() {
      return pressed.size > 0;
    },
    mouseClicked() {
      return mouse.clicked;
    },
    mouseDown() {
      return mouse.down;
    },
    mousePoint() {
      return { x: mouse.x, y: mouse.y };
    },
    clickPoint() {
      return { x: mouse.clickX, y: mouse.clickY };
    },
    isPaused() {
      return paused;
    },
    setPaused(value) {
      paused = value;
    },
    isMuted() {
      return muted;
    },
    // Call once per frame, after the game has read the edge-triggered state.
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
