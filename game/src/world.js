// The game's rules and state, with no drawing and no browser in it: the turkey, the
// farmer closing in behind, hay bales, fences, ovens, scarecrows and flying carving
// knives, corn, golden feathers, pumpkin pie (shield) and hot sauce (speed + brief
// invincibility), combos, milestones, distance, score and lives. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react without
// the world knowing about screens or sound. Nothing here allocates after createWorld
// returns.
import {
  COMBO, ESCAPE_DISTANCE, FARMER, FIELD, LIVES, MILESTONE_EVERY, OBSTACLE,
  PARTICLE_POOL, PICKUP, PLAYER, POOL_SIZE, POPUP_POOL, PX_PER_METRE, SPEED,
} from './config.js';

export const KIND_HAY = 0;
export const KIND_FENCE = 1;
export const KIND_OVEN = 2;
export const KIND_KNIFE = 3;
export const KIND_SCARECROW = 4;
export const KIND_CORN = 5;
export const KIND_FEATHER = 6;
export const KIND_PIE = 7;
export const KIND_SAUCE = 8;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_DODGE = 32;
export const EVENT_MILESTONE = 64;
export const EVENT_POWERUP = 128;
export const EVENT_SHIELD = 256;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function obstacleSize(kind) {
  if (kind === KIND_HAY) return { w: OBSTACLE.hay.w, h: OBSTACLE.hay.h };
  if (kind === KIND_FENCE) return { w: OBSTACLE.fence.w, h: OBSTACLE.fence.h };
  if (kind === KIND_OVEN) return { w: OBSTACLE.oven.w, h: OBSTACLE.oven.h };
  if (kind === KIND_SCARECROW) return { w: OBSTACLE.scarecrow.w, h: OBSTACLE.scarecrow.h };
  return { w: OBSTACLE.knife.w, h: OBSTACLE.knife.h };
}

