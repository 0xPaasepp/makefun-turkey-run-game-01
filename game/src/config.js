// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  x: 230,
  width: 78,
  height: 62,
  slideHeight: 38,
  jumpVelocity: 980,
  gravity: 1850,
  invulnerable: 1.6,
};

/** Base scroll speed (px/s); it grows with distance and with holding Right. */
export const SPEED = { base: 330, perMetre: 0.09, max: 580, boost: 70, slow: 110 };
/** px of scrolling per metre of escape distance. */
export const PX_PER_METRE = 40;
/** Reach this distance and the turkey is free. */
export const ESCAPE_DISTANCE = 1500;

export const LIVES = 3;

/** How far (px) the farmer starts behind the turkey, and the catch distance. */
export const FARMER = { startGap: 220, catchGap: 52, maxGap: 220, closeRate: 26 };

export const OBSTACLE = {
  spawnMin: 0.85,
  spawnMax: 1.55,
  minGapPx: 300,
  hay: { w: 86, h: 66 },
  fence: { w: 60, h: 88 },
  oven: { w: 96, h: 104 },
  /** Flying knife: band the turkey must slide under (head height while standing). */
  knife: { w: 96, h: 34 }, // flies at head height: slide under it, or jump clean over it
};

export const PICKUP = {
  corn: { size: 26, points: 10 },
  feather: { size: 24, points: 25 },
  interval: 1.1,
};

/** How many obstacles / pickups / particles can exist at once; pools allocated once, at boot. */
export const POOL_SIZE = 48;
export const PARTICLE_POOL = 120;

export const PALETTE = {
  skyTop: '#2b1e4e',
  skyMid: '#c65b39',
  skyLow: '#f2a65a',
  sun: '#ffd97a',
  sunGlow: 'rgba(255, 217, 122, 0.45)',
  hillFar: '#6b4a7a',
  hillNear: '#4a3560',
  tree: '#2e4d2a',
  treeDark: '#223d20',
  barn: '#8a3324',
  barnRoof: '#5e2015',
  ground: '#7a5230',
  dirt: '#8f6238',
  grass: '#5d7a35',
  grassDark: '#47602a',
  turkeyBody: '#8a5a2b',
  turkeyDark: '#6b4420',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#7a3b1e'],
  turkeyHead: '#e8e4da',
  wattle: '#e5534b',
  beak: '#f2a33c',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9b96a',
  ovenBrick: '#7a3b2e',
  ovenGlow: '#ff7a2a',
  hay: '#e8c25a',
  hayDark: '#c9a13c',
  fence: '#8a6a42',
  knifeBlade: '#d7dce4',
  knifeHandle: '#3a2a1a',
  corn: '#f2c94c',
  cornHusk: '#5d8a35',
  featherGold: '#ffd94a',
  panel: 'rgba(20, 14, 32, 0.82)',
  panelEdge: '#f2a65a',
  text: '#fff6e8',
  muted: '#d8c9b0',
  heart: '#e5534b',
  heartEmpty: '#5a4a52',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best distance is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best-distance';
