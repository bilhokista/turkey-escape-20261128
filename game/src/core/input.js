// Keyboard and mouse, read once per frame. Held keys give the move vector and the dash/flap
// buttons; presses (start, pause, hide, mute) are queued as one-shot actions so none is lost
// between two frames. The mouse can do it all too: left button dashes, right button flaps,
// a click on a menu starts or resumes.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HIDE = 4;
export const ACTION_MUTE = 8;
export const ACTION_JUMP = 16;
export const ACTION_BACK = 32;

const MOVE_KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};

export function createInput(target) {
  const held = new Set();
  let actions = 0;
  let mouseDash = false;
  let mouseFlap = false;

  function onKeyDown(event) {
    if (event.repeat && !MOVE_KEYS[event.code]) return;
    held.add(event.code);
    switch (event.code) {
      case 'Enter': actions |= ACTION_CONFIRM; break;
      case 'Space': actions |= ACTION_JUMP | ACTION_CONFIRM; break;
      case 'KeyP': actions |= ACTION_PAUSE; break;
      case 'Escape': actions |= ACTION_PAUSE | ACTION_BACK; break;
      case 'KeyE': case 'KeyQ': actions |= ACTION_HIDE; break;
      case 'KeyM': actions |= ACTION_MUTE; break;
      default: break;
    }
    if (MOVE_KEYS[event.code] || event.code === 'Space') event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onMouseDown(event) {
    if (event.button === 0) mouseDash = true;
    if (event.button === 2) {
      mouseFlap = true;
      actions |= ACTION_JUMP;
    }
  }

  function onMouseUp(event) {
    if (event.button === 0) mouseDash = false;
    if (event.button === 2) mouseFlap = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  target.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  target.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('blur', () => {
    held.clear();
    mouseDash = false;
    mouseFlap = false;
  });

  const isHeld = (name) => {
    for (const code of held) if (MOVE_KEYS[code] === name) return true;
    return false;
  };

  return {
    /** Screen-relative wish: x is right, y is forward (away from the camera), each -1..1. */
    move() {
      return {
        x: (isHeld('right') ? 1 : 0) - (isHeld('left') ? 1 : 0),
        y: (isHeld('up') ? 1 : 0) - (isHeld('down') ? 1 : 0),
      };
    },
    dashHeld: () => held.has('ShiftLeft') || held.has('ShiftRight') || mouseDash,
    flapHeld: () => held.has('Space') || mouseFlap,
    /** The one-shot actions since the last call, as ACTION_* bits. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A menu button click counts as a confirm. */
    pressConfirm() {
      actions |= ACTION_CONFIRM;
    },
  };
}
