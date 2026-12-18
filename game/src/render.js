// The painter: draws the table, the cards, the chips, the banners and every screen from the
// world's state. Pure drawing - it never changes the state - so a staged screenshot frame and a
// live round go through exactly the same code. All coordinates are the 1280x720 logical field
// from config.js; the canvas is scaled to fit the window once, in resize().
import { CARD, FIELD, FONT, FONT_SERIF, PALETTE, SCREEN } from './config.js';
import { SUITS, handValue, suitOf } from './cards.js';
import { controlsFor } from './controls.js';
import { PHASE } from './world.js';

const PIPS = {
  2: [[0.5, 0.18], [0.5, 0.82]],
  3: [[0.5, 0.18], [0.5, 0.5], [0.5, 0.82]],
  4: [[0.3, 0.18], [0.7, 0.18], [0.3, 0.82], [0.7, 0.82]],
  5: [[0.3, 0.18], [0.7, 0.18], [0.5, 0.5], [0.3, 0.82], [0.7, 0.82]],
  6: [[0.3, 0.18], [0.7, 0.18], [0.3, 0.5], [0.7, 0.5], [0.3, 0.82], [0.7, 0.82]],
  7: [[0.3, 0.18], [0.7, 0.18], [0.5, 0.34], [0.3, 0.5], [0.7, 0.5], [0.3, 0.82], [0.7, 0.82]],
  8: [[0.3, 0.18], [0.7, 0.18], [0.5, 0.34], [0.3, 0.5], [0.7, 0.5], [0.5, 0.66], [0.3, 0.82], [0.7, 0.82]],
  9: [[0.3, 0.14], [0.7, 0.14], [0.3, 0.38], [0.7, 0.38], [0.5, 0.5], [0.3, 0.62], [0.7, 0.62], [0.3, 0.86], [0.7, 0.86]],
  10: [[0.3, 0.14], [0.7, 0.14], [0.5, 0.26], [0.3, 0.38], [0.7, 0.38], [0.3, 0.62], [0.7, 0.62], [0.5, 0.74], [0.3, 0.86], [0.7, 0.86]],
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let originX = 0;
  let originY = 0;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    originX = (canvas.width - FIELD.width * scale) / 2;
    originY = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, originX, originY);
  }

  // ---- small drawing helpers -------------------------------------------------------------

  function roundRect(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function text(value, x, y, { size = 18, weight = 600, color = PALETTE.cream, align = 'center', font = FONT, spacing = 0, baseline = 'middle' } = {}) {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.letterSpacing = spacing ? `${spacing}px` : '0px';
    ctx.fillText(value, x, y);
    ctx.letterSpacing = '0px';
  }

  // ---- the table -------------------------------------------------------------------------

  function drawTable(labels = true) {
    const bg = ctx.createRadialGradient(FIELD.width / 2, 330, 120, FIELD.width / 2, 360, 820);
    bg.addColorStop(0, PALETTE.feltLight);
    bg.addColorStop(0.55, PALETTE.felt);
    bg.addColorStop(1, PALETTE.feltDark);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // The dealer's arc: a thin gold line with the house rules printed under it.
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(FIELD.width / 2, 320, 470, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    if (labels) {
      text('BLACKJACK PAYS 3 TO 2', FIELD.width / 2, 238, { size: 15, color: 'rgba(244, 239, 226, 0.5)', spacing: 5, weight: 500 });
      text('DEALER MUST STAND ON 17', FIELD.width / 2, 262, { size: 13, color: 'rgba(244, 239, 226, 0.34)', spacing: 4, weight: 500 });
    }

    // The rail across the bottom edge.
    const rail = ctx.createLinearGradient(0, FIELD.height - 74, 0, FIELD.height);
    rail.addColorStop(0, PALETTE.railLight);
    rail.addColorStop(0.35, PALETTE.rail);
    rail.addColorStop(1, '#20130b');
    ctx.fillStyle = rail;
    ctx.fillRect(0, FIELD.height - 66, FIELD.width, 66);
    ctx.fillStyle = 'rgba(217, 164, 65, 0.6)';
    ctx.fillRect(0, FIELD.height - 68, FIELD.width, 2);
  }

  // ---- cards -----------------------------------------------------------------------------

  function drawCardBack(x, y) {
    const { width: w, height: h } = CARD;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    roundRect(x, y, w, h, CARD.radius);
    ctx.fillStyle = '#8e2f3c';
    ctx.fill();
    ctx.restore();
    roundRect(x + 7, y + 7, w - 14, h - 14, CARD.radius - 4);
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 2;
    ctx.stroke();
    // A diamond lattice inside the border, clipped to the card.
    ctx.save();
    roundRect(x + 9, y + 9, w - 18, h - 18, CARD.radius - 5);
    ctx.clip();
    ctx.strokeStyle = 'rgba(242, 205, 107, 0.35)';
    ctx.lineWidth = 1;
    for (let d = -h; d < w + h; d += 14) {
      ctx.beginPath();
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d + h, y + h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + d, y + h);
      ctx.lineTo(x + d + h, y);
      ctx.stroke();
    }
    ctx.restore();
    // The centre medallion.
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, 26, 34, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#8e2f3c';
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 2;
    ctx.stroke();
    text('GF', x + w / 2, y + h / 2 + 1, { size: 22, font: FONT_SERIF, weight: 700, color: PALETTE.goldBright });
  }

  function drawCardFace(x, y, card) {
    const { width: w, height: h } = CARD;
    const suit = suitOf(card);
    const ink = suit.red ? PALETTE.red : PALETTE.black;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 4;
    roundRect(x, y, w, h, CARD.radius);
    ctx.fillStyle = '#fbf8f0';
    ctx.fill();
    ctx.restore();
    roundRect(x + 1, y + 1, w - 2, h - 2, CARD.radius - 1);
    ctx.strokeStyle = 'rgba(32, 36, 44, 0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Corner indices, top-left and bottom-right (the bottom one turned over).
    text(card.rank, x + 16, y + 20, { size: 21, weight: 700, color: ink, align: 'left' });
    text(suit.glyph, x + 17, y + 42, { size: 17, color: ink, align: 'left' });
    ctx.save();
    ctx.translate(x + w - 17, y + h - 17);
    ctx.rotate(Math.PI);
    text(card.rank, 0, 22, { size: 21, weight: 700, color: ink, align: 'left' });
    text(suit.glyph, 1, 0, { size: 17, color: ink, align: 'left' });
    ctx.restore();

    // The middle: pips for numbers, a big glyph for the ace, an ornate letter for the court.
    const centre = { x: x + w / 2, y: y + h / 2, w: w - 44, h: h - 60 };
    const pips = PIPS[Number.parseInt(card.rank, 10)];
    if (pips) {
      for (const [px, py] of pips) {
        text(suit.glyph, centre.x - centre.w / 2 + px * centre.w, y + 34 + py * centre.h, { size: 19, color: ink });
      }
    } else if (card.rank === 'A') {
      text(suit.glyph, centre.x, centre.y, { size: 56, color: ink });
    } else {
      roundRect(centre.x - 30, centre.y - 40, 60, 80, 6);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(suit.glyph, centre.x, centre.y - 22, { size: 15, color: ink });
      text(card.rank, centre.x, centre.y + 4, { size: 34, font: FONT_SERIF, weight: 700, color: ink });
      text(suit.glyph, centre.x, centre.y + 26, { size: 15, color: ink });
    }
  }

  /** A hand laid out in a fan: cards overlap, the last card fully shown. */
  function drawHand(cards, y, hiddenIndex = -1) {
    const n = cards.length;
    if (n === 0) return;
    const total = CARD.width + (n - 1) * (CARD.width - CARD.overlap);
    const startX = FIELD.width / 2 - total / 2;
    for (let index = 0; index < n; index += 1) {
      const x = startX + index * (CARD.width - CARD.overlap);
      if (index === hiddenIndex) drawCardBack(x, y);
      else drawCardFace(x, y, cards[index]);
    }
  }

  // ---- chips and labels ------------------------------------------------------------------

  function drawChip(x, y, radius, colour, label) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // The white edge stripes every casino chip has.
    ctx.strokeStyle = PALETTE.chipWhite;
    ctx.lineWidth = radius * 0.28;
    for (let wedge = 0; wedge < 6; wedge += 1) {
      const angle = (wedge / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x, y, radius - radius * 0.12, angle - 0.16, angle + 0.16);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fill();
    text(label, x, y + 1, { size: radius * 0.62, weight: 800, color: '#1d2126' });
  }

  function drawPill(x, y, label, value, tone = PALETTE.cream) {
    ctx.font = `700 16px ${FONT}`;
    ctx.letterSpacing = '2px';
    const labelWidth = ctx.measureText(label).width;
    ctx.letterSpacing = '0px';
    ctx.font = `800 20px ${FONT}`;
    const valueWidth = ctx.measureText(value).width;
    const width = labelWidth + valueWidth + 58;
    roundRect(x - width / 2, y - 19, width, 38, 19);
    ctx.fillStyle = 'rgba(8, 26, 18, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(label, x - width / 2 + 18, y + 1, { size: 14, weight: 600, color: PALETTE.muted, align: 'left', spacing: 2 });
    text(value, x + width / 2 - 18, y + 1, { size: 20, weight: 800, color: tone, align: 'right' });
  }

  // ---- controls --------------------------------------------------------------------------

  const LABELS = {
    hit: 'HIT',
    stand: 'STAND',
    double: 'DOUBLE',
    deal: 'DEAL',
    'bet-up': '+',
    'bet-down': '\u2212',
  };

  function drawButton(control, label, primary = false) {
    const { x, y, width, height, enabled } = control;
    roundRect(x, y, width, height, height / 2);
    ctx.fillStyle = primary
      ? enabled ? 'rgba(217, 164, 65, 0.94)' : 'rgba(217, 164, 65, 0.28)'
      : enabled ? 'rgba(8, 26, 18, 0.7)' : 'rgba(8, 26, 18, 0.45)';
    ctx.fill();
    ctx.strokeStyle = enabled ? 'rgba(242, 205, 107, 0.8)' : 'rgba(157, 179, 166, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(label, x + width / 2, y + height / 2 + 1, {
      size: primary ? 20 : 16,
      weight: 800,
      color: enabled ? (primary ? '#1d2126' : PALETTE.cream) : 'rgba(157, 179, 166, 0.55)',
      spacing: 2,
    });
  }

  /** Paint every control the current screen offers; `context` names the deal button. */
  function drawControls(state, screen, dealLabel = 'DEAL') {
    for (const control of controlsFor(state, screen)) {
      const label = control.id === 'deal' ? dealLabel : LABELS[control.id];
      drawButton(control, label, control.id === 'deal');
    }
  }

  // ---- screens ---------------------------------------------------------------------------

  function drawTitle(state, time) {
    drawTable(false);
    // A fan of cards behind the wordmark.
    const fan = [
      { rank: 'A', suit: 's', angle: -0.42 },
      { rank: 'K', suit: 'h', angle: -0.21 },
      { rank: 'Q', suit: 'd', angle: 0 },
      { rank: 'J', suit: 'c', angle: 0.21 },
      { rank: 'A', suit: 'h', angle: 0.42 },
    ];
    fan.forEach((card, index) => {
      ctx.save();
      ctx.translate(FIELD.width / 2 - 300 + index * 150, 430);
      ctx.rotate(card.angle);
      ctx.globalAlpha = 0.92;
      drawCardFace(-CARD.width / 2, -CARD.height / 2, card);
      ctx.restore();
    });
    text('THE GOLDEN FELT', FIELD.width / 2, 110, { size: 22, weight: 600, color: PALETTE.gold, spacing: 9 });
    text('BLACKJACK', FIELD.width / 2, 196, { size: 108, font: FONT_SERIF, weight: 700, color: PALETTE.cream });
    text('twenty-one \u00b7 blackjack pays 3 to 2 \u00b7 dealer stands on 17', FIELD.width / 2, 262, { size: 18, weight: 500, color: PALETTE.muted });
    text(`$${state.bet}`, FIELD.width / 2, 556, { size: 40, weight: 800, color: PALETTE.goldBright });
    text('YOUR BET', FIELD.width / 2, 590, { size: 12, weight: 600, color: PALETTE.muted, spacing: 3 });
    if (state.best > 0) text(`BEST BANKROLL $${state.best}`, FIELD.width - 40, 40, { size: 15, weight: 600, color: PALETTE.muted, align: 'right' });
    drawControls(state, SCREEN.title);
    const pulse = 0.5 + 0.5 * Math.sin(time * 3);
    ctx.globalAlpha = 0.55 + 0.3 * pulse;
    text('H hit \u00b7 S stand \u00b7 D double \u00b7 \u2191\u2193 bet \u00b7 or click', FIELD.width / 2, 678, { size: 15, weight: 500, color: PALETTE.cream });
    ctx.globalAlpha = 1;
  }

  function drawMoneyBar(state) {
    const y = FIELD.height - 34;
    // Bankroll, on the left.
    drawChip(52, y, 18, PALETTE.chipBlue, '$');
    text(`BANKROLL $${state.bankroll}`, 82, y + 1, { size: 17, weight: 700, align: 'left', color: PALETTE.cream });
    // The bet, on the right.
    drawChip(FIELD.width - 150, y, 18, PALETTE.chipRed, '$');
    text(`BET $${state.bet}`, FIELD.width - 120, y + 1, { size: 17, weight: 700, align: 'left', color: PALETTE.cream });
    // The key hints in the middle.
    const hint = state.phase === PHASE.player ? 'H HIT \u00b7 S STAND \u00b7 D DOUBLE' : 'SPACE DEAL \u00b7 \u2191\u2193 BET';
    text(hint, FIELD.width / 2, y + 1, { size: 14, weight: 600, color: 'rgba(244, 239, 226, 0.55)', spacing: 2 });
  }

  function drawBanner(banner, payout) {
    const width = 520;
    const x = FIELD.width / 2 - width / 2;
    const y = 296;
    roundRect(x, y, width, 104, 18);
    ctx.fillStyle = 'rgba(8, 26, 18, 0.82)';
    ctx.fill();
    const tone = banner.tone === 'win' ? PALETTE.win : banner.tone === 'loss' ? PALETTE.loss : PALETTE.push;
    ctx.strokeStyle = tone;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    text(banner.title, FIELD.width / 2, y + 40, { size: 38, weight: 800, color: tone, spacing: 3 });
    const detail = payout > 0 ? `+$${payout}` : payout < 0 ? `-$${Math.abs(payout)}` : 'Push \u00b7 your bet back';
    text(detail, FIELD.width / 2, y + 78, { size: 22, weight: 700, color: PALETTE.cream });
  }

  function drawPlay(state) {
    drawTable();
    const dealerValue = handValue(state.dealer).total;
    const shownDealer = state.holeHidden ? handValue(state.dealer.slice(0, 1)).total : dealerValue;
    drawPill(FIELD.width / 2, 40, 'DEALER', state.holeHidden ? `${shownDealer} + ?` : String(dealerValue));
    drawHand(state.dealer, 64, state.holeHidden ? 1 : -1);

    // The bet sits on the felt beside the player's hand, like a stack of chips.
    if (state.bet > 0) drawChip(1006, 520, 26, PALETTE.chipRed, `$${state.bet}`);

    if (state.phase === PHASE.player) {
      text('HIT OR STAND?', FIELD.width / 2, 300, { size: 30, weight: 800, color: PALETTE.cream });
      text('closest to 21 without going over', FIELD.width / 2, 334, { size: 16, weight: 500, color: PALETTE.muted });
    } else if (state.phase === PHASE.dealer) {
      text('DEALER DRAWS', FIELD.width / 2, 300, { size: 30, weight: 800, color: PALETTE.cream });
      text('the dealer stands on 17', FIELD.width / 2, 334, { size: 16, weight: 500, color: PALETTE.muted });
    }
    if (state.phase === PHASE.result || state.phase === PHASE.over) drawBanner(state.banner, state.payout);

    drawPill(FIELD.width / 2, 424, 'YOU', String(handValue(state.player).total), PALETTE.goldBright);
    drawHand(state.player, 448);
    drawMoneyBar(state);
    if (state.phase === PHASE.over) drawGameOver(state);
    drawControls(state, SCREEN.play, state.phase === PHASE.over ? 'BUY BACK IN' : 'DEAL AGAIN');
  }

  function drawGameOver(state) {
    ctx.fillStyle = 'rgba(6, 16, 11, 0.68)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('OUT OF CHIPS', FIELD.width / 2, 300, { size: 64, font: FONT_SERIF, weight: 700, color: PALETTE.loss });
    text(`hands played ${state.hands.played} \u00b7 won ${state.hands.won} \u00b7 lost ${state.hands.lost} \u00b7 pushed ${state.hands.pushed}`, FIELD.width / 2, 356, { size: 17, weight: 500, color: PALETTE.muted });
    text('PRESS SPACE TO BUY BACK IN', FIELD.width / 2, 424, { size: 22, weight: 800, color: PALETTE.goldBright, spacing: 4 });
  }

  function draw(state, screen, time = 0) {
    ctx.setTransform(scale, 0, 0, scale, originX, originY);
    if (screen === SCREEN.title) drawTitle(state, time);
    else drawPlay(state);
  }

  /** A pointer position (CSS pixels) as a point on the 1280x720 field. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) * canvas.width) / rect.width;
    const y = ((clientY - rect.top) * canvas.height) / rect.height;
    return { x: (x - originX) / scale, y: (y - originY) / scale };
  }

  resize();
  return { draw, resize, toField };
}
