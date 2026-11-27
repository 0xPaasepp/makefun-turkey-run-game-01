// The game's rules and state, with no drawing and no browser in it: the turkey, the farmer
// closing in behind, hay bales, fences, ovens and flying carving knives, corn and golden
// feathers, distance, score and lives. step() advances one fixed step and returns what happened
// as bit flags, so the caller can react without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns.
import {
  ESCAPE_DISTANCE, FARMER, FIELD, LIVES, OBSTACLE, PARTICLE_POOL, PICKUP, PLAYER,
  POOL_SIZE, PX_PER_METRE, SPEED,
} from './config.js';

export const KIND_HAY = 0;
export const KIND_FENCE = 1;
export const KIND_OVEN = 2;
export const KIND_KNIFE = 3;
export const KIND_CORN = 4;
export const KIND_FEATHER = 5;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_DODGE = 32;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function obstacleSize(kind) {
  if (kind === KIND_HAY) return { w: OBSTACLE.hay.w, h: OBSTACLE.hay.h };
  if (kind === KIND_FENCE) return { w: OBSTACLE.fence.w, h: OBSTACLE.fence.h };
  if (kind === KIND_OVEN) return { w: OBSTACLE.oven.w, h: OBSTACLE.oven.h };
  return { w: OBSTACLE.knife.w, h: OBSTACLE.knife.h };
}

