// The screenshot scenes behind ?shot=start|play|end|escape. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot (jump
// an obstacle ahead — flapping for a second jump when the first falls short — slide under a
// knife, sprint when the farmer closes in), so the frame is what a short game really looks
// like and the same seed always gives the same frame. The end scene's pilot looks only a
// moment ahead, so it is caught out once things speed up, as a hurried player is; the
// escape scene starts 60m short of the forest and runs home.
import { ESCAPE_DISTANCE, FIELD, PLAYER, STEP } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER, KIND_KNIFE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
const ESCAPE_LIMIT_SECONDS = 120;
const HORIZON_PLAY = 0.6;
const HORIZON_END = 0.22;
/** Jump this late: the pass over an obstacle must fit inside the jump's high arc. */
const JUMP_TIME = 0.32;

/** The nearest obstacle ahead of the turkey, if any. */
function nextObstacle(state) {
  let best = null;
  for (const o of state.obstacles) {
    if (!o.active || o.x + o.width < state.player.x) continue;
    if (best === null || o.x < best.x) best = o;
  }
  return best;
}

/** Jump / slide / sprint decisions from the world state alone. */
function autopilot(state, horizon) {
  const p = state.player;
  const o = nextObstacle(state);
  const gap = o ? o.x - (p.x + p.width) : Infinity;
  const timeTo = o ? gap / Math.max(1, state.speed) : Infinity;
  const decision = { jump: false, slide: false, direction: 0 };
  if (state.farmerGap < 150) decision.direction = 1;
  if (!o || timeTo > horizon) return decision;
  if (o.kind === KIND_KNIFE) {
    if (p.onGround && timeTo <= 0.6) decision.slide = true;
  } else if (timeTo <= JUMP_TIME) {
    if (p.onGround) decision.jump = true;
    // Mid-air and still short: flap for the second jump.
    else if (p.jumps < 2 && timeTo <= 0.24) decision.jump = true;
  }
  return decision;
}

/**
 * Set `world` to the named scene (start, play, end or escape; any other name is start) and
 * return the screen to draw over it and the best distance to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'escape') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'escape') {
    world.state.scrollX = (ESCAPE_DISTANCE - 60) * 40;
    world.state.distance = ESCAPE_DISTANCE - 60;
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'escape' ? ESCAPE_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  let outcome = null;
  for (let i = 0; i < limit / STEP; i += 1) {
    const d = autopilot(world.state, horizon);
    const events = world.step(STEP, d.direction, d.slide, d.jump, false);
    if (events & EVENT_ESCAPED) {
      outcome = 'escaped';
      break;
    }
    if (events & EVENT_OVER) {
      outcome = 'caught';
      break;
    }
  }
  const over = world.state.outcome !== null;
  return {
    screen: over ? SCREEN_OVER : SCREEN_PLAY,
    best: Math.max(0, world.state.distance),
    outcome,
  };
}
