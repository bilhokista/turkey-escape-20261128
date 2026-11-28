// Farmer Grubb's brain: one function per state, each shown on the HUD and over his head.
//   PATROL     patrolTheYard   strolls ahead of Tom sweeping his gaze; suspicion fills while Tom
//                              is in his cone, and a squawking hen sends him to look.
//   SEARCHING  searchForTom    walks to where he last saw Tom and pokes around; if he saw Tom dive
//                              into a hiding spot he checks that very spot.
//   CHASING    chaseTom        runs Tom down; in the kitchen and the woods he throws carving knives.
//   CORNERING  cornerAndLunge  close enough to pounce: a wind-up with a red target ring, then a dive.
//   STUNNED    seeStars        face-down after a missed dive or a peck on the nose.
import { createLungeMarker, createVisionCone } from './farmer-telegraphs.js';
import { createFarmerModel } from '../models/farmer-model.js';
import { FARMER } from '../core/config.js';
import { flatDistance, resolveCircle, sightBlocked } from '../core/collision.js';

/** z of the walls between stages, each with a doorway around x = 0. */
const DOOR_WALLS = [170, 330, 490];

const BRAINS = {
  PATROL: patrolTheYard,
  SEARCHING: searchForTom,
  CHASING: chaseTom,
  CORNERING: cornerAndLunge,
  STUNNED: seeStars,
};

/** Make the farmer, his vision cone and his lunge marker. Returns his state and controls. */
export function createFarmer(scene, random) {
  const model = createFarmerModel();
  scene.add(model.root);
  const cone = createVisionCone(FARMER.viewHalfAngle);
  scene.add(cone.mesh);
  const marker = createLungeMarker();
  scene.add(marker.mesh);

  const farmer = {
    x: 0, z: 0, facing: 0, look: 0, speed: 0,
    state: 'PATROL', stateTime: 0,
    suspicion: 0,
    lastSeenX: 0, lastSeenZ: 0, lostTimer: 0, canSee: false, wasSeeing: false,
    waypoint: null, pause: 0,
    searchTarget: null, searchPoints: 0, checkSpot: null,
    aimX: 0, aimZ: 0, lungeDirX: 0, lungeDirZ: 0, lungePhase: null, lungeClosest: Infinity, leapfrog: false, diveTime: 0,
    cooldown: 0, throwCooldown: 2, throwing: 0, throwAimX: 0, throwAimZ: 0, stunTime: 0,
    stuckTimer: 0, detour: 0, detourSide: 1, lastX: 0, lastZ: 0,
    viewRange: 15,
  };

  // What the state functions may do to him: change state, start a chase or a search, knock him flat.
  const actor = {
    farmer,
    marker,
    setState(state, emit, data = {}) {
      if (farmer.state === state) return;
      const previous = farmer.state;
      farmer.state = state;
      farmer.stateTime = 0;
      emit('farmer-state', { state, previous, ...data });
    },
    startChase(tom, emit) {
      farmer.suspicion = 1;
      farmer.lostTimer = 0;
      farmer.checkSpot = null;
      actor.setState('CHASING', emit, { x: farmer.x, z: farmer.z });
      emit('spotted', { x: farmer.x, z: farmer.z, tomX: tom.x, tomZ: tom.z });
    },
    startSearch(x, z, emit, reason) {
      farmer.searchTarget = { x, z };
      farmer.searchPoints = 0;
      farmer.pause = 0;
      actor.setState('SEARCHING', emit, { reason });
    },
    stun(seconds, emit) {
      farmer.lungePhase = null;
      farmer.throwing = 0;
      marker.hide();
      farmer.cooldown = seconds + FARMER.lungeCooldown;
      farmer.stunTime = seconds;
      actor.setState('STUNNED', emit);
    },
  };

  function reset(x, z) {
    Object.assign(farmer, {
      x, z, facing: 0, look: 0, speed: 0, state: 'PATROL', stateTime: 0, suspicion: 0,
      lastSeenX: x, lastSeenZ: z, lostTimer: 0, canSee: false, wasSeeing: false, pause: 0,
      searchTarget: null, searchPoints: 0, checkSpot: null, lungePhase: null, lungeClosest: Infinity, leapfrog: false,
      cooldown: 0, throwCooldown: 2, throwing: 0, stunTime: 0, stuckTimer: 0, detour: 0, lastX: x, lastZ: z,
      // His first stroll is away from the pen: a moment for Tom to slip into cover.
      waypoint: { x: x + 7, z: z + 16 },
    });
    marker.hide();
  }

  /** Put him on patrol ahead of Tom, as if he came in by another door. */
  function enterAhead(stage, tom, emit) {
    farmer.x = tom.x > 0 ? -5 : 5;
    farmer.z = Math.min(stage.endZ - 8, tom.z + 30);
    farmer.facing = Math.PI;
    farmer.suspicion = 0;
    farmer.waypoint = null;
    farmer.checkSpot = null;
    farmer.lastX = farmer.x;
    farmer.lastZ = farmer.z;
    actor.setState('PATROL', emit, { entered: true });
  }

  /** A noise (a squawking hen) at (x, z): a patrolling farmer goes to look. */
  function hearNoise(x, z, emit) {
    if (farmer.state !== 'PATROL' || flatDistance(farmer.x, farmer.z, x, z) > 28) return;
    farmer.lastSeenX = x;
    farmer.lastSeenZ = z;
    farmer.suspicion = 0.45;
    actor.startSearch(x, z, emit, 'noise');
  }

  /**
   * One step. ctx: { grid, stage, slowZones, emit, time, random, throwsKnives, telegraphThrow, throwKnife }.
   */
  function update(dt, tom, ctx) {
    farmer.stateTime += dt;
    farmer.viewRange = ctx.stage.viewRange;
    farmer.cooldown = Math.max(0, farmer.cooldown - dt);
    farmer.throwCooldown = Math.max(0, farmer.throwCooldown - dt);
    farmer.wasSeeing = farmer.canSee;
    farmer.canSee = canSeeTom(farmer, tom, ctx.grid);
    BRAINS[farmer.state](actor, tom, { ...ctx, random: ctx.random ?? random }, dt);
  }

  /** Move the model, the cone and the bubble to match the brain. */
  function render(time) {
    const root = model.root;
    root.position.set(farmer.x, 0, farmer.z);
    root.rotation.y = farmer.facing;
    const { mode, bubble } = poseFor(farmer);
    model.setBubble(bubble);
    model.parts.bubble.position.y = 3.2 + Math.abs(Math.sin(time * 6)) * 0.15;
    model.pose({ time, speed: farmer.speed, mode, progress: 1 - Math.max(0, farmer.throwing) / FARMER.throwWindup });
    const alert = farmer.state === 'PATROL' ? farmer.suspicion : 1;
    cone.set(farmer.x, farmer.z, farmer.facing + farmer.look, farmer.viewRange, farmer.state, alert);
  }

  return {
    farmer,
    reset,
    update,
    render,
    hearNoise,
    enterAhead,
    stun: actor.stun,
    startChase: actor.startChase,
    setState: actor.setState,
    marker,
    cone,
    model,
  };
}

