// The farm's hens: they peck about in the yard and the barn, and if Tom barrels past one it
// squawks and flaps, and the noise sends a patrolling farmer to look. Sneak past them slowly.
import { chicken } from '../models/farm-props.js';

export function createChickens(scene, level, random) {
  const flock = level.chickens.map((spot) => {
    const model = chicken();
    scene.add(model);
    return {
      model, homeX: spot.x, homeZ: spot.z, x: spot.x, z: spot.z,
      heading: random() * Math.PI * 2, walk: 0, panic: 0, cooldown: 0, hop: 0,
    };
  });

  function reset() {
    for (const hen of flock) {
      hen.x = hen.homeX;
      hen.z = hen.homeZ;
      hen.panic = 0;
      hen.cooldown = 0;
    }
  }

  /** Wander, panic when Tom rushes by, and tell `emit` about every squawk. */
  function update(dt, time, tom, emit) {
    for (const hen of flock) {
      hen.cooldown = Math.max(0, hen.cooldown - dt);
      const dx = tom.x - hen.x;
      const dz = tom.z - hen.z;
      const d = Math.hypot(dx, dz);
      const tomSpeed = Math.hypot(tom.vx, tom.vz);
      if (!tom.hidden && d < 2.6 && tomSpeed > 4.5 && hen.cooldown <= 0) {
        hen.panic = 1.4;
        hen.cooldown = 7;
        hen.heading = Math.atan2(-dx, -dz);
        emit('squawk', { x: hen.x, z: hen.z });
      }
      let speed = 0;
      if (hen.panic > 0) {
        hen.panic -= dt;
        speed = 5;
        hen.hop = Math.abs(Math.sin(time * 18)) * 0.5;
      } else {
        hen.hop = 0;
        hen.walk -= dt;
        if (hen.walk <= 0) {
          hen.walk = 1 + random() * 2.5;
          const back = Math.hypot(hen.homeX - hen.x, hen.homeZ - hen.z) > 4;
          hen.heading = back ? Math.atan2(hen.homeX - hen.x, hen.homeZ - hen.z) : random() * Math.PI * 2;
        }
        speed = hen.walk > 1 ? 0.9 : 0;
      }
      hen.x = Math.max(-10, Math.min(10, hen.x + Math.sin(hen.heading) * speed * dt));
      hen.z += Math.cos(hen.heading) * speed * dt;
      hen.model.position.set(hen.x, hen.hop, hen.z);
      hen.model.rotation.y = hen.heading;
      const head = hen.model.userData.head;
      if (head) head.rotation.x = speed === 0 ? Math.max(0, Math.sin(time * 6 + hen.homeX)) * 0.9 : 0;
    }
  }

  return { update, reset, flock };
}
