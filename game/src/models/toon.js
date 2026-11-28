// The cel-shaded look shared by every model: a three-band toon ramp, a cached material per
// colour, a dark ink outline drawn as an inflated back-face shell, and small mesh helpers that
// keep the model files short.
import * as THREE from '../../vendor/three.module.min.js';

/** The autumn palette: every model picks its colours from here so the farm reads as one place. */
export const PALETTE = {
  ink: 0x2b170c,
  turkeyBrown: 0x6b3a1e,
  turkeyChest: 0x8a4b24,
  featherRust: 0xb4501c,
  featherOrange: 0xe08a2a,
  featherDark: 0x4a2412,
  featherCream: 0xf4e1b0,
  wattle: 0xd9262c,
  turkeyHead: 0xb9cbe0,
  beak: 0xf2b630,
  legs: 0xef9a2a,
  skin: 0xf0b58c,
  beard: 0x7a4a26,
  denim: 0x3b5d9a,
  denimDark: 0x2c4677,
  plaid: 0xc23a2b,
  straw: 0xf0c75a,
  boot: 0x4a2c18,
  steel: 0xdfe7ee,
  steelDark: 0x8c99a6,
  handle: 0x5a3018,
  barnRed: 0xa8322a,
  wood: 0x9a6236,
  woodDark: 0x6a3f22,
  hay: 0xe8c45a,
  hayDark: 0xc49a36,
  pumpkin: 0xe9781f,
  leafRed: 0xc8401f,
  leafOrange: 0xe7822a,
  leafGold: 0xe9b43a,
  grass: 0x9b9a3e,
  mud: 0x5b3a22,
  iron: 0x34292a,
  fire: 0xff7a1a,
  cream: 0xf6e7c6,
  white: 0xfbf6ea,
};

let ramp = null;

/** The toon ramp texture: three hard light bands. */
export function toonRamp() {
  if (!ramp) {
    ramp = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
    ramp.minFilter = THREE.NearestFilter;
    ramp.magFilter = THREE.NearestFilter;
    ramp.generateMipmaps = false;
    ramp.needsUpdate = true;
  }
  return ramp;
}

const materials = new Map();

/** A shared toon material for a colour (and optional emissive glow or texture map). */
export function toon(color, options = {}) {
  const key = `${color}|${options.emissive ?? ''}|${options.emissiveIntensity ?? ''}|${options.map ? options.map.uuid : ''}|${options.transparent ? options.opacity : ''}`;
  if (!materials.has(key)) {
    materials.set(key, new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(), ...options }));
  }
  return materials.get(key);
}

/** A material that is not shared: for parts whose glow or colour is animated. */
export function toonUnique(color, options = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(), ...options });
}

/** Unlit glow (fire, embers, warning stripes). */
export function glow(color, opacity = 1, additive = false) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1 || additive,
    opacity,
    depthWrite: !(opacity < 1 || additive),
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

function makeOutlineMaterial(width) {
  const material = new THREE.MeshBasicMaterial({ color: PALETTE.ink, side: THREE.BackSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>\ntransformed += normalize(normal) * ${width.toFixed(3)};`,
    );
  };
  material.customProgramCacheKey = () => `ink-${width}`;
  return material;
}

const outlineMaterials = new Map();

/**
 * Give every mesh under `root` an ink outline `width` thick (in the mesh's own units). Meshes
 * flagged userData.noOutline are skipped.
 */
export function inkOutline(root, width = 0.035) {
  if (!outlineMaterials.has(width)) outlineMaterials.set(width, makeOutlineMaterial(width));
  const material = outlineMaterials.get(width);
  const meshes = [];
  root.traverse((child) => {
    if (child.isMesh && !child.userData.noOutline && !child.userData.isOutline) meshes.push(child);
  });
  for (const mesh of meshes) {
    const shell = new THREE.Mesh(mesh.geometry, material);
    shell.userData.isOutline = true;
    shell.castShadow = false;
    shell.receiveShadow = false;
    mesh.add(shell);
  }
  return root;
}

/** Cast and receive shadows on every mesh under `root` (outlines excepted). */
export function shadowed(root, cast = true, receive = true) {
  root.traverse((child) => {
    if (child.isMesh && !child.userData.isOutline) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return root;
}

const geometries = new Map();
function shared(key, make) {
  if (!geometries.has(key)) geometries.set(key, make());
  return geometries.get(key);
}

/** A mesh helper: shape name, size array, colour or material, position, optional rotation/scale. */
export function part(shape, size, colorOrMaterial, position = [0, 0, 0], rotation = null, scale = null) {
  let geometry;
  switch (shape) {
    case 'box': geometry = shared(`box${size}`, () => new THREE.BoxGeometry(...size)); break;
    case 'sphere': geometry = shared(`sph${size}`, () => new THREE.SphereGeometry(size[0], size[1] ?? 16, size[2] ?? 12)); break;
    case 'cyl': geometry = shared(`cyl${size}`, () => new THREE.CylinderGeometry(size[0], size[1], size[2], size[3] ?? 14)); break;
    case 'cone': geometry = shared(`cone${size}`, () => new THREE.ConeGeometry(size[0], size[1], size[2] ?? 12)); break;
    case 'ico': geometry = shared(`ico${size}`, () => new THREE.IcosahedronGeometry(size[0], size[1] ?? 0)); break;
    case 'torus': geometry = shared(`tor${size}`, () => new THREE.TorusGeometry(size[0], size[1], size[2] ?? 8, size[3] ?? 20)); break;
    default: throw new Error(`unknown shape ${shape}`);
  }
  const material = typeof colorOrMaterial === 'number' ? toon(colorOrMaterial) : colorOrMaterial;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  if (rotation) mesh.rotation.set(...rotation);
  if (scale) mesh.scale.set(...scale);
  return mesh;
}

/** A group holding the given children, at a position. */
export function group(children, position = [0, 0, 0]) {
  const g = new THREE.Group();
  for (const child of children) g.add(child);
  g.position.set(...position);
  return g;
}
