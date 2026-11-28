// One escape attempt, start to finish: Tom, Farmer Grubb, the hazards of every stage, the corn,
// the feathers (lives), the score and the two ways it ends: CAUGHT (dinner) or ESCAPED (freedom).
// It applies the rules to what the actors report and queues what the player should see and hear
// (popups, stings, banners) in `events`, which the main loop hands to the HUD and the sound.
import { createFarmer } from '../actors/farmer-ai.js';
import { createTurkey } from '../actors/turkey-controller.js';
import { createOvens } from '../hazards/oven-hazard.js';
import { createKnives } from '../hazards/knife-hazard.js';
import { createRollers } from '../hazards/rolling-hazard.js';
import { createChickens } from '../hazards/chicken-flock.js';
import { createScoring } from './scoring.js';
import { FREEDOM_Z, START_Z, STAGES, stageIndexAt } from '../world/stages.js';
import { FARMER, LIVES, SCORE, TURKEY } from '../core/config.js';
import { flatDistance } from '../core/collision.js';

const HIT_WORDS = {
  oven: 'ROASTED!',
  knife: 'SLICED!',
  'thrown-knife': 'SKEWERED!',
  pumpkin: 'BONK!',
  barrel: 'BOWLED OVER!',
};

/** What the popup says when the farmer runs into a hazard Tom led him through. */
const FARMER_HIT_WORDS = {
  oven: "HIS BEARD'S ON FIRE!",
  knife: 'HE TRIPPED ON A KNIFE!',
  pumpkin: "PUMPKIN'D HIM!",
  barrel: 'BOWLED HIM OVER!',
};

const END_WORDS = {
  farmer: 'Farmer Grubb grabbed you by the drumstick.',
  found: 'Farmer Grubb found your hiding spot.',
  oven: 'You got roasted by the oven.',
  knife: 'The carving knife got you.',
  'thrown-knife': 'Farmer Grubb\'s knife throw found its mark.',
  pumpkin: 'Flattened by a runaway pumpkin.',
  barrel: 'Bowled over by a runaway barrel.',
};

