// Lays out the whole 600 m escape route: the farmyard, the barn, the pantry and kitchen and the
// woods, one after another along +z. It places the meshes and records what the rules need: solid
// boxes, hiding spots, corn cobs, slow ground, and the lanes where pumpkins and barrels roll,
// carving knives slide and ovens blast. The same seed always builds the same route.
import * as THREE from '../../vendor/three.module.min.js';
import { HALF_WIDTH } from '../core/config.js';
import { createRandom } from '../core/random.js';
import { boxAt, createColliderGrid } from '../core/collision.js';
import { batchStatic } from './static-batcher.js';
import { FREEDOM_Z, STAGES } from './stages.js';
import { PALETTE, toon } from '../models/toon.js';
import { dirtTexture, grassTexture, leafLitterTexture, plankTexture, sidingTexture, tileTexture } from './textures.js';
import {
  barrel, chicken, cornCob, crate, doorwayWall, fence, lantern, mudPuddle, pumpkin, roundHayBale, scarecrow, squareBale,
} from '../models/farm-props.js';
import { clothTable, counter, flourSack, hangingPot, kitchenWall, knifeBlock, pantryShelf, roastingPan, sunsetWindow } from '../models/kitchen-props.js';
import { autumnTree, berryBush, bramblePatch, cornStalks, fallenLog, pineTree, rock, signpost } from '../models/woods-props.js';

const W = HALF_WIDTH;

/** Build the route into a new group. Returns the level record the rules read. */
export function buildLevel(seed = 1) {
  const rng = createRandom(seed * 7919 + 3);
  const root = new THREE.Group();
  const grid = createColliderGrid();
  const level = {
    root,
    grid,
    hideSpots: [],
    corn: [],
    slowZones: [],
    rollerLanes: [],
    knifeLanes: [],
    ovens: [],
    chickens: [],
    lanterns: [],
  };

  const place = (object, x, z, rotY = 0, y = 0) => {
    object.position.set(x, y, z);
    object.rotation.y = rotY;
    root.add(object);
    return object;
  };
  const solid = (x, z, w, d, h, kind = 'solid') => grid.add(boxAt(x, z, w, d, h, kind));
  const hide = (x, z, kind, reach = 2.1) => level.hideSpots.push({ x, z, kind, reach });
  const cornAt = (x, z) => {
    const mesh = place(cornCob(), x, z);
    mesh.userData.dynamic = true;
    level.corn.push({ x, z, mesh, taken: false });
  };
  const cornLine = (x0, z0, x1, z1, n) => {
    for (let i = 0; i < n; i += 1) {
      const t = n === 1 ? 0 : i / (n - 1);
      cornAt(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
    }
  };
  const ctx = { rng, root, level, place, solid, hide, cornAt, cornLine };

  buildGround(ctx);
  buildFarmyard(ctx, STAGES[0]);
  buildBarn(ctx, STAGES[1]);
  buildKitchen(ctx, STAGES[2]);
  buildWoods(ctx, STAGES[3]);
  level.batches = batchStatic(root);
  return level;
}

function groundStrip(texture, color, x, z0, z1, width, y = 0) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, z1 - z0),
    toon(color, { map: texture }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, (z0 + z1) / 2);
  mesh.receiveShadow = true;
  return mesh;
}

/** The ground under everything: grass to the horizon, then each stage's own floor. */
function buildGround({ root, solid }) {
  const grass = grassTexture();
  grass.repeat.set(30, 70);
  root.add(groundStrip(grass, 0xffffff, 0, -80, 720, 240, -0.02));
  const dirt = dirtTexture();
  root.add(groundStrip(dirt, 0xffffff, 0, -6, 170, 2 * W, 0.0));
  root.add(groundStrip(plankTexture(), 0xffffff, 0, 170, 330, 2 * W + 1, 0.01));
  root.add(groundStrip(tileTexture(), 0xffffff, 0, 330, 490, 2 * W + 1, 0.01));
  const litter = leafLitterTexture();
  root.add(groundStrip(litter, 0xffffff, 0, 490, 640, 2 * W + 30, 0.0));
  // Invisible side and back walls that keep the chase on the track.
  solid(-W - 0.6, 300, 1.2, 640, 3, 'edge');
  solid(W + 0.6, 300, 1.2, 640, 3, 'edge');
  solid(0, -3, 2 * W + 2, 1.2, 3, 'edge');
}

