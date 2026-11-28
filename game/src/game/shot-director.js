// The screenshot scenes behind ?shot=NAME&seed=N. Each one sets the real game objects (Tom, the
// farmer, the ovens, the knives, the HUD and the menus) to a representative moment of a run and
// renders it with the game's own renderer: nothing here is a picture, only a staged moment.
//   play     - the kitchen chase: Tom dashes past an oven blast, a carving knife skids at him,
//              Farmer Grubb is right behind, the full HUD and a bonus popup.
//   stealth  - the farmyard: Tom hidden in a hay bale while the farmer searches with his cone.
//   barn     - inside the barn: a barrel bowls across as the farmer patrols the stalls.
//   woods    - the final dash: the farmer chasing Tom between the trees toward the freedom sign.
//   title    - the title screen outside the barn.
//   caught   - the CAUGHT! end screen at the dinner table.
//   escaped  - the ESCAPED! end screen in the woods.
import { FREEDOM_Z, STAGES } from '../world/stages.js';
import { hudViewOf } from '../ui/hud.js';
import { rankFor } from './scoring.js';

/** A best score as if a few runs had already been played, so the HUD and menus show one. */
const STAGED_BEST = 24310;
const quiet = () => {};

function placeTom(game, x, z, extra = {}) {
  Object.assign(game.tom, { x, z, y: 0, vx: 0, vz: 0, onGround: true, hidden: false, hideSpot: null, maxZ: z, ...extra });
}

function placeFarmer(game, x, z, state, extra = {}) {
  Object.assign(game.farmer, { x, z, state, stateTime: 0.4, ...extra });
}

function stagePlay(ctx) {
  const { game, effects, hud, rig } = ctx;
  const time = 7.35;
  game.run.time = time;
  game.run.stageIndex = 2;
  game.run.lives = 2;
  game.run.elapsed = 96;
  Object.assign(game.scoring.state, { score: 18740, combo: 7, multiplier: 3, corn: 23, comboTimer: 2 });
  placeTom(game, -4.4, 445.7, { y: 1.05, vy: 0.5, onGround: false, fluttering: true, vx: -7.2, vz: 9.3, dashing: true, stamina: 54, facing: -0.85, glance: 0.55 });
  placeFarmer(game, -0.7, 443.4, 'CHASING', { speed: 7.7, facing: -1.0, suspicion: 1 });
  game.ovens.blastNear(452, time, 0.55);
  game.ovens.update(1 / 60, time, game.tom, quiet, null);
  for (let i = 0; i < 26; i += 1) {
    effects.burst('ember', 9 - i * 0.5, 1 + (i % 4) * 0.4, 452 + ((i * 7) % 5 - 2) * 0.5, 1, 1.5);
  }
  game.knives.placeSlider(-3.9, 445.1, 0.32, -14);
  const stuck = game.knives.thrown[0];
  stuck.state = 'stuck';
  stuck.timer = 5;
  stuck.mesh.visible = true;
  stuck.mesh.position.set(-7.4, 0.5, 449.8);
  stuck.mesh.rotation.set(0, 2.3, -0.6);
  for (let i = 0; i < 8; i += 1) effects.burst('dust', -4.4 + (i % 3 - 1) * 0.3, 0.25, 445.7 - 0.8 - i * 0.35, 1, 0.6);
  effects.update(0.05);
  game.render();
  rig.snap(game.tom.x, game.tom.z, game.farmer.z, true);
  hud.update(hudViewOf(game, STAGED_BEST));
  hud.popup('KNIFE HOP!', 750, 'trick');
  hud.tick(0.32);
  return { focus: [game.tom.x, game.tom.z] };
}

function stageStealth(ctx) {
  const { game, hud, rig, level } = ctx;
  const time = 3.1;
  game.run.time = time;
  game.run.stageIndex = 0;
  game.run.elapsed = 14;
  Object.assign(game.scoring.state, { score: 2140, multiplier: 1, corn: 6 });
  const bale = level.hideSpots.find((spot) => spot.z > 18 && spot.z < 24);
  placeTom(game, bale.x, bale.z, { hidden: true, hideSpot: bale, stamina: 100, facing: Math.PI * 0.85 });
  const fx = bale.x - 3.6;
  const fz = bale.z + 4.6;
  const gaze = Math.atan2(bale.x - fx, bale.z - fz) - 0.3;
  placeFarmer(game, fx, fz, 'SEARCHING', { speed: 0, facing: gaze, look: 0, suspicion: 0.62, pause: 1 });
  game.farmerAgent.render(time);
  game.turkey.render(time);
  game.chickens.update(0.5, time, { x: 0, z: -50, vx: 0, vz: 0, hidden: true }, quiet);
  game.render();
  // render() poses the farmer by state; keep his gaze pinned on the bale.
  game.farmerAgent.cone.set(game.farmer.x, game.farmer.z, game.farmer.facing, STAGES[0].viewRange, 'SEARCHING', 0.62);
  rig.snap(bale.x - 0.8, bale.z - 0.6, null);
  hud.update(hudViewOf(game, STAGED_BEST));
  hud.popup('HE LOST SIGHT OF YOU', 0, 'info');
  hud.tick(0.4);
  return { focus: [bale.x, bale.z] };
}