/** PATROL: stroll between waypoints ahead of Tom, sweeping his gaze, growing suspicious. */
function patrolTheYard(actor, tom, ctx, dt) {
  const { farmer } = actor;
  const distance = flatDistance(farmer.x, farmer.z, tom.x, tom.z);
  farmer.look = Math.sin(ctx.time * 1.1) * 0.55 + (farmer.pause > 0 ? Math.sin(ctx.time * 2.3) * 0.5 : 0);
  if (farmer.canSee) {
    const closeness = 1.4 - distance / farmer.viewRange;
    farmer.suspicion += dt * FARMER.suspicionRate * closeness * (tom.dashing ? 1.6 : 1);
    turnToward(farmer, Math.atan2(tom.x - farmer.x, tom.z - farmer.z), 2.5 * farmer.suspicion, dt);
    if (distance < FARMER.feelRange || farmer.suspicion >= 1) {
      actor.startChase(tom, ctx.emit);
      return;
    }
  } else {
    farmer.suspicion = Math.max(0, farmer.suspicion - FARMER.suspicionDecay * dt);
  }
  if (farmer.pause > 0) {
    farmer.pause -= dt;
    farmer.speed = 0;
    return;
  }
  if (!farmer.waypoint || flatDistance(farmer.x, farmer.z, farmer.waypoint.x, farmer.waypoint.z) < 0.8) {
    if (farmer.waypoint) farmer.pause = 1.0 + ctx.random() * 0.8;
    const ahead = Math.max(farmer.z - 6, tom.z + 6 + ctx.random() * 14);
    farmer.waypoint = {
      x: -8 + ctx.random() * 16,
      z: Math.max(ctx.stage.startZ + 3, Math.min(ctx.stage.endZ - 5, ahead)),
    };
  }
  const speed = FARMER.patrolSpeed * (farmer.suspicion > 0.3 ? 0.4 : 1);
  walkToward(farmer, farmer.waypoint.x, farmer.waypoint.z, speed, dt, ctx);
}

