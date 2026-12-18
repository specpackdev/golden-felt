// The house rules as a state machine: the shoe, the bet, the player's decisions (hit, stand,
// double), the dealer's draw to 17, and who is paid. It knows nothing about the screen: the
// renderer paints `state`, the loop calls step(dt), and the screenshot scenes drive the same
// functions a player does, so a staged frame is a real round.
import { DEAL_PACE, HOUSE, MONEY, SHOE } from './config.js';
import { createShoe, handValue, isBlackjack } from './cards.js';

export const PHASE = { title: 'title', player: 'player', dealer: 'dealer', result: 'result', over: 'over' };

export const RESULT = { win: 'win', lose: 'lose', push: 'push', blackjack: 'blackjack', bust: 'bust' };

/** What the banner says for each result, and the colour the renderer gives it. */
export const BANNERS = {
  win: { title: 'YOU WIN', tone: 'win' },
  blackjack: { title: 'BLACKJACK!', tone: 'win' },
  bust: { title: 'BUST', tone: 'loss' },
  lose: { title: 'DEALER WINS', tone: 'loss' },
  push: { title: 'PUSH', tone: 'push' },
};

export function createWorld(random) {
  const state = {
    shoe: [],
    bankroll: MONEY.bankroll,
    bet: MONEY.bet,
    player: [],
    dealer: [],
    holeHidden: false,
    phase: PHASE.title,
    result: null,
    banner: null,
    payout: 0,
    timer: 0,
    hands: { played: 0, won: 0, lost: 0, pushed: 0 },
    best: MONEY.bankroll,
  };

  function refill() {
    state.shoe = createShoe(SHOE.decks, random);
  }

  function draw() {
    if (state.shoe.length < SHOE.reshuffleAt) refill();
    return state.shoe.pop();
  }

  function setBet(value) {
    const cap = Math.max(Math.min(MONEY.maxBet, state.bankroll), 0);
    state.bet = Math.max(0, Math.min(value, cap));
  }

  function adjustBet(direction) {
    if (state.phase !== PHASE.title && state.phase !== PHASE.result) return;
    setBet(state.bet + direction * MONEY.betStep);
    if (state.bet === 0 && state.bankroll > 0) setBet(MONEY.betStep);
  }

  function resolve() {
    state.holeHidden = false;
    const player = handValue(state.player);
    const dealer = handValue(state.dealer);
    const playerNatural = isBlackjack(state.player);
    const dealerNatural = isBlackjack(state.dealer);
    let result;
    let payout = 0;
    if (player.total > 21) result = RESULT.bust;
    else if (playerNatural && dealerNatural) { result = RESULT.push; payout = state.bet; }
    else if (playerNatural) { result = RESULT.blackjack; payout = state.bet + Math.floor(state.bet * MONEY.blackjackPays); }
    else if (dealerNatural) result = RESULT.lose;
    else if (dealer.total > 21) { result = RESULT.win; payout = state.bet * 2; }
    else if (player.total > dealer.total) { result = RESULT.win; payout = state.bet * 2; }
    else if (player.total === dealer.total) { result = RESULT.push; payout = state.bet; }
    else result = RESULT.lose;
    state.bankroll += payout;
    state.payout = payout - state.bet;
    state.result = result;
    state.banner = BANNERS[result];
    state.hands.played += 1;
    if (result === RESULT.win || result === RESULT.blackjack) state.hands.won += 1;
    else if (result === RESULT.lose || result === RESULT.bust) state.hands.lost += 1;
    else state.hands.pushed += 1;
    state.best = Math.max(state.best, state.bankroll);
    state.phase = state.bankroll < MONEY.minBet ? PHASE.over : PHASE.result;
    if (state.phase === PHASE.over) state.banner = { title: 'OUT OF CHIPS', tone: 'loss' };
  }

  function deal() {
    if (state.phase !== PHASE.title && state.phase !== PHASE.result) return;
    if (state.bankroll < MONEY.minBet) return;
    setBet(state.bet);
    state.bankroll -= state.bet;
    state.player = [draw(), draw()];
    state.dealer = [draw(), draw()];
    state.holeHidden = true;
    state.result = null;
    state.banner = null;
    state.payout = 0;
    state.timer = 0;
    if (isBlackjack(state.player)) {
      resolve();
      return;
    }
    state.phase = PHASE.player;
  }

  function hit() {
    if (state.phase !== PHASE.player) return;
    state.player.push(draw());
    const { total } = handValue(state.player);
    if (total > 21) resolve();
    else if (total === 21) stand();
  }

  function stand() {
    if (state.phase !== PHASE.player) return;
    state.phase = PHASE.dealer;
    state.holeHidden = false;
    state.timer = 0;
  }

  function doubleDown() {
    if (state.phase !== PHASE.player || state.player.length !== 2) return;
    if (state.bankroll < state.bet) return;
    state.bankroll -= state.bet;
    state.bet *= 2;
    state.player.push(draw());
    if (handValue(state.player).total > 21) resolve();
    else stand();
  }

  /** Advance the dealer's draws: one card every DEAL_PACE seconds, standing on 17 and up. */
  function step(dt) {
    if (state.phase !== PHASE.dealer) return;
    state.timer += dt;
    while (state.timer >= DEAL_PACE && state.phase === PHASE.dealer) {
      state.timer -= DEAL_PACE;
      if (handValue(state.dealer).total >= HOUSE.dealerStandsOn) {
        resolve();
        return;
      }
      state.dealer.push(draw());
    }
  }

  function restart() {
    state.bankroll = MONEY.bankroll;
    state.bet = MONEY.bet;
    state.player = [];
    state.dealer = [];
    state.holeHidden = false;
    state.phase = PHASE.title;
    state.result = null;
    state.banner = null;
    state.payout = 0;
    state.hands = { played: 0, won: 0, lost: 0, pushed: 0 };
    state.best = MONEY.bankroll;
  }

  function reset() {
    refill();
    restart();
  }

  return { state, reset, deal, hit, stand, doubleDown, step, adjustBet, setBet, restart };
}
