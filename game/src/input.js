// Keyboard and mouse, read as actions: the keys a player uses (H, S, D, Space, the arrows) and
// clicks on the controls the screen shows. Every tap is queued once, so a quick press between
// two frames is never lost, and a key held down does not repeat (event.repeat is skipped).
import { controlAt } from './controls.js';

const KEY_ACTIONS = {
  h: 'hit',
  s: 'stand',
  d: 'double',
  ' ': 'deal',
  enter: 'deal',
  arrowup: 'bet-up',
  arrowdown: 'bet-down',
  '+': 'bet-up',
  '-': 'bet-down',
};

export function createInput(canvas, toFieldPoint) {
  const pressed = [];
  const clicks = [];
  let controls = [];

  window.addEventListener('keydown', (event) => {
    const action = KEY_ACTIONS[event.key.toLowerCase()];
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) pressed.push(action);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toFieldPoint(event.clientX, event.clientY);
    const control = controlAt(controls, point.x, point.y);
    if (control && control.enabled) clicks.push(control.id);
  });

  return {
    /** Tell the input which controls this frame shows (the same list the painter drew). */
    setControls(list) {
      controls = list;
    },
    /** Every action since the last call, in the order it happened. */
    takeActions() {
      const actions = [...pressed, ...clicks];
      pressed.length = 0;
      clicks.length = 0;
      return actions;
    },
  };
}
