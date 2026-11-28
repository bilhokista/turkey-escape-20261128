// Farmer Grubb: a big man in denim overalls, a red plaid shirt, muddy boots and a straw hat, with
// a bushy beard, a bulb nose, angry eyebrows and the carving knife in his right fist. About 2.1 m
// tall, facing +z. pose() animates patrolling, the chase, the lunge wind-up, the dive, the
// face-plant and the dinner-table grin; the alert bubble over his head shows "!" or "?".
import * as THREE from '../../vendor/three.module.min.js';
import { PALETTE, group, inkOutline, part, shadowed, toon } from './toon.js';
import { createCarvingKnife } from './knife-model.js';
import { bubbleTexture, plaidTexture } from '../world/textures.js';

function buildArm(side, plaid) {
  const arm = new THREE.Group();
  arm.add(part('cyl', [0.13, 0.12, 0.62, 10], plaid, [0, -0.3, 0]));
  arm.add(part('sphere', [0.11, 10, 8], PALETTE.skin, [0, -0.66, 0.02]));
  arm.position.set(side * 0.5, 1.62, 0);
  return arm;
}

function buildLeg(side) {
  const leg = new THREE.Group();
  leg.add(part('cyl', [0.15, 0.14, 0.72, 10], PALETTE.denim, [0, -0.36, 0]));
  leg.add(part('box', [0.24, 0.2, 0.42], PALETTE.boot, [0, -0.78, 0.07]));
  leg.position.set(side * 0.2, 0.88, 0);
  return leg;
}

