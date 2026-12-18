// The screenshot scenes behind ?shot=start|play|win|loss. Each one plays the real rules forward
// from a fresh shoe, steered by a basic-strategy autopilot, and stops on the first frame that
// shows what the scene is for - so the picture is a real round, and the same seed always gives
// the same frame.
import { SCREEN } from './config.js';
import { handValue } from './cards.js';
import { PHASE, RESULT } from './world.js';

const STEP = 1 / 60;

/** The textbook move for the player's hand against the dealer's up card. */
function strategy(state) {
  const { total, soft } = handValue(state.player);
  const dealer = handValue(state.dealer.slice(0, 1)).total;
  if (soft) {
    if (total >= 19) return 'stand';
    if (total === 18 && dealer <= 8) return 'stand';
    return 'hit';
  }
  if (total >= 17) return 'stand';
  if (total >= 13 && dealer <= 6) return 'stand';
  if (total === 12 && dealer >= 4 && dealer <= 6) return 'stand';
  if (total === 11) return 'double';
  if (total === 10 && dealer <= 9) return 'double';
  return 'hit';
}

/**
 * Play one round, making the moves a player would, until `stop(state)` holds or the round is
 * paid out. Returns whether `stop` was reached.
 */
function playRound(world, stop) {
  world.deal();
  for (let guard = 0; guard < 4000; guard += 1) {
    const state = world.state;
    if (stop(state)) return true;
    if (state.phase === PHASE.player) {
      const move = strategy(state);
      if (move === 'double' && state.player.length === 2 && state.bankroll >= state.bet) world.doubleDown();
      else if (move === 'stand') world.stand();
      else world.hit();
    } else if (state.phase === PHASE.dealer) {
      world.step(STEP);
    } else {
      return stop(state);
    }
  }
  return false;
}

/** Play rounds (up to `limit`) until one frame satisfies `stop`; restart when the chips run out. */
function seek(world, stop, limit = 40) {
  for (let attempt = 0; attempt < limit; attempt += 1) {
    if (world.state.phase === PHASE.over) world.restart();
    if (playRound(world, stop)) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw: the title, or the table.
 * Any name other than play, win or loss is the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'win' && name !== 'loss') return { screen: SCREEN.title };
  if (name === 'play') {
    seek(world, (state) => state.phase === PHASE.player && state.player.length >= 3 && handValue(state.player).total <= 21);
  } else if (name === 'win') {
    seek(world, (state) => state.phase !== PHASE.player && state.phase !== PHASE.dealer && (state.result === RESULT.win || state.result === RESULT.blackjack));
  } else {
    seek(world, (state) => state.phase !== PHASE.player && state.phase !== PHASE.dealer && (state.result === RESULT.bust || state.result === RESULT.lose));
  }
  return { screen: SCREEN.play };
}
