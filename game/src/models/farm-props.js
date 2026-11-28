// Farmyard and barn props: round hay bales, square bales, split-rail fences, pumpkins, barrels,
// crates, a scarecrow, chickens, corn cobs to collect, lanterns, mud puddles and the big red barn
// front. Each returns a THREE.Group with its base on y = 0.
import * as THREE from '../../vendor/three.module.min.js';
import { PALETTE, glow, group, inkOutline, part, shadowed, toon } from './toon.js';

function finish(g, outline = 0.03, cast = true) {
  inkOutline(g, outline);
  return shadowed(g, cast, true);
}

/** A round bale lying on its side (axis along x): Tom can burrow into one. */
export function roundHayBale(radius = 0.95, length = 1.5) {
  return finish(group([
    part('cyl', [radius, radius, length, 18], PALETTE.hay, [0, radius, 0], [0, 0, Math.PI / 2]),
    part('cyl', [radius * 0.72, radius * 0.72, length + 0.02, 18], PALETTE.hayDark, [0, radius, 0], [0, 0, Math.PI / 2]),
    part('cyl', [radius * 0.4, radius * 0.4, length + 0.04, 14], PALETTE.hay, [0, radius, 0], [0, 0, Math.PI / 2]),
    part('box', [0.06, 0.05, radius * 2.04], 0xb33a22, [length * 0.25, radius, 0], [0, 0, 0]),
    part('box', [0.06, 0.05, radius * 2.04], 0xb33a22, [-length * 0.25, radius, 0], [0, 0, 0]),
  ]));
}

/** A rectangular straw bale, `w` x `h` x `d`. */
export function squareBale(w = 1.6, h = 0.8, d = 0.9) {
  return finish(group([
    part('box', [w, h, d], PALETTE.hay, [0, h / 2, 0]),
    part('box', [w + 0.02, 0.05, d + 0.02], 0xb33a22, [0, h / 2, 0]),
    part('box', [w * 0.9, 0.08, d * 0.8], PALETTE.hayDark, [0, h + 0.01, 0]),
  ]));
}

/** A split-rail fence running along x for `length` metres, about 1 m high. */
export function fence(length, height = 1.0) {
  const g = new THREE.Group();
  const posts = Math.max(2, Math.round(length / 2.2) + 1);
  for (let i = 0; i < posts; i += 1) {
    const x = -length / 2 + (length * i) / (posts - 1);
    g.add(part('box', [0.18, height + 0.2, 0.18], PALETTE.woodDark, [x, (height + 0.2) / 2, 0]));
  }
  g.add(part('box', [length, 0.12, 0.08], PALETTE.wood, [0, height * 0.85, 0]));
  g.add(part('box', [length, 0.12, 0.08], PALETTE.wood, [0, height * 0.45, 0]));
  return finish(g, 0.025);
}

/** A ribbed pumpkin about `size` metres across. */
export function pumpkin(size = 0.8, color = PALETTE.pumpkin) {
  const r = size / 2;
  const g = new THREE.Group();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    g.add(part('sphere', [r * 0.62, 12, 10], color, [Math.cos(a) * r * 0.42, r * 0.8, Math.sin(a) * r * 0.42], null, [1, 1.25, 1]));
  }
  g.add(part('sphere', [r * 0.8, 14, 10], color, [0, r * 0.82, 0], null, [1, 0.95, 1]));
  g.add(part('cyl', [0.05, 0.07, r * 0.5, 6], 0x4a5a20, [0, r * 1.62, 0], [0.3, 0, 0.2]));
  return finish(g, 0.025);
}

/** A wooden barrel standing up, or lying on its side when `rolling` (axis along x). */
export function barrel(rolling = false) {
  const g = group([
    part('cyl', [0.52, 0.52, 1.1, 14], PALETTE.wood, [0, 0, 0]),
    part('cyl', [0.58, 0.58, 0.95, 14], 0xa86a3a, [0, 0, 0]),
    part('cyl', [0.6, 0.6, 0.08, 14], 0x3a2a22, [0, 0.36, 0]),
    part('cyl', [0.6, 0.6, 0.08, 14], 0x3a2a22, [0, -0.36, 0]),
  ]);
  const holder = new THREE.Group();
  holder.add(g);
  if (rolling) {
    g.rotation.z = Math.PI / 2;
    g.position.y = 0.6;
  } else {
    g.position.y = 0.55;
  }
  holder.userData.spinner = g;
  return finish(holder);
}

