// The chase camera: high behind Tom and a little to the side so both he and the farmer at his
// heels stay in frame, easing after him, widening its view when he dashes and shaking on a hit.
import * as THREE from '../../vendor/three.module.min.js';

const wanted = new THREE.Vector3();
const look = new THREE.Vector3();

export function createCameraRig(camera) {
  const position = new THREE.Vector3(0, 8, -8);
  const target = new THREE.Vector3(0, 1, 6);
  let shake = 0;
  let fov = 58;

  /** Snap straight to the framing for (x, z), with no easing (a new run or a staged shot). */
  function snap(x, z, farmerZ = null, dashing = false) {
    frame(x, z, farmerZ);
    fov = dashing ? 64 : 58;
    position.copy(wanted);
    target.copy(look);
    apply(0);
  }

  function frame(x, z, farmerZ) {
    // Pull back a little when the farmer is close behind, so his lunge is on screen.
    const pull = farmerZ === null ? 0 : Math.max(0, Math.min(3, 6 - (z - farmerZ)) * 0.5);
    wanted.set(x * 0.45, 8.6 + pull * 0.6, z - 9.0 - pull);
    look.set(x * 0.7, 0.6, z + 6.5);
  }

  function apply(time) {
    camera.position.copy(position);
    if (shake > 0) {
      camera.position.x += Math.sin(time * 71) * shake * 0.35;
      camera.position.y += Math.sin(time * 53) * shake * 0.25;
    }
    camera.lookAt(target);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }

  /** Ease toward Tom at (x, z); `dashing` widens the view. */
  function follow(dt, time, x, z, dashing, farmerZ = null) {
    frame(x, z, farmerZ);
    const k = 1 - Math.exp(-dt * 6);
    position.lerp(wanted, k);
    target.lerp(look, 1 - Math.exp(-dt * 9));
    fov += ((dashing ? 64 : 58) - fov) * (1 - Math.exp(-dt * 4));
    shake = Math.max(0, shake - dt * 2.2);
    apply(time);
  }

  /** Frame a fixed shot: eye position and look-at point. */
  function setShot(eye, at, shotFov = 50) {
    position.set(...eye);
    target.set(...at);
    fov = shotFov;
    apply(0);
  }

  return {
    snap,
    follow,
    setShot,
    kick: (amount) => { shake = Math.min(1.2, shake + amount); },
  };
}
