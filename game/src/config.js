// Every tuning number, size and colour of Golden Felt in one place. The table is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule depends on the
// screen size. Rules of the house are constants too, so the world never hard-codes them.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: the dealer's card reveals are timed in steps. */
export const STEP = 1 / 60;

/** How many 52-card decks are shuffled into the shoe, and when it is reshuffled. */
export const SHOE = { decks: 4, reshuffleAt: 40 };

export const MONEY = {
  bankroll: 100,
  bet: 10,
  minBet: 5,
  betStep: 5,
  maxBet: 50,
  blackjackPays: 1.5,
};

/** The house rules, as the title screen states them. */
export const HOUSE = {
  dealerStandsOn: 17,
  doubleOn: 'any two cards',
};

export const CARD = {
  width: 104,
  height: 144,
  radius: 10,
  overlap: 38,
  lift: 14,
};

/** Seconds a deal or a dealer draw waits between cards, so the table reads as it moves. */
export const DEAL_PACE = 0.18;

export const PALETTE = {
  felt: '#0c3524',
  feltLight: '#17563a',
  feltDark: '#082418',
  rail: '#3a2416',
  railLight: '#6b4326',
  gold: '#d9a441',
  goldBright: '#f2cd6b',
  cream: '#f4efe2',
  ink: '#20242c',
  red: '#c8323c',
  black: '#20242c',
  chipBlue: '#2f6fb3',
  chipRed: '#c0392b',
  chipWhite: '#eef1f5',
  win: '#57d68a',
  loss: '#e5534b',
  push: '#e8c15a',
  muted: '#9db3a6',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_SERIF = 'Georgia, "Times New Roman", serif';

/** Where the best bankroll is kept between visits (this browser only). */
export const BEST_KEY = 'golden-felt.best';

/** Screens the renderer knows how to paint. */
export const SCREEN = {
  title: 'title',
  play: 'play',
  result: 'result',
  over: 'over',
};
