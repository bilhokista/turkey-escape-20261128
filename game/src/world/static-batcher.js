// Bakes the farm's thousands of small static meshes (and their ink outlines) into a few hundred
// merged ones: one per material, per 40 m stretch of track, per shadow setting. Draw calls drop
// by an order of magnitude, the chunks still get frustum-culled, and slow GPUs keep up.
import * as THREE from '../../vendor/three.module.min.js';

const CHUNK = 40;
const position = new THREE.Vector3();
const normal = new THREE.Vector3();
const normalMatrix = new THREE.Matrix3();
const centre = new THREE.Vector3();

function mergeEntries(entries) {
  let vertices = 0;
  let indices = 0;
  for (const { geometry } of entries) {
    vertices += geometry.attributes.position.count;
    indices += geometry.index ? geometry.index.count : geometry.attributes.position.count;
  }
  const positions = new Float32Array(vertices * 3);
  const normals = new Float32Array(vertices * 3);
  const uvs = new Float32Array(vertices * 2);
  const index = new Uint32Array(indices);
  let v = 0;
  let i = 0;
  for (const { geometry, matrix } of entries) {
    const pos = geometry.attributes.position;
    const nor = geometry.attributes.normal;
    const uv = geometry.attributes.uv;
    normalMatrix.getNormalMatrix(matrix);
    for (let k = 0; k < pos.count; k += 1) {
      const o = (v + k) * 3;
      position.fromBufferAttribute(pos, k).applyMatrix4(matrix);
      positions[o] = position.x;
      positions[o + 1] = position.y;
      positions[o + 2] = position.z;
      if (nor) {
        normal.fromBufferAttribute(nor, k).applyMatrix3(normalMatrix).normalize();
        normals[o] = normal.x;
        normals[o + 1] = normal.y;
        normals[o + 2] = normal.z;
      }
      if (uv) {
        uvs[(v + k) * 2] = uv.getX(k);
        uvs[(v + k) * 2 + 1] = uv.getY(k);
      }
    }
    if (geometry.index) {
      for (let k = 0; k < geometry.index.count; k += 1) index[i + k] = geometry.index.getX(k) + v;
      i += geometry.index.count;
    } else {
      for (let k = 0; k < pos.count; k += 1) index[i + k] = k + v;
      i += pos.count;
    }
    v += pos.count;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(index, 1));
  merged.computeBoundingSphere();
  merged.computeBoundingBox();
  return merged;
}

/**
 * Merge every static mesh under `root` (skipping anything under an object flagged
 * userData.dynamic, and multi-material meshes) and put the merged meshes in its place.
 * Returns { before, after } mesh counts.
 */
export function batchStatic(root) {
  root.updateMatrixWorld(true);
  // Bake into root's own space, so the merged meshes can live under root wherever it stands.
  const toRoot = root.matrixWorld.clone().invert();
  const groups = new Map();
  const doomed = [];
  let before = 0;

  function visit(object, dynamic) {
    const isDynamic = dynamic || object.userData.dynamic === true;
    if (object.isMesh) before += 1;
    if (object.isMesh && !isDynamic && !Array.isArray(object.material) && object.visible) {
      object.getWorldPosition(centre);
      const chunk = Math.floor(centre.z / CHUNK);
      const key = `${object.material.uuid}|${object.castShadow}|${object.receiveShadow}|${object.renderOrder}|${chunk}`;
      if (!groups.has(key)) groups.set(key, { material: object.material, cast: object.castShadow, receive: object.receiveShadow, renderOrder: object.renderOrder, entries: [] });
      groups.get(key).entries.push({ geometry: object.geometry, matrix: toRoot.clone().multiply(object.matrixWorld) });
      doomed.push(object);
    }
    for (const child of object.children) visit(child, isDynamic);
  }
  visit(root, false);

  // Detach the originals; a mesh's own children (its outline shell) were collected with it.
  const doomedSet = new Set(doomed);
  for (const mesh of doomed) {
    if (mesh.parent && !doomedSet.has(mesh.parent)) mesh.parent.remove(mesh);
  }
  const holder = new THREE.Group();
  holder.name = 'static-batches';
  for (const group of groups.values()) {
    const mesh = new THREE.Mesh(mergeEntries(group.entries), group.material);
    mesh.castShadow = group.cast;
    mesh.receiveShadow = group.receive;
    mesh.renderOrder = group.renderOrder;
    mesh.matrixAutoUpdate = false;
    holder.add(mesh);
  }
  root.add(holder);
  return { before, after: groups.size };
}
