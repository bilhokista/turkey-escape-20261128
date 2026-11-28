// Woodland and scenery props: autumn trees in red, orange and gold, pines, fallen logs, berry
// bushes (hiding spots), bramble patches, rocks, corn stalks and the painted FREEDOM signpost.
import * as THREE from '../../vendor/three.module.min.js';
import { PALETTE, group, inkOutline, part, shadowed, toon } from './toon.js';
import { signTexture } from '../world/textures.js';

function finish(g, outline = 0.03) {
  inkOutline(g, outline);
  return shadowed(g, true, true);
}

const LEAF_COLORS = [PALETTE.leafRed, PALETTE.leafOrange, PALETTE.leafGold, 0xd25a22];

/** A broad autumn tree; `tone` picks its leaf colour, `size` scales it. */
export function autumnTree(size = 1, tone = 0) {
  const leaf = LEAF_COLORS[tone % LEAF_COLORS.length];
  const leaf2 = LEAF_COLORS[(tone + 1) % LEAF_COLORS.length];
  const g = group([
    part('cyl', [0.25, 0.4, 3.2, 8], 0x5a3a22, [0, 1.6, 0]),
    part('cyl', [0.1, 0.16, 1.4, 6], 0x5a3a22, [0.5, 3.0, 0], [0, 0, -0.7]),
    part('ico', [1.7, 1], leaf, [0, 4.2, 0]),
    part('ico', [1.25, 1], leaf2, [1.1, 3.6, 0.4]),
    part('ico', [1.2, 1], leaf, [-1.0, 3.7, -0.3]),
    part('ico', [1.0, 1], leaf2, [0.2, 5.2, 0.2]),
  ]);
  g.scale.setScalar(size);
  return finish(g, 0.05);
}

/** A dark pine for the deep woods. */
export function pineTree(size = 1) {
  const g = group([
    part('cyl', [0.2, 0.3, 1.6, 6], 0x4a2e1a, [0, 0.8, 0]),
    part('cone', [1.6, 2.4, 8], 0x3a5a32, [0, 2.2, 0]),
    part('cone', [1.25, 2.0, 8], 0x46663a, [0, 3.4, 0]),
    part('cone', [0.85, 1.6, 8], 0x527444, [0, 4.5, 0]),
  ]);
  g.scale.setScalar(size);
  return finish(g, 0.05);
}

/** A fallen log lying across x, `length` long: low enough to hop. */
export function fallenLog(length = 4) {
  return finish(group([
    part('cyl', [0.42, 0.45, length, 12], 0x6a4226, [0, 0.42, 0], [0, 0, Math.PI / 2]),
    part('cyl', [0.36, 0.36, length + 0.02, 12], 0xc89a62, [0, 0.42, 0], [0, 0, Math.PI / 2], [1, 1, 1]),
    part('cyl', [0.43, 0.46, length - 0.2, 12], 0x6a4226, [0, 0.42, 0], [0, 0, Math.PI / 2]),
    part('sphere', [0.2, 8, 6], 0xd8402a, [length * 0.2, 0.85, 0.1]),
    part('cyl', [0.03, 0.03, 0.2, 5], 0xf4e6c8, [length * 0.2, 0.75, 0.1]),
  ]));
}

/** A round berry bush: Tom can tuck into it. */
export function berryBush(size = 1) {
  const g = group([
    part('ico', [1.0, 1], 0x5a7a2a, [0, 0.8, 0]),
    part('ico', [0.75, 1], 0x6a8a32, [0.7, 0.6, 0.2]),
    part('ico', [0.7, 1], 0x4a6a24, [-0.7, 0.6, -0.1]),
  ]);
  for (let i = 0; i < 7; i += 1) {
    const a = i * 2.4;
    g.add(part('sphere', [0.08, 6, 5], 0xc8202a, [Math.cos(a) * 0.9, 0.7 + (i % 3) * 0.3, Math.sin(a) * 0.9]));
  }
  g.scale.setScalar(size);
  return finish(g, 0.035);
}

/** A thorny bramble patch: slows whoever wades in. */
export function bramblePatch(r = 1.6) {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i += 1) {
    const a = i * 2.1;
    const d = (i % 3) * r * 0.3;
    g.add(part('ico', [0.45, 0], 0x6a3a3a, [Math.cos(a) * d, 0.25, Math.sin(a) * d], [a, a, 0]));
  }
  return finish(g, 0.02);
}

/** A mossy rock. */
export function rock(size = 1) {
  const g = group([part('ico', [0.7, 0], 0x8a8478, [0, 0.4, 0], [0.3, 0.6, 0], [1.2, 0.75, 1])]);
  g.scale.setScalar(size);
  return finish(g, 0.03);
}

/** A cluster of dry corn stalks for the field edges. */
export function cornStalks(count = 5) {
  const g = new THREE.Group();
  for (let i = 0; i < count; i += 1) {
    const x = (i - count / 2) * 0.5;
    g.add(part('cyl', [0.05, 0.07, 2.6, 5], 0xc8a85a, [x, 1.3, (i % 2) * 0.3], [0, 0, (i % 3 - 1) * 0.08]));
    g.add(part('cone', [0.12, 1.2, 4], 0xb8983a, [x + 0.25, 1.6, (i % 2) * 0.3], [0, 0, -1.0], [0.3, 1, 1]));
  }
  return finish(g, 0.02);
}

/** A painted signpost; `lines` of text on a board facing -z (toward the camera behind Tom). */
export function signpost(lines, background = '#8a5a30', width = 3.2) {
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(width, width / 2, 0.12),
    [toon(0x8a5a30), toon(0x8a5a30), toon(0x8a5a30), toon(0x8a5a30),
      toon(0xffffff, { map: signTexture(lines, background) }), toon(0xffffff, { map: signTexture(lines, background) })],
  );
  board.position.y = 2.4;
  board.rotation.y = Math.PI;
  const g = group([
    part('box', [0.2, 2.4, 0.2], PALETTE.woodDark, [-width * 0.35, 1.2, 0.1]),
    part('box', [0.2, 2.4, 0.2], PALETTE.woodDark, [width * 0.35, 1.2, 0.1]),
    board,
  ]);
  return finish(g, 0.04);
}
