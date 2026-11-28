// Gobble Run 2 — tuning numbers and colours in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  x: 230,
  width: 78,
  height: 62,
  slideHeight: 36,
  jumpVelocity: 1000,
  // A second jump mid-air (wing flap): a little weaker, keeps the run flowing.
  flapVelocity: 850,
  gravity: 2400,
  // Forgiving jumps: still jumpable shortly after leaving a ledge, and a press
  // just before landing is remembered.
  coyote: 0.12,
  jumpBuffer: 0.12,
  invulnerable: 1.6,
};

/** Base scroll speed (px/s); it grows with distance and with holding Right. */
export const SPEED = { base: 340, perMetre: 0.07, max: 540, boost: 80, slow: 110 };
/** px of scrolling per metre of escape distance. */
export const PX_PER_METRE = 40;
/** Reach this distance and the turkey is free. */
export const ESCAPE_DISTANCE = 1500;
/** A milestone banner + bonus every this many metres. */
export const MILESTONE_EVERY = 250;

export const LIVES = 4;

/** How far (px) the farmer starts behind the turkey, and the catch distance. */
export const FARMER = { startGap: 240, catchGap: 52, maxGap: 240, closeRate: 26 };

export const OBSTACLE = {
  spawnMin: 1.05,
  spawnMax: 1.8,
  minGapPx: 320,
  hay: { w: 86, h: 66 },
  fence: { w: 60, h: 88 },
  oven: { w: 96, h: 104 },
  scarecrow: { w: 64, h: 110 },
  /** Flying knife: band the turkey must slide under (head height while standing). */
  knife: { w: 96, h: 34 },
};

export const PICKUP = {
  corn: { size: 26, points: 10 },
  feather: { size: 24, points: 25 },
  pie: { size: 30, points: 40 },
  sauce: { size: 30, points: 40 },
  interval: 1.1,
};

/** Combo: consecutive dodges without a hit raise the score multiplier. */
export const COMBO = { step: 4, maxMult: 5, window: 4.0 };

/** How many obstacles / pickups / particles / popups can exist at once; pools allocated once, at boot. */
export const POOL_SIZE = 48;
export const PARTICLE_POOL = 200;
export const POPUP_POOL = 24;

export const PALETTE = {
  skyTop: '#1d1440',
  skyMid: '#7a2d5e',
  skyLow: '#e86a3c',
  skyHorizon: '#f7b95c',
  sun: '#ffe9a3',
  sunCore: '#fff6d8',
  sunGlow: 'rgba(255, 217, 122, 0.5)',
  cloud: 'rgba(255, 235, 220, 0.85)',
  cloudShadow: 'rgba(255, 200, 180, 0.5)',
  hillFar: '#5b3a6e',
  hillMid: '#453058',
  hillNear: '#33244a',
  tree: '#2e4d2a',
  treeDark: '#223d20',
  treeAutumn: '#c96a2e',
  barn: '#8a3324',
  barnRoof: '#5e2015',
  ground: '#7a5230',
  dirt: '#8f6238',
  dirtDark: '#6b4423',
  grass: '#5d7a35',
  grassDark: '#47602a',
  grassDry: '#b98a3c',
  pumpkin: '#e8712a',
  pumpkinDark: '#b4501a',
  turkeyBody: '#8a5a2b',
  turkeyDark: '#6b4420',
  turkeyBelly: '#c98d4e',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#7a3b1e', '#c96a2e'],
  turkeyHead: '#f2ead9',
  turkeyWing: '#6b4420',
  wattle: '#e5534b',
  beak: '#f2a33c',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9b96a',
  farmerBeard: '#e8e4da',
  ovenBrick: '#7a3b2e',
  ovenGlow: '#ff7a2a',
  ovenFire: '#ffc23c',
  hay: '#e8c25a',
  hayDark: '#c9a13c',
  hayBand: '#a87c2a',
  fence: '#8a6a42',
  fenceDark: '#6b4f2e',
  scarecrowShirt: '#7a5a3a',
  scarecrowHat: '#d9b96a',
  knifeBlade: '#e8edf5',
  knifeHandle: '#3a2a1a',
  corn: '#f2c94c',
  cornHusk: '#5d8a35',
  featherGold: '#ffd94a',
  pie: '#e8a33c',
  pieCrust: '#b97a2e',
  sauce: '#e5382a',
  sauceBottle: '#c92a1e',
  panel: 'rgba(20, 14, 32, 0.86)',
  panelEdge: '#f2a65a',
  text: '#fff6e8',
  muted: '#d8c9b0',
  heart: '#e5534b',
  heartEmpty: '#5a4a52',
  gold: '#ffd94a',
  combo: '#ff9a3c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best distance is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run-2.best-distance';
