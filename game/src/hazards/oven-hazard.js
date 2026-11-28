// The kitchen ovens. Each one runs a cycle: it simmers, then rattles and glows white-hot while
// chevrons flash on the floor in front of it (the warning), then roars a sheet of fire 13 m across
// the kitchen. Tom must time his run past the door, or hug the far wall.
import * as THREE from '../../vendor/three.module.min.js';
import { createOvenModel } from '../models/oven-model.js';
import { chevronTexture } from '../world/textures.js';

const IDLE = 2.4;
const WARN = 0.95;
const BLAST = 1.15;
const CYCLE = IDLE + WARN + BLAST;
const REACH = 13;
const HALF_BAND = 1.45;

export function createOvens(scene, level, random) {
  const stripeTexture = chevronTexture('#ff8a1a');
  const ovens = level.ovens.map((def, index) => {
    const model = createOvenModel();
    model.root.position.set(def.x, 0, def.z);
    model.root.rotation.y = def.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    scene.add(model.root);
    const front = def.x - def.side * 0.95;
    const far = front - def.side * REACH;
    const texture = stripeTexture.clone();
    texture.needsUpdate = true;
    texture.repeat.set(6, 1);
    if (def.side > 0) texture.rotation = Math.PI;
    texture.center.set(0.5, 0.5);
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(REACH, HALF_BAND * 2),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0, depthWrite: false, color: 0xffffff }),
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set((front + far) / 2, 0.05, def.z);
    stripe.renderOrder = 1;
    scene.add(stripe);
    return {
      def, model, stripe, front, far,
      offset: index * 1.7,
      phase: 'idle', lastPhase: 'idle', nearMissed: false,
      minX: Math.min(front, far), maxX: Math.max(front, far),
    };
  });

  /** The phase an oven is in at `time`: idle, warn or blast, and how far through it. */
  function phaseAt(oven, time) {
    const t = (time + oven.offset) % CYCLE;
    if (t < IDLE) return ['idle', t / IDLE];
    if (t < IDLE + WARN) return ['warn', (t - IDLE) / WARN];
    return ['blast', (t - IDLE - WARN) / BLAST];
  }

  /**
   * Advance every oven to `time`, burn Tom if he is in a blast, and report warnings, blasts and
   * near misses through `emit`. `effects` throws the embers.
   */
  function update(dt, time, tom, emit, effects) {
    for (const oven of ovens) {
      const near = Math.abs(oven.def.z - tom.z) < 40;
      const [phase, progress] = phaseAt(oven, time);
      oven.phase = phase;
      const heat = phase === 'idle' ? progress * 0.35 : phase === 'warn' ? 0.6 + progress * 0.4 : 1;
      oven.model.setHeat(heat, time, phase === 'blast', REACH * Math.min(1, progress * 4 + 0.2));
      oven.stripe.material.opacity = phase === 'warn' ? (Math.sin(time * 30) > 0 ? 0.85 : 0.25) : phase === 'blast' ? 0.5 : 0;
      oven.stripe.material.map.offset.x = -time * 1.5 * oven.def.side;
      if (phase !== oven.lastPhase) {
        if (near && phase === 'warn') emit('oven-warn', { z: oven.def.z });
        if (near && phase === 'blast') emit('oven-blast', { z: oven.def.z });
        if (phase === 'blast') oven.nearMissed = false;
        oven.lastPhase = phase;
      }
      if (!near) continue;
      if (phase === 'blast' && effects && random() < dt * 30) {
        const along = oven.front - oven.def.side * random() * REACH * Math.min(1, progress * 4 + 0.2);
        effects.burst('ember', along, 1.2 + random(), oven.def.z + (random() - 0.5) * 2, 1, 2.5);
      }
      if (phase !== 'blast' || tom.hidden) continue;
      const reachNow = REACH * Math.min(1, progress * 4 + 0.2);
      const tipX = oven.front - oven.def.side * reachNow;
      const minX = Math.min(oven.front, tipX);
      const maxX = Math.max(oven.front, tipX);
      const dz = Math.abs(tom.z - oven.def.z);
      const insideX = tom.x > minX - 0.3 && tom.x < maxX + 0.3;
      if (insideX && dz < HALF_BAND + 0.3 && tom.y < 2.4) {
        if (tom.invuln <= 0) emit('hit', { cause: 'oven', x: tom.x - oven.def.side * 0.01, z: oven.def.z });
      } else if (!oven.nearMissed && tom.invuln <= 0) {
        const gapZ = dz - HALF_BAND;
        const gapX = tom.x < minX ? minX - tom.x : tom.x > maxX ? tom.x - maxX : 0;
        const gap = Math.max(gapZ, gapX);
        if (gap < 1.3 && (insideX || dz < HALF_BAND + 1.3)) {
          oven.nearMissed = true;
          emit('near-miss', { kind: 'oven', gap });
        }
      }
    }
  }

  /** Whether a blast is roaring over (x, z) right now: the farmer can be lured through one. */
  function blastsAt(x, z, time) {
    for (const oven of ovens) {
      if (Math.abs(oven.def.z - z) > HALF_BAND + 0.3) continue;
      const [phase, progress] = phaseAt(oven, time);
      if (phase !== 'blast') continue;
      const tipX = oven.front - oven.def.side * REACH * Math.min(1, progress * 4 + 0.2);
      if (x > Math.min(oven.front, tipX) - 0.3 && x < Math.max(oven.front, tipX) + 0.3) return true;
    }
    return false;
  }

  /** Force each oven's phase so that `time` shows a blast at the oven nearest z (screenshots). */
  function blastNear(z, time, progress = 0.6) {
    let best = null;
    for (const oven of ovens) if (!best || Math.abs(oven.def.z - z) < Math.abs(best.def.z - z)) best = oven;
    if (best) best.offset = ((IDLE + WARN + BLAST * progress - time) % CYCLE + CYCLE) % CYCLE;
    return best;
  }

  return { ovens, update, blastNear, blastsAt };
}
