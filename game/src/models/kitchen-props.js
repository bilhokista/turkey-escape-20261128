// Farmhouse props: the dining table under its gingham cloth (Tom's hiding place), counters with
// knife blocks, pantry shelves of jars, flour sacks, hanging pots, a window and the roasting pan
// waiting for a turkey. All face +z, base on y = 0.
import * as THREE from '../../vendor/three.module.min.js';
import { PALETTE, glow, group, inkOutline, part, shadowed, toon } from './toon.js';
import { ginghamTexture } from '../world/textures.js';

function finish(g, outline = 0.03) {
  inkOutline(g, outline);
  return shadowed(g, true, true);
}

let gingham = null;

/** A table with a cloth that hangs almost to the floor: Tom can hide under it. */
export function clothTable(w = 3.2, d = 1.8) {
  if (!gingham) gingham = toon(0xffffff, { map: ginghamTexture() });
  const g = new THREE.Group();
  g.add(part('box', [w, 0.1, d], gingham, [0, 1.05, 0]));
  g.add(part('box', [w + 0.08, 0.72, 0.04], gingham, [0, 0.72, d / 2 + 0.02]));
  g.add(part('box', [w + 0.08, 0.72, 0.04], gingham, [0, 0.72, -d / 2 - 0.02]));
  g.add(part('box', [0.04, 0.72, d], gingham, [w / 2 + 0.02, 0.72, 0]));
  g.add(part('box', [0.04, 0.72, d], gingham, [-w / 2 - 0.02, 0.72, 0]));
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    g.add(part('box', [0.12, 0.4, 0.12], PALETTE.woodDark, [sx * (w / 2 - 0.15), 0.2, sz * (d / 2 - 0.15)]));
  }
  g.add(part('cyl', [0.3, 0.26, 0.06, 16], PALETTE.white, [w * 0.25, 1.13, 0]));
  g.add(part('cyl', [0.09, 0.07, 0.35, 10], 0xb03a2a, [-w * 0.25, 1.28, 0.2]));
  g.add(part('cyl', [0.03, 0.03, 0.25, 6], 0xfff0c8, [-w * 0.25, 1.55, 0.2]));
  g.add(part('sphere', [0.06, 8, 6], glow(0xffc94a), [-w * 0.25, 1.72, 0.2]));
  return finish(g);
}

/** A run of kitchen counter `length` long along z with a knife block every so often. */
export function counter(length) {
  const g = new THREE.Group();
  g.add(part('box', [1.4, 1.0, length], 0xe8d8b8, [0, 0.5, 0]));
  g.add(part('box', [1.55, 0.12, length + 0.1], 0x8a5a3a, [0, 1.06, 0]));
  for (let z = -length / 2 + 1; z < length / 2; z += 2) {
    g.add(part('box', [0.06, 0.7, 1.6], 0xd8c4a0, [0.71, 0.5, z]));
    g.add(part('sphere', [0.05, 6, 6], 0xc89b3c, [0.75, 0.75, z + 0.5]));
  }
  return finish(g);
}

/** A wooden knife block with handles sticking out. */
export function knifeBlock() {
  const g = group([part('box', [0.4, 0.5, 0.3], PALETTE.wood, [0, 0.25, 0], [0.3, 0, 0])]);
  for (let i = 0; i < 4; i += 1) g.add(part('box', [0.06, 0.25, 0.06], 0x2a1a12, [-0.12 + i * 0.08, 0.6, -0.05], [0.3, 0, 0]));
  return finish(g, 0.02);
}

/** Pantry shelves stacked with jars of preserves, `length` along z. */
export function pantryShelf(length) {
  const g = new THREE.Group();
  g.add(part('box', [0.9, 3.2, length], 0x8a5a30, [0, 1.6, 0]));
  const colors = [0xd8402a, 0xe9a23a, 0x7a3a8a, 0x5a8a3a, 0xe9c25a];
  for (const y of [0.9, 1.8, 2.7]) {
    g.add(part('box', [1.0, 0.08, length], 0x6a4020, [0.05, y - 0.32, 0]));
    for (let z = -length / 2 + 0.4; z < length / 2 - 0.2; z += 0.55) {
      const c = colors[Math.abs(Math.round(z * 7 + y * 3)) % colors.length];
      g.add(part('cyl', [0.17, 0.17, 0.42, 10], c, [0.38, y - 0.06, z]));
      g.add(part('cyl', [0.18, 0.18, 0.08, 10], 0xf4e6c8, [0.38, y + 0.18, z]));
    }
  }
  return finish(g);
}

/** A plump flour sack. */
export function flourSack() {
  return finish(group([
    part('sphere', [0.5, 12, 10], 0xf1e4c6, [0, 0.48, 0], null, [1, 1, 0.8]),
    part('cyl', [0.18, 0.3, 0.3, 10], 0xf1e4c6, [0, 0.98, 0]),
    part('torus', [0.17, 0.04, 6, 12], 0x9a6a3a, [0, 0.95, 0], [Math.PI / 2, 0, 0]),
    part('box', [0.5, 0.3, 0.02], 0x3a6aa8, [0, 0.5, 0.4]),
  ]), 0.025);
}

/** A hanging copper pot (hangs down from its origin). */
export function hangingPot() {
  return group([
    part('cyl', [0.02, 0.02, 1.2, 4], 0x3a2a22, [0, -0.6, 0]),
    part('cyl', [0.38, 0.3, 0.42, 14], 0xc8743a, [0, -1.4, 0]),
    part('box', [0.5, 0.06, 0.08], 0x5a3a22, [0.55, -1.25, 0]),
  ]);
}

/** The roasting pan with a sprig of parsley: the fate Tom is running from. */
export function roastingPan() {
  return finish(group([
    part('box', [1.6, 0.25, 1.0], 0x9aa6b0, [0, 0.12, 0]),
    part('box', [1.75, 0.05, 1.15], 0x7a8690, [0, 0.26, 0]),
    part('sphere', [0.1, 8, 6], 0x3a8a2a, [0.5, 0.3, 0.3]),
    part('sphere', [0.08, 8, 6], 0x4a9a3a, [0.6, 0.32, 0.25]),
  ]), 0.025);
}

/** A cream kitchen wall panel with a wainscot, `length` along z, `height` tall. */
export function kitchenWall(length, height) {
  const g = new THREE.Group();
  g.add(part('box', [0.6, height, length], 0xf2e2c2, [0, height / 2, 0]));
  g.add(part('box', [0.7, 1.2, length], 0x7a9a6a, [0, 0.6, 0]));
  g.add(part('box', [0.75, 0.12, length], 0xf6ecd6, [0, 1.25, 0]));
  return finish(g, 0.04);
}

/** A window with a warm sunset beyond it, facing +x. */
export function sunsetWindow() {
  return group([
    part('box', [0.1, 1.7, 1.9], 0xffffff, [0, 0, 0]),
    part('box', [0.12, 1.4, 1.6], glow(0xffb36a), [0.02, 0, 0]),
    part('box', [0.14, 0.08, 1.6], 0xffffff, [0.03, 0, 0]),
    part('box', [0.14, 1.4, 0.08], 0xffffff, [0.03, 0, 0]),
    part('box', [0.3, 0.1, 2.1], 0xffffff, [0.1, -0.85, 0]),
  ]);
}
