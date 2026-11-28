// Pooled particles: feather puffs when Tom is hit, dust kicked up by a dash, sparks and embers by
// the ovens, corn sparkles, mud splats and autumn leaves drifting down. One pool of small meshes,
// reused, so a busy chase never allocates.
import * as THREE from '../../vendor/three.module.min.js';
import { PALETTE } from '../models/toon.js';

const POOL_SIZE = 260;

const KINDS = {
  feather: { colors: [PALETTE.featherRust, PALETTE.featherOrange, PALETTE.featherCream, PALETTE.featherDark], life: 1.4, gravity: -1.5, drag: 1.8, size: 0.32, shape: 'leaf' },
  dust: { colors: [0xd8b48a, 0xc8a070, 0xe8cfa8], life: 0.6, gravity: 0.6, drag: 3, size: 0.4, shape: 'puff' },
  ember: { colors: [0xffd04a, 0xff8a1a, 0xff5a10], life: 0.8, gravity: 2.5, drag: 1.2, size: 0.18, shape: 'puff', glow: true },
  spark: { colors: [0xfff6c0, 0xffe080], life: 0.5, gravity: -3, drag: 2, size: 0.14, shape: 'puff', glow: true },
  mud: { colors: [0x5b3a22, 0x6a4428], life: 0.6, gravity: -14, drag: 0.5, size: 0.2, shape: 'puff' },
  leaf: { colors: [PALETTE.leafRed, PALETTE.leafOrange, PALETTE.leafGold], life: 6, gravity: -0.6, drag: 0.4, size: 0.28, shape: 'leaf' },
  star: { colors: [0xffe14a, 0xffffff], life: 0.7, gravity: 0, drag: 2.5, size: 0.24, shape: 'leaf', glow: true },
};

export function createEffects(scene, random) {
  const leafGeometry = new THREE.PlaneGeometry(1, 0.6);
  const puffGeometry = new THREE.IcosahedronGeometry(0.5, 0);
  // Each particle owns its two materials (lit and glowing) so it can fade on its own.
  const pool = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    const lit = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide });
    const glowing = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(leafGeometry, lit);
    mesh.visible = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    pool.push({ mesh, lit, glowing, alive: false, vx: 0, vy: 0, vz: 0, spin: 0, age: 0, life: 1, kind: null });
  }
  let cursor = 0;

  /** Throw `count` particles of `kind` from (x, y, z) with `speed` spread. */
  function burst(kind, x, y, z, count, speed = 3) {
    const k = KINDS[kind];
    for (let i = 0; i < count; i += 1) {
      const p = pool[cursor];
      cursor = (cursor + 1) % POOL_SIZE;
      p.alive = true;
      p.kind = k;
      p.age = 0;
      p.life = k.life * (0.7 + random() * 0.6);
      const a = random() * Math.PI * 2;
      const up = random();
      p.vx = Math.cos(a) * speed * (0.4 + random());
      p.vz = Math.sin(a) * speed * (0.4 + random());
      p.vy = speed * (0.3 + up);
      p.spin = (random() - 0.5) * 12;
      const mesh = p.mesh;
      mesh.geometry = k.shape === 'leaf' ? leafGeometry : puffGeometry;
      mesh.material = k.glow ? p.glowing : p.lit;
      mesh.material.color.setHex(k.colors[Math.floor(random() * k.colors.length)]);
      mesh.position.set(x + (random() - 0.5) * 0.4, y + (random() - 0.5) * 0.4, z + (random() - 0.5) * 0.4);
      mesh.rotation.set(random() * 6, random() * 6, random() * 6);
      mesh.scale.setScalar(k.size * (0.7 + random() * 0.6));
      mesh.visible = true;
    }
  }

  /** A gentle fall of autumn leaves over the area around (x, z). */
  function drizzleLeaves(x, z, dt, rate) {
    if (random() < rate * dt) {
      const p = pool[cursor];
      burst('leaf', x + (random() - 0.5) * 30, 9 + random() * 3, z + random() * 30, 1, 0.4);
      p.vy = -0.8;
      p.age = -2;
    }
  }

  function update(dt) {
    for (const p of pool) {
      if (!p.alive) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.alive = false;
        p.mesh.visible = false;
        continue;
      }
      const k = p.kind;
      const drag = Math.exp(-k.drag * dt);
      p.vx *= drag;
      p.vz *= drag;
      p.vy = p.vy * drag + k.gravity * dt;
      const m = p.mesh;
      m.position.x += p.vx * dt + (k === KINDS.leaf ? Math.sin(p.age * 3 + p.spin) * dt * 0.8 : 0);
      m.position.y = Math.max(0.05, m.position.y + p.vy * dt);
      m.position.z += p.vz * dt;
      m.rotation.x += p.spin * dt;
      m.rotation.z += p.spin * 0.7 * dt;
      const fade = 1 - p.age / p.life;
      m.material.opacity = Math.min(1, fade * 2);
      if (k.shape === 'puff') m.scale.setScalar(k.size * (0.6 + p.age / p.life));
    }
  }

  function clear() {
    for (const p of pool) {
      p.alive = false;
      p.mesh.visible = false;
    }
  }

  return { burst, drizzleLeaves, update, clear };
}
