// Runaway pumpkins in the farmyard and barrels in the barn: they bowl across the track along worn
// grooves, one after another, while Tom is near. Jump them for a HOP bonus or get bowled over.
import * as THREE from '../../vendor/three.module.min.js';
import { HALF_WIDTH } from '../core/config.js';
import { barrel, pumpkin } from '../models/farm-props.js';

const POOL_PER_KIND = 6;

export function createRollers(scene, level, random) {
  const pools = { pumpkin: [], barrel: [] };
  for (const kind of ['pumpkin', 'barrel']) {
    for (let i = 0; i < POOL_PER_KIND; i += 1) {
      const holder = new THREE.Group();
      const body = kind === 'pumpkin' ? pumpkin(1.15) : barrel(true);
      if (kind === 'pumpkin') body.position.y = -0.55;
      const spinner = new THREE.Group();
      spinner.add(body);
      spinner.position.y = kind === 'pumpkin' ? 0.58 : 0;
      holder.add(spinner);
      holder.visible = false;
      scene.add(holder);
      pools[kind].push({ holder, spinner, kind, active: false, x: 0, z: 0, vx: 0, r: kind === 'pumpkin' ? 0.58 : 0.6, hopped: false, rolled: 0 });
    }
  }

  // A worn groove across the track marks each lane.
  for (const lane of level.rollerLanes) {
    const groove = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF_WIDTH * 2, 1.4),
      new THREE.MeshBasicMaterial({ color: lane.kind === 'pumpkin' ? 0x7a5230 : 0x4a2e1a, transparent: true, opacity: 0.35, depthWrite: false }),
    );
    groove.rotation.x = -Math.PI / 2;
    groove.position.set(0, 0.04, lane.z);
    scene.add(groove);
    lane.timer = random() * lane.interval;
  }

  function spawn(lane, emit) {
    const roller = pools[lane.kind].find((r) => !r.active);
    if (!roller) return;
    roller.active = true;
    roller.x = lane.side * (HALF_WIDTH + 0.5);
    roller.z = lane.z + (random() - 0.5) * 0.6;
    roller.vx = -lane.side * (6.5 + random() * 2.5);
    roller.hopped = false;
    roller.rolled = 0;
    roller.holder.visible = true;
    emit('roll', { kind: lane.kind, z: lane.z });
  }

  /** Spawn while Tom is near each lane, roll everything, and bowl Tom over on contact. */
  function update(dt, tom, emit) {
    for (const lane of level.rollerLanes) {
      if (tom.z < lane.z - 30 || tom.z > lane.z + 4) continue;
      lane.timer += dt;
      if (lane.timer >= lane.interval) {
        lane.timer = 0;
        spawn(lane, emit);
      }
    }
    for (const kind of ['pumpkin', 'barrel']) {
      for (const r of pools[kind]) {
        if (!r.active) continue;
        r.x += r.vx * dt;
        r.rolled += r.vx * dt;
        r.holder.position.set(r.x, 0, r.z);
        r.spinner.rotation.z = -r.rolled / r.r;
        if (Math.abs(r.x) > HALF_WIDTH + 1.5) {
          r.active = false;
          r.holder.visible = false;
          continue;
        }
        if (tom.hidden) continue;
        const dx = Math.abs(tom.x - r.x);
        const dz = Math.abs(tom.z - r.z);
        const touching = dx < r.r + 0.45 && dz < r.r + 0.4;
        if (touching && tom.y < r.r * 1.6) {
          if (tom.invuln <= 0) emit('hit', { cause: kind, x: r.x, z: r.z });
        } else if (!r.hopped && dx < r.r + 0.6 && dz < r.r + 0.6 && tom.y >= r.r * 1.6) {
          r.hopped = true;
          emit('hop', { kind });
        }
      }
    }
  }

  /** The kind of roller ('pumpkin' or 'barrel') bowling through (x, z), or null. */
  function rollerAt(x, z, radius) {
    for (const kind of ['pumpkin', 'barrel']) {
      for (const r of pools[kind]) {
        if (r.active && Math.abs(r.x - x) < r.r + radius && Math.abs(r.z - z) < r.r + radius) return kind;
      }
    }
    return null;
  }

  function clear() {
    for (const kind of ['pumpkin', 'barrel']) {
      for (const r of pools[kind]) {
        r.active = false;
        r.holder.visible = false;
      }
    }
  }

  return { update, clear, rollerAt };
}
