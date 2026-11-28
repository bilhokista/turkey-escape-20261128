// Tom, the turkey: a round brown body, a big fan of rust-orange-cream tail feathers, a pale blue
// head with googly eyes and a dangling red snood. Built from primitives, faces +z, about 1.6 m tall
// to the top of the fan. The pose function animates running, dashing, flapping, hiding and the
// comic poses used on the end screens.
import * as THREE from '../../vendor/three.module.min.js';
import { PALETTE, group, inkOutline, part, shadowed, toon } from './toon.js';

const FEATHER_COLORS = [PALETTE.featherDark, PALETTE.featherRust, PALETTE.featherOrange, PALETTE.featherRust, PALETTE.featherDark];

function buildTailFan() {
  const fan = new THREE.Group();
  const count = 11;
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const angle = (t - 0.5) * Math.PI * 0.95;
    const feather = new THREE.Group();
    const color = FEATHER_COLORS[i % FEATHER_COLORS.length];
    feather.add(part('sphere', [0.5, 10, 8], color, [0, 0.5, 0], null, [0.24, 1, 0.07]));
    feather.add(part('sphere', [0.5, 10, 8], PALETTE.featherOrange, [0, 0.72, 0.012], null, [0.2, 0.42, 0.06]));
    feather.add(part('sphere', [0.5, 10, 8], PALETTE.featherCream, [0, 0.95, 0.02], null, [0.17, 0.18, 0.05]));
    feather.rotation.z = -angle;
    fan.add(feather);
  }
  return fan;
}

function buildEye(side) {
  const eye = new THREE.Group();
  const white = part('sphere', [0.085, 12, 10], PALETTE.white);
  const pupil = part('sphere', [0.045, 10, 8], 0x111111, [0, 0.005, 0.06]);
  pupil.userData.noOutline = true;
  eye.add(white, pupil);
  eye.position.set(side * 0.09, 0.07, 0.11);
  eye.userData.pupil = pupil;
  return eye;
}

function buildLeg(side) {
  const leg = new THREE.Group();
  leg.add(part('cyl', [0.045, 0.04, 0.5, 8], PALETTE.legs, [0, -0.25, 0]));
  for (const angle of [-0.45, 0, 0.45]) {
    const toe = part('box', [0.05, 0.04, 0.22], PALETTE.legs, [Math.sin(angle) * 0.08, -0.5, Math.cos(angle) * 0.08]);
    toe.rotation.y = angle;
    leg.add(toe);
  }
  leg.position.set(side * 0.2, 0.55, 0.02);
  return leg;
}