export function createWorld(random) {
  const player = {
    x: PLAYER.x, y: FIELD.groundY - PLAYER.height, width: PLAYER.width, height: PLAYER.height,
    vy: 0, onGround: true, sliding: false, invulnerable: 0, runPhase: 0,
  };
  const obstacles = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    obstacles.push({ active: false, kind: KIND_HAY, x: 0, y: 0, width: 0, height: 0, passed: false, bob: 0 });
  }
  const pickups = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 0, height: 0, bob: 0 });
  }
  const particles = [];
  for (let i = 0; i < PARTICLE_POOL; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, color: '#fff', gravity: 0 });
  }
  const state = {
    player, obstacles, pickups, particles,
    score: 0, corn: 0, lives: LIVES, distance: 0, speed: SPEED.base,
    farmerGap: FARMER.startGap, elapsed: 0, scrollX: 0, shake: 0,
    outcome: null, obstacleTimer: 1.2, pickupTimer: 2.2, dustTimer: 0,
  };

  function reset() {
    player.x = PLAYER.x;
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0;
    player.onGround = true;
    player.sliding = false;
    player.invulnerable = 0;
    player.runPhase = 0;
    for (const o of obstacles) o.active = false;
    for (const p of pickups) p.active = false;
    for (const p of particles) p.active = false;
    state.score = 0;
    state.corn = 0;
    state.lives = LIVES;
    state.distance = 0;
    state.speed = SPEED.base;
    state.farmerGap = FARMER.startGap;
    state.elapsed = 0;
    state.scrollX = 0;
    state.shake = 0;
    state.outcome = null;
    state.obstacleTimer = 1.2;
    state.pickupTimer = 2.2;
    state.dustTimer = 0;
  }

  function freeObstacle() {
    for (const o of obstacles) if (!o.active) return o;
    return null;
  }
  function freePickup() {
    for (const p of pickups) if (!p.active) return p;
    return null;
  }
  function freeParticle() {
    for (const p of particles) if (!p.active) return p;
    return null;
  }
  function burst(x, y, count, color, speed, gravity, size) {
    for (let i = 0; i < count; i += 1) {
      const p = freeParticle();
      if (!p) return;
      p.active = true;
      p.x = x;
      p.y = y;
      const a = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v - speed * 0.4;
      p.maxLife = 0.5 + random() * 0.5;
      p.life = p.maxLife;
      p.size = size * (0.6 + random() * 0.8);
      p.color = color;
      p.gravity = gravity;
    }
  }

  function spawnObstacle() {
    const o = freeObstacle();
    if (!o) return;
    const roll = random();
    let kind = KIND_HAY;
    if (state.distance > 120 && roll < 0.2) kind = KIND_OVEN;
    else if (state.distance > 80 && roll < 0.45) kind = KIND_KNIFE;
    else if (roll < 0.7) kind = KIND_FENCE;
    const size = obstacleSize(kind);
    o.active = true;
    o.kind = kind;
    o.width = size.w;
    o.height = size.h;
    o.x = FIELD.width + 60;
    o.y = kind === KIND_KNIFE ? FIELD.groundY - 80 : FIELD.groundY - size.h;
    o.passed = false;
    o.bob = random() * Math.PI * 2;
    // A corn arc over a low obstacle rewards the jump that clears it.
    if ((kind === KIND_HAY || kind === KIND_FENCE) && random() < 0.55) {
      for (let i = -1; i <= 1; i += 1) {
        const c = freePickup();
        if (!c) break;
        c.active = true;
        c.kind = KIND_CORN;
        c.width = PICKUP.corn.size;
        c.height = PICKUP.corn.size;
        c.x = o.x + o.width / 2 + i * 52 - PICKUP.corn.size / 2;
        c.y = FIELD.groundY - 150 - (i === 0 ? 34 : 0);
        c.bob = random() * Math.PI * 2;
      }
    }
  }

  function spawnPickupLine() {
    if (random() < 0.18) {
      const f = freePickup();
      if (!f) return;
      f.active = true;
      f.kind = KIND_FEATHER;
      f.width = PICKUP.feather.size;
      f.height = PICKUP.feather.size;
      f.x = FIELD.width + 60;
      f.y = FIELD.groundY - 190;
      f.bob = random() * Math.PI * 2;
      return;
    }
    const high = random() < 0.5;
    for (let i = 0; i < 3; i += 1) {
      const c = freePickup();
      if (!c) break;
      c.active = true;
      c.kind = KIND_CORN;
      c.width = PICKUP.corn.size;
      c.height = PICKUP.corn.size;
      c.x = FIELD.width + 60 + i * 56;
      c.y = high ? FIELD.groundY - 165 : FIELD.groundY - 46;
      c.bob = random() * Math.PI * 2;
    }
  }

  function hitPlayer() {
    state.lives -= 1;
    player.invulnerable = PLAYER.invulnerable;
    state.farmerGap = Math.max(FARMER.catchGap + 34, state.farmerGap - 74);
    state.shake = 0.45;
    burst(player.x + player.width / 2, player.y + 20, 22, '#e8e4da', 260, 500, 5);
    burst(player.x + player.width / 2, player.y + 20, 10, '#a0522d', 200, 500, 6);
    if (state.lives <= 0) {
      // Exhausted: the farmer catches up and grabs the turkey.
      state.farmerGap = FARMER.catchGap + 8;
      state.outcome = 'caught';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (slow down, steady, boost). With `harmless`
   * set (the title screen's backdrop) the farm scrolls but nothing touches the player and
   * nothing scores.
   */
  function step(dt, direction, sliding, jumpPressed, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);

    const targetSpeed = Math.min(
      SPEED.max,
      SPEED.base + state.distance * SPEED.perMetre,
    ) + (direction > 0 ? SPEED.boost : direction < 0 ? -SPEED.slow : 0);
    state.speed = Math.max(180, targetSpeed);
    state.scrollX += state.speed * dt;
    if (!harmless) state.distance = state.scrollX / PX_PER_METRE;

    // The farmer: run fast and he falls behind; dawdle or stumble and he closes in.
    state.farmerGap += (state.speed - 330) * dt * 0.5;
    state.farmerGap = Math.min(FARMER.maxGap, Math.max(30, state.farmerGap));

    // Player vertical motion.
    player.sliding = sliding && player.onGround;
    player.height = player.sliding ? PLAYER.slideHeight : PLAYER.height;
    if (jumpPressed && player.onGround && !player.sliding) {
      player.vy = -PLAYER.jumpVelocity;
      player.onGround = false;
    }
    if (!player.onGround) {
      player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - player.height) {
        player.y = FIELD.groundY - player.height;
        player.vy = 0;
        player.onGround = true;
        burst(player.x + 14, FIELD.groundY, 6, '#c9a06a', 90, 260, 4);
      }
    } else {
      player.y = FIELD.groundY - player.height;
    }
    player.runPhase += state.speed * dt;
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // Dust kicked up while running on the ground.
    state.dustTimer -= dt;
    if (state.dustTimer <= 0 && player.onGround && !harmless) {
      state.dustTimer = 0.09;
      const p = freeParticle();
      if (p) {
        p.active = true;
        p.x = player.x + 8;
        p.y = FIELD.groundY - 4;
        p.vx = -60 - random() * 60;
        p.vy = -30 - random() * 50;
        p.maxLife = 0.45;
        p.life = p.maxLife;
        p.size = 3 + random() * 3;
        p.color = '#c9a06a';
        p.gravity = -40;
      }
    }

    // Spawning.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      const scale = Math.max(0.55, 1 - state.distance / 3200);
      state.obstacleTimer = (OBSTACLE.spawnMin + random() * (OBSTACLE.spawnMax - OBSTACLE.spawnMin)) * scale;
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickupLine();
      state.pickupTimer = PICKUP.interval + random() * 1.4;
    }

    // Obstacles move, bob, collide, and pay a dodge bonus when cleared.
    for (const o of obstacles) {
      if (!o.active) continue;
      o.x -= state.speed * dt;
      if (o.kind === KIND_KNIFE) o.bob += dt * 6;
      if (o.x + o.width < -40) {
        o.active = false;
        continue;
      }
      if (harmless || state.outcome) continue;
      const box = { x: o.x, y: o.kind === KIND_KNIFE ? o.y + Math.sin(o.bob) * 6 : o.y, width: o.width, height: o.height };
      if (!o.passed && o.x + o.width < player.x) {
        o.passed = true;
        state.score += 2;
        events |= EVENT_DODGE;
      }
      if (player.invulnerable <= 0 && overlaps(player, box)) {
        o.passed = true;
        events |= hitPlayer();
        if (state.outcome) break;
      }
    }

    // Pickups drift by and are collected.
    for (const p of pickups) {
      if (!p.active) continue;
      p.x -= state.speed * dt;
      p.bob += dt * 4;
      if (p.x + p.width < -40) {
        p.active = false;
        continue;
      }
      if (harmless || state.outcome) continue;
      if (overlaps(player, p)) {
        p.active = false;
        if (p.kind === KIND_CORN) {
          state.corn += 1;
          state.score += PICKUP.corn.points;
          events |= EVENT_CORN;
          burst(p.x, p.y, 8, '#f2c94c', 140, 120, 4);
        } else {
          state.score += PICKUP.feather.points;
          events |= EVENT_FEATHER;
          burst(p.x, p.y, 12, '#ffd94a', 180, 80, 4);
        }
      }
    }

    // Particles age.
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    if (!harmless && !state.outcome) {
      state.score = Math.max(state.score, Math.floor(state.distance) + state.corn * PICKUP.corn.points);
      if (state.distance >= ESCAPE_DISTANCE) {
        state.outcome = 'escaped';
        events |= EVENT_ESCAPED;
      } else if (state.farmerGap <= FARMER.catchGap) {
        state.outcome = 'caught';
        events |= EVENT_OVER;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
