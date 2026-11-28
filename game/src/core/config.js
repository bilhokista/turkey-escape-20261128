// Every tuning number of the escape in one place: how fast Tom runs, flaps and tires, how far
// Farmer Grubb sees and how hard he lunges, what each trick is worth. Units are metres and seconds.

/** Fixed simulation step: the world always advances in 1/60 s slices, whatever the frame rate. */
export const STEP = 1 / 60;

/** The playable strip runs along +z; x is sideways, from -HALF_WIDTH to +HALF_WIDTH. */
export const HALF_WIDTH = 11;

export const LIVES = 3;
export const BEST_KEY = 'not-on-the-menu.best';
export const MUTE_KEY = 'not-on-the-menu.muted';

export const TURKEY = {
  radius: 0.45,
  walkSpeed: 7.2,
  dashSpeed: 11.8,
  hiddenSpeed: 0,
  accel: 26,
  jumpSpeed: 8.2,
  gravity: 21,
  /** Gravity while Space is held on the way down: the flutter that carries Tom over a knife. */
  flutterGravity: 6.5,
  staminaMax: 100,
  dashDrain: 30,
  flutterDrain: 22,
  staminaRegen: 17,
  /** After running dry, dashing comes back only once stamina is this high again. */
  staminaRecover: 30,
  invulnSeconds: 1.7,
  knockback: 7,
  hideReach: 2.1,
};

export const FARMER = {
  radius: 0.6,
  patrolSpeed: 3.3,
  searchSpeed: 4.8,
  /** Seen at this distance or closer, Tom is spotted at once whatever the cone says. */
  feelRange: 2.6,
  viewHalfAngle: 0.74,
  suspicionRate: 1.6,
  suspicionDecay: 0.6,
  grabRange: 1.15,
  lungeRange: 5.4,
  lungeWindup: 0.5,
  lungeSpeed: 18,
  lungeSeconds: 0.36,
  lungeCooldown: 1.6,
  stunSeconds: 1.5,
  peckedSeconds: 2.2,
  loseSightSeconds: 1.4,
  giveUpDistance: 30,
  searchSeconds: 7,
  throwMin: 7,
  throwMax: 18,
  throwWindup: 0.55,
  throwCooldown: 4.6,
  /** Tom is above the grab when his feet are this high: a jump over the lunge is a leapfrog. */
  leapfrogHeight: 0.85,
};

export const SCORE = {
  perMetre: 10,
  corn: 50,
  comboWindow: 2.6,
  comboMax: 5,
  closeShave: 250,
  razorClose: 500,
  hop: 120,
  leapfrog: 600,
  dodgeLunge: 400,
  shookOff: 300,
  sneakPast: 350,
  farmerHazard: 500,
  stageClear: 1000,
  escaped: 5000,
  perLifeLeft: 1500,
};

/** Score thresholds for the title Tom earns at the end of a run, lowest first. */
export const RANKS = [
  { min: 0, name: 'Giblet Gravy' },
  { min: 6000, name: 'Drumstick Dodger' },
  { min: 12000, name: 'Barnyard Bolter' },
  { min: 20000, name: 'Kitchen Phantom' },
  { min: 30000, name: 'Legend of the Woods' },
];