/** Build Tom. Returns { root, parts, pose(state) }. */
export function createTurkeyModel() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const torso = part('sphere', [0.5, 20, 16], PALETTE.turkeyBrown, [0, 0, 0], null, [0.95, 0.85, 1.1]);
  const chest = part('sphere', [0.42, 16, 12], PALETTE.turkeyChest, [0, 0.05, 0.25], null, [0.85, 0.85, 0.75]);
  const torsoGroup = group([torso, chest], [0, 0.98, 0]);
  body.add(torsoGroup);

  const tail = buildTailFan();
  tail.position.set(0, 1.05, -0.42);
  tail.rotation.x = -0.32;
  body.add(tail);

  const neck = part('cyl', [0.11, 0.16, 0.5, 10], PALETTE.turkeyHead, [0, 1.38, 0.42], [0.35, 0, 0]);
  body.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.68, 0.55);
  head.add(part('sphere', [0.19, 16, 12], PALETTE.turkeyHead, [0, 0, 0], null, [0.95, 1, 1.05]));
  const eyeL = buildEye(1);
  const eyeR = buildEye(-1);
  head.add(eyeL, eyeR);
  head.add(part('box', [0.13, 0.03, 0.04], PALETTE.featherDark, [0.1, 0.17, 0.1], [0, 0, -0.25]));
  head.add(part('box', [0.13, 0.03, 0.04], PALETTE.featherDark, [-0.1, 0.17, 0.1], [0, 0, 0.25]));
  head.add(part('cone', [0.065, 0.2, 8], PALETTE.beak, [0, -0.02, 0.24], [Math.PI / 2, 0, 0]));
  const snood = part('sphere', [0.06, 8, 8], PALETTE.wattle, [0.03, 0.02, 0.24], [0.4, 0, 0], [0.7, 2.2, 0.7]);
  const wattle = part('sphere', [0.09, 10, 8], PALETTE.wattle, [0, -0.17, 0.14], null, [0.8, 1.4, 0.8]);
  const apple = part('sphere', [0.15, 12, 10], 0xd8262a, [0, -0.04, 0.34]);
  apple.add(part('cyl', [0.015, 0.015, 0.1, 5], 0x5a3a1a, [0, 0.16, 0]));
  apple.visible = false;
  head.add(snood, wattle, apple);
  body.add(head);

  const wingL = new THREE.Group();
  wingL.add(part('sphere', [0.36, 12, 10], PALETTE.featherDark, [0.05, -0.12, -0.05], null, [0.32, 0.75, 1.05]));
  wingL.position.set(0.44, 1.12, 0);
  const wingR = new THREE.Group();
  wingR.add(part('sphere', [0.36, 12, 10], PALETTE.featherDark, [-0.05, -0.12, -0.05], null, [0.32, 0.75, 1.05]));
  wingR.position.set(-0.44, 1.12, 0);
  body.add(wingL, wingR);

  const legL = buildLeg(1);
  const legR = buildLeg(-1);
  root.add(legL, legR);
  // Paper frills for the drumsticks: only worn when served on the platter.
  const frills = [legL, legR].map((leg) => {
    const frill = part('cyl', [0.11, 0.07, 0.16, 10], PALETTE.white, [0, -0.38, 0]);
    frill.visible = false;
    leg.add(frill);
    return frill;
  });

  inkOutline(root, 0.028);
  shadowed(root, true, false);

  const parts = { body, torsoGroup, tail, neck, head, wingL, wingR, legL, legR, eyes: [eyeL, eyeR], snood, wattle, apple, frills };

  /**
   * Pose for a moment. state: { time, speed (0..1 of dash speed), airborne, flap, dashing,
   * hidden, hurt, lookBack (0..1), mode } where mode may be 'run' (default), 'platter' or 'victory'.
   */
  function pose(state) {
    const t = state.time ?? 0;
    const speed = state.speed ?? 0;
    const mode = state.mode ?? 'run';
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    tail.scale.set(1, 1, 1);
    tail.rotation.set(-0.32, 0, 0);
    tail.rotation.z = 0;
    head.rotation.set(0, 0, 0);
    head.position.set(0, 1.68, 0.55);
    neck.visible = true;
    head.visible = true;
    legL.visible = true;
    legR.visible = true;
    legL.position.set(0.2, 0.55, 0.02);
    legR.position.set(-0.2, 0.55, 0.02);
    legL.rotation.set(0, 0, 0);
    legR.rotation.set(0, 0, 0);
    wingL.rotation.set(0, 0, 0);
    wingR.rotation.set(0, 0, 0);
    for (const eye of parts.eyes) eye.scale.set(1, 1, 1);
    apple.visible = mode === 'platter';
    for (const frill of frills) frill.visible = mode === 'platter';

    if (mode === 'platter') {
      // Served up: sat on the platter like the main course, drumsticks out front in paper frills,
      // an apple in the beak, eyes like saucers, wings up in a panicky "who, me?".
      body.rotation.x = -0.3;
      body.position.set(0, -0.42, -0.1);
      legL.rotation.set(-1.4, 0, 0.12);
      legR.rotation.set(-1.4, 0, -0.12);
      legL.position.set(0.24, 0.3, 0.15);
      legR.position.set(-0.24, 0.3, 0.15);
      tail.scale.set(0.95, 0.85, 1);
      tail.rotation.x = -0.15;
      for (const eye of parts.eyes) eye.scale.set(1.45, 1.45, 1.2);
      wingL.rotation.z = -1.1 + Math.sin(t * 9) * 0.15;
      wingR.rotation.z = 1.1 - Math.sin(t * 9) * 0.15;
      head.rotation.z = Math.sin(t * 2.5) * 0.08;
      return;
    }

    if (mode === 'victory') {
      // Wings up, fan wide open, a smug little hop.
      const hop = Math.abs(Math.sin(t * 5)) * 0.25;
      body.position.y = hop;
      wingL.rotation.z = -1.9 + Math.sin(t * 12) * 0.3;
      wingR.rotation.z = 1.9 - Math.sin(t * 12) * 0.3;
      tail.scale.set(1.15, 1.15, 1);
      tail.rotation.x = -0.15;
      head.rotation.x = -0.35;
      return;
    }

    if (state.hidden) {
      // Head first into cover, tail fan left sticking out: the oldest hiding gag on the farm.
      neck.visible = false;
      head.visible = false;
      legL.rotation.x = -0.3;
      legR.rotation.x = -0.3;
      body.rotation.x = 0.45;
      body.position.set(0, -0.2, 0.15);
      tail.rotation.x = -0.95 + Math.sin(t * 2.3) * 0.06;
      tail.rotation.z = Math.sin(t * 1.7) * 0.1;
      tail.scale.set(1.15, 1.15, 1);
      wingL.rotation.z = -0.3;
      wingR.rotation.z = 0.3;
      return;
    }

    const stride = t * (8 + speed * 10);
    const swing = Math.min(1, speed * 1.4);
    if (state.airborne) {
      legL.rotation.x = 0.7;
      legR.rotation.x = 0.5;
      const flapRate = state.flap ? 30 : 16;
      wingL.rotation.z = -0.4 - Math.abs(Math.sin(t * flapRate)) * 1.3;
      wingR.rotation.z = 0.4 + Math.abs(Math.sin(t * flapRate)) * 1.3;
      body.rotation.x = 0.15;
    } else {
      legL.rotation.x = Math.sin(stride) * 0.9 * swing;
      legR.rotation.x = -Math.sin(stride) * 0.9 * swing;
      body.position.y = Math.abs(Math.cos(stride)) * 0.09 * swing;
      body.rotation.z = Math.sin(stride) * 0.06 * swing;
      wingL.rotation.z = -0.15 - swing * 0.35 - Math.max(0, Math.sin(stride * 2)) * 0.25 * swing;
      wingR.rotation.z = 0.15 + swing * 0.35 + Math.max(0, Math.sin(stride * 2)) * 0.25 * swing;
    }
    const lean = state.dashing ? 0.42 : speed * 0.22;
    body.rotation.x += lean;
    head.position.z = 0.55 + Math.sin(stride * 2) * 0.06 * swing + (state.dashing ? 0.08 : 0);
    tail.scale.set(state.dashing ? 0.72 : 1, state.dashing ? 0.78 : 1, 1);
    tail.rotation.x = -0.32 - (state.dashing ? 0.55 : 0);
    if (state.lookBack > 0) {
      // A panicked glance over the shoulder at whoever is chasing: eyes wide, head whipped round.
      head.rotation.y = state.lookBack * 2.5;
      head.rotation.x = -0.25 * state.lookBack;
      head.position.y = 1.68 + 0.12 * state.lookBack;
      for (const eye of parts.eyes) eye.scale.setScalar(1 + 0.45 * state.lookBack);
    }
    if (state.hurt) {
      for (const eye of parts.eyes) eye.scale.set(1.4, 1.4, 1);
      body.rotation.z += Math.sin(t * 40) * 0.12;
    }
    if (speed < 0.05 && !state.airborne) {
      head.rotation.y = Math.sin(t * 1.3) * 0.5;
      head.position.y = 1.68 + Math.sin(t * 4) * 0.02;
    }
  }

  pose({ time: 0, speed: 0 });
  return { root, parts, pose };
}