export function createWorld(random) {
  const player = {
    x: PLAYER.x, y: FIELD.groundY - PLAYER.height, width: PLAYER.width, height: PLAYER.height,
    vy: 0, onGround: true, sliding: false, invulnerable: 0, runPhase: 0,
    jumps: 0, coyote: 0, jumpBuffer: 0, squash: 0, stretch: 0,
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
  const popups = [];
  for (let i = 0; i < POPUP_POOL; i += 1) {
    popups.push({ active: false, x: 0, y: 0, life: 0, maxLife: 1, text: '', color: '#fff', size: 20 });
  }
  const state = {
    player, obstacles, pickups, particles, popups,
    score: 0, corn: 0, lives: LIVES, distance: 0, speed: SPEED.base,
    farmerGap: FARMER.startGap, elapsed: 0, scrollX: 0, shake: 0, hitStop: 0,
    outcome: null, obstacleTimer: 1.6, pickupTimer: 2.0, dustTimer: 0,
    combo: 0, comboTimer: 0, mult: 1, milestone: 0,
    shield: false, sauce: 0, magnet: 0, slowmo: 0,
    // Backdrop life: clouds, birds, leaves drifting past.
    clouds: [], birds: [], leaves: [],
  };
  for (let i = 0; i < 6; i += 1) {
    state.clouds.push({ x: random() * FIELD.width, y: 40 + random() * 150, s: 0.6 + random() * 0.9, v: 8 + random() * 14 });
  }
  for (let i = 0; i < 4; i += 1) {
    state.birds.push({ x: random() * FIELD.width, y: 60 + random() * 120, v: 40 + random() * 40, ph: random() * 6 });
  }
  for (let i = 0; i < 10; i += 1) {
    state.leaves.push({ x: random() * FIELD.width, y: random() * FIELD.height, v: 20 + random() * 30, ph: random() * 6, s: 3 + random() * 4 });
  }

  function reset() {
    player.x = PLAYER.x;
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0;
    player.onGround = true;
    player.sliding = false;
    player.invulnerable = 0;
    player.runPhase = 0;
    player.jumps = 0;
    player.coyote = 0;
    player.jumpBuffer = 0;
    player.squash = 0;
    player.stretch = 0;
    for (const o of obstacles) o.active = false;
    for (const p of pickups) p.active = false;
    for (const p of particles) p.active = false;
    for (const p of popups) p.active = false;
    state.score = 0;
    state.corn = 0;
    state.lives = LIVES;
    state.distance = 0;
    state.speed = SPEED.base;
    state.farmerGap = FARMER.startGap;
    state.elapsed = 0;
    state.scrollX = 0;
    state.shake = 0;
    state.hitStop = 0;
    state.outcome = null;
    state.obstacleTimer = 1.6;
    state.pickupTimer = 2.0;
    state.dustTimer = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.mult = 1;
    state.milestone = 0;
    state.shield = false;
    state.sauce = 0;
    state.magnet = 0;
    state.slowmo = 0;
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
  function freePopup() {
    for (const p of popups) if (!p.active) return p;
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
  function popup(x, y, text, color, size) {
    const p = freePopup();
    if (!p) return;
    p.active = true;
    p.x = x;
    p.y = y;
    p.maxLife = 1.1;
    p.life = p.maxLife;
    p.text = text;
    p.color = color;
    p.size = size || 22;
  }
  function addScore(base, x, y, label) {
    const pts = base * state.mult;
    state.score += pts;
    if (label) popup(x, y, `${label} +${pts}`, '#ffd94a', state.mult > 1 ? 26 : 20);
    return pts;
  }

  function spawnObstacle() {
    const o = freeObstacle();
    if (!o) return;
    // Gentle opening: the first ~150 m are hay and fences only, so the first
    // ten seconds teach jumping instead of punishing.
    const d = state.distance;
    const roll = random();
    let kind = KIND_HAY;
    if (d > 700 && roll < 0.16) kind = KIND_SCARECROW;
    else if (d > 420 && roll < 0.34) kind = KIND_OVEN;
    else if (d > 150 && roll < 0.58) kind = KIND_KNIFE;
    else if (roll < 0.78) kind = KIND_FENCE;
    const size = obstacleSize(kind);
    o.active = true;
    o.kind = kind;
    o.width = size.w;
    o.height = size.h;
    o.x = FIELD.width + 60;
    o.y = kind === KIND_KNIFE ? FIELD.groundY - 84 : FIELD.groundY - size.h;
    o.passed = false;
    o.bob = random() * Math.PI * 2;
    // A corn arc over a low obstacle rewards the jump that clears it.
    if ((kind === KIND_HAY || kind === KIND_FENCE) && random() < 0.6) {
      for (let i = -1; i <= 1; i += 1) {
        const c = freePickup();
        if (!c) break;
        c.active = true;
        c.kind = KIND_CORN;
        c.width = PICKUP.corn.size;
        c.height = PICKUP.corn.size;
        c.x = o.x + o.width / 2 + i * 52 - PICKUP.corn.size / 2;
        c.y = FIELD.groundY - 155 - (i === 0 ? 34 : 0);
        c.bob = random() * Math.PI * 2;
      }
    }
  }

  function spawnPickupLine() {
    const roll = random();
    if (roll < 0.07 && state.distance > 300) {
      // Power-up: pie (shield) or hot sauce, alternating by distance.
      const f = freePickup();
      if (!f) return;
      const pie = Math.floor(state.distance / 300) % 2 === 0;
      f.active = true;
      f.kind = pie ? KIND_PIE : KIND_SAUCE;
      f.width = PICKUP.pie.size;
      f.height = PICKUP.pie.size;
      f.x = FIELD.width + 60;
      f.y = FIELD.groundY - 120;
      f.bob = random() * Math.PI * 2;
      return;
    }
    if (roll < 0.24) {
      const f = freePickup();
      if (!f) return;
      f.active = true;
      f.kind = KIND_FEATHER;
      f.width = PICKUP.feather.size;
      f.height = PICKUP.feather.size;
      f.x = FIELD.width + 60;
      f.y = FIELD.groundY - 195;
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
      c.y = high ? FIELD.groundY - 168 : FIELD.groundY - 46;
      c.bob = random() * Math.PI * 2;
    }
  }

  function hitPlayer() {
    // A shield (pumpkin pie) eats the hit instead of a life.
    if (state.shield) {
      state.shield = false;
      player.invulnerable = PLAYER.invulnerable;
      state.shake = 0.35;
      state.hitStop = 0.06;
      burst(player.x + player.width / 2, player.y + 20, 16, '#ffd94a', 220, 300, 5);
      popup(player.x + 10, player.y - 30, 'SHIELD SAVED YOU!', '#ffd94a', 24);
      return EVENT_SHIELD;
    }
    state.lives -= 1;
    state.combo = 0;
    state.mult = 1;
    player.invulnerable = PLAYER.invulnerable;
    // A stumble costs ground, but the farmer does not instantly end the run:
    // the gap only closes partway, so a good player recovers.
    state.farmerGap = Math.max(FARMER.catchGap + 60, state.farmerGap - 40);
    state.shake = 0.5;
    state.hitStop = 0.09;
    state.slowmo = 0.25;
    burst(player.x + player.width / 2, player.y + 20, 22, '#f2ead9', 260, 500, 5);
    burst(player.x + player.width / 2, player.y + 20, 12, '#a0522d', 200, 500, 6);
    if (state.lives <= 0) {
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
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);
    if (state.hitStop > 0) state.hitStop = Math.max(0, state.hitStop - dt);
    if (state.slowmo > 0) state.slowmo = Math.max(0, state.slowmo - dt);
    if (state.sauce > 0) state.sauce = Math.max(0, state.sauce - dt);
    if (state.magnet > 0) state.magnet = Math.max(0, state.magnet - dt);
    if (player.squash > 0) player.squash = Math.max(0, player.squash - dt * 4);
    if (player.stretch > 0) player.stretch = Math.max(0, player.stretch - dt * 4);

    // Combo decays if the player stops clearing things.
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        state.mult = 1;
      }
    }

    const targetSpeed = Math.min(
      SPEED.max,
      SPEED.base + state.distance * SPEED.perMetre,
    ) + (direction > 0 ? SPEED.boost : direction < 0 ? -SPEED.slow : 0)
      + (state.sauce > 0 ? 90 : 0);
    state.speed = Math.max(180, targetSpeed);
    state.scrollX += state.speed * dt;
    if (!harmless) state.distance = state.scrollX / PX_PER_METRE;

    // The farmer: run fast and he falls behind; dawdle or stumble and he closes in.
    // Hot sauce scares him back hard.
    state.farmerGap += (state.speed - 330) * dt * 0.5;
    if (state.sauce > 0) state.farmerGap += 30 * dt;
    state.farmerGap = Math.min(FARMER.maxGap, Math.max(30, state.farmerGap));

    // Backdrop drift.
    for (const c of state.clouds) {
      c.x -= (c.v + state.speed * 0.04) * dt;
      if (c.x < -180) { c.x = FIELD.width + 120; c.y = 40 + random() * 150; }
    }
    for (const b of state.birds) {
      b.x -= (b.v + state.speed * 0.12) * dt;
      b.ph += dt * 10;
      if (b.x < -40) { b.x = FIELD.width + 60; b.y = 60 + random() * 120; }
    }
    for (const l of state.leaves) {
      l.x -= (l.v + state.speed * 0.25) * dt;
      l.y += Math.sin(l.ph + state.elapsed * 2) * 12 * dt + 8 * dt;
      l.ph += dt * 3;
      if (l.x < -20) { l.x = FIELD.width + 20; l.y = random() * 300; }
      if (l.y > FIELD.groundY) l.y = 0;
    }

    // Player vertical motion with coyote time, jump buffering and a double jump.
    player.sliding = sliding && player.onGround;
    player.height = player.sliding ? PLAYER.slideHeight : PLAYER.height;
    if (player.onGround) {
      player.coyote = PLAYER.coyote;
      player.jumps = 0;
    } else if (player.coyote > 0) player.coyote -= dt;
    if (jumpPressed) player.jumpBuffer = PLAYER.jumpBuffer;
    else if (player.jumpBuffer > 0) player.jumpBuffer -= dt;

    if (player.jumpBuffer > 0 && !player.sliding) {
      if (player.onGround || player.coyote > 0) {
        player.vy = -PLAYER.jumpVelocity;
        player.onGround = false;
        player.coyote = 0;
        player.jumpBuffer = 0;
        player.jumps = 1;
        player.stretch = 0.18;
        burst(player.x + 20, FIELD.groundY, 5, '#c9a06a', 80, 200, 4);
      } else if (player.jumps < 2) {
        // Wing flap: a second jump mid-air.
        player.vy = -PLAYER.flapVelocity;
        player.jumps = 2;
        player.jumpBuffer = 0;
        player.stretch = 0.22;
        burst(player.x + player.width / 2, player.y + player.height, 10, '#f2ead9', 120, 60, 4);
      }
    }
    if (!player.onGround) {
      player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - player.height) {
        player.y = FIELD.groundY - player.height;
        player.vy = 0;
        player.onGround = true;
        player.squash = 0.16;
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
      const scale = Math.max(0.7, 1 - state.distance / 4200);
      state.obstacleTimer = (OBSTACLE.spawnMin + random() * (OBSTACLE.spawnMax - OBSTACLE.spawnMin)) * scale;
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickupLine();
      state.pickupTimer = PICKUP.interval + random() * 1.4;
    }

    // Milestones: every 250 m a banner, a bonus and the farmer pushed back.
    if (!harmless && !state.outcome) {
      const m = Math.floor(state.distance / MILESTONE_EVERY);
      if (m > state.milestone) {
        state.milestone = m;
        const bonus = 100 * m;
        state.score += bonus;
        state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + 46);
        popup(player.x + 40, 180, `${m * MILESTONE_EVERY}m! +${bonus}`, '#ffd94a', 30);
        burst(player.x + player.width / 2, 200, 26, '#ffd94a', 240, 120, 5);
        burst(player.x + player.width / 2, 200, 14, '#ff9a3c', 200, 120, 5);
        events |= EVENT_MILESTONE;
      }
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
        // Clearing an obstacle builds the combo and pushes the farmer back a touch.
        state.combo += 1;
        state.comboTimer = COMBO.window;
        state.mult = Math.min(COMBO.maxMult, 1 + Math.floor(state.combo / COMBO.step));
        state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + 8);
        addScore(2, o.x, o.y - 24, state.mult > 1 ? `x${state.mult}` : null);
        events |= EVENT_DODGE;
      }
      if (player.invulnerable <= 0 && state.sauce <= 0 && overlaps(player, box)) {
        o.passed = true;
        events |= hitPlayer();
        if (state.outcome) break;
      }
    }

    // Pickups drift by and are collected (a magnet pulls them in).
    for (const p of pickups) {
      if (!p.active) continue;
      p.x -= state.speed * dt;
      p.bob += dt * 4;
      if (state.magnet > 0) {
        const dx = player.x + player.width / 2 - (p.x + p.width / 2);
        const dy = player.y + player.height / 2 - (p.y + p.height / 2);
        const d = Math.hypot(dx, dy);
        if (d < 260 && d > 1) {
          p.x += (dx / d) * 420 * dt;
          p.y += (dy / d) * 420 * dt;
        }
      }
      if (p.x + p.width < -40) {
        p.active = false;
        continue;
      }
      if (harmless || state.outcome) continue;
      if (overlaps(player, p)) {
        p.active = false;
        if (p.kind === KIND_CORN) {
          state.corn += 1;
          addScore(PICKUP.corn.points, p.x, p.y - 10, null);
          events |= EVENT_CORN;
          burst(p.x, p.y, 8, '#f2c94c', 140, 120, 4);
        } else if (p.kind === KIND_FEATHER) {
          state.magnet = 6;
          addScore(PICKUP.feather.points, p.x, p.y - 10, 'MAGNET!');
          events |= EVENT_FEATHER;
          burst(p.x, p.y, 12, '#ffd94a', 180, 80, 4);
        } else if (p.kind === KIND_PIE) {
          state.shield = true;
          addScore(PICKUP.pie.points, p.x, p.y - 10, 'SHIELD!');
          events |= EVENT_POWERUP;
          burst(p.x, p.y, 14, '#ffd94a', 180, 80, 5);
        } else {
          state.sauce = 5;
          addScore(PICKUP.sauce.points, p.x, p.y - 10, 'HOT SAUCE!');
          events |= EVENT_POWERUP;
          burst(p.x, p.y, 14, '#e5382a', 200, 80, 5);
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
    // Popups rise and fade.
    for (const p of popups) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.y -= 42 * dt;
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
