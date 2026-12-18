// The cards themselves: a shoe of shuffled decks, and the arithmetic of a hand. Nothing here
// knows about the table or the screen, so the rules can be reasoned about (and tested) alone.

/** One card's rank and suit, with what the renderer and the rules need to read off it. */
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const SUITS = [
  { id: 's', name: 'spades', glyph: '\u2660', red: false },
  { id: 'h', name: 'hearts', glyph: '\u2665', red: true },
  { id: 'd', name: 'diamonds', glyph: '\u2666', red: true },
  { id: 'c', name: 'clubs', glyph: '\u2663', red: false },
];

/** A card's rank value: the ace counts 11 here and is lowered by handValue when it must be. */
export function rankValue(rank) {
  if (rank === 'A') return 11;
  if (rank === 'K' || rank === 'Q' || rank === 'J') return 10;
  return Number.parseInt(rank, 10);
}

/** A fresh shoe: `decks` 52-card decks shuffled with the seeded generator. */
export function createShoe(decks, random) {
  const cards = [];
  for (let deck = 0; deck < decks; deck += 1) {
    for (const suit of SUITS) {
      for (const rank of RANKS) cards.push({ rank, suit: suit.id, deck });
    }
  }
  for (let index = cards.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [cards[index], cards[swap]] = [cards[swap], cards[index]];
  }
  return cards;
}

/** A suit's record by id, for the renderer. */
export function suitOf(card) {
  return SUITS.find((suit) => suit.id === card.suit);
}

/**
 * The best total of a hand: every ace first counts 11, then each is lowered to 1 while the
 * total is over 21. `soft` is true while an ace still counts 11 (a soft hand cannot bust).
 */
export function handValue(cards) {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    total += rankValue(card.rank);
    if (card.rank === 'A') aces += 1;
  }
  let softAces = aces;
  while (total > 21 && softAces > 0) {
    total -= 10;
    softAces -= 1;
  }
  return { total, soft: softAces > 0 };
}

/** A two-card 21: the natural, paid 3 to 2. */
export function isBlackjack(cards) {
  return cards.length === 2 && handValue(cards).total === 21;
}

/** A short readable form of a hand, e.g. "19" or "soft 17". */
export function describeHand(cards) {
  const { total, soft } = handValue(cards);
  return soft && total !== 21 ? `soft ${total}` : String(total);
}
