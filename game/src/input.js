// VELA DRIFT — keyboard and mouse input.
// One object holds the live input state: which thrust keys are down,
// where the mouse is, and which click is waiting to be handled. The
// game loop reads it; nothing here draws or simulates.

export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    thrusting: false,
    mouseX: 0,
    mouseY: 0,
    clicked: null,
    pressedKeys: new Set(),
    // Action presses queue here and wait for the game loop to consume
    // them: a tap shorter than one frame must never be lost to keyup.
    actions: new Set(),
  };
}

const KEY_MAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

export function attachInput(input, canvas, onAction) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const mapped = KEY_MAP[event.code];
    if (mapped) {
      input[mapped] = true;
      input.thrusting = input.up || input.down || input.left || input.right;
      event.preventDefault();
    }
    input.pressedKeys.add(event.code);
    input.actions.add(event.code);
    if (onAction) onAction(event.code);
  });
  window.addEventListener('keyup', (event) => {
    const mapped = KEY_MAP[event.code];
    if (mapped) {
      input[mapped] = false;
      input.thrusting = input.up || input.down || input.left || input.right;
    }
    // Held-state only: the queued action survives keyup until consumed.
    input.pressedKeys.delete(event.code);
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clicked = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

export function consumeClick(input) {
  const click = input.clicked;
  input.clicked = null;
  return click;
}

export function consumeKey(input, code) {
  if (input.actions.has(code)) {
    input.actions.delete(code);
    return true;
  }
  return false;
}
