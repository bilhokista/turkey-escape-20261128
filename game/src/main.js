// Not On The Menu! - boot and the one loop. Builds the farm, the run, the HUD, the menus and the
// sound, then moves between four screens: title, play, pause and end (caught or escaped). The world
// advances in fixed 1/60 s steps; each step's events become popups, sounds and shakes.
//
// ?seed=N fixes the farmer's choices. ?shot=play|stealth|barn|woods|title|caught|escaped stages that moment
// with the real game objects, renders it and sets window.__shotReady for a screenshot.
import { createEscapeRun } from './game/escape-run.js';
import { stageShot } from './game/shot-director.js';
import { rankFor, readBest, saveBest } from './game/scoring.js';
import { createHud, hudViewOf } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { createEventFeedback } from './ui/event-feedback.js';
import { createSfx } from './audio/sfx.js';
import { createMusic } from './audio/music.js';
import { buildLevel } from './world/level-builder.js';
import { createStageScene } from './world/scene-setup.js';
import { createCameraRig } from './world/camera-rig.js';
import { createEffects } from './world/effects.js';
import { createDioramas } from './world/dioramas.js';
import { STAGES } from './world/stages.js';
import { ACTION_BACK, ACTION_CONFIRM, ACTION_HIDE, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE, createInput } from './core/input.js';
import { createRandom } from './core/random.js';
import { MUTE_KEY, STEP } from './core/config.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;
/** Seconds between being caught (or escaping) and the end card, so the moment can land. */
const END_DELAY = 1.6;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 1e9);

const canvas = document.getElementById('stage');
const ui = document.getElementById('ui');
const status = document.getElementById('status');

const stage = createStageScene(canvas);
const { renderer, scene, camera } = stage;
const level = buildLevel(1);
scene.add(level.root);
const effects = createEffects(scene, createRandom(seed + 17));
const game = createEscapeRun({ scene, level, random: createRandom(seed), effects });
const rig = createCameraRig(camera);
const dioramas = createDioramas(scene);
const hud = createHud(ui);
const sfx = createSfx();
const music = createMusic(sfx);
const input = createInput(canvas);

let mode = 'title';
let best = readBest();
let endShown = false;
let accumulator = 0;
let last = performance.now();
let clock = 0;

const announce = (text) => { status.textContent = text; };
const atmosphere = (x, z) => stage.updateAtmosphere(x, z);
const screens = createScreens(ui, (action) => handleAction(action));
const present = createEventFeedback({ hud, sfx, rig, announce, livesLeft: () => game.run.lives });

function readMuted() {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function setMuted(muted) {
  sfx.setMuted(muted);
  screens.setMuted(muted);
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Storage off: the choice lasts this visit.
  }
}

function startRun() {
  sfx.unlock();
  music.start();
  game.reset();
  hud.clear();
  screens.hideAll();
  mode = 'play';
  endShown = false;
  accumulator = 0;
  rig.snap(game.tom.x, game.tom.z, null);
  hud.showBanner('STAGE 1: THE FARMYARD', STAGES[0].hint);
  sfx.play('gobble');
  announce('Run started. Sneak past Farmer Grubb.');
}

function goTitle() {
  mode = 'title';
  hud.hide();
  hud.clear();
  screens.showTitle(best);
  announce('Title screen. Press Enter to start the escape.');
}

function pauseRun() {
  mode = 'pause';
  screens.showPause();
  announce('Paused.');
}

function showEnd() {
  const { run, scoring } = game;
  const score = Math.round(scoring.state.score);
  const newBest = score > best;
  if (newBest) {
    best = score;
    saveBest(best);
  }
  mode = 'end';
  hud.hide();
  screens.showEnd({
    result: run.result,
    line: run.endText,
    score,
    best,
    newBest,
    rank: rankFor(score),
    metres: scoring.state.metres,
    seconds: run.elapsed,
    corn: scoring.state.corn,
    closeCalls: scoring.state.closeCalls,
    lives: run.lives,
    stageName: run.result === 'escaped' ? 'Freedom!' : STAGES[run.stageIndex].name,
  });
  announce(run.result === 'escaped' ? `Escaped! Score ${score}.` : `Caught! Score ${score}.`);
}

