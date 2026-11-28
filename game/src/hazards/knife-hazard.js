// The carving knives. In the kitchen, giant knives skid across the floor from the counters along
// lanes that flash red first: hop or flutter over them. In the kitchen and the woods the farmer
// also throws his: a red line shows the throw, then the knife spins along it and sticks quivering
// in the floor where it lands.
import * as THREE from '../../vendor/three.module.min.js';
import { HALF_WIDTH } from '../core/config.js';
import { createCarvingKnife } from '../models/knife-model.js';
import { chevronTexture } from '../world/textures.js';

const SLIDE_LENGTH = 2.6;
const SLIDE_SPEED = 14;
const LANE_TELEGRAPH = 0.8;
const LANE_INTERVAL = 2.5;
const THROW_SPEED = 19;
const THROW_RANGE = 24;
const STUCK_SECONDS = 7;

function flatKnife(length) {
  const holder = new THREE.Group();
  const knife = createCarvingKnife(length);
  knife.rotation.x = Math.PI / 2;
  knife.position.x = -length / 2;
  holder.add(knife);
  holder.visible = false;
  return holder;
}

function pointSegmentDistance(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

export function createKnives(scene, level, random) {
  const laneTexture = chevronTexture('#ff2a1a');
  const lanes = level.knifeLanes.map((def, index) => {
    const texture = laneTexture.clone();
    texture.needsUpdate = true;
    texture.repeat.set(10, 1);
    texture.center.set(0.5, 0.5);
    if (def.side > 0) texture.rotation = Math.PI;
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF_WIDTH * 2, 1.3),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0, depthWrite: false }),
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(0, 0.06, def.z);
    stripe.renderOrder = 1;
    scene.add(stripe);
    return { ...def, stripe, timer: (index * 0.9) % LANE_INTERVAL, telegraph: 0 };
  });

  const sliders = [];
  for (let i = 0; i < 8; i += 1) {
    const mesh = flatKnife(SLIDE_LENGTH);
    scene.add(mesh);
    sliders.push({ mesh, active: false, x: 0, z: 0, vx: 0, spin: 0, angle: 0, nearMissed: false });
  }

  const thrown = [];
  for (let i = 0; i < 4; i += 1) {
    const mesh = flatKnife(1.5);
    scene.add(mesh);
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 0.35),
      new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.7, depthWrite: false }),
    );
    line.rotation.x = -Math.PI / 2;
    line.visible = false;
    line.renderOrder = 2;
    scene.add(line);
    thrown.push({ mesh, line, state: 'idle', x: 0, z: 0, dx: 0, dz: 0, travelled: 0, timer: 0, nearMissed: false });
  }

  function launchSlider(lane) {
    const slider = sliders.find((s) => !s.active);
    if (!slider) return;
    slider.active = true;
    slider.x = lane.side * (HALF_WIDTH - 1);
    slider.z = lane.z;
    slider.vx = -lane.side * SLIDE_SPEED;
    slider.angle = random() * Math.PI;
    slider.spin = -lane.side * 9;
    slider.nearMissed = false;
    slider.mesh.visible = true;
  }

  /** Show the red throw line from (fx, fz) to (tx, tz) for `seconds`. */
  function telegraphThrow(fx, fz, tx, tz, seconds) {
    const knife = thrown.find((k) => k.state === 'idle' || k.state === 'stuck');
    if (!knife) return;
    const d = Math.hypot(tx - fx, tz - fz) || 1;
    knife.state = 'aiming';
    knife.timer = seconds;
    knife.dx = (tx - fx) / d;
    knife.dz = (tz - fz) / d;
    knife.x = fx;
    knife.z = fz;
    knife.mesh.visible = false;
    const length = THROW_RANGE;
    knife.line.visible = true;
    knife.line.scale.set(length, 1, 1);
    knife.line.position.set(fx + knife.dx * length / 2, 0.07, fz + knife.dz * length / 2);
    knife.line.rotation.z = Math.atan2(knife.dz, knife.dx);
  }

  /** Let the aimed knife fly from (fx, fz) toward (tx, tz). */
  function throwKnife(fx, fz, tx, tz) {
    const knife = thrown.find((k) => k.state === 'aiming') ?? thrown.find((k) => k.state !== 'flying');
    if (!knife) return;
    const d = Math.hypot(tx - fx, tz - fz) || 1;
    knife.state = 'flying';
    knife.dx = (tx - fx) / d;
    knife.dz = (tz - fz) / d;
    knife.x = fx + knife.dx * 0.8;
    knife.z = fz + knife.dz * 0.8;
    knife.y = 1.3;
    knife.travelled = 0;
    knife.nearMissed = false;
    knife.mesh.visible = true;
    knife.line.visible = true;
  }

  function hitsTall(x, z) {
    for (const box of level.grid.near(z - 0.3, z + 0.3)) {
      if (box.h > 1.2 && x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ) return true;
    }
    return false;
  }

  /** Advance lanes, sliders and thrown knives; hit Tom or report a near miss through `emit`. */
  function update(dt, time, tom, emit, active) {
    for (const lane of lanes) {
      const inRange = active && tom.z > lane.z - 26 && tom.z < lane.z + 5;
      if (!inRange && lane.telegraph <= 0) {
        lane.stripe.material.opacity = 0;
        continue;
      }
      if (lane.telegraph > 0) {
        lane.telegraph -= dt;
        lane.stripe.material.opacity = Math.sin(time * 28) > 0 ? 0.9 : 0.3;
        lane.stripe.material.map.offset.x = time * 2 * lane.side;
        if (lane.telegraph <= 0) {
          lane.stripe.material.opacity = 0;
          launchSlider(lane);
          emit('knife-launch', { z: lane.z });
        }
        continue;
      }
      lane.timer += dt;
      if (lane.timer >= LANE_INTERVAL) {
        lane.timer = 0;
        lane.telegraph = LANE_TELEGRAPH;
        emit('knife-warn', { z: lane.z });
      }
    }

    for (const s of sliders) {
      if (!s.active) continue;
      s.x += s.vx * dt;
      s.angle += s.spin * dt;
      s.mesh.position.set(s.x, 0.28, s.z);
      s.mesh.rotation.y = s.angle;
      if (Math.abs(s.x) > HALF_WIDTH + 2) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      if (tom.hidden) continue;
      const hx = Math.cos(s.angle) * SLIDE_LENGTH / 2;
      const hz = -Math.sin(s.angle) * SLIDE_LENGTH / 2;
      const d = pointSegmentDistance(tom.x, tom.z, s.x - hx, s.z - hz, s.x + hx, s.z + hz);
      if (d < 0.6 && tom.y < 0.5) {
        if (tom.invuln <= 0) emit('hit', { cause: 'knife', x: s.x, z: s.z });
      } else if (d < 1.7 && !s.nearMissed && tom.invuln <= 0) {
        s.nearMissed = true;
        emit('near-miss', { kind: tom.y >= 0.5 ? 'knife-hop' : 'knife', gap: Math.max(0, d - 0.6) });
      }
    }

    for (const k of thrown) {
      if (k.state === 'aiming') {
        k.timer -= dt;
        k.line.material.opacity = 0.35 + Math.abs(Math.sin(time * 18)) * 0.5;
      } else if (k.state === 'flying') {
        const step = THROW_SPEED * dt;
        k.x += k.dx * step;
        k.z += k.dz * step;
        k.travelled += step;
        k.y = Math.max(0.35, 1.3 - k.travelled * 0.035);
        k.mesh.position.set(k.x, k.y, k.z);
        k.mesh.rotation.set(0, time * 22, 0);
        k.line.material.opacity = 0.35;
        if (!tom.hidden) {
          const d = Math.hypot(tom.x - k.x, tom.z - k.z);
          if (d < 0.75 && tom.y < k.y + 0.3) {
            if (tom.invuln <= 0) emit('hit', { cause: 'thrown-knife', x: k.x, z: k.z });
          } else if (d < 1.8 && !k.nearMissed && tom.invuln <= 0) {
            k.nearMissed = true;
            emit('near-miss', { kind: 'thrown-knife', gap: Math.max(0, d - 0.75) });
          }
        }
        if (k.travelled > THROW_RANGE || Math.abs(k.x) > HALF_WIDTH - 0.3 || hitsTall(k.x, k.z)) {
          k.state = 'stuck';
          k.timer = STUCK_SECONDS;
          k.line.visible = false;
          k.mesh.position.y = 0.5;
          k.mesh.rotation.set(0, Math.atan2(-k.dz, k.dx), -0.6);
          emit('knife-thud', { x: k.x, z: k.z });
        }
      } else if (k.state === 'stuck') {
        k.timer -= dt;
        if (k.timer <= 0) {
          k.state = 'idle';
          k.mesh.visible = false;
        }
      }
    }
  }

  /** Whether a skidding knife is under (x, z): the farmer trips on them too. */
  function sliderAt(x, z) {
    for (const s of sliders) {
      if (!s.active || Math.abs(s.z - z) > 1.6) continue;
      const hx = Math.cos(s.angle) * SLIDE_LENGTH / 2;
      const hz = -Math.sin(s.angle) * SLIDE_LENGTH / 2;
      if (pointSegmentDistance(x, z, s.x - hx, s.z - hz, s.x + hx, s.z + hz) < 0.8) return true;
    }
    return false;
  }

  function clear() {
    for (const s of sliders) {
      s.active = false;
      s.mesh.visible = false;
    }
    for (const k of thrown) {
      k.state = 'idle';
      k.mesh.visible = false;
      k.line.visible = false;
    }
    for (const lane of lanes) {
      lane.telegraph = 0;
      lane.stripe.material.opacity = 0;
    }
  }

  /** Place a sliding knife directly (screenshots). */
  function placeSlider(x, z, angle, vx = SLIDE_SPEED) {
    const s = sliders.find((k) => !k.active);
    if (!s) return null;
    Object.assign(s, { active: true, x, z, vx, angle, spin: 9, nearMissed: true });
    s.mesh.visible = true;
    s.mesh.position.set(x, 0.28, z);
    s.mesh.rotation.y = angle;
    return s;
  }

  return { update, telegraphThrow, throwKnife, clear, placeSlider, sliderAt, lanes, sliders, thrown };
}
