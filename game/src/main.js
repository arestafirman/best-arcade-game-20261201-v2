// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and game over. One button throws (Space / click); keys 1-5 or a tap on the menu
// pick the ramen.
//
// ?seed=N fixes the crowd pattern. ?shot=cover|combo|boss|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BREAK, EVENT_MISSION, EVENT_NIGHT, EVENT_OVER, EVENT_POWER, EVENT_SERVE, EVENT_THROW, EVENT_WRONG } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, ACTION_THROW, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { RAMEN } from './config.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** The ramen menu strip at the bottom: a pointer press there picks a ramen. */
const MENU_TOP = 634;
const MENU_BOTTOM = 700;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');

/** Size the canvas backing store to the window (so the 1280x720 field is drawn 1:1, not upscaled from 300x150). */
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.floor(window.innerWidth * dpr);
  const h = Math.floor(window.innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas);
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

/** Map a pointer press in canvas pixels to the logical 1280x720 field. */
function toField(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / 1280, rect.height / 720);
  const ox = (rect.width - 1280 * scale) / 2;
  const oy = (rect.height - 720 * scale) / 2;
  return { x: (clientX - rect.left - ox) / scale, y: (clientY - rect.top - oy) / scale };
}

/** Which menu bowl (0-4) a field point falls on, or -1 when it is not on the menu. */
function menuPick(point) {
  if (point.y < MENU_TOP || point.y > MENU_BOTTOM) return -1;
  for (let i = 0; i < RAMEN.length; i += 1) {
    const bx = 560 + i * 62;
    if (Math.abs(point.x - bx) <= 26) return i;
  }
  return -1;
}

function runShot(name) {
  const scene = stageShot(name, world, random);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.state.elapsed);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  // A throw pressed between frames is kept until the next world step takes it.
  let pendingThrow = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each serve.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Night 1. Throw the ramen each customer ordered.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (world.state.victory) audio.victory();
    else audio.over();
    announce(`Warung tutup. Score ${world.state.score}. Tips $${world.state.tips}. Best ${best}.`);
  }

  function playSounds(events) {
    if (events & EVENT_THROW) audio.throw();
    if (events & EVENT_SERVE) audio.serve();
    if (events & EVENT_WRONG) audio.wrong();
    if (events & EVENT_BREAK) audio.break();
    if (events & EVENT_POWER) audio.power();
    if (events & EVENT_NIGHT) audio.night();
    if (events & EVENT_MISSION) audio.combo(3);
  }

  function handleActions() {
    const actions = input.takeActions();
    const wasPlaying = screen === SCREEN_PLAY;
    const pointer = input.takePointer();
    if (pointer) {
      const point = toField(pointer.x, pointer.y);
      const pick = menuPick(point);
      if (pick >= 0) {
        input.setSelectedRamen(pick);
        world.state.selectedRamen = pick;
        return;
      }
    }
    if (input.takeSelectionChanged()) {
      world.state.selectedRamen = input.selectedRamen();
    }
    if (wasPlaying && (actions & ACTION_THROW)) pendingThrow = true;
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_PLAY)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, null, true);
      return;
    }
    const throwing = pendingThrow;
    pendingThrow = false;
    const events = world.step(STEP, { throw: throwing, ramen: input.selectedRamen() }, false);
    playSounds(events);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_SERVE) {
      announce(`Served. Score ${world.state.score}.`);
    }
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
    renderer.draw(world.state, screen, best, world.state.elapsed);
  }

  // Leaving the tab pauses a running game rather than letting patience run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Night Shift Ramen. Press Space or click to start. Keys 1 to 5 pick the ramen.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
