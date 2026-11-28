// The three staged scenes behind the menus, built from the same models as the run:
//   title   - outside the big red barn: Tom peeks out while Farmer Grubb sharpens his knife.
//   caught  - the dining room: Tom trussed on a platter with an apple in his beak, the farmer in a
//             bib behind him, knife and fork raised. (The comic dinner-plate ending.)
//   escaped - a clearing past the freedom line at sunset: Tom cheering on a stump with two wild
//             turkeys, the farmer flat on his back far behind.
import * as THREE from '../../vendor/three.module.min.js';
import { FREEDOM_Z } from './stages.js';
import { PALETTE, glow, group, inkOutline, part, shadowed, toon } from '../models/toon.js';
import { createTurkeyModel } from '../models/turkey-model.js';
import { pumpkin, squareBale } from '../models/farm-props.js';
import { autumnTree, signpost } from '../models/woods-props.js';
import { plankTexture, signTexture } from './textures.js';
import { batchStatic } from './static-batcher.js';

const DINNER = { x: -90, z: 200 };
const CLEARING = { x: 0, z: FREEDOM_Z + 16 };
const TITLE = { x: 0, z: 152 };

function buildDiningRoom(scene) {
  const room = new THREE.Group();
  room.position.set(DINNER.x, 0, DINNER.z);
  const planks = plankTexture();
  planks.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), toon(0xffffff, { map: planks }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.02;
  floor.receiveShadow = true;
  room.add(floor);
  room.add(part('box', [18, 7, 0.4], 0x8e3424, [0, 3.5, 4.6]));
  room.add(part('box', [18, 1.4, 0.5], 0x5a3a22, [0, 0.7, 4.4]));
  room.add(part('box', [0.4, 7, 14], 0x7a2c1e, [7.5, 3.5, 0]));
  room.add(part('box', [0.4, 7, 14], 0x7a2c1e, [-7.5, 3.5, 0]));
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3), toon(0xffffff, { map: signTexture(['HAPPY THANKSGIVING!'], '#e9a23a', '#7a2a1a', 1024, 256) }));
  banner.position.set(-0.9, 4.7, 4.38);
  banner.rotation.y = Math.PI;
  room.add(banner);
  room.add(group([
    part('box', [2.4, 2.0, 0.12], 0xffffff, [0, 0, 0]),
    part('box', [2.1, 1.7, 0.14], glow(0x2a3a6a), [0, 0, 0.0]),
    part('sphere', [0.25, 12, 10], glow(0xfff2c0), [0.5, 0.4, -0.1]),
    part('box', [0.1, 1.7, 0.16], 0xffffff, [0, 0, -0.01]),
  ], [-3.6, 3.4, 4.35]));

  // The table, its cloth and the feast.
  const table = group([
    part('box', [6.0, 0.14, 2.6], 0xf6ecd6, [0, 1.0, 0]),
    part('box', [6.1, 0.55, 2.7], 0xf6ecd6, [0, 0.72, 0]),
    part('box', [6.12, 0.08, 2.72], 0xc8402a, [0, 0.5, 0]),
  ]);
  const platter = part('cyl', [1.05, 0.9, 0.08, 24], 0xc8d0d8, [0, 1.11, -0.1], null, [1.25, 1, 0.9]);
  const pie = group([
    part('cyl', [0.42, 0.36, 0.14, 18], 0xd88a3a, [0, 0, 0]),
    part('cyl', [0.37, 0.37, 0.15, 18], 0xc8602a, [0, 0.01, 0]),
  ], [2.1, 1.15, -0.2]);
  const cranberry = part('cyl', [0.25, 0.22, 0.2, 14], 0xa8162a, [-2.0, 1.17, -0.4]);
  const gravy = group([
    part('sphere', [0.22, 12, 8], 0xf2f2f2, [0, 0.12, 0], null, [1.4, 0.7, 0.9]),
    part('cyl', [0.12, 0.12, 0.05, 10], 0x8a4a1a, [0, 0.24, 0], null, [1.4, 1, 0.9]),
  ], [-1.9, 1.08, 0.5]);
  const corn = group([
    part('cyl', [0.1, 0.09, 0.6, 10], 0xffd23a, [0, 0.1, 0], [0, 0, Math.PI / 2]),
    part('cyl', [0.1, 0.09, 0.6, 10], 0xffd23a, [0, 0.1, 0.25], [0, 0.2, Math.PI / 2]),
  ], [2.0, 1.1, 0.55]);
  const centerpiece = pumpkin(0.5);
  centerpiece.position.set(-1.1, 1.08, 0.9);
  table.add(platter, pie, cranberry, gravy, corn, centerpiece);
  for (const x of [-1.2, 1.2]) {
    table.add(part('cyl', [0.06, 0.08, 0.5, 8], 0xfff4d6, [x, 1.35, 0.8]));
    table.add(part('sphere', [0.08, 8, 6], glow(0xffc93a), [x, 1.66, 0.8], null, [1, 1.6, 1]));
  }
  for (const x of [-2.6, 2.6]) for (const z of [-1.1, 1.1]) table.add(part('box', [0.16, 0.5, 0.16], 0x5a3a22, [x, 0.25, z]));
  room.add(table);
  for (const x of [-2.2, 2.2]) {
    room.add(group([
      part('box', [1.0, 0.12, 1.0], 0x6a3f22, [0, 0.9, 0]),
      part('box', [1.0, 1.6, 0.12], 0x6a3f22, [0, 1.7, 0.45]),
      part('box', [0.1, 0.9, 0.1], 0x6a3f22, [0.42, 0.45, -0.42]),
      part('box', [0.1, 0.9, 0.1], 0x6a3f22, [-0.42, 0.45, -0.42]),
    ], [x, 0, 2.2]));
  }
  inkOutline(room, 0.03);
  shadowed(room, true, true);
  const candleLight = new THREE.PointLight(0xffb05a, 14, 12, 1.5);
  candleLight.position.set(0, 3, -0.8);
  room.add(candleLight);
  scene.add(room);
  batchStatic(room);
}