/** A plain moment of play at z with the farmer in `state` a few metres away (barn and woods). */
function stageRunAt(ctx, z, stageIndex, farmerAt, state, popupText) {
  const { game, hud, rig } = ctx;
  const time = 4.2;
  game.run.time = time;
  game.run.stageIndex = stageIndex;
  game.run.elapsed = 40 + stageIndex * 25;
  game.run.lives = 2;
  Object.assign(game.scoring.state, { score: 5200 + stageIndex * 6100, multiplier: 2, corn: 9 + stageIndex * 6 });
  placeTom(game, 0.8, z, { vz: 7.2, stamina: 70, facing: 0.1 });
  placeFarmer(game, farmerAt[0], farmerAt[1], state, { speed: state === 'CHASING' ? 7.7 : 3.2, facing: state === 'CHASING' ? 0.1 : Math.PI - 0.4, suspicion: 0.4 });
  // Let the hazards run for a moment so the scene has something rolling in it.
  const still = { moveX: 0, moveY: 0, dash: false, flapHeld: false, jump: false, hide: false };
  for (let i = 0; i < 90; i += 1) {
    game.rollers.update(1 / 60, game.tom, quiet);
    game.chickens.update(1 / 60, time + i / 60, game.tom, quiet);
  }
  game.turkey.update(0, still, ctx.level, quiet);
  game.render();
  rig.snap(game.tom.x, game.tom.z, state === 'CHASING' ? game.farmer.z : null);
  hud.update(hudViewOf(game, STAGED_BEST));
  if (popupText) hud.popup(popupText, 0, 'info');
  hud.tick(0.3);
  return { focus: [game.tom.x, game.tom.z] };
}

function endSummary(result) {
  const escaped = result === 'escaped';
  const score = escaped ? 31480 : 14220;
  return {
    result,
    line: escaped ? 'Tom made it to the woods. No turkey on the table this year!' : 'Farmer Grubb grabbed you by the drumstick. Dinner is served.',
    score,
    best: STAGED_BEST,
    newBest: escaped,
    rank: rankFor(score),
    metres: escaped ? FREEDOM_Z - 4 : 431,
    seconds: escaped ? 151 : 112,
    corn: escaped ? 38 : 21,
    closeCalls: escaped ? 14 : 9,
    lives: escaped ? 1 : 0,
    stageName: escaped ? 'Freedom!' : STAGES[2].name,
  };
}

/**
 * Stage the named shot. ctx: { game, level, effects, hud, screens, rig, dioramas, atmosphere }.
 * Returns the mode the page should be drawn in.
 */
export function stageShot(name, ctx) {
  const { game, hud, screens, rig, dioramas, atmosphere } = ctx;
  game.reset();
  switch (name) {
    case 'play': {
      screens.hideAll();
      const { focus } = stagePlay(ctx);
      atmosphere(focus[0], focus[1]);
      return 'play';
    }
    case 'stealth': {
      screens.hideAll();
      const { focus } = stageStealth(ctx);
      atmosphere(focus[0], focus[1]);
      return 'play';
    }
    case 'barn':
    case 'woods': {
      screens.hideAll();
      const { focus } = name === 'barn'
        ? stageRunAt(ctx, 258, 1, [-3, 276], 'PATROL', null)
        : stageRunAt(ctx, 566, 3, [-1.5, 560], 'CHASING', 'FREEDOM IS 22 M AWAY!');
      atmosphere(focus[0], focus[1]);
      return 'play';
    }
    case 'caught':
    case 'end':
      hud.hide();
      dioramas.poseCaught(game, rig, 2.2, atmosphere);
      screens.showEnd(endSummary('caught'));
      return 'end';
    case 'escaped':
      hud.hide();
      dioramas.poseEscaped(game, rig, 1.15, atmosphere);
      screens.showEnd(endSummary('escaped'));
      return 'end';
    default:
      hud.hide();
      dioramas.poseTitle(game, rig, 2.0, atmosphere);
      screens.showTitle(STAGED_BEST);
      return 'title';
  }
}
