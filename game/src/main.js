// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the weather, weeds and pests. ?shot=start|play|harvest|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, GRID, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas, world);
const audio = createAudio();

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
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { x: -1, y: -1 }, {});
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world, audio);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest ripe crops.');
  }

  function endGame(won) {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    if (won) audio.win();
    announce(won
      ? `Season complete! You reached the goal with ${world.state.coins} coins.`
      : `Season over. ${world.state.coins} coins. Best ${best}.`);
  }

  function applyClick(click) {
    if (!click) return;
    const plot = input.plotAt(click.x, click.y);
    const shop = input.shopAt(click.x, click.y);
    const toolBtn = input.toolButtonAt(click.x, click.y);
    if (toolBtn === 'endday') {
      const ev = world.endDay();
      audio.dayEnd();
      if (ev & (EVENT_OVER | EVENT_WIN)) endGame(Boolean(ev & EVENT_WIN));
      return;
    }
    if (toolBtn === 'water' || toolBtn === 'shovel' || toolBtn === 'harvest') {
      world.state.tool = toolBtn;
      return;
    }
    if (shop) {
      const result = world.buySeed(shop);
      if (result === 'coin') audio.coin();
      else audio.error();
      return;
    }
    if (plot < 0) return;
    const tool = world.state.tool;
    let result;
    if (tool === 'water') result = world.water(plot);
    else if (tool === 'shovel') result = world.shovel(plot);
    else if (tool === 'harvest') result = world.harvest(plot);
    else result = world.plant(plot, tool);
    if (result === 'plant') audio.plant();
    else if (result === 'water') audio.water();
    else if (result === 'harvest') { audio.harvest(); audio.coin(); }
    else if (result === 'weed') audio.weed();
    else if (result === 'pest') audio.pest();
    else audio.error();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      world.setMessage(muted ? 'Sound off.' : 'Sound on.');
    }
    const click = input.takeClick();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if ((actions & ACTION_CONFIRM) || click) startGame();
      return;
    }
    let resumed = false;
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if ((actions & (ACTION_PAUSE | ACTION_CONFIRM) || click) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      resumed = true;
    }
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) {
      const ev = world.endDay();
      audio.dayEnd();
      if (ev & (EVENT_OVER | EVENT_WIN)) endGame(Boolean(ev & EVENT_WIN));
    }
    if (screen === SCREEN_PLAY && !resumed) applyClick(click);
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, true);
      return;
    }
    if (screen === SCREEN_PLAY) world.step(STEP, false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, input.mouse, input);
  }

  // Leaving the tab pauses a running game rather than letting the day sit unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunny Patch. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