/** Stage 1: an open farmyard of hay bales, fences, pumpkins, mud and chickens. */
function buildFarmyard({ rng, place, solid, hide, cornLine, cornAt, level }, stage) {
  // Side fences and the scenery beyond them.
  for (const s of [1, -1]) {
    const f = fence(stage.endZ - stage.startZ + 6);
    place(f, s * (W + 0.3), (stage.startZ + stage.endZ) / 2 - 3, Math.PI / 2);
    for (let z = -10; z < 175; z += rng.range(9, 15)) {
      const tree = autumnTree(rng.range(1.0, 1.6), rng.int(0, 3));
      place(tree, s * rng.range(W + 5, W + 26), z);
    }
    for (let z = 8; z < 165; z += rng.range(12, 22)) place(pumpkin(rng.range(0.6, 1.1)), s * rng.range(W + 1.6, W + 4.5), z, rng.range(0, 6));
    for (let z = 20; z < 165; z += rng.range(18, 30)) place(cornStalks(rng.int(4, 7)), s * rng.range(W + 2.5, W + 6), z, rng.range(-0.3, 0.3));
  }
  place(scarecrow(), -W - 3.2, 58, 0.4);
  place(scarecrow(), W + 3.4, 128, -0.5);
  // The pen Tom breaks out of, and the menu that started it all.
  place(fence(2 * W), 0, -1.5);
  place(signpost(['TODAY\'S MENU:', 'ROAST TURKEY'], '#7a2a1a', 3.6), -6.5, -0.6, 0);

  const roundBale = (x, z) => {
    place(roundHayBale(), x, z, rng.range(-0.2, 0.2));
    solid(x, z, 1.6, 1.9, 1.9, 'hay');
    hide(x, z, 'hay bale');
  };
  const lowFence = (x0, x1, z) => {
    place(fence(x1 - x0, 0.9), (x0 + x1) / 2, z);
    solid((x0 + x1) / 2, z, x1 - x0, 0.3, 0.95, 'fence');
  };
  const pumpkinObstacle = (x, z) => {
    const size = rng.range(0.8, 1.1);
    place(pumpkin(size), x, z, rng.range(0, 6));
    solid(x, z, size * 0.9, size * 0.9, size * 0.85, 'pumpkin');
  };
  const mud = (x, z, r) => {
    place(mudPuddle(r), x, z);
    level.slowZones.push({ x, z, r: r * 0.85, factor: 0.5, kind: 'mud' });
  };
  const stack = (x, z) => {
    place(squareBale(), x, z);
    const top = squareBale();
    top.rotation.y = 0.1;
    place(top, x + 0.05, z, 0.1, 0.8);
    solid(x, z, 1.6, 0.9, 1.6, 'bales');
  };

  roundBale(-6, 16);
  roundBale(6.5, 21);
  cornLine(0, 12, 0, 30, 6);
  mud(2.5, 27, 2.4);
  mud(-3, 33, 1.8);
  lowFence(-W, -3, 40);
  lowFence(2.5, W, 40);
  cornLine(-1.2, 38, 1.6, 42, 3);
  roundBale(-7, 50);
  stack(3, 54);
  roundBale(7.5, 58);
  pumpkinObstacle(-2, 47);
  pumpkinObstacle(5, 47);
  pumpkinObstacle(-8.5, 62);
  cornLine(-4, 58, 4, 66, 5);
  for (let i = 0; i < 5; i += 1) level.chickens.push({ x: rng.range(-8, 8), z: rng.range(55, 95) });
  level.rollerLanes.push({ z: 76, kind: 'pumpkin', side: 1, interval: 2.6 });
  mud(-5, 84, 2.2);
  level.rollerLanes.push({ z: 92, kind: 'pumpkin', side: -1, interval: 2.3 });
  roundBale(8, 86);
  cornLine(6, 72, 6, 82, 4);
  lowFence(-W, 1, 102);
  lowFence(5.5, W, 102);
  cornAt(3.2, 102);
  roundBale(-7.5, 112);
  stack(-1.5, 117);
  stack(5, 122);
  roundBale(8.2, 112);
  mud(1.5, 127, 2.0);
  roundBale(-4.5, 132);
  pumpkinObstacle(7, 135);
  cornLine(-8, 118, -8, 128, 4);
  level.rollerLanes.push({ z: 146, kind: 'pumpkin', side: 1, interval: 2.0 });
  roundBale(6, 156);
  roundBale(-7, 160);
  cornLine(-2, 150, 2, 164, 5);
  for (let i = 0; i < 4; i += 1) level.chickens.push({ x: rng.range(-7, 7), z: rng.range(110, 160) });

  // The big red barn's front: the doorway into stage 2.
  const barnFront = doorwayWall(W, 8, 7.5, {
    material: toon(0xffffff, { map: sidingTexture('#a8322a') }),
    trim: PALETTE.white,
    gable: true,
    doors: true,
    doorColor: PALETTE.barnRed,
  });
  place(barnFront, 0, stage.endZ);
  solid(-(W + 4) / 2 - 2, stage.endZ, W + 4 - 4, 0.8, 7.5, 'wall');
  solid((W + 4) / 2 + 2, stage.endZ, W + 4 - 4, 0.8, 7.5, 'wall');
}

