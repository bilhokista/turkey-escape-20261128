// The renderer, the scene and its light: a warm low sun that follows Tom with its shadow box, a
// sky/ground hemisphere fill, and a haze whose colour drifts from farmyard gold to barn amber,
// kitchen cream and woods sunset as Tom runs from one stage into the next.
import * as THREE from '../../vendor/three.module.min.js';
import { STAGES } from './stages.js';

const skyColor = new THREE.Color();
const fogColor = new THREE.Color();
const sunColor = new THREE.Color();
const tmpA = new THREE.Color();
const tmpB = new THREE.Color();

/** Create the WebGL renderer on `canvas`, the scene and its lights. */
export function createStageScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(STAGES[0].sky);
  scene.fog = new THREE.Fog(STAGES[0].fog, 38, 120);

  const hemi = new THREE.HemisphereLight(0xfff0d6, 0x6a4a2a, 1.5);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(STAGES[0].sun, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -26;
  sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 34;
  sun.shadow.camera.bottom = -22;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 90;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);

  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.3, 260);

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  /** Move the sun with the focus point and blend the haze toward the stage at z. */
  function updateAtmosphere(focusX, focusZ) {
    sun.position.set(focusX - 14, 30, focusZ - 10);
    sun.target.position.set(focusX, 0, focusZ + 6);
    let index = 0;
    for (let i = 0; i < STAGES.length; i += 1) if (focusZ >= STAGES[i].startZ - 12) index = i;
    const stage = STAGES[index];
    const previous = STAGES[Math.max(0, index - 1)];
    const blend = index === 0 ? 1 : Math.min(1, (focusZ - (stage.startZ - 12)) / 24);
    skyColor.copy(tmpA.setHex(previous.sky)).lerp(tmpB.setHex(stage.sky), blend);
    fogColor.copy(tmpA.setHex(previous.fog)).lerp(tmpB.setHex(stage.fog), blend);
    sunColor.copy(tmpA.setHex(previous.sun)).lerp(tmpB.setHex(stage.sun), blend);
    scene.background.copy(skyColor);
    scene.fog.color.copy(fogColor);
    sun.color.copy(sunColor);
    hemi.intensity = stage.id === 'barn' ? 1.25 : 1.5;
  }

  return { renderer, scene, camera, sun, hemi, resize, updateAtmosphere };
}
