// Flat-world collision on the x/z plane: every solid thing is an axis-aligned box with a height.
// Circles slide along boxes, a jumping turkey clears a box lower than its feet, and sight lines
// are blocked by anything taller than a crouching turkey. Boxes are bucketed by z so a query
// only looks at the few metres around it.

const BUCKET = 8;

/** A collider store with z buckets. Each box: {minX, maxX, minZ, maxZ, h, kind}. */
export function createColliderGrid() {
  const buckets = new Map();
  const all = [];

  function add(box) {
    all.push(box);
    const first = Math.floor(box.minZ / BUCKET);
    const last = Math.floor(box.maxZ / BUCKET);
    for (let b = first; b <= last; b += 1) {
      if (!buckets.has(b)) buckets.set(b, []);
      buckets.get(b).push(box);
    }
    return box;
  }

  /** Every box overlapping z in [minZ, maxZ], each once. */
  function near(minZ, maxZ) {
    const found = new Set();
    for (let b = Math.floor(minZ / BUCKET); b <= Math.floor(maxZ / BUCKET); b += 1) {
      const list = buckets.get(b);
      if (list) for (const box of list) found.add(box);
    }
    return found;
  }

  return { add, near, all };
}

/** A box from a centre, a size and a height. */
export function boxAt(x, z, width, depth, h, kind = 'solid') {
  return { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2, h, kind };
}

/**
 * Push a circle at (body.x, body.z) out of every box it overlaps that is taller than `feetY`
 * (plus a small step). Boxes no taller than `ignoreBelow` are skipped (the farmer steps over
 * fences and bales). Returns true when anything pushed.
 */
export function resolveCircle(body, radius, grid, feetY = 0, ignoreBelow = 0) {
  let pushed = false;
  for (const box of grid.near(body.z - radius - 1, body.z + radius + 1)) {
    if (box.h <= ignoreBelow || box.h <= feetY + 0.05) continue;
    const cx = Math.max(box.minX, Math.min(body.x, box.maxX));
    const cz = Math.max(box.minZ, Math.min(body.z, box.maxZ));
    const dx = body.x - cx;
    const dz = body.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= radius * radius) continue;
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2);
      body.x = cx + (dx / d) * radius;
      body.z = cz + (dz / d) * radius;
    } else {
      // The centre is inside the box: leave by the nearest face.
      const exits = [
        [body.x - box.minX, -1, 0], [box.maxX - body.x, 1, 0],
        [body.z - box.minZ, 0, -1], [box.maxZ - body.z, 0, 1],
      ].sort((a, b) => a[0] - b[0]);
      const [, ex, ez] = exits[0];
      if (ex !== 0) body.x = ex < 0 ? box.minX - radius : box.maxX + radius;
      else body.z = ez < 0 ? box.minZ - radius : box.maxZ + radius;
    }
    pushed = true;
  }
  return pushed;
}

/** The highest box top under a circle whose feet are at or above it: what Tom stands on. */
export function groundUnder(x, z, radius, grid, feetY) {
  let ground = 0;
  for (const box of grid.near(z - radius, z + radius)) {
    if (box.h > feetY + 0.2) continue;
    if (x + radius * 0.6 < box.minX || x - radius * 0.6 > box.maxX) continue;
    if (z + radius * 0.6 < box.minZ || z - radius * 0.6 > box.maxZ) continue;
    if (box.h > ground) ground = box.h;
  }
  return ground;
}

/** Whether the segment a→b crosses a box taller than `eyeHeight` (slab test on x/z). */
export function sightBlocked(ax, az, bx, bz, grid, eyeHeight = 1.15) {
  const dx = bx - ax;
  const dz = bz - az;
  for (const box of grid.near(Math.min(az, bz), Math.max(az, bz))) {
    if (box.h < eyeHeight) continue;
    let t0 = 0;
    let t1 = 1;
    let hit = true;
    for (const [p, d, lo, hi] of [[ax, dx, box.minX, box.maxX], [az, dz, box.minZ, box.maxZ]]) {
      if (Math.abs(d) < 1e-9) {
        if (p < lo || p > hi) { hit = false; break; }
      } else {
        let ta = (lo - p) / d;
        let tb = (hi - p) / d;
        if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta);
        t1 = Math.min(t1, tb);
        if (t0 > t1) { hit = false; break; }
      }
    }
    if (hit) return true;
  }
  return false;
}

/** Distance on the ground plane. */
export function flatDistance(ax, az, bx, bz) {
  return Math.hypot(bx - ax, bz - az);
}