/** SEARCHING: go where Tom was last seen (or the spot he dived into) and rummage about. */
function searchForTom(actor, tom, ctx, dt) {
  const { farmer } = actor;
  const distance = flatDistance(farmer.x, farmer.z, tom.x, tom.z);
  farmer.look = Math.sin(ctx.time * 2.2) * 0.9;
  if (farmer.canSee && farmer.stateTime > 0.3) {
    farmer.suspicion += dt * FARMER.suspicionRate * 2.5;
    if (farmer.suspicion >= 1 || distance < FARMER.feelRange) {
      actor.startChase(tom, ctx.emit);
      return;
    }
  } else {
    farmer.suspicion = Math.max(0.35, farmer.suspicion - dt * 0.2);
  }
  if (farmer.pause > 0) {
    farmer.pause -= dt;
    farmer.speed = 0;
  } else if (farmer.searchTarget) {
    const left = walkToward(farmer, farmer.searchTarget.x, farmer.searchTarget.z, FARMER.searchSpeed, dt, ctx);
    const reach = farmer.checkSpot ? 1.9 : 0.9;
    if (left < reach || farmer.stateTime > FARMER.searchSeconds + 2) {
      if (farmer.checkSpot) {
        // He saw Tom dive in here: if Tom is still inside, he is pulled out by the drumstick.
        if (tom.hidden && tom.hideSpot === farmer.checkSpot) {
          ctx.emit('found', { spot: farmer.checkSpot });
          farmer.checkSpot = null;
          return;
        }
        ctx.emit('rummage', { spot: farmer.checkSpot });
        farmer.checkSpot = null;
      }
      farmer.pause = 1.1;
      farmer.searchPoints += 1;
      farmer.searchTarget = farmer.searchPoints < 3
        ? { x: Math.max(-9, Math.min(9, farmer.lastSeenX + (ctx.random() - 0.5) * 10)), z: farmer.lastSeenZ + (ctx.random() - 0.3) * 8 }
        : null;
    }
  }
  if ((!farmer.searchTarget && farmer.pause <= 0) || farmer.stateTime > FARMER.searchSeconds + 4) {
    farmer.suspicion = 0;
    farmer.waypoint = null;
    actor.setState('PATROL', ctx.emit, { gaveUp: true });
  }
}

/** CHASING: run Tom down, lose him behind cover, throw knives, close in for the pounce. */
function chaseTom(actor, tom, ctx, dt) {
  const { farmer } = actor;
  const { emit } = ctx;
  const distance = flatDistance(farmer.x, farmer.z, tom.x, tom.z);
  farmer.look = 0;
  if (farmer.canSee) {
    farmer.lastSeenX = tom.x;
    farmer.lastSeenZ = tom.z;
    farmer.lostTimer = 0;
  } else {
    farmer.lostTimer += dt;
  }
  if (tom.hidden) {
    if (farmer.wasSeeing || farmer.lostTimer < 0.25) {
      farmer.checkSpot = tom.hideSpot;
      emit('saw-hide', { spot: tom.hideSpot });
      actor.startSearch(tom.hideSpot.x, tom.hideSpot.z, emit, 'saw-hide');
    } else {
      actor.startSearch(farmer.lastSeenX, farmer.lastSeenZ, emit, 'lost');
    }
    return;
  }
  if (distance > FARMER.giveUpDistance) {
    actor.startSearch(farmer.lastSeenX, farmer.lastSeenZ, emit, 'outran');
    return;
  }
  if (farmer.lostTimer > FARMER.loseSightSeconds) {
    actor.startSearch(farmer.lastSeenX, farmer.lastSeenZ, emit, 'lost');
    return;
  }
  if (farmer.throwing > 0) {
    farmer.throwing -= dt;
    farmer.speed = 0;
    turnToward(farmer, Math.atan2(farmer.throwAimX - farmer.x, farmer.throwAimZ - farmer.z), 12, dt);
    if (farmer.throwing <= 0) ctx.throwKnife(farmer.x, farmer.z, farmer.throwAimX, farmer.throwAimZ);
    return;
  }
  if (distance < FARMER.lungeRange && farmer.cooldown <= 0 && farmer.canSee) {
    farmer.lungePhase = 'windup';
    farmer.lungeClosest = Infinity;
    farmer.leapfrog = false;
    actor.setState('CORNERING', emit, { x: farmer.x, z: farmer.z });
    return;
  }
  if (ctx.throwsKnives && farmer.throwCooldown <= 0 && farmer.canSee && distance > FARMER.throwMin && distance < FARMER.throwMax) {
    farmer.throwing = FARMER.throwWindup;
    farmer.throwCooldown = FARMER.throwCooldown + ctx.random() * 1.5;
    farmer.throwAimX = tom.x + tom.vx * 0.55;
    farmer.throwAimZ = tom.z + tom.vz * 0.55;
    ctx.telegraphThrow(farmer.x, farmer.z, farmer.throwAimX, farmer.throwAimZ, FARMER.throwWindup);
    return;
  }
  const lead = Math.min(0.5, distance / 14);
  const speed = ctx.stage.farmerChase + (distance > 14 ? 0.6 : 0);
  walkToward(farmer, tom.x + tom.vx * lead, tom.z + tom.vz * lead, speed, dt, ctx);
  if (distance < FARMER.grabRange && tom.invuln <= 0 && tom.y < FARMER.leapfrogHeight) emit('grab', { x: farmer.x, z: farmer.z });
}