export function createEscapeRun({ scene, level, random, effects }) {
  const turkey = createTurkey(scene);
  const farmerAgent = createFarmer(scene, random);
  const ovens = createOvens(scene, level, random);
  const knives = createKnives(scene, level, random);
  const rollers = createRollers(scene, level, random);
  const chickens = createChickens(scene, level, random);
  const scoring = createScoring();
  const tom = turkey.tom;
  const farmer = farmerAgent.farmer;

  const run = {
    time: 0,
    elapsed: 0,
    lives: LIVES,
    stageIndex: 0,
    result: null,
    endCause: null,
    endText: '',
    endTimer: 0,
    snuckPast: false,
    hiddenFor: 0,
    events: [],
  };

  /** Queue something for the HUD and sound: a type plus details. */
  function show(type, data = {}) {
    run.events.push({ type, ...data });
  }

  function popup(text, points = 0, tone = 'good') {
    show('popup', { text, points, tone });
  }

  function reset() {
    run.time = 0;
    run.elapsed = 0;
    run.lives = LIVES;
    run.stageIndex = 0;
    run.result = null;
    run.endCause = null;
    run.endText = '';
    run.endTimer = 0;
    run.snuckPast = false;
    run.hiddenFor = 0;
    run.events.length = 0;
    turkey.reset(0, START_Z);
    farmerAgent.reset(-4, 28);
    farmer.facing = 0;
    scoring.reset(START_Z);
    knives.clear();
    rollers.clear();
    chickens.reset();
    effects.clear();
    for (const cob of level.corn) {
      cob.taken = false;
      cob.mesh.visible = true;
    }
  }

  function finish(result, cause) {
    if (run.result) return;
    run.result = result;
    run.endCause = cause;
    run.endTimer = 0;
    if (result === 'escaped') {
      scoring.bonus(SCORE.escaped + run.lives * SCORE.perLifeLeft);
      run.endText = 'Tom made it to the woods. No turkey on the table this year!';
      farmerAgent.setState('STUNNED', () => {});
      farmer.stunTime = 99;
      show('escaped', {});
    } else {
      run.endText = END_WORDS[cause] ?? 'Caught!';
      show('caught', { cause });
    }
  }

  /** Lose a feather; the last one ends the run as CAUGHT. */
  function loseFeather(cause, fromX, fromZ) {
    run.lives -= 1;
    scoring.breakCombo();
    effects.burst('feather', tom.x, 1.2, tom.z, 18, 4.5);
    show('hurt', { cause });
    if (run.lives <= 0) {
      run.lives = 0;
      finish('caught', cause);
      return;
    }
    turkey.knock(fromX, fromZ);
  }

  /** The actors and hazards report here; the rules answer. */
  function emit(type, data = {}) {
    switch (type) {
      case 'hit':
        if (tom.invuln > 0 || run.result) return;
        popup(HIT_WORDS[data.cause] ?? 'OUCH!', 0, 'bad');
        loseFeather(data.cause, data.x, data.z);
        break;
      case 'grab':
      case 'found': {
        if (run.result) return;
        if (type === 'grab' && tom.invuln > 0) return;
        if (run.lives > 1) {
          popup(type === 'found' ? 'FOUND YOU! ...PECK!' : 'GRABBED! ...PECK!', 0, 'bad');
          if (tom.hidden) {
            tom.hidden = false;
            tom.hideSpot = null;
          }
          loseFeather(type === 'found' ? 'found' : 'farmer', farmer.x, farmer.z);
          tom.invuln = TURKEY.invulnSeconds + 0.6;
          farmerAgent.stun(FARMER.peckedSeconds, emit);
          show('caught-once', {});
        } else {
          run.lives = 0;
          effects.burst('feather', tom.x, 1.2, tom.z, 24, 5);
          finish('caught', type === 'found' ? 'found' : 'farmer');
        }
        break;
      }
      case 'near-miss': {
        const tight = data.gap < 0.45;
        const words = data.kind === 'oven' ? (tight ? 'SINGED TAIL FEATHERS!' : 'TOASTY!')
          : data.kind === 'knife-hop' ? 'KNIFE HOP!'
            : data.kind === 'thrown-knife' ? 'WHOOSH! MISSED ME!'
              : (tight ? 'FEATHER-THIN!' : 'CLOSE SHAVE!');
        const points = scoring.trick(tight ? SCORE.razorClose : SCORE.closeShave);
        scoring.state.closeCalls += 1;
        popup(words, points, 'trick');
        break;
      }
      case 'hop':
        popup('HOP!', scoring.trick(SCORE.hop), 'trick');
        break;
      case 'lunge-missed':
        if (data.leapfrog) popup('LEAPFROG!', scoring.trick(SCORE.leapfrog), 'trick');
        else if (data.closest < 2.4) popup('DODGED! FACEPLANT!', scoring.trick(SCORE.dodgeLunge), 'trick');
        else popup('FACEPLANT!', 0, 'trick');
        effects.burst('dust', data.x, 0.4, data.z, 12, 3);
        effects.burst('star', data.x, 2, data.z, 6, 2);
        show('faceplant', {});
        break;
      case 'farmer-state':
        if (data.state === 'PATROL' && data.gaveUp) popup('SHOOK HIM OFF!', scoring.trick(SCORE.shookOff), 'trick');
        if (data.state === 'SEARCHING' && data.reason === 'outran') popup('OUTRAN HIM!', 0, 'trick');
        if (data.state === 'SEARCHING' && data.reason === 'lost') popup('HE LOST SIGHT OF YOU', 0, 'info');
        show('farmer-state', data);
        break;
      case 'spotted':
        popup('SPOTTED!', 0, 'bad');
        show('spotted', data);
        break;
      case 'saw-hide':
        popup('HE SAW YOU HIDE! GET OUT!', 0, 'bad');
        break;
      case 'rummage':
        popup('NOT IN HERE...', 0, 'info');
        break;
      case 'squawk':
        effects.burst('feather', data.x, 0.6, data.z, 6, 2);
        farmerAgent.hearNoise(data.x, data.z, emit);
        show('squawk', data);
        break;
      case 'hide':
        show('hide', data);
        break;
      case 'unhide':
        show('unhide', data);
        break;
      case 'jump':
        effects.burst('dust', tom.x, 0.2, tom.z, 4, 1.5);
        show('jump', data);
        break;
      case 'land':
        effects.burst('dust', tom.x, 0.15, tom.z, 5, 1.8);
        show('land', data);
        break;
      case 'step':
        if (data.slowed === 'mud') effects.burst('mud', tom.x, 0.2, tom.z, 3, 2);
        else if (data.dashing) effects.burst('dust', tom.x, 0.2, tom.z - 0.4, 2, 1);
        show('step', data);
        break;
      default:
        show(type, data);
        break;
    }
  }

  /** The hazards hurt the farmer too: lead him through one and he goes down seeing stars. */
  function trapTheFarmer() {
    if (farmer.state === 'STUNNED' || farmer.state === 'PATROL') return;
    const cause = ovens.blastsAt(farmer.x, farmer.z, run.time) ? 'oven'
      : knives.sliderAt(farmer.x, farmer.z) ? 'knife'
        : rollers.rollerAt(farmer.x, farmer.z, 0.6);
    if (!cause) return;
    farmerAgent.stun(FARMER.stunSeconds + 0.8, emit);
    effects.burst(cause === 'oven' ? 'ember' : 'star', farmer.x, 1.8, farmer.z, 12, 3);
    popup(FARMER_HIT_WORDS[cause], scoring.trick(SCORE.farmerHazard), 'trick');
    show('faceplant', {});
  }

  function collectCorn() {
    for (const cob of level.corn) {
      if (cob.taken || Math.abs(cob.z - tom.z) > 1.3) continue;
      if (Math.abs(cob.x - tom.x) < 1.1 && tom.y < 1.8 && !tom.hidden) {
        cob.taken = true;
        cob.mesh.visible = false;
        const points = scoring.corn();
        effects.burst('spark', cob.x, 0.8, cob.z, 8, 2.5);
        show('corn', { points, multiplier: scoring.state.multiplier });
      }
    }
  }

  function enterStage(index) {
    run.stageIndex = index;
    run.snuckPast = false;
    const stage = STAGES[index];
    const points = scoring.bonus(SCORE.stageClear * index);
    show('stage', { index, name: stage.name, hint: stage.hint, points });
    if (farmer.state !== 'CHASING' && farmer.state !== 'CORNERING') {
      farmerAgent.enterAhead(stage, tom, emit);
    } else if (flatDistance(farmer.x, farmer.z, tom.x, tom.z) > 22) {
      farmerAgent.enterAhead(stage, tom, emit);
    }
  }

  /** Advance the escape by `dt` with the player's `controls`. */
  function step(dt, controls) {
    run.time += dt;
    if (run.result) {
      run.endTimer += dt;
      const still = { moveX: 0, moveY: 0, dash: false, flapHeld: false, jump: false, hide: false };
      if (run.result === 'escaped') turkey.update(dt, { ...still, moveY: run.endTimer < 1.5 ? 0.6 : 0 }, level, () => {});
      effects.update(dt);
      return;
    }
    run.elapsed += dt;
    scoring.tick(dt);

    turkey.update(dt, controls, level, emit);
    run.hiddenFor = tom.hidden ? run.hiddenFor + dt : 0;

    const index = stageIndexAt(tom.z);
    if (index > run.stageIndex) enterStage(index);
    const stage = STAGES[run.stageIndex];

    farmerAgent.update(dt, tom, {
      grid: level.grid,
      stage,
      slowZones: level.slowZones,
      emit,
      time: run.time,
      random,
      throwsKnives: run.stageIndex >= 2,
      telegraphThrow: (fx, fz, tx, tz, s) => {
        knives.telegraphThrow(fx, fz, tx, tz, s);
        show('throw-warn', {});
      },
      throwKnife: (fx, fz, tx, tz) => {
        knives.throwKnife(fx, fz, tx, tz);
        show('knife-throw', {});
      },
    });

    // With the farmer on his tail, Tom keeps glancing back over his shoulder.
    const close = (farmer.state === 'CHASING' || farmer.state === 'CORNERING') && flatDistance(farmer.x, farmer.z, tom.x, tom.z) < 8;
    const wantGlance = close && Math.sin(run.time * 2.6) > 0.55 ? 1 : 0;
    tom.glance += (wantGlance - tom.glance) * Math.min(1, dt * 12);

    // Sneaking past a patrolling farmer without being noticed is worth something.
    if (!run.snuckPast && farmer.state === 'PATROL' && farmer.suspicion < 0.35 && tom.z > farmer.z + 4 && tom.z < farmer.z + 12) {
      run.snuckPast = true;
      popup('SNUCK PAST!', scoring.trick(SCORE.sneakPast), 'trick');
    }

    if (run.stageIndex >= 2 || tom.z > STAGES[2].startZ - 30) ovens.update(dt, run.time, tom, emit, effects);
    knives.update(dt, run.time, tom, emit, run.stageIndex >= 2 && tom.z < STAGES[3].startZ);
    rollers.update(dt, tom, emit);
    trapTheFarmer();
    chickens.update(dt, run.time, tom, emit);
    collectCorn();
    scoring.addDistance(tom.maxZ);
    if (tom.z >= FREEDOM_Z) finish('escaped', 'freedom');
    effects.update(dt);
    if (stage.id === 'farmyard' || stage.id === 'woods') effects.drizzleLeaves(tom.x, tom.z, dt, 3);
  }

  /** Pose every model for the current moment. */
  function render() {
    turkey.render(run.time);
    farmerAgent.render(run.time);
    for (const cob of level.corn) {
      if (cob.taken || Math.abs(cob.z - tom.z) > 60) continue;
      cob.mesh.rotation.y = run.time * 2 + cob.x;
      cob.mesh.position.y = 0.15 + Math.sin(run.time * 3 + cob.z) * 0.12;
    }
  }

  reset();
  return { run, tom, farmer, turkey, farmerAgent, ovens, knives, rollers, chickens, scoring, reset, step, render, emit, popup, show };
}