/** Stage 2: inside the barn: stalls, hay stacks, crates, lanterns and runaway barrels. */
function buildBarn({ rng, place, solid, hide, cornLine, level }, stage) {
  const siding = toon(0xffffff, { map: sidingTexture('#8e2a22') });
  for (const s of [1, -1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6, stage.endZ - stage.startZ), siding);
    place(wall, s * (W + 0.6), (stage.startZ + stage.endZ) / 2, 0, 3);
    wall.receiveShadow = true;
    for (let z = stage.startZ + 6; z < stage.endZ; z += 12) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.2, 0.5), toon(PALETTE.woodDark));
      place(post, s * (W - 0.1), z, 0, 3.1);
      const lamp = lantern();
      place(lamp, s * (W - 0.6), z, 0, 3.4);
      level.lanterns.push(lamp);
    }
  }
  const stall = (side, z) => {
    const f = fence(4, 1.15);
    place(f, side * (W - 2), z);
    solid(side * (W - 2), z, 4, 0.3, 1.2, 'stall');
  };
  const hayStack = (x, z) => {
    place(squareBale(1.8, 0.85, 1.1), x, z);
    place(squareBale(1.8, 0.85, 1.1), x + 0.05, z, 0.08, 0.85);
    place(squareBale(1.6, 0.75, 1.0), x - 0.05, z, -0.06, 1.7);
    solid(x, z, 1.8, 1.1, 2.4, 'hay stack');
    hide(x, z, 'hay stack');
  };
  const crates = (x, z, tall) => {
    place(crate(1.2), x, z, rng.range(-0.2, 0.2));
    if (tall) place(crate(1.1), x + 0.05, z, rng.range(-0.3, 0.3), 1.2);
    solid(x, z, 1.25, 1.25, tall ? 2.3 : 1.2, 'crate');
  };
  const standingBarrel = (x, z) => {
    place(barrel(false), x, z);
    solid(x, z, 1.1, 1.1, 1.15, 'barrel');
  };

  for (let z = 182; z < 325; z += 24) {
    stall(1, z);
    stall(-1, z + 12);
  }
  hayStack(-5, 190);
  crates(4, 194, true);
  cornLine(0, 184, 0, 198, 5);
  level.rollerLanes.push({ z: 206, kind: 'barrel', side: -1, interval: 2.1 });
  hayStack(6, 216);
  crates(-3, 220, false);
  standingBarrel(-7.5, 224);
  cornLine(-6, 212, -1, 218, 4);
  level.rollerLanes.push({ z: 232, kind: 'barrel', side: 1, interval: 1.9 });
  hayStack(-6, 244);
  crates(2, 248, true);
  crates(3.3, 249.2, false);
  hayStack(7, 258);
  cornLine(4, 238, -2, 242, 4);
  level.rollerLanes.push({ z: 266, kind: 'barrel', side: -1, interval: 1.7 });
  standingBarrel(5, 276);
  standingBarrel(6, 277.3);
  hayStack(-4, 282);
  crates(-8, 290, true);
  cornLine(2, 284, 2, 296, 5);
  level.rollerLanes.push({ z: 300, kind: 'barrel', side: 1, interval: 1.6 });
  hayStack(5.5, 310);
  hayStack(-6, 318);
  level.rollerLanes.push({ z: 322, kind: 'barrel', side: -1, interval: 1.8 });
  for (let i = 0; i < 4; i += 1) level.chickens.push({ x: rng.range(-7, 7), z: rng.range(185, 300) });

  // The farmhouse wall: white clapboard and a green door into the pantry.
  const houseWall = doorwayWall(W, 6, 6, {
    material: toon(0xffffff, { map: sidingTexture('#efe3c8') }),
    trim: 0x4a7a4a,
    gable: false,
    doors: false,
  });
  place(houseWall, 0, stage.endZ);
  solid(-(W + 3) / 2 - 1.5, stage.endZ, W - 3 + 3, 0.8, 6, 'wall');
  solid((W + 3) / 2 + 1.5, stage.endZ, W - 3 + 3, 0.8, 6, 'wall');
}