/** Build the farmer. Returns { root, parts, pose(state), setBubble(kind) }. */
export function createFarmerModel() {
  const plaid = toon(0xffffff, { map: plaidTexture() });
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const torso = group([
    part('cyl', [0.42, 0.46, 0.95, 14], plaid, [0, 0, 0]),
    part('sphere', [0.46, 14, 10], PALETTE.denim, [0, -0.3, 0.06], null, [1, 0.8, 0.95]),
    part('box', [0.62, 0.5, 0.1], PALETTE.denim, [0, -0.1, 0.4]),
    part('box', [0.08, 0.6, 0.06], PALETTE.denimDark, [0.2, 0.2, 0.42]),
    part('box', [0.08, 0.6, 0.06], PALETTE.denimDark, [-0.2, 0.2, 0.42]),
    part('cyl', [0.04, 0.04, 0.03, 8], PALETTE.straw, [0.2, 0.0, 0.46], [Math.PI / 2, 0, 0]),
    part('cyl', [0.04, 0.04, 0.03, 8], PALETTE.straw, [-0.2, 0.0, 0.46], [Math.PI / 2, 0, 0]),
  ], [0, 1.3, 0]);
  body.add(torso);

  const head = new THREE.Group();
  head.position.set(0, 2.0, 0.02);
  head.add(part('sphere', [0.3, 16, 12], PALETTE.skin, [0, 0, 0], null, [1, 1.05, 0.95]));
  head.add(part('sphere', [0.27, 12, 10], PALETTE.beard, [0, -0.16, 0.1], null, [1.05, 0.9, 0.85]));
  head.add(part('box', [0.36, 0.07, 0.08], PALETTE.beard, [0, -0.04, 0.27]));
  head.add(part('sphere', [0.09, 10, 8], 0xe0806a, [0, 0.03, 0.3]));
  for (const side of [1, -1]) {
    head.add(part('sphere', [0.045, 8, 8], 0x1a1010, [side * 0.11, 0.11, 0.26]));
    head.add(part('box', [0.15, 0.045, 0.05], PALETTE.beard, [side * 0.11, 0.2, 0.26], [0, 0, side * 0.35]));
    head.add(part('sphere', [0.06, 8, 8], PALETTE.skin, [side * 0.29, 0.0, 0.0]));
  }
  const hat = group([
    part('cyl', [0.56, 0.6, 0.05, 20], PALETTE.straw, [0, 0, 0]),
    part('cyl', [0.27, 0.31, 0.3, 16], PALETTE.straw, [0, 0.16, 0]),
    part('cyl', [0.315, 0.315, 0.08, 16], PALETTE.plaid, [0, 0.06, 0]),
  ], [0, 0.24, -0.02]);
  hat.rotation.x = -0.12;
  head.add(hat);
  body.add(head);

  const armL = buildArm(1, plaid);
  const armR = buildArm(-1, plaid);
  const knife = createCarvingKnife(1.15);
  // Blade along the fist's forward axis, its flat facing the camera when the arm is raised.
  knife.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
  knife.position.set(0, -0.68, -0.12);
  armR.add(knife);
  const fork = group([
    part('box', [0.04, 0.4, 0.04], PALETTE.steelDark, [0, 0.2, 0]),
    part('box', [0.16, 0.03, 0.04], PALETTE.steelDark, [0, 0.4, 0]),
    part('box', [0.03, 0.16, 0.03], PALETTE.steelDark, [-0.06, 0.48, 0]),
    part('box', [0.03, 0.16, 0.03], PALETTE.steelDark, [0, 0.48, 0]),
    part('box', [0.03, 0.16, 0.03], PALETTE.steelDark, [0.06, 0.48, 0]),
  ], [0, -0.7, 0.05]);
  fork.visible = false;
  armL.add(fork);
  body.add(armL, armR);

  const legL = buildLeg(1);
  const legR = buildLeg(-1);
  root.add(legL, legR);

  const bib = group([
    part('box', [0.7, 0.5, 0.05], PALETTE.white, [0, 0, 0]),
    part('box', [0.72, 0.06, 0.06], PALETTE.wattle, [0, 0.22, 0.01]),
  ], [0, 1.45, 0.47]);
  bib.visible = false;
  body.add(bib);

  inkOutline(root, 0.03);
  shadowed(root, true, false);

  const bubbleTextures = {
    alert: bubbleTexture('!', '#ff3b2a'),
    search: bubbleTexture('?', '#ffcf3a'),
    lunge: bubbleTexture('!!', '#ff3b2a'),
  };
  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTextures.alert, depthTest: false, transparent: true }));
  bubble.scale.set(1.0, 1.25, 1);
  bubble.position.set(0, 3.2, 0);
  bubble.renderOrder = 10;
  bubble.visible = false;
  root.add(bubble);

  const stars = new THREE.Group();
  for (let i = 0; i < 5; i += 1) {
    const star = part('ico', [0.1, 0], toon(0xffe14a, { emissive: 0xffc400, emissiveIntensity: 0.6 }));
    star.userData.angle = (i / 5) * Math.PI * 2;
    stars.add(star);
  }
  stars.visible = false;
  root.add(stars);

  const parts = { body, torso, head, hat, armL, armR, legL, legR, knife, fork, bib, bubble, stars };

  /** Show the bubble over his head: 'alert', 'search', 'lunge' or null. */
  function setBubble(kind) {
    bubble.visible = kind !== null && kind !== undefined;
    if (bubble.visible) bubble.material.map = bubbleTextures[kind];
  }

  /**
   * state: { time, speed (m/s), mode } with mode 'walk' | 'run' | 'search' | 'windup' | 'lunge'
   * | 'stunned' | 'throw' | 'dinner' | 'sharpen'.
   */
  function pose(state) {
    const t = state.time ?? 0;
    const mode = state.mode ?? 'walk';
    const speed = state.speed ?? 0;
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    armL.rotation.set(0, 0, 0);
    armR.rotation.set(0, 0, 0);
    legL.rotation.set(0, 0, 0);
    legR.rotation.set(0, 0, 0);
    legL.position.y = 0.88;
    legR.position.y = 0.88;
    root.rotation.x = 0;
    stars.visible = false;
    knife.visible = true;
    fork.visible = false;
    bib.visible = false;

    const stride = t * (4 + speed * 1.3);
    const swing = Math.min(1, speed / 5);
    legL.rotation.x = Math.sin(stride) * 0.8 * swing;
    legR.rotation.x = -Math.sin(stride) * 0.8 * swing;
    armL.rotation.x = -Math.sin(stride) * 0.7 * swing;
    armR.rotation.x = Math.sin(stride) * 0.5 * swing - 0.2;
    body.position.y = Math.abs(Math.sin(stride)) * 0.08 * swing;

    switch (mode) {
      case 'run':
        body.rotation.x = 0.2;
        armR.rotation.x = -1.9 + Math.sin(t * 9) * 0.25;
        armR.rotation.z = -0.2;
        armL.rotation.x = -1.2 - Math.sin(stride) * 0.3;
        head.rotation.x = -0.1;
        break;
      case 'search':
        head.rotation.y = Math.sin(t * 2.2) * 0.8;
        armL.rotation.set(-2.3, 0, 0.6);
        break;
      case 'windup':
        body.rotation.x = -0.25;
        body.position.y = -0.18;
        legL.rotation.x = -0.5;
        legR.rotation.x = 0.4;
        armL.rotation.set(-2.6, 0, 0.5);
        armR.rotation.set(-2.9, 0, -0.4);
        break;
      case 'lunge':
        body.rotation.x = 1.0;
        body.position.y = -0.35;
        armL.rotation.set(-1.6, 0, -0.2);
        armR.rotation.set(-1.6, 0, 0.2);
        legL.rotation.x = 0.6;
        legR.rotation.x = -0.9;
        break;
      case 'throw':
        body.rotation.x = -0.15;
        armR.rotation.set(-2.8 + Math.min(1, (state.progress ?? 0)) * 2.2, 0, -0.3);
        break;
      case 'stunned':
        root.rotation.x = 1.45;
        body.position.y = 0.0;
        armL.rotation.set(-2.9, 0, 0.6);
        armR.rotation.set(-2.9, 0, -0.6);
        legL.rotation.x = 0.3;
        legR.rotation.x = -0.2;
        stars.visible = true;
        stars.children.forEach((star, i) => {
          const a = star.userData.angle + t * 4;
          star.position.set(Math.cos(a) * 0.45, 2.45, Math.sin(a) * 0.45 + 0.1);
          star.rotation.y = t * 6 + i;
        });
        break;
      case 'dinner':
        armR.rotation.set(-1.25 + Math.sin(t * 3) * 0.15, 0, -0.35);
        armL.rotation.set(-1.25 - Math.sin(t * 3) * 0.15, 0, 0.35);
        fork.visible = true;
        bib.visible = true;
        head.rotation.x = 0.15 + Math.sin(t * 2) * 0.05;
        break;
      case 'sharpen':
        armR.rotation.set(-1.4 + Math.sin(t * 7) * 0.35, 0.3, 0.3);
        armL.rotation.set(-1.2, 0, -0.4);
        head.rotation.x = 0.25;
        break;
      default:
        head.rotation.y = Math.sin(t * 0.9) * 0.35;
        break;
    }
  }

  pose({ time: 0 });
  return { root, parts, pose, setBubble };
}
