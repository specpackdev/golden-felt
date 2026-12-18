// Where the clickable controls are on each screen, in field coordinates. One list serves both
// the painter (which draws them) and the input (which hit-tests them), so a button is never
// drawn somewhere it cannot be clicked.
import { SCREEN } from './config.js';
import { MONEY } from './config.js';
import { PHASE } from './world.js';

/**
 * The controls of the current screen and phase: `{ id, x, y, width, height, enabled }`, in the
 * order they are drawn. Ids are the actions input.js reports: hit, stand, double, deal,
 * bet-up, bet-down.
 */
export function controlsFor(state, screen) {
  const list = [];
  const push = (id, x, y, width, height, enabled = true) => list.push({ id, x, y, width, height, enabled });
  const betCap = Math.min(MONEY.maxBet, state.bankroll);
  if (screen === SCREEN.title) {
    push('bet-down', 484, 528, 56, 56, state.bet > MONEY.minBet);
    push('bet-up', 740, 528, 56, 56, state.bet < betCap);
    push('deal', 415, 596, 450, 56);
    return list;
  }
  if (state.phase === PHASE.player) {
    push('hit', 399, 606, 150, 46);
    push('stand', 565, 606, 150, 46);
    push('double', 731, 606, 150, 46, state.player.length === 2 && state.bankroll >= state.bet);
    return list;
  }
  if (state.phase === PHASE.result) {
    push('bet-down', 400, 602, 46, 46, state.bet > MONEY.minBet);
    push('deal', 520, 600, 240, 46);
    push('bet-up', 834, 602, 46, 46, state.bet < betCap);
    return list;
  }
  if (state.phase === PHASE.over) push('deal', 505, 462, 270, 52);
  return list;
}

/** The control under a field-space point, if any. */
export function controlAt(list, x, y) {
  for (const control of list) {
    if (x >= control.x && x <= control.x + control.width && y >= control.y && y <= control.y + control.height) return control;
  }
  return null;
}
