// The carving knife: a long curved steel blade with a dark spine and a riveted wooden handle,
// lying along +x with its edge down. Scaled up, it is the giant knife that slides across the
// kitchen floor; held, it is the one in Farmer Grubb's fist.
import * as THREE from '../../vendor/three.module.min.js';
import { PALETTE, inkOutline, part, shadowed, toon } from './toon.js';

let bladeGeometry = null;

function knifeBladeGeometry() {
  if (bladeGeometry) return bladeGeometry;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.07);
  shape.lineTo(0.62, 0.07);
  shape.quadraticCurveTo(0.95, 0.06, 1.12, 0.0);
  shape.quadraticCurveTo(0.9, -0.08, 0.55, -0.11);
  shape.lineTo(0, -0.1);
  shape.lineTo(0, 0.07);
  bladeGeometry = new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: false });
  bladeGeometry.translate(0, 0, -0.011);
  bladeGeometry.computeVertexNormals();
  return bladeGeometry;
}

/** A carving knife about `length` metres long; returns its group (origin at the handle's end). */
export function createCarvingKnife(length = 1) {
  const knife = new THREE.Group();
  const blade = new THREE.Mesh(knifeBladeGeometry(), toon(PALETTE.steel, { emissive: 0x3a4652, emissiveIntensity: 0.6 }));
  blade.position.x = 0.36;
  const spine = part('box', [0.62, 0.02, 0.026], PALETTE.steelDark, [0.67, 0.065, 0]);
  const guard = part('box', [0.04, 0.2, 0.06], PALETTE.steelDark, [0.35, -0.015, 0]);
  const handle = part('box', [0.34, 0.1, 0.07], PALETTE.handle, [0.17, -0.01, 0]);
  const rivets = [0.08, 0.17, 0.26].map((x) => {
    const rivet = part('cyl', [0.014, 0.014, 0.08, 6], PALETTE.steel, [x, -0.01, 0], [Math.PI / 2, 0, 0]);
    rivet.userData.noOutline = true;
    return rivet;
  });
  knife.add(blade, spine, guard, handle, ...rivets);
  inkOutline(knife, 0.012);
  shadowed(knife, true, false);
  knife.scale.setScalar(length / 1.48);
  return knife;
}