function buildClearing(scene) {
  const clearing = new THREE.Group();
  clearing.position.set(CLEARING.x, 0, CLEARING.z);
  clearing.add(group([
    part('cyl', [0.75, 0.9, 0.7, 14], 0x6a4226, [0, 0.35, 0]),
    part('cyl', [0.7, 0.7, 0.04, 14], 0xd8aa72, [0, 0.71, 0]),
  ]));
  for (const [x, z, s, tone] of [[-5.5, -1, 1.4, 0], [6.5, -2, 1.6, 2], [-9, -6, 1.3, 1], [9, -7, 1.2, 3], [1.5, -9, 1.8, 1]]) {
    const tree = autumnTree(s, tone);
    tree.position.set(x, 0, z);
    clearing.add(tree);
  }
  const sign = signpost(['FREE AS', 'A BIRD!'], '#3a6a2a', 3.0);
  sign.position.set(-1.6, 0, -2.6);
  sign.rotation.y = Math.PI + 0.15;
  clearing.add(sign);
  inkOutline(clearing, 0.03);
  shadowed(clearing, true, true);
  scene.add(clearing);
  batchStatic(clearing);

  const friends = [createTurkeyModel(), createTurkeyModel()];
  friends[0].root.position.set(CLEARING.x + 2.0, 0, CLEARING.z + 0.8);
  friends[0].root.rotation.y = -0.5;
  friends[1].root.position.set(CLEARING.x - 2.1, 0, CLEARING.z + 0.6);
  friends[1].root.rotation.y = 0.5;
  friends.forEach((friend) => {
    friend.root.scale.setScalar(0.85);
    scene.add(friend.root);
  });
  return friends;
}