/** A menu button or a key that means the same thing. */
function handleAction(action) {
  sfx.unlock();
  sfx.play('click');
  if (action === 'start' || action === 'restart') startRun();
  else if (action === 'resume' && mode === 'pause') {
    mode = 'play';
    screens.hideAll();
  } else if (action === 'title') goTitle();
  else if (action === 'mute') setMuted(!sfx.isMuted());
}

function controlsFor(actions, firstStep) {
  const move = input.move();
  return {
    moveX: move.x,
    moveY: move.y,
    dash: input.dashHeld(),
    flapHeld: input.flapHeld(),
    jump: firstStep && Boolean(actions & ACTION_JUMP),
    hide: firstStep && Boolean(actions & ACTION_HIDE),
  };
}

/** One frame of a run in play: fixed steps, then feedback, camera, HUD and music. */
function playFrame(dt, actions) {
  if (actions & ACTION_PAUSE) {
    pauseRun();
    return;
  }
  accumulator += dt;
  let first = true;
  while (accumulator >= STEP) {
    game.step(STEP, controlsFor(actions, first));
    first = false;
    accumulator -= STEP;
  }
  for (const event of game.run.events) present(event);
  game.run.events.length = 0;
  hud.tick(dt);
  game.render();
  const chasing = game.farmer.state === 'CHASING' || game.farmer.state === 'CORNERING';
  rig.follow(dt, clock, game.tom.x, game.tom.z, game.tom.dashing, chasing ? game.farmer.z : null);
  atmosphere(game.tom.x, game.tom.z);
  hud.update(hudViewOf(game, best));
  music.setIntensity(chasing ? 1 : 0);
  music.setHush(game.tom.hidden);
  if (game.run.result && game.run.endTimer >= END_DELAY && !endShown) {
    endShown = true;
    showEnd();
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, MAX_FRAME);
  last = now;
  clock += dt;
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) setMuted(!sfx.isMuted());
  const wasPlaying = mode === 'play';

  if (mode === 'title') {
    if (actions & ACTION_CONFIRM) startRun();
    else dioramas.poseTitle(game, rig, clock, atmosphere);
  } else if (mode === 'pause') {
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) handleAction('resume');
  } else if (mode === 'end') {
    if (actions & ACTION_CONFIRM) startRun();
    else if (actions & ACTION_BACK) goTitle();
    else if (game.run.result === 'escaped') dioramas.poseEscaped(game, rig, clock, atmosphere);
    else dioramas.poseCaught(game, rig, clock, atmosphere);
  }
  // A key that just started a run (Enter, Space) is not also Tom's first jump.
  if (mode === 'play') playFrame(dt, wasPlaying ? actions : 0);
  renderer.render(scene, camera);
}

/** Stage a screenshot moment, paint it a few times and flag it ready. */
function runShot(name) {
  mode = stageShot(name, { game, level, effects, hud, screens, rig, dioramas, atmosphere });
  let painted = 0;
  function paint() {
    renderer.render(scene, camera);
    painted += 1;
    if (painted < 3) {
      requestAnimationFrame(paint);
      return;
    }
    window.__renderInfo = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, batches: level.batches };
    window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') pauseRun();
});
canvas.addEventListener('click', () => {
  if (mode === 'title' || mode === 'end') input.pressConfirm();
  else if (mode === 'pause') handleAction('resume');
});

// A read-only handle for automated play-tests and the curious (open the console, look around).
window.notOnTheMenu = { game, level, get mode() { return mode; } };

setMuted(readMuted());
if (shot) {
  runShot(shot);
} else {
  goTitle();
  requestAnimationFrame(frame);
}
