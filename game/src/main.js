// Boot and the one loop: input is read every frame, the world advances on real time (the dealer's
// draws are paced inside it), and the renderer paints what is there.
//
// ?seed=N fixes the shoe. ?shot=start|play|win|loss stages that scene instead of running the
// loop, paints it once and sets window.__shotReady for a screenshot.
import { BEST_KEY, SCREEN } from './config.js';
import { createRandom } from './random.js';
import { createWorld, PHASE } from './world.js';
import { handValue } from './cards.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { controlsFor } from './controls.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas, (x, y) => renderer.toField(x, y));

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best bankroll then lasts this visit only.
  }
}

function screenOf(state) {
  return state.phase === PHASE.title ? SCREEN.title : SCREEN.play;
}

function runShot(name) {
  const scene = stageShot(name, world);
  renderer.draw(world.state, scene.screen, 0);
  window.__shotReady = true;
}

function runGame() {
  let best = readBest();
  let last = performance.now();
  let elapsed = 0;
  let announced = '';

  function announce(message) {
    if (message === announced) return;
    announced = message;
    status.textContent = message;
  }

  function handle(action) {
    const state = world.state;
    if (action === 'bet-up') world.adjustBet(1);
    else if (action === 'bet-down') world.adjustBet(-1);
    else if (action === 'deal') {
      if (state.phase === PHASE.over) world.restart();
      if (world.state.phase === PHASE.title || world.state.phase === PHASE.result) world.deal();
    } else if (action === 'hit') world.hit();
    else if (action === 'stand') world.stand();
    else if (action === 'double') world.doubleDown();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    elapsed += dt;
    world.step(dt);
    input.setControls(controlsFor(world.state, screenOf(world.state)));
    for (const action of input.takeActions()) handle(action);
    renderer.draw(world.state, screenOf(world.state), elapsed);
    if (world.state.best > best) {
      best = world.state.best;
      saveBest(best);
    }
    const state = world.state;
    if (state.phase === PHASE.player) {
      const hand = handValue(state.player);
      announce(`Your hand ${hand.soft && hand.total !== 21 ? 'soft ' : ''}${hand.total}. Hit, stand or double.`);
    }
    else if (state.phase === PHASE.dealer) announce('The dealer draws.');
    else if (state.phase === PHASE.result) announce(`${state.banner ? state.banner.title : 'Round over'}: ${state.payout >= 0 ? 'plus' : 'minus'} $${Math.abs(state.payout)}. Space to deal again.`);
    else if (state.phase === PHASE.over) announce('Out of chips. Space to buy back in.');
    else announce(`Golden Felt blackjack. Bet $${state.bet}, space to deal.`);
  }

  requestAnimationFrame(frame);
  announce('Golden Felt blackjack. Press space to deal.');
}

window.addEventListener('resize', () => renderer.resize());

if (shot) runShot(shot);
else runGame();