export function createDioramas(scene) {
  buildDiningRoom(scene);
  const perch = squareBale(1.6, 0.8, 1.0);
  perch.position.set(TITLE.x - 2.1, 0, TITLE.z - 2.6);
  perch.rotation.y = 0.15;
  scene.add(perch);
  const friends = buildClearing(scene);

  function quietFarmer(run) {
    run.farmerAgent.cone.mesh.visible = false;
    run.farmerAgent.marker.hide();
    run.farmerAgent.model.setBubble(null);
  }

  /** The title scene: Tom peeking by the barn, the farmer sharpening his knife. */
  function poseTitle(run, rig, time, atmosphere) {
    const tomRoot = run.turkey.model.root;
    tomRoot.visible = true;
    tomRoot.position.set(TITLE.x - 2.1, 0.8, TITLE.z - 2.6);
    tomRoot.rotation.y = Math.PI + 0.55;
    run.turkey.model.pose({ time, speed: 0 });
    const farmerRoot = run.farmerAgent.model.root;
    farmerRoot.position.set(TITLE.x - 5.6, 0, TITLE.z + 4.6);
    farmerRoot.rotation.y = Math.PI + 0.3;
    farmerRoot.rotation.x = 0;
    run.farmerAgent.model.pose({ time, mode: 'sharpen' });
    quietFarmer(run);
    rig.setShot([TITLE.x - 1.8, 2.3, TITLE.z - 7.4], [TITLE.x - 2.9, 2.0, TITLE.z + 4], 52);
    atmosphere(TITLE.x, TITLE.z - 20);
  }

  /** The caught scene: dinner is served. */
  function poseCaught(run, rig, time, atmosphere) {
    const tomRoot = run.turkey.model.root;
    tomRoot.visible = true;
    tomRoot.position.set(DINNER.x, 1.14, DINNER.z - 0.1);
    tomRoot.rotation.y = Math.PI + 0.2;
    tomRoot.scale.setScalar(1);
    run.turkey.model.pose({ time, mode: 'platter' });
    const farmerRoot = run.farmerAgent.model.root;
    farmerRoot.position.set(DINNER.x - 1.55, 0, DINNER.z + 1.7);
    farmerRoot.rotation.set(0, Math.PI - 0.45, 0);
    run.farmerAgent.model.pose({ time, mode: 'dinner' });
    quietFarmer(run);
    rig.setShot([DINNER.x - 0.7, 3.1, DINNER.z - 7.6], [DINNER.x - 2.5, 1.75, DINNER.z + 0.5], 42);
    atmosphere(DINNER.x, DINNER.z);
  }

  /** The escaped scene: freedom in the woods at sunset. */
  function poseEscaped(run, rig, time, atmosphere) {
    const tomRoot = run.turkey.model.root;
    tomRoot.visible = true;
    tomRoot.position.set(CLEARING.x, 0.72, CLEARING.z);
    tomRoot.rotation.y = 0.15;
    tomRoot.scale.setScalar(1.1);
    run.turkey.model.pose({ time, mode: 'victory' });
    friends.forEach((friend, i) => friend.pose({ time: time + i * 0.4, mode: 'victory' }));
    const farmerRoot = run.farmerAgent.model.root;
    farmerRoot.position.set(CLEARING.x + 4.5, 0, CLEARING.z - 12);
    farmerRoot.rotation.set(0, 0.6, 0);
    run.farmerAgent.model.pose({ time, mode: 'stunned' });
    quietFarmer(run);
    rig.setShot([CLEARING.x + 0.6, 2.3, CLEARING.z + 7.8], [CLEARING.x + 3.0, 1.5, CLEARING.z - 2], 48);
    atmosphere(CLEARING.x, FREEDOM_Z + 20);
  }

  return { poseTitle, poseCaught, poseEscaped, DINNER, CLEARING, TITLE };
}
