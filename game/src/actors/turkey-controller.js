// Tom's body and controls: run with the stick of WASD, dash on stamina, jump and flutter on the
// same stamina, duck into a hiding spot, wade slowly through mud and brambles, get knocked back and
// blink while he recovers. Movement eases in fast (instant-feeling) and slides along obstacles.
import { TURKEY } from '../core/config.js';
import { groundUnder, resolveCircle } from '../core/collision.js';
import { createTurkeyModel } from '../models/turkey-model.js';

/** How far toward the camera from a hiding spot's centre Tom tucks in, tail out. */
/** Tom is drawn a little larger than life so he reads at a glance in the chase. */
const TOM_SCALE = 1.2;

const HIDE_BACKOFF = { 'hay bale': 1.35, 'hay stack': 1.05, 'flour sacks': 1.2, table: 0.95, 'berry bush': 1.3 };

/** Make Tom and add his model to `scene`. */
export function createTurkey(scene) {
  const model = createTurkeyModel();
  scene.add(model.root);

  const tom = {
    x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0,
    facing: 0,
    stamina: TURKEY.staminaMax,
    exhausted: false,
    dashing: false,
    fluttering: false,
    onGround: true,
    hidden: false,
    hideSpot: null,
    nearHide: null,
    invuln: 0,
    hurt: 0,
    glance: 0,
    slowedBy: null,
    maxZ: 0,
    stepClock: 0,
    model,
  };

  function reset(x, z) {
    Object.assign(tom, {
      x, z, y: 0, vx: 0, vz: 0, vy: 0, facing: 0,
      stamina: TURKEY.staminaMax, exhausted: false, dashing: false, fluttering: false,
      onGround: true, hidden: false, hideSpot: null, nearHide: null, invuln: 0, hurt: 0, glance: 0,
      slowedBy: null, maxZ: z, stepClock: 0,
    });
    model.root.visible = true;
  }

  function enterHide(spot, emit) {
    tom.hidden = true;
    tom.hideSpot = spot;
    tom.x = spot.x;
    tom.z = spot.z;
    tom.vx = 0;
    tom.vz = 0;
    tom.dashing = false;
    emit('hide', { spot });
  }

  function leaveHide(emit) {
    const spot = tom.hideSpot;
    tom.hidden = false;
    tom.hideSpot = null;
    // Pop out on the far side, toward freedom.
    tom.z = spot.z + 1.4;
    emit('unhide', { spot });
  }

  function nearestHideSpot(level) {
    let best = null;
    let bestD = Infinity;
    for (const spot of level.hideSpots) {
      if (Math.abs(spot.z - tom.z) > 4) continue;
      const d = Math.hypot(spot.x - tom.x, spot.z - tom.z);
      if (d < spot.reach && d < bestD) {
        best = spot;
        bestD = d;
      }
    }
    return best;
  }

  function slowFactor(level) {
    if (!tom.onGround) return 1;
    for (const zone of level.slowZones) {
      if (Math.abs(zone.z - tom.z) > zone.r + 1) continue;
      if (Math.hypot(zone.x - tom.x, zone.z - tom.z) < zone.r) {
        tom.slowedBy = zone.kind;
        return zone.factor;
      }
    }
    tom.slowedBy = null;
    return 1;
  }

  /**
   * One step. controls: { moveX, moveY (screen right / forward), dash, flapHeld, jump, hide }.
   * `emit(type, data)` reports what happened (jump, land, hide, step, flutter...).
   */
  function update(dt, controls, level, emit) {
    tom.invuln = Math.max(0, tom.invuln - dt);
    tom.hurt = Math.max(0, tom.hurt - dt);
    const moving = controls.moveX !== 0 || controls.moveY !== 0;

    if (tom.hidden) {
      tom.stamina = Math.min(TURKEY.staminaMax, tom.stamina + TURKEY.staminaRegen * 1.5 * dt);
      if (controls.hide || controls.jump || moving) leaveHide(emit);
      else return;
    }

    // Wish direction: the camera looks down +z, so screen-right is world -x.
    let wx = -controls.moveX;
    let wz = controls.moveY;
    const len = Math.hypot(wx, wz);
    if (len > 1) {
      wx /= len;
      wz /= len;
    }

    const canDash = !tom.exhausted && tom.stamina > 0;
    tom.dashing = controls.dash && moving && canDash;
    const top = (tom.dashing ? TURKEY.dashSpeed : TURKEY.walkSpeed) * slowFactor(level);
    const ease = 1 - Math.exp(-TURKEY.accel * dt * (tom.onGround ? 1 : 0.55));
    tom.vx += (wx * top - tom.vx) * ease;
    tom.vz += (wz * top - tom.vz) * ease;

    if (controls.jump && tom.onGround) {
      tom.vy = TURKEY.jumpSpeed;
      tom.onGround = false;
      emit('jump', {});
    }
    tom.fluttering = !tom.onGround && controls.flapHeld && tom.vy < 0 && tom.stamina > 0 && !tom.exhausted;
    const gravity = tom.fluttering ? TURKEY.flutterGravity : TURKEY.gravity;
    tom.vy -= gravity * dt;
    if (tom.fluttering) tom.vy = Math.max(tom.vy, -2.2);

    const drain = (tom.dashing ? TURKEY.dashDrain : 0) + (tom.fluttering ? TURKEY.flutterDrain : 0);
    if (drain > 0) {
      tom.stamina = Math.max(0, tom.stamina - drain * dt);
      if (tom.stamina === 0) {
        tom.exhausted = true;
        emit('exhausted', {});
      }
    } else {
      tom.stamina = Math.min(TURKEY.staminaMax, tom.stamina + TURKEY.staminaRegen * dt);
    }
    if (tom.exhausted && tom.stamina >= TURKEY.staminaRecover) tom.exhausted = false;

    tom.x += tom.vx * dt;
    tom.z += tom.vz * dt;
    tom.y += tom.vy * dt;
    resolveCircle(tom, TURKEY.radius, level.grid, tom.y);

    const ground = groundUnder(tom.x, tom.z, TURKEY.radius, level.grid, tom.y);
    if (tom.y <= ground) {
      if (!tom.onGround && tom.vy < -3) emit('land', { x: tom.x, z: tom.z });
      tom.y = ground;
      tom.vy = 0;
      tom.onGround = true;
    } else if (tom.y > ground + 0.02) {
      tom.onGround = false;
    }

    const speed = Math.hypot(tom.vx, tom.vz);
    if (speed > 0.6) {
      const target = Math.atan2(tom.vx, tom.vz);
      let delta = target - tom.facing;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      tom.facing += delta * (1 - Math.exp(-dt * 16));
    }
    if (tom.onGround && speed > 1) {
      tom.stepClock += dt * speed;
      if (tom.stepClock > 1.3) {
        tom.stepClock = 0;
        emit('step', { dashing: tom.dashing, slowed: tom.slowedBy });
      }
    }
    tom.maxZ = Math.max(tom.maxZ, tom.z);

    tom.nearHide = tom.onGround ? nearestHideSpot(level) : null;
    if (controls.hide && tom.nearHide) enterHide(tom.nearHide, emit);
  }

  /** Knock Tom away from (fromX, fromZ) and start his blink. */
  function knock(fromX, fromZ, strength = TURKEY.knockback) {
    const dx = tom.x - fromX;
    const dz = tom.z - fromZ;
    const d = Math.hypot(dx, dz) || 1;
    tom.vx = (dx / d) * strength;
    tom.vz = (dz / d) * strength + 2;
    tom.vy = 5;
    tom.onGround = false;
    tom.invuln = TURKEY.invulnSeconds;
    tom.hurt = 0.6;
  }

  /** Put the model where the body is and pose it. */
  function render(time) {
    const root = model.root;
    if (tom.hidden && tom.hideSpot) {
      // Tucked in on the camera's side of the cover, tail toward the camera.
      root.position.set(tom.hideSpot.x, 0, tom.hideSpot.z - (HIDE_BACKOFF[tom.hideSpot.kind] ?? 1.2));
      root.rotation.y = 0;
    } else {
      root.position.set(tom.x, tom.y, tom.z);
      root.rotation.y = tom.facing;
    }
    root.visible = !(tom.invuln > 0 && Math.floor(time * 14) % 2 === 0 && !tom.hidden);
    model.pose({
      time,
      speed: Math.min(1, Math.hypot(tom.vx, tom.vz) / TURKEY.walkSpeed),
      airborne: !tom.onGround,
      flap: tom.fluttering,
      dashing: tom.dashing,
      hidden: tom.hidden,
      hurt: tom.hurt > 0,
      lookBack: tom.glance,
    });
    root.scale.setScalar(TOM_SCALE);
  }

  return { tom, reset, update, knock, render, model };
}