/** A slatted wooden crate, `size` metres on a side. */
export function crate(size = 1.2) {
  const g = new THREE.Group();
  g.add(part('box', [size, size, size], 0xc08a4c, [0, size / 2, 0]));
  for (const y of [0.15, 0.5, 0.85]) {
    g.add(part('box', [size + 0.03, size * 0.1, size + 0.03], 0x8a5a30, [0, size * y, 0]));
  }
  g.add(part('box', [size * 0.12, size + 0.02, size + 0.04], 0x8a5a30, [size * 0.44, size / 2, 0]));
  g.add(part('box', [size * 0.12, size + 0.02, size + 0.04], 0x8a5a30, [-size * 0.44, size / 2, 0]));
  return finish(g, 0.03);
}

/** A scarecrow on a pole with a pumpkin head and a straw hat: the farmer's decoy. */
export function scarecrow() {
  const g = new THREE.Group();
  g.add(part('box', [0.14, 2.4, 0.14], PALETTE.woodDark, [0, 1.2, 0]));
  g.add(part('box', [1.9, 0.12, 0.12], PALETTE.woodDark, [0, 1.75, 0]));
  g.add(part('cyl', [0.35, 0.5, 0.9, 10], 0x5a7a3a, [0, 1.55, 0]));
  g.add(part('cyl', [0.12, 0.12, 0.9, 8], 0x5a7a3a, [0.6, 1.75, 0], [0, 0, Math.PI / 2]));
  g.add(part('cyl', [0.12, 0.12, 0.9, 8], 0x5a7a3a, [-0.6, 1.75, 0], [0, 0, Math.PI / 2]));
  const head = pumpkin(0.6);
  head.position.y = 2.0;
  g.add(head);
  g.add(part('cyl', [0.5, 0.55, 0.05, 14], PALETTE.straw, [0, 2.62, 0]));
  g.add(part('cyl', [0.22, 0.28, 0.3, 12], PALETTE.straw, [0, 2.78, 0]));
  return finish(g);
}

/** A white hen with a red comb, about 0.6 m tall, facing +z. Its `parts` animate the peck. */
export function chicken() {
  const g = new THREE.Group();
  const body = part('sphere', [0.25, 12, 10], PALETTE.white, [0, 0.35, 0], null, [0.9, 0.85, 1.15]);
  const tail = part('cone', [0.13, 0.25, 8], PALETTE.white, [0, 0.48, -0.25], [-0.9, 0, 0]);
  const head = group([
    part('sphere', [0.13, 10, 8], PALETTE.white, [0, 0, 0]),
    part('box', [0.04, 0.12, 0.14], PALETTE.wattle, [0, 0.12, 0]),
    part('cone', [0.04, 0.12, 6], PALETTE.beak, [0, -0.02, 0.15], [Math.PI / 2, 0, 0]),
    part('sphere', [0.03, 6, 6], 0x111111, [0.07, 0.04, 0.07]),
    part('sphere', [0.03, 6, 6], 0x111111, [-0.07, 0.04, 0.07]),
  ], [0, 0.62, 0.22]);
  g.add(body, tail, head);
  g.add(part('box', [0.04, 0.2, 0.04], PALETTE.legs, [0.08, 0.1, 0]));
  g.add(part('box', [0.04, 0.2, 0.04], PALETTE.legs, [-0.08, 0.1, 0]));
  g.userData.head = head;
  return finish(g, 0.02);
}