/** CORNERING: wind up with a red ring where he will land, then dive. A miss leaves him face-down. */
function cornerAndLunge(actor, tom, ctx, dt) {
  const { farmer, marker } = actor;
  if (farmer.lungePhase === 'windup') {
    farmer.speed = 0;
    const remaining = Math.max(0, FARMER.lungeWindup - farmer.stateTime);
    let ax = tom.x + tom.vx * (remaining + 0.12);
    let az = tom.z + tom.vz * (remaining + 0.12);
    const reach = flatDistance(farmer.x, farmer.z, ax, az);
    const maxReach = FARMER.lungeSpeed * FARMER.lungeSeconds;
    if (reach > maxReach) {
      ax = farmer.x + ((ax - farmer.x) / reach) * maxReach;
      az = farmer.z + ((az - farmer.z) / reach) * maxReach;
    }
    farmer.aimX = ax;
    farmer.aimZ = az;
    turnToward(farmer, Math.atan2(ax - farmer.x, az - farmer.z), 14, dt);
    marker.show(ax, az, ctx.time);
    if (farmer.stateTime >= FARMER.lungeWindup) {
      const d = Math.max(0.01, flatDistance(farmer.x, farmer.z, ax, az));
      farmer.lungeDirX = (ax - farmer.x) / d;
      farmer.lungeDirZ = (az - farmer.z) / d;
      farmer.lungePhase = 'dive';
      farmer.diveTime = 0;
      ctx.emit('lunge', { x: farmer.x, z: farmer.z });
    }
    return;
  }
  farmer.diveTime += dt;
  marker.show(farmer.aimX, farmer.aimZ, ctx.time);
  farmer.x += farmer.lungeDirX * FARMER.lungeSpeed * dt;
  farmer.z += farmer.lungeDirZ * FARMER.lungeSpeed * dt;
  resolveCircle(farmer, FARMER.radius, ctx.grid, 0, 1.3);
  farmer.speed = FARMER.lungeSpeed;
  const d = flatDistance(farmer.x, farmer.z, tom.x, tom.z);
  if (tom.y >= FARMER.leapfrogHeight && d < 1.8) farmer.leapfrog = true;
  if (!tom.hidden) farmer.lungeClosest = Math.min(farmer.lungeClosest, d);
  if (d < FARMER.grabRange + 0.25 && tom.y < FARMER.leapfrogHeight && tom.invuln <= 0 && !tom.hidden) {
    marker.hide();
    farmer.lungePhase = null;
    ctx.emit('grab', { x: farmer.x, z: farmer.z, lunge: true });
    return;
  }
  if (farmer.diveTime >= FARMER.lungeSeconds) {
    marker.hide();
    farmer.lungePhase = null;
    ctx.emit('lunge-missed', { closest: farmer.lungeClosest, leapfrog: farmer.leapfrog, x: farmer.x, z: farmer.z });
    actor.stun(FARMER.stunSeconds, ctx.emit);
  }
}

/** STUNNED: lie there seeing stars, then get up and chase (or search, if Tom is out of sight). */
function seeStars(actor, tom, ctx) {
  const { farmer } = actor;
  farmer.speed = 0;
  if (farmer.stateTime < farmer.stunTime) return;
  if (farmer.canSee || flatDistance(farmer.x, farmer.z, tom.x, tom.z) < 8) {
    farmer.lastSeenX = tom.x;
    farmer.lastSeenZ = tom.z;
    actor.setState('CHASING', ctx.emit, { recovered: true });
  } else {
    actor.startSearch(tom.x, tom.z, ctx.emit, 'recovered');
  }
}