/** Stage 3: the pantry's shelf aisles, then the kitchen of ovens, counters and carving knives. */
function buildKitchen({ place, solid, hide, cornLine, cornAt, level }, stage) {
  for (const s of [1, -1]) {
    place(kitchenWall(stage.endZ - stage.startZ, 5.5), s * (W + 0.7), (stage.startZ + stage.endZ) / 2);
  }
  // Pantry: zig-zag aisles of tall shelves.
  const shelf = (x, z, length) => {
    place(pantryShelf(length), x, z, x > 0 ? Math.PI : 0);
    solid(x, z, 0.9, length, 3.2, 'shelf');
  };
  const sacks = (x, z) => {
    place(flourSack(), x - 0.5, z);
    place(flourSack(), x + 0.5, z + 0.2, 0.5);
    place(flourSack(), x, z - 0.6, 1.0);
    solid(x, z, 1.8, 1.4, 1.2, 'sacks');
    hide(x, z, 'flour sacks');
  };
  shelf(-W + 0.6, 350, 28);
  shelf(W - 0.6, 350, 28);
  shelf(-4.5, 346, 10);
  shelf(4.5, 362, 10);
  sacks(1.5, 344);
  sacks(-1.5, 366);
  cornLine(-7.5, 340, -7.5, 356, 5);
  cornLine(7.5, 356, 7.5, 370, 4);
  level.knifeLanes.push({ z: 376, side: 1 });

  // Kitchen: counters down both walls, ovens set into them, tables to hide under.
  const counterRun = (s, z0, z1) => {
    place(counter(z1 - z0), s * (W - 0.7), (z0 + z1) / 2, s > 0 ? Math.PI : 0);
    solid(s * (W - 0.7), (z0 + z1) / 2, 1.4, z1 - z0, 1.05, 'counter');
  };
  const ovens = [
    { side: 1, z: 396 },
    { side: -1, z: 424 },
    { side: 1, z: 452 },
    { side: -1, z: 476 },
  ];
  let cursor = { 1: 382, '-1': 382 };
  for (const oven of ovens) {
    counterRun(oven.side, cursor[oven.side], oven.z - 2);
    cursor[oven.side] = oven.z + 2;
    solid(oven.side * (W - 0.95), oven.z, 1.9, 3.4, 2.8, 'oven');
    level.ovens.push({ x: oven.side * (W - 0.95), z: oven.z, side: oven.side });
  }
  counterRun(1, cursor[1], 488);
  counterRun(-1, cursor[-1], 488);
  for (const z of [390, 410, 438, 466]) {
    for (const s of [1, -1]) {
      const block = knifeBlock();
      place(block, s * (W - 0.9), z, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1.12);
    }
  }
  for (const s of [1, -1]) for (const z of [400, 444, 470]) place(sunsetWindow(), s * (W + 0.3), z, s > 0 ? Math.PI : 0, 3.2);
  for (let z = 386; z < 488; z += 9) place(hangingPot(), (z % 18 === 0 ? 1 : -1) * (W - 1.2), z, 0, 5.2);

  const table = (x, z, withPan) => {
    const t = clothTable();
    place(t, x, z);
    if (withPan) place(roastingPan(), x - 0.6, z, 0, 1.1);
    solid(x, z, 3.2, 1.8, 1.15, 'table');
    hide(x, z, 'table', 2.4);
  };
  table(-3, 405, true);
  table(4, 438, false);
  table(-2.5, 466, false);
  for (const z of [384, 414, 431, 445, 460, 484]) level.knifeLanes.push({ z, side: z % 2 === 0 ? -1 : 1 });
  cornLine(0, 381, 0, 392, 4);
  cornLine(4, 410, 6, 420, 4);
  cornLine(-6, 428, -6, 436, 3);
  cornLine(1, 450, -1, 458, 3);
  cornLine(3, 472, 3, 484, 4);
  cornAt(-6.5, 452);

  // The back door out to the woods.
  const backWall = doorwayWall(W, 6, 5.5, {
    material: toon(0xffffff, { map: sidingTexture('#efe3c8') }),
    trim: 0x4a7a4a,
    gable: false,
    doors: false,
  });
  place(backWall, 0, stage.endZ);
  solid(-(W + 3) / 2 - 1.5, stage.endZ, W, 0.8, 5.5, 'wall');
  solid((W + 3) / 2 + 1.5, stage.endZ, W, 0.8, 5.5, 'wall');
}

