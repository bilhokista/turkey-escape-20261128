// The kitchen's cast-iron oven: a squat black range with brass knobs, a stovepipe, bubbling pots
// on top and a door window that glows from ember-red to white-hot. When it blasts, a jet of fire
// and a row of licking flame tongues roar out of the door along +z. Built facing +z.
import * as THREE from '../../vendor/three.module.min.js';
import { PALETTE, glow, group, inkOutline, part, shadowed, toon, toonUnique } from './toon.js';

/** Build an oven. Returns { root, plume, setHeat(level, time, blasting, reach) }. */
export function createOvenModel() {
  const root = new THREE.Group();
  const windowMaterial = toonUnique(0xff8a2a, { emissive: 0xff5a10, emissiveIntensity: 1 });
  const body = group([
    part('box', [3.4, 2.3, 1.9], PALETTE.iron, [0, 1.45, 0]),
    part('box', [3.6, 0.18, 2.05], 0x4b3b38, [0, 2.65, 0]),
    part('box', [3.5, 0.2, 2.0], 0x241c1c, [0, 0.33, 0]),
    part('box', [2.3, 1.35, 0.12], 0x231a1a, [0, 1.35, 0.98]),
    part('box', [1.6, 0.75, 0.06], windowMaterial, [0, 1.42, 1.05]),
    part('box', [2.0, 0.12, 0.16], 0xc89b3c, [0, 2.15, 1.04]),
    part('cyl', [0.32, 0.32, 3.6, 12], 0x2a2222, [-1.1, 4.4, -0.5]),
    part('cyl', [0.42, 0.42, 0.2, 12], 0x3a2e2e, [-1.1, 2.85, -0.5]),
  ]);
  for (const x of [-1.5, 1.5]) for (const z of [-0.8, 0.8]) body.add(part('cyl', [0.12, 0.08, 0.3, 8], 0x241c1c, [x, 0.12, z]));
  for (const x of [-1.25, -0.95, 0.95, 1.25]) body.add(part('sphere', [0.09, 10, 8], 0xd8a93e, [x, 2.15, 1.02]));
  const pot = group([
    part('cyl', [0.45, 0.4, 0.55, 14], 0x8c3a2a, [0, 0, 0]),
    part('torus', [0.45, 0.05, 6, 16], 0x5a2018, [0, 0.27, 0], [Math.PI / 2, 0, 0]),
    part('cyl', [0.42, 0.42, 0.04, 14], 0xf5d9a0, [0, 0.24, 0]),
  ], [0.8, 3.0, 0]);
  const kettle = group([
    part('sphere', [0.36, 12, 10], 0x6a7a86, [0, 0.15, 0], null, [1, 0.8, 1]),
    part('cone', [0.08, 0.4, 8], 0x6a7a86, [0.38, 0.25, 0], [0, 0, -1.0]),
  ], [-0.3, 2.95, 0.2]);
  body.add(pot, kettle);
  root.add(body);
  inkOutline(body, 0.04);
  shadowed(body, true, true);

  // The glow that spills from the door onto the floor.
  const spill = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), glow(0xff8a2a, 0.0, true));
  spill.rotation.x = -Math.PI / 2;
  spill.position.set(0, 0.03, 2.0);
  spill.userData.noOutline = true;
  root.add(spill);

  // The blast: a jet roaring out of the door plus a row of cartoon flame tongues licking up all
  // along its path, layered red, orange and yellow so it reads as fire even on a bright floor.
  const plume = new THREE.Group();
  // A cartoon flame: a teardrop turned on a lathe, fat at the base and licking to a point.
  const flameProfile = [];
  for (let i = 0; i <= 10; i += 1) {
    const t = i / 10;
    const radius = Math.sin(Math.PI * Math.pow(t, 0.55)) * 0.85 * (1 - t * 0.35);
    flameProfile.push(new THREE.Vector2(Math.max(0.001, radius), t * 2.4));
  }
  const flameGeometry = new THREE.LatheGeometry(flameProfile, 10);
  const layers = [
    { color: 0xe8400e, scale: 1.0 },
    { color: 0xff8a14, scale: 0.78 },
    { color: 0xffdc4a, scale: 0.52 },
  ];
  const tongues = [];
  for (let i = 0; i < 11; i += 1) {
    const tongue = new THREE.Group();
    for (const layer of layers) {
      const cone = new THREE.Mesh(flameGeometry, new THREE.MeshBasicMaterial({ color: layer.color, transparent: true, opacity: 0.93 }));
      cone.scale.setScalar(layer.scale);
      cone.position.z = (1 - layer.scale) * 0.3;
      cone.renderOrder = 4;
      tongue.add(cone);
    }
    tongue.userData.slot = i;
    tongues.push(tongue);
    plume.add(tongue);
  }
  const jet = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffb52a, transparent: true, opacity: 0.9 }));
  jet.renderOrder = 4;
  const jetCore = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.95 }));
  jetCore.renderOrder = 5;
  plume.add(jet, jetCore);
  const scorch = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1), glow(0xff5a10, 0.55, true));
  scorch.rotation.x = -Math.PI / 2;
  scorch.renderOrder = 3;
  plume.add(scorch);
  plume.position.set(0, 0, 1.0);
  plume.visible = false;
  root.add(plume);

  const light = new THREE.PointLight(0xff7a2a, 0, 14, 1.6);
  light.position.set(0, 1.6, 2.2);
  root.add(light);

  /**
   * Set how hot the oven looks: level 0..1 (idle glow to about to blow), and when `blasting`,
   * a plume `reach` metres long that flickers with `time`.
   */
  function setHeat(level, time, blasting, reach = 12) {
    const flicker = 0.85 + Math.sin(time * 23) * 0.08 + Math.sin(time * 37) * 0.07;
    windowMaterial.emissiveIntensity = (0.8 + level * 2.2) * flicker;
    windowMaterial.color.setHex(level > 0.7 ? 0xfff0b0 : 0xff8a2a);
    spill.material.opacity = (0.15 + level * 0.45) * flicker;
    light.intensity = (6 + level * 40 + (blasting ? 120 : 0)) * flicker;
    plume.visible = blasting;
    body.position.x = level > 0.6 && !blasting ? Math.sin(time * 60) * 0.03 : 0;
    if (!blasting) return;
    tongues.forEach((tongue) => {
      const slot = tongue.userData.slot;
      const along = (slot / (tongues.length - 1)) * reach;
      const lick = 0.75 + Math.abs(Math.sin(time * 17 + slot * 2.1)) * 0.55;
      const taper = 1 - (slot / tongues.length) * 0.45;
      tongue.position.set(Math.sin(time * 11 + slot * 1.3) * 0.35, 0.05, along + 0.4);
      tongue.scale.set(taper * 1.1, lick * taper * 1.25, taper * 1.1);
      tongue.rotation.z = Math.sin(time * 9 + slot) * 0.18;
    });
    jet.position.set(0, 1.4, reach * 0.45);
    jet.scale.set(1.25 * flicker, 1.05 * flicker, reach * 0.5);
    jetCore.position.set(0, 1.45, reach * 0.32);
    jetCore.scale.set(0.7, 0.6, reach * 0.34);
    scorch.position.set(0, 0.04, reach / 2 + 0.3);
    scorch.scale.set(1, reach + 0.6, 1);
  }

  setHeat(0, 0, false);
  return { root, plume, setHeat };
}