/** Whether Tom is in sight right now: in the cone (or right beside him) with nothing tall between. */
function canSeeTom(farmer, tom, grid) {
  if (tom.hidden) return false;
  const d = flatDistance(farmer.x, farmer.z, tom.x, tom.z);
  if (d > farmer.viewRange) return false;
  if (d > FARMER.feelRange && farmer.state !== 'CHASING' && farmer.state !== 'CORNERING') {
    const toAngle = Math.atan2(tom.x - farmer.x, tom.z - farmer.z);
    if (Math.abs(angleBetween(toAngle, farmer.facing + farmer.look)) > FARMER.viewHalfAngle) return false;
  }
  return !sightBlocked(farmer.x, farmer.z, tom.x, tom.z, grid, 1.3);
}

/** Where to walk to reach (tx, tz): straight there, unless a stage wall is between, then its door. */
function routeThroughDoors(farmer, tx, tz) {
  for (const wallZ of DOOR_WALLS) {
    if ((farmer.z < wallZ) !== (tz < wallZ)) {
      const side = tz > wallZ ? 1 : -1;
      if (Math.abs(farmer.x) < 2.2 && Math.abs(farmer.z - wallZ) < 2.5) return [farmer.x * 0.5, wallZ + side * 3];
      return [0, wallZ - side * 1.6];
    }
  }
  return [tx, tz];
}

/** Walk toward (tx, tz) at `speed`, sliding round tall obstacles and sidestepping when wedged. */
function walkToward(farmer, tx, tz, speed, dt, ctx) {
  const [rx, rz] = routeThroughDoors(farmer, tx, tz);
  let dx = rx - farmer.x;
  let dz = rz - farmer.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.05) {
    farmer.speed = 0;
    return 0;
  }
  dx /= d;
  dz /= d;
  if (farmer.detour > 0) {
    farmer.detour -= dt;
    const sx = -dz * farmer.detourSide;
    const sz = dx * farmer.detourSide;
    const n = Math.hypot(dx * 0.3 + sx, dz * 0.3 + sz);
    dx = (dx * 0.3 + sx) / n;
    dz = (dz * 0.3 + sz) / n;
  }
  let factor = 1;
  for (const zone of ctx.slowZones) {
    if (Math.abs(zone.z - farmer.z) < zone.r && Math.hypot(zone.x - farmer.x, zone.z - farmer.z) < zone.r) factor = Math.min(factor, 0.7);
  }
  const step = Math.min(d, speed * factor * dt);
  farmer.x += dx * step;
  farmer.z += dz * step;
  resolveCircle(farmer, FARMER.radius, ctx.grid, 0, 1.3);
  farmer.speed = speed * factor;
  turnToward(farmer, Math.atan2(dx, dz), 10, dt);
  noticeWhenStuck(farmer, dt, speed);
  return d;
}

/** If he has barely moved for a moment while trying to, sidestep round whatever he is wedged on. */
function noticeWhenStuck(farmer, dt, wantSpeed) {
  farmer.stuckTimer += dt;
  if (farmer.stuckTimer < 0.45) return;
  const moved = Math.hypot(farmer.x - farmer.lastX, farmer.z - farmer.lastZ);
  if (wantSpeed > 1 && moved < wantSpeed * farmer.stuckTimer * 0.3 && farmer.detour <= 0) {
    farmer.detour = 0.7;
    farmer.detourSide = farmer.x > 0 ? 1 : -1;
  }
  farmer.stuckTimer = 0;
  farmer.lastX = farmer.x;
  farmer.lastZ = farmer.z;
}

function angleBetween(a, b) {
  let delta = a - b;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

function turnToward(farmer, angle, rate, dt) {
  farmer.facing += angleBetween(angle, farmer.facing) * (1 - Math.exp(-dt * rate));
}

/** The model pose and head bubble that show his state. */
function poseFor(farmer) {
  switch (farmer.state) {
    case 'PATROL':
      return { mode: farmer.speed > 0.1 ? 'walk' : 'search', bubble: farmer.suspicion > 0.3 ? 'search' : null };
    case 'SEARCHING':
      return { mode: farmer.pause > 0 || farmer.speed < 0.1 ? 'search' : 'walk', bubble: 'search' };
    case 'CHASING':
      return { mode: farmer.throwing > 0 ? 'throw' : 'run', bubble: farmer.stateTime < 1.2 ? 'alert' : null };
    case 'CORNERING':
      return { mode: farmer.lungePhase === 'windup' ? 'windup' : 'lunge', bubble: 'lunge' };
    case 'STUNNED':
      return { mode: 'stunned', bubble: null };
    default:
      return { mode: 'walk', bubble: null };
  }
}