/** Stage 4: the woods: trees, logs to hop, brambles, bushes, and the freedom line. */
function buildWoods({ rng, place, solid, hide, cornLine, level }, stage) {
  for (const s of [1, -1]) {
    for (let z = stage.startZ + 2; z < 640; z += rng.range(4, 7)) {
      const tree = rng.chance(0.5) ? autumnTree(rng.range(1.1, 1.6), rng.int(0, 3)) : pineTree(rng.range(1.1, 1.7));
      place(tree, s * rng.range(W + 0.5, W + 4), z, rng.range(0, 6));
    }
    for (let z = stage.startZ + 4; z < 640; z += rng.range(6, 11)) {
      place(autumnTree(rng.range(1.3, 2.0), rng.int(0, 3)), s * rng.range(W + 6, W + 22), z);
    }
  }
  const tree = (x, z) => {
    const t = rng.chance(0.6) ? autumnTree(rng.range(0.9, 1.2), rng.int(0, 3)) : pineTree(rng.range(0.9, 1.1));
    place(t, x, z, rng.range(0, 6));
    solid(x, z, 0.9, 0.9, 6, 'tree');
  };
  const log = (x, z, length) => {
    place(fallenLog(length), x, z);
    solid(x, z, length, 0.9, 0.85, 'log');
  };
  const bush = (x, z) => {
    place(berryBush(1.1), x, z);
    solid(x, z, 1.8, 1.8, 1.4, 'bush');
    hide(x, z, 'berry bush');
  };
  const bramble = (x, z) => {
    place(bramblePatch(), x, z);
    level.slowZones.push({ x, z, r: 1.8, factor: 0.55, kind: 'bramble' });
  };
  tree(-6, 500);
  tree(5, 506);
  log(-2, 512, 9);
  bush(7, 516);
  bramble(-6, 520);
  tree(1, 526);
  tree(-8, 532);
  log(5, 538, 8);
  bush(-4, 542);
  bramble(3, 548);
  tree(8, 552);
  tree(-3, 556);
  log(-4.5, 564, 10);
  bush(6, 568);
  tree(2, 574);
  bramble(-6, 578);
  place(rock(1.3), 9, 582);
  cornLine(0, 494, 0, 508, 5);
  cornLine(-6, 528, -2, 534, 3);
  cornLine(1, 552, 6, 560, 4);
  cornLine(0, 576, 0, 586, 4);

  // The freedom line: a sign, a gap in the trees and the sunset beyond.
  place(signpost(['FREEDOM!', 'NO TURKEYS EATEN', 'PAST THIS POINT'], '#3a6a2a', 4.2), 5.5, FREEDOM_Z + 1.5);
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, 0.6), toon(0xffe08a, { emissive: 0xffb02a, emissiveIntensity: 0.8 }));
  ribbon.rotation.x = -Math.PI / 2;
  place(ribbon, 0, FREEDOM_Z, 0, 0.04);
}