/** A corn cob in its husk, the collectible (about 0.7 m tall, standing up). */
export function cornCob() {
  const g = new THREE.Group();
  g.add(part('cyl', [0.13, 0.09, 0.62, 10], toon(0xffd23a, { emissive: 0x8a5a00, emissiveIntensity: 0.5 }), [0, 0.42, 0]));
  g.add(part('cone', [0.13, 0.7, 6], 0x7aa83a, [0.08, 0.3, 0], [0, 0, -0.35], [0.5, 1, 1]));
  g.add(part('cone', [0.13, 0.7, 6], 0x6a9a2a, [-0.08, 0.3, 0], [0, 0, 0.35], [0.5, 1, 1]));
  inkOutline(g, 0.02);
  return shadowed(g, true, false);
}

/** A hanging lantern that glows warm. */
export function lantern() {
  return group([
    part('box', [0.3, 0.06, 0.3], 0x2a2222, [0, 0.45, 0]),
    part('cyl', [0.12, 0.14, 0.34, 8], glow(0xffd27a), [0, 0.22, 0]),
    part('box', [0.3, 0.06, 0.3], 0x2a2222, [0, 0.02, 0]),
    part('torus', [0.1, 0.02, 4, 10], 0x2a2222, [0, 0.55, 0]),
  ]);
}

/** A flat muddy puddle of radius `r`. */
export function mudPuddle(r) {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.CircleGeometry(r, 20), toon(PALETTE.mud));
  main.rotation.x = -Math.PI / 2;
  main.position.y = 0.025;
  main.scale.set(1, 0.75, 1);
  const shine = new THREE.Mesh(new THREE.CircleGeometry(r * 0.35, 12), toon(0x7a5232));
  shine.rotation.x = -Math.PI / 2;
  shine.position.set(r * 0.25, 0.03, -r * 0.15);
  main.receiveShadow = true;
  g.add(main, shine);
  return g;
}

/**
 * A wall across the track at z = 0 (the group's origin) with a doorway `gap` wide in the middle:
 * the barn front, the farmhouse's side or the back door. `style` picks colours and trim.
 */
export function doorwayWall(halfWidth, gap, height, style) {
  const g = new THREE.Group();
  const side = (halfWidth - gap / 2);
  const wallMaterial = style.material;
  for (const s of [1, -1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(side + 6, height, 0.7), wallMaterial);
    wall.position.set(s * (gap / 2 + (side + 6) / 2), height / 2, 0);
    g.add(wall);
    g.add(part('box', [0.35, height, 0.9], style.trim, [s * (gap / 2 + 0.15), height / 2, 0]));
  }
  g.add(part('box', [gap + 0.6, 0.6, 0.9], style.trim, [0, height - 0.3, 0]));
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(gap, height * 0.3, 0.7), wallMaterial);
  lintel.position.set(0, height * 0.85, 0);
  g.add(lintel);
  if (style.gable) {
    const roof = new THREE.Mesh(new THREE.ConeGeometry((halfWidth + 6) * 1.05, height * 0.7, 4, 1), wallMaterial);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1, 1, 0.06);
    roof.position.set(0, height + height * 0.33, 0);
    g.add(roof);
    g.add(part('box', [(halfWidth + 6) * 1.55, 0.4, 1.2], style.trim, [0, height + 0.05, 0]));
  }
  if (style.doors) {
    for (const s of [1, -1]) {
      const door = group([
        part('box', [gap / 2, height * 0.68, 0.18], style.doorColor, [s * gap / 4, height * 0.34, 0]),
        part('box', [gap / 2, 0.22, 0.22], style.trim, [s * gap / 4, height * 0.62, 0]),
        part('box', [gap / 2, 0.22, 0.22], style.trim, [s * gap / 4, height * 0.06, 0]),
        part('box', [Math.hypot(gap / 2, height * 0.56) , 0.2, 0.22], style.trim, [s * gap / 4, height * 0.34, 0], [0, 0, s * Math.atan2(height * 0.56, gap / 2)]),
      ]);
      door.position.set(s * (gap / 2 + 0.2), 0, 0.5);
      door.rotation.y = s * 1.95;
      g.add(door);
    }
  }
  return finish(g, 0.05);
}
