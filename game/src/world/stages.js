// The four legs of Tom's escape, in order along the track, and how each one turns the screw:
// a wider farmer cone, a faster farmer, new dangers. The colours set each stage's sky and haze.

export const STAGES = [
  {
    id: 'farmyard',
    name: 'The Farmyard',
    startZ: 0,
    endZ: 170,
    farmerChase: 6.9,
    viewRange: 15,
    sky: 0xf4c98e,
    fog: 0xf0c08a,
    sun: 0xffe2b0,
    hint: 'Sneak past Farmer Grubb. Duck into hay bales with E.',
    dangers: 'mud, rolling pumpkins, nosy chickens',
  },
  {
    id: 'barn',
    name: 'The Big Red Barn',
    startZ: 170,
    endZ: 330,
    farmerChase: 7.3,
    viewRange: 17,
    sky: 0xd89a62,
    fog: 0xb9754a,
    sun: 0xffd29a,
    hint: 'Jump the runaway barrels. Hide in the hay.',
    dangers: 'rolling barrels, crates, chickens',
  },
  {
    id: 'kitchen',
    name: 'Pantry & Kitchen',
    startZ: 330,
    endZ: 490,
    farmerChase: 7.7,
    viewRange: 19,
    sky: 0xf2dcb4,
    fog: 0xe9cfa2,
    sun: 0xfff0d0,
    hint: 'Ovens blast across the floor. Flap over the carving knives!',
    dangers: 'oven blasts, sliding carving knives, thrown knives',
  },
  {
    id: 'woods',
    name: 'Dash for the Woods',
    startZ: 490,
    endZ: 600,
    farmerChase: 8.2,
    viewRange: 22,
    sky: 0xe9875a,
    fog: 0xc96a45,
    sun: 0xffb27a,
    hint: 'Freedom is just past the old oak. RUN!',
    dangers: 'logs, brambles, thrown knives',
  },
];

/** The line Tom must cross to be free. */
export const FREEDOM_Z = 588;
export const START_Z = 4;

/** Index of the stage that holds z (clamped to the first and last). */
export function stageIndexAt(z) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) if (z >= STAGES[i].startZ) return i;
  return 0;
}

/** Progress along the whole escape, 0 at the start to 1 at the freedom line. */
export function escapeProgress(z) {
  return Math.max(0, Math.min(1, (z - START_Z) / (FREEDOM_Z - START_Z)));
}
