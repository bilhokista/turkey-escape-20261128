// What the farmer shows the player before he acts: his vision cone on the ground (gold while he
// patrols, orange while he searches, red when he chases) and the red target ring where his lunge
// will land. Fair warning is what makes a narrow escape feel earned.
import * as THREE from '../../vendor/three.module.min.js';

const STATE_COLORS = {
  PATROL: 0xffe07a,
  SEARCHING: 0xff7a00,
  CHASING: 0xff3a24,
  CORNERING: 0xff1a10,
  STUNNED: 0x9a9aff,
};

/** The fan of the farmer's sight, laid on the ground. Unit radius: scale it to his view range. */
export function createVisionCone(halfAngle) {
  const geometry = new THREE.CircleGeometry(1, 32, Math.PI / 2 - halfAngle, halfAngle * 2);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ color: STATE_COLORS.PATROL, transparent: true, opacity: 0.28, depthWrite: false });
  const fan = new THREE.Mesh(geometry, material);
  fan.renderOrder = 2;
  const edgeGeometry = new THREE.RingGeometry(0.97, 1, 32, 1, Math.PI / 2 - halfAngle, halfAngle * 2);
  edgeGeometry.rotateX(-Math.PI / 2);
  const edge = new THREE.Mesh(edgeGeometry, new THREE.MeshBasicMaterial({ color: STATE_COLORS.PATROL, transparent: true, opacity: 0.9, depthWrite: false }));
  edge.renderOrder = 2;
  fan.add(edge);

  return {
    mesh: fan,
    /** Place the cone at (x, z) looking along `angle` (radians, 0 = +z), `range` long, coloured by state. */
    set(x, z, angle, range, state, alertness = 0) {
      fan.position.set(x, 0.06, z);
      // The sector is built pointing along -z after its rotateX; a half turn plus `angle` aims it.
      fan.rotation.y = angle + Math.PI;
      fan.scale.set(range, 1, range);
      const color = STATE_COLORS[state] ?? STATE_COLORS.PATROL;
      material.color.setHex(color);
      edge.material.color.setHex(color);
      material.opacity = state === 'SEARCHING' ? 0.42 : 0.3 + alertness * 0.22;
      // In a chase his gaze is on Tom anyway: the cone would only paint the floor red.
      fan.visible = state === 'PATROL' || state === 'SEARCHING';
    },
  };
}

/** The pulsing red ring that marks where a lunge will land. */
export function createLungeMarker() {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 1.15, 28),
    new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 3;
  const cross = new THREE.Mesh(
    new THREE.CircleGeometry(0.35, 16),
    new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.6, depthWrite: false }),
  );
  cross.position.z = 0.001;
  ring.add(cross);
  ring.visible = false;
  return {
    mesh: ring,
    show(x, z, time) {
      ring.visible = true;
      ring.position.set(x, 0.08, z);
      const pulse = 1 + Math.sin(time * 20) * 0.12;
      ring.scale.set(pulse, pulse, pulse);
    },
    hide() {
      ring.visible = false;
    },
  };
}
