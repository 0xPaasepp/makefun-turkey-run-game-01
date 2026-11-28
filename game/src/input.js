// Keyboard and pointer input. Held keys steer (Left/Right slow or boost the run, Down slides);
// one-shot presses (jump, start/restart, pause) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.
// Touch: tap = jump, swipe down = slide, swipe up = jump.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_MUTE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let left = false;
  let right = false;
  let down = false;
  let actions = 0;
  let touchStart = null;
  let touchSliding = false;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (DOWN.has(event.code)) down = true;
    else if (JUMP.has(event.code)) {
      if (!event.repeat) {
        actions |= ACTION_JUMP;
        actions |= ACTION_CONFIRM;
      }
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    down = false;
  });
  target.addEventListener('pointerdown', (event) => {
    touchStart = { x: event.clientX, y: event.clientY, t: performance.now() };
    touchSliding = false;
    actions |= ACTION_JUMP;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', (event) => {
    if (!touchStart) return;
    const dy = event.clientY - touchStart.y;
    if (dy > 40 && !touchSliding) {
      touchSliding = true;
      down = true;
    }
  });
  const endTouch = () => {
    touchStart = null;
    if (touchSliding) {
      touchSliding = false;
      down = false;
    }
  };
  target.addEventListener('pointerup', endTouch);
  target.addEventListener('pointercancel', endTouch);

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    sliding() {
      return down;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
