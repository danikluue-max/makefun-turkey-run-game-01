// Rufus Runs — keyboard and mouse: run, jump, slide, dash, hide, pause, mute, confirm.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_SLIDE = 8;
export const ACTION_DASH = 16;
export const ACTION_HIDE = 32;
export const ACTION_MUTE = 64;

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  // Space both confirms (start / resume / restart) and jumps, as the title screen says.
  ' ': ACTION_CONFIRM | ACTION_JUMP,
  Spacebar: ACTION_CONFIRM | ACTION_JUMP,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  ArrowUp: ACTION_JUMP,
  w: ACTION_JUMP,
  W: ACTION_JUMP,
  ArrowDown: ACTION_SLIDE,
  s: ACTION_SLIDE,
  S: ACTION_SLIDE,
  Shift: ACTION_DASH,
  h: ACTION_HIDE,
  H: ACTION_HIDE,
  m: ACTION_MUTE,
  M: ACTION_MUTE,
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let clicked = false;

  function onKeyDown(event) {
    if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
    held.add(event.key);
    const action = KEY_ACTIONS[event.key];
    if (action) queued |= action;
  }
  function onKeyUp(event) {
    held.delete(event.key);
  }
  function onPointerDown(event) {
    event.preventDefault();
    clicked = true;
    queued |= ACTION_JUMP;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** -1 left, 0 still, 1 right, from the keys held this frame. */
    direction() {
      const left = held.has('ArrowLeft') || held.has('a') || held.has('A');
      const right = held.has('ArrowRight') || held.has('d') || held.has('D');
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    /** Actions queued since the last read; a click counts as jump and confirm. */
    takeActions() {
      const actions = queued | (clicked ? ACTION_CONFIRM : 0);
      queued = 0;
      clicked = false;
      return actions;
    },
    /** A click this frame (for title and end-screen buttons). */
    takeClick() {
      const was = clicked;
      clicked = false;
      return was;
    },
  };
}
