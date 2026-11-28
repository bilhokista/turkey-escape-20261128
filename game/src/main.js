// Not On The Menu! - boot and the one loop. Builds the farm, the run, the HUD, the menus and the
// sound, then moves between four screens: title, play, pause and end (caught or escaped). The
// world advances in fixed 1/60 s steps; each step's events become popups, sounds and shakes.
//
// ?seed=N fixes the farmer's choices. ?shot=play|stealth|title|caught|escaped stages that moment
// with the real game objects, renders it and sets window.__shotReady for a screenshot.
import { MUTE_KEY, STEP } from './core/config.js';
import { createRandom } from './core/random.js';
import { ACTION_BACK, ACTION_CONFIRM, ACTION_HIDE, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE, createInput } from './core/input.js';
import { createStageScene } from './world/scene-setup.js';
import { buildLevel } from './world/level-builder.js';
import { createCameraRig } from './world/camera-rig.js';
import { createEffects } from './world/effects.js';
import { createDioramas } from './world/dioramas.js';
import { createEscapeRun } from './game/escape-run.js';
import { rankFor, readBest, saveBest } from './game/scoring.js';
import { stageShot } from './game/shot-director.js';
import { createHud, hudViewOf } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { createSfx } from './audio/sfx.js';
import { createMusic } from './audio/music.js';
import { STAGES } from './world/stages.js';

const MAX_FRAME = 0.25;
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

let mode = 'title';
let best = readBest();
let endShown = false;
const announce = (text) => { status.textContent = text; };
const atmosphere = (x, z) => stage.updateAtmosphere(x, z);

const screens = createScreens(ui, (action) => handleAction(action));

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

function handleAction(action) {
  sfx.unlock();
  sfx.play('click');
  switch (action) {
    case 'start':
    case 'restart':
      startRun();
      break;
    case 'resume':
      if (mode === 'pause') {
        mode = 'play';
        screens.hideAll();
      }
      break;
    case 'title':
      goTitle();
      break;
    case 'mute':
      setMuted(!sfx.isMuted());
      break;
    default:
      break;
  }
}

/** Turn what the run reports into sound, popups, flashes and camera shake. */
function present(event) {
  switch (event.type) {
    case 'popup':
      hud.popup(event.text, event.points, event.tone);
      if (event.tone === 'trick') sfx.play('trick');
      break;
    case 'spotted':
      sfx.play('spotted');
      hud.flash('255,70,20');
      rig.kick(0.25);
      announce('Spotted! The farmer is chasing you.');
      break;
    case 'hurt':
      sfx.play('hurt');
      hud.flash('255,30,20');
      rig.kick(0.8);
      announce(`Hit. ${game.run.lives} feathers left.`);
      break;
    case 'caught-once':
      sfx.play('grabbed');
      break;
    case 'corn':
      sfx.play('corn', event.multiplier);
      break;
    case 'jump':
      sfx.play('jump');
      break;
    case 'land':
      sfx.play('land');
      break;
    case 'step':
      if (event.slowed === 'mud') sfx.play('splash');
      else sfx.play('step', event.dashing);
      break;
    case 'hide':
    case 'unhide':
      sfx.play('hide');
      break;
    case 'squawk':
      sfx.play('squawk');
      hud.popup('BUK-BAWK!', 0, 'info');
      break;
    case 'oven-warn':
      sfx.play('ovenWarn');
      break;
    case 'oven-blast':
      sfx.play('ovenBlast');
      rig.kick(0.15);
      break;
    case 'knife-warn':
      sfx.play('knifeWarn');
      break;
    case 'knife-launch':
    case 'knife-throw':
    case 'lunge':
      sfx.play('knifeWhoosh');
      break;
    case 'knife-thud':
      sfx.play('knifeThud');
      break;
    case 'throw-warn':
      sfx.play('windup');
      break;
    case 'roll':
      sfx.play('roll');
      break;
    case 'farmer-state':
      if (event.state === 'CORNERING') sfx.play('windup');
      break;
    case 'faceplant':
      sfx.play('faceplant');
      break;
    case 'stage':
      hud.showBanner(`STAGE ${event.index + 1}: ${event.name.toUpperCase()}`, event.hint);
      hud.popup('STAGE CLEAR!', event.points, 'good');
      sfx.play('stage');
      announce(`Stage ${event.index + 1}: ${event.name}.`);
      break;
    case 'caught':
      sfx.play('caught');
      hud.flash('120,0,0');
      break;
    case 'escaped':
      sfx.play('escaped');
      hud.flash('255,240,160');
      break;
    default:
      break;
  }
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

const input = createInput(canvas);
let accumulator = 0;
let last = performance.now();
let clock = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, MAX_FRAME);
  last = now;
  clock += dt;
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) setMuted(!sfx.isMuted());

  if (mode === 'title') {
    if (actions & ACTION_CONFIRM) startRun();
    dioramas.poseTitle(game, rig, clock, atmosphere);
  } else if (mode === 'pause') {
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) handleAction('resume');
  } else if (mode === 'end') {
    if (actions & ACTION_CONFIRM) startRun();
    else if (actions & ACTION_BACK) goTitle();
    if (game.run.result === 'escaped') dioramas.poseEscaped(game, rig, clock, atmosphere);
    else dioramas.poseCaught(game, rig, clock, atmosphere);
  } else if (mode === 'play') {
    if (actions & ACTION_PAUSE) {
      mode = 'pause';
      screens.showPause();
      announce('Paused.');
    } else {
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
  }
  renderer.render(scene, camera);
}

function runShot(name) {
  const shotMode = stageShot(name, { game, level, effects, hud, screens, rig, dioramas, atmosphere });
  mode = shotMode;
  let painted = 0;
  function paint() {
    renderer.render(scene, camera);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else {
      window.__renderInfo = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, batches: level.batches };
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paint);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') {
    mode = 'pause';
    screens.showPause();
  }
});
canvas.addEventListener('click', () => {
  if (mode === 'title' || mode === 'end') input.pressConfirm();
  else if (mode === 'pause') handleAction('resume');
});

setMuted(readMuted());
if (shot) {
  runShot(shot);
} else {
  goTitle();
  requestAnimationFrame(frame);
}
