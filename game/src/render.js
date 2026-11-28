// All drawing, no rules: the farm at golden hour, a squash-and-stretch turkey, the
// farmer closing in behind, and a HUD that always shows how far the forest is.
// The playfield is a fixed 1280x720 logical area scaled to the canvas.
import { FIELD, FONT, LIVES, PALETTE } from './config.js';
import {
  KIND_CORN, KIND_FENCE, KIND_FEATHER, KIND_HAY, KIND_KNIFE,
  KIND_OVEN, KIND_PIE, KIND_SAUCE, KIND_SCARECROW,
} from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let viewW = FIELD.width;
  let viewH = FIELD.height;

  function resize() {
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    viewW = w;
    viewH = h;
  }
  resize();
  window.addEventListener('resize', resize);

  function fit() {
    const scale = Math.min(viewW / FIELD.width, viewH / FIELD.height);
    const ox = (viewW - FIELD.width * scale) / 2;
    const oy = (viewH - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.45, PALETTE.skyMid);
    g.addColorStop(0.78, PALETTE.skyLow);
    g.addColorStop(1, PALETTE.skyHorizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // Low sun with glow and slow rays.
    const sx = 1020;
    const sy = 330;
    const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 260);
    glow.addColorStop(0, PALETTE.sunGlow);
    glow.addColorStop(1, 'rgba(255, 217, 122, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 260, sy - 260, 520, 520);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(state.elapsed * 0.05);
    ctx.fillStyle = 'rgba(255, 233, 163, 0.16)';
    for (let i = 0; i < 8; i += 1) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(230, -14);
      ctx.lineTo(230, 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = PALETTE.sunCore;
    ellipse(ctx, sx, sy, 62, 62);
    ctx.fillStyle = PALETTE.sun;
    ellipse(ctx, sx, sy, 48, 48);
    // Drifting clouds.
    for (const c of state.clouds) {
      ctx.fillStyle = PALETTE.cloudShadow;
      ellipse(ctx, c.x + 8, c.y + 10, 70 * c.s, 20 * c.s);
      ellipse(ctx, c.x + 46 * c.s, c.y + 4, 46 * c.s, 16 * c.s);
      ctx.fillStyle = PALETTE.cloud;
      ellipse(ctx, c.x, c.y, 70 * c.s, 20 * c.s);
      ellipse(ctx, c.x + 44 * c.s, c.y - 4, 44 * c.s, 16 * c.s);
      ellipse(ctx, c.x - 42 * c.s, c.y + 2, 40 * c.s, 14 * c.s);
    }
    // Birds.
    ctx.strokeStyle = 'rgba(40, 24, 48, 0.75)';
    ctx.lineWidth = 2.5;
    for (const b of state.birds) {
      const flap = Math.sin(b.ph) * 6;
      ctx.beginPath();
      ctx.moveTo(b.x - 10, b.y);
      ctx.quadraticCurveTo(b.x - 4, b.y - 6 - flap, b.x, b.y);
      ctx.quadraticCurveTo(b.x + 4, b.y - 6 - flap, b.x + 10, b.y);
      ctx.stroke();
    }
    // Falling autumn leaves.
    for (const l of state.leaves) {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(Math.sin(l.ph) * 0.8);
      ctx.fillStyle = l.s > 5 ? '#e8712a' : '#e8a33c';
      ellipse(ctx, 0, 0, l.s, l.s * 0.6);
      ctx.restore();
    }
  }

  function drawHills(state) {
    // Far hills.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const y = 470 + Math.sin((x + state.scrollX * 0.12) * 0.004) * 42;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Near hills with trees.
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const y = 520 + Math.sin((x + state.scrollX * 0.25) * 0.005 + 2) * 34;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Trees on the near hill, scrolling at mid parallax.
    for (let i = 0; i < 9; i += 1) {
      const span = 260;
      const wx = i * span - ((state.scrollX * 0.35) % span);
      const tx = wx < -40 ? wx + span * 9 : wx;
      const ty = 520 + Math.sin((tx + state.scrollX * 0.25) * 0.005 + 2) * 34;
      const autumn = i % 3 === 0;
      ctx.fillStyle = PALETTE.treeDark;
      ctx.fillRect(tx - 4, ty - 34, 8, 36);
      ctx.fillStyle = autumn ? PALETTE.treeAutumn : PALETTE.tree;
      ellipse(ctx, tx, ty - 52, 30, 34);
      ellipse(ctx, tx - 18, ty - 34, 20, 22);
      ellipse(ctx, tx + 18, ty - 34, 20, 22);
    }
    // The barn, far off, scrolling slowly.
    const bx = 980 - ((state.scrollX * 0.18) % 1400);
    if (bx > -220 && bx < FIELD.width + 40) {
      ctx.fillStyle = PALETTE.barn;
      ctx.fillRect(bx, 470, 150, 110);
      ctx.fillStyle = PALETTE.barnRoof;
      ctx.beginPath();
      ctx.moveTo(bx - 12, 472);
      ctx.lineTo(bx + 75, 420);
      ctx.lineTo(bx + 162, 472);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a1c12';
      ctx.fillRect(bx + 58, 520, 34, 60);
      ctx.strokeStyle = '#3a1c12';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx + 58, 520);
      ctx.lineTo(bx + 92, 580);
      ctx.moveTo(bx + 92, 520);
      ctx.lineTo(bx + 58, 580);
      ctx.stroke();
    }
  }

  function drawGround(state) {
    // Dirt with a grass strip on top, scrolling at full speed.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.dirtDark;
    for (let i = 0; i < 26; i += 1) {
      const span = 90;
      const wx = i * span - ((state.scrollX) % span);
      const x = wx < -20 ? wx + span * 26 : wx;
      ellipse(ctx, x, FIELD.groundY + 46 + ((i * 37) % 40), 16, 5);
    }
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 16);
    ctx.fillStyle = PALETTE.grassDark;
    ctx.fillRect(0, FIELD.groundY + 12, FIELD.width, 6);
    // Grass tufts, pumpkins and fence posts scrolling past.
    for (let i = 0; i < 18; i += 1) {
      const span = 150;
      const wx = i * span - ((state.scrollX) % span);
      const x = wx < -30 ? wx + span * 18 : wx;
      const kind = i % 6;
      if (kind === 0) {
        // Pumpkin.
        ctx.fillStyle = PALETTE.pumpkinDark;
        ellipse(ctx, x, FIELD.groundY - 8, 22, 15);
        ctx.fillStyle = PALETTE.pumpkin;
        ellipse(ctx, x, FIELD.groundY - 10, 20, 14);
        ctx.fillStyle = '#3a5a24';
        ctx.fillRect(x - 2, FIELD.groundY - 28, 4, 10);
      } else if (kind === 3) {
        // Fence post.
        ctx.fillStyle = PALETTE.fenceDark;
        ctx.fillRect(x - 4, FIELD.groundY - 34, 8, 36);
      } else {
        // Grass tuft.
        ctx.strokeStyle = PALETTE.grassDry;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, FIELD.groundY + 2);
        ctx.lineTo(x - 6, FIELD.groundY - 12);
        ctx.moveTo(x + 4, FIELD.groundY + 2);
        ctx.lineTo(x + 4, FIELD.groundY - 14);
        ctx.moveTo(x + 8, FIELD.groundY + 2);
        ctx.lineTo(x + 14, FIELD.groundY - 10);
        ctx.stroke();
      }
    }
    // Speed lines when sprinting or sauced.
    if (state.speed > 480) {
      ctx.strokeStyle = 'rgba(255, 246, 232, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i += 1) {
        const y = 120 + ((i * 67 + Math.floor(state.elapsed * 900)) % 460);
        const x = 1100 - ((state.elapsed * 1400 + i * 130) % 1100);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 90, y);
        ctx.stroke();
      }
    }
  }

  function drawTurkey(state) {
    const p = state.player;
    const bob = p.onGround ? Math.sin(p.runPhase * 0.09) * 3 : 0;
    const squash = 1 - p.squash * 0.5;
    const stretch = 1 + p.stretch * 0.6;
    const blink = p.invulnerable > 0 && Math.floor(state.elapsed * 14) % 2 === 0;
    ctx.save();
    ctx.translate(p.x + p.width / 2, p.y + p.height + bob);
    ctx.scale(stretch / squash, squash / stretch);
    if (blink) ctx.globalAlpha = 0.35;
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      ctx.save();
      ctx.translate(-26, -34);
      ctx.rotate(-0.7 + i * 0.35 + Math.sin(p.runPhase * 0.09) * 0.05);
      ctx.fillStyle = PALETTE.turkeyTail[i];
      ellipse(ctx, 0, -22, 9, 24);
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyDark;
    ellipse(ctx, 0, -28, 34, 26);
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, 2, -30, 30, 24);
    ctx.fillStyle = PALETTE.turkeyBelly;
    ellipse(ctx, 10, -20, 18, 13);
    // Wing (flaps when airborne or sprinting).
    const flap = p.onGround ? Math.sin(p.runPhase * 0.16) * 6 : Math.sin(state.elapsed * 30) * 14;
    ctx.save();
    ctx.translate(-6, -32);
    ctx.rotate(-0.5 - flap * 0.03);
    ctx.fillStyle = PALETTE.turkeyWing;
    ellipse(ctx, -6, 0, 20, 11);
    ctx.restore();
    // Legs (running) or tucked (airborne).
    ctx.strokeStyle = PALETTE.beak;
    ctx.lineWidth = 4;
    if (p.onGround && !p.sliding) {
      const a = Math.sin(p.runPhase * 0.16) * 10;
      ctx.beginPath();
      ctx.moveTo(-8, -6);
      ctx.lineTo(-8 + a, 2);
      ctx.moveTo(8, -6);
      ctx.lineTo(8 - a, 2);
      ctx.stroke();
    }
    // Head + beak + wattle + eye.
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(ctx, 26, -56, 15, 14);
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(36, -58);
    ctx.lineTo(50, -53);
    ctx.lineTo(36, -49);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ellipse(ctx, 34, -44, 5, 8);
    ctx.fillStyle = '#241a12';
    ellipse(ctx, 30, -59, 3, 4);
    // Shield bubble.
    if (state.shield) {
      ctx.strokeStyle = 'rgba(255, 217, 74, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -30, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 217, 74, 0.12)';
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFarmer(state) {
    const gap = state.farmerGap;
    const x = state.player.x - gap - 70;
    if (x < -160) return;
    const run = Math.sin(state.elapsed * 14) * 6;
    const y = FIELD.groundY;
    ctx.save();
    ctx.translate(x, y);
    // Angry red glow behind him when he is close.
    if (gap < 110) {
      ctx.fillStyle = 'rgba(229, 83, 75, 0.25)';
      ellipse(ctx, 40, -70, 90, 70);
    }
    // Legs.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(30, -58);
    ctx.lineTo(30 + run, 0);
    ctx.moveTo(48, -58);
    ctx.lineTo(48 - run, 0);
    ctx.stroke();
    // Body: overalls + shirt.
    ctx.fillStyle = PALETTE.farmerOveralls;
    rr(ctx, 22, -104, 56, 52, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(ctx, 20, -118, 60, 30, 8);
    ctx.fill();
    // Arms reaching forward, pitchfork in hand.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(70, -104);
    ctx.lineTo(96, -88);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(92, -140);
    ctx.lineTo(104, -40);
    ctx.stroke();
    ctx.strokeStyle = '#d7dce4';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(92 + i * 6, -140);
      ctx.lineTo(96 + i * 6, -158);
      ctx.stroke();
    }
    // Head, beard, hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, 50, -132, 17, 16);
    ctx.fillStyle = PALETTE.farmerBeard;
    ellipse(ctx, 54, -120, 13, 8);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, 50, -144, 20, 6);
    ctx.fillRect(34, -162, 32, 16);
    ctx.fillStyle = '#241a12';
    ellipse(ctx, 56, -134, 2.5, 3);
    ctx.restore();
  }

  function drawObstacle(state, o) {
    const glow = o.kind === KIND_OVEN || o.kind === KIND_KNIFE;
    if (glow) {
      ctx.fillStyle = o.kind === KIND_OVEN ? 'rgba(255, 122, 42, 0.22)' : 'rgba(215, 220, 228, 0.16)';
      ellipse(ctx, o.x + o.width / 2, o.y + o.height / 2, o.width * 0.75, o.height * 0.75);
    }
    if (o.kind === KIND_HAY) {
      ctx.fillStyle = PALETTE.hayDark;
      rr(ctx, o.x, o.y, o.width, o.height, 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.hay;
      rr(ctx, o.x + 5, o.y + 4, o.width - 10, o.height - 12, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.hayBand;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(o.x + 8, o.y + o.height * 0.35);
      ctx.lineTo(o.x + o.width - 8, o.y + o.height * 0.35);
      ctx.moveTo(o.x + 8, o.y + o.height * 0.65);
      ctx.lineTo(o.x + o.width - 8, o.y + o.height * 0.65);
      ctx.stroke();
    } else if (o.kind === KIND_FENCE) {
      ctx.fillStyle = PALETTE.fenceDark;
      ctx.fillRect(o.x + 4, o.y, 8, o.height);
      ctx.fillRect(o.x + o.width - 12, o.y, 8, o.height);
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(o.x, o.y + 14, o.width, 10);
      ctx.fillRect(o.x, o.y + 44, o.width, 10);
      ctx.beginPath();
      ctx.moveTo(o.x + 8, o.y);
      ctx.lineTo(o.x + 14, o.y - 12);
      ctx.lineTo(o.x + 20, o.y);
      ctx.closePath();
      ctx.fill();
    } else if (o.kind === KIND_OVEN) {
      ctx.fillStyle = PALETTE.ovenBrick;
      rr(ctx, o.x, o.y, o.width, o.height, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      for (let i = 1; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(o.x, o.y + i * 26);
        ctx.lineTo(o.x + o.width, o.y + i * 26);
        ctx.stroke();
      }
      // Fire mouth.
      const flick = Math.sin(state.elapsed * 18 + o.bob) * 4;
      ctx.fillStyle = PALETTE.ovenGlow;
      ellipse(ctx, o.x + o.width / 2, o.y + o.height - 22, 26, 20 + flick);
      ctx.fillStyle = PALETTE.ovenFire;
      ellipse(ctx, o.x + o.width / 2, o.y + o.height - 18, 15, 12 + flick);
      ctx.fillStyle = '#3a1c12';
      ctx.fillRect(o.x + o.width / 2 - 30, o.y + o.height - 8, 60, 8);
    } else if (o.kind === KIND_SCARECROW) {
      ctx.fillStyle = '#6b4f2e';
      ctx.fillRect(o.x + o.width / 2 - 4, o.y + 40, 8, o.height - 40);
      ctx.fillStyle = PALETTE.scarecrowShirt;
      rr(ctx, o.x + 6, o.y + 34, o.width - 12, 34, 6);
      ctx.fill();
      ctx.strokeStyle = PALETTE.scarecrowShirt;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(o.x + 2, o.y + 46);
      ctx.lineTo(o.x + o.width - 2, o.y + 46);
      ctx.stroke();
      ctx.fillStyle = PALETTE.farmerSkin;
      ellipse(ctx, o.x + o.width / 2, o.y + 18, 14, 13);
      ctx.fillStyle = PALETTE.scarecrowHat;
      ellipse(ctx, o.x + o.width / 2, o.y + 8, 18, 5);
      ctx.fillRect(o.x + o.width / 2 - 12, o.y - 8, 24, 14);
      ctx.fillStyle = '#241a12';
      ellipse(ctx, o.x + o.width / 2 - 5, o.y + 16, 2, 2.5);
      ellipse(ctx, o.x + o.width / 2 + 5, o.y + 16, 2, 2.5);
    } else {
      // Flying carving knife, spinning, at head height: slide under it.
      const y = o.y + Math.sin(o.bob) * 6;
      ctx.save();
      ctx.translate(o.x + o.width / 2, y + o.height / 2);
      ctx.rotate(Math.sin(o.bob * 0.7) * 0.25);
      ctx.fillStyle = PALETTE.knifeHandle;
      rr(ctx, -o.width / 2, -6, 26, 12, 4);
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-o.width / 2 + 24, -10);
      ctx.lineTo(o.width / 2, 0);
      ctx.lineTo(-o.width / 2 + 24, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // Danger chevrons above it.
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 18px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('▼', o.x + o.width / 2, y - 8);
    }
  }

  function drawPickup(state, p) {
    const bobY = Math.sin(p.bob) * 5;
    const cx = p.x + p.width / 2;
    const cy = p.y + p.height / 2 + bobY;
    ctx.save();
    ctx.translate(cx, cy);
    if (p.kind === KIND_CORN) {
      ctx.fillStyle = 'rgba(242, 201, 76, 0.25)';
      ellipse(ctx, 0, 0, 22, 22);
      ctx.rotate(0.5);
      ctx.fillStyle = PALETTE.cornHusk;
      ellipse(ctx, -6, 8, 7, 12);
      ellipse(ctx, 6, 8, 7, 12);
      ctx.fillStyle = PALETTE.corn;
      ellipse(ctx, 0, -2, 9, 14);
      ctx.fillStyle = '#d9a92e';
      for (let i = -1; i <= 1; i += 1) ellipse(ctx, i * 5, -2, 2, 8);
    } else if (p.kind === KIND_FEATHER) {
      ctx.fillStyle = 'rgba(255, 217, 74, 0.3)';
      ellipse(ctx, 0, 0, 24, 24);
      ctx.rotate(0.6);
      ctx.fillStyle = PALETTE.featherGold;
      ellipse(ctx, 0, 0, 7, 15);
      ctx.fillStyle = '#fff6d8';
      ellipse(ctx, 0, -4, 3, 9);
    } else if (p.kind === KIND_PIE) {
      ctx.fillStyle = 'rgba(255, 217, 74, 0.3)';
      ellipse(ctx, 0, 0, 26, 26);
      ctx.fillStyle = PALETTE.pieCrust;
      ellipse(ctx, 0, 4, 16, 8);
      ctx.fillStyle = PALETTE.pie;
      ellipse(ctx, 0, 0, 15, 9);
      ctx.fillStyle = '#8a5a2b';
      ellipse(ctx, 0, -2, 8, 4);
    } else {
      // Hot sauce bottle.
      ctx.fillStyle = 'rgba(229, 56, 42, 0.3)';
      ellipse(ctx, 0, 0, 26, 26);
      ctx.fillStyle = PALETTE.sauceBottle;
      rr(ctx, -8, -12, 16, 26, 4);
      ctx.fill();
      ctx.fillStyle = '#f2ead9';
      ctx.fillRect(-8, -2, 16, 8);
      ctx.fillStyle = PALETTE.sauce;
      ctx.fillRect(-4, -18, 8, 7);
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ellipse(ctx, p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawPopups(state) {
    ctx.textAlign = 'center';
    for (const p of state.popups) {
      if (!p.active) continue;
      const a = Math.min(1, (p.life / p.maxLife) * 1.6);
      ctx.globalAlpha = a;
      ctx.font = `bold ${p.size}px ${FONT}`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(30, 16, 40, 0.85)';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  function heart(x, y, filled, s) {
    ctx.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s, y - s * 0.45, x - s * 0.45, y - s, x, y - s * 0.35);
    ctx.bezierCurveTo(x + s * 0.45, y - s, x + s, y - s * 0.45, x, y + s * 0.35);
    ctx.fill();
  }

  function drawHud(state, screen, best) {
    // Top bar: score left, distance centre, lives right.
    ctx.textAlign = 'left';
    ctx.font = 'bold 30px ' + FONT;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(30, 16, 40, 0.8)';
    ctx.strokeText(`SCORE ${state.score}`, 24, 44);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`SCORE ${state.score}`, 24, 44);
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px ' + FONT;
    ctx.strokeText(`${Math.floor(state.distance)}m / 1500m`, FIELD.width / 2, 42);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`${Math.floor(state.distance)}m / 1500m`, FIELD.width / 2, 42);
    // Hearts.
    for (let i = 0; i < LIVES; i += 1) {
      heart(FIELD.width - 40 - (LIVES - 1 - i) * 40, 34, i < state.lives, 13);
    }
    // Progress bar: forest flag at the end, turkey and farmer markers.
    const barX = 200;
    const barW = FIELD.width - 400;
    const barY = 62;
    ctx.fillStyle = 'rgba(20, 14, 32, 0.55)';
    rr(ctx, barX, barY, barW, 10, 5);
    ctx.fill();
    const prog = Math.min(1, state.distance / 1500);
    const g = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    g.addColorStop(0, '#f2a65a');
    g.addColorStop(1, '#5d8a35');
    ctx.fillStyle = g;
    rr(ctx, barX, barY, Math.max(10, barW * prog), 10, 5);
    ctx.fill();
    // Forest flag.
    ctx.fillStyle = '#5d8a35';
    ellipse(ctx, barX + barW, barY + 5, 12, 12);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText('🌲', barX + barW, barY + 2);
    // Turkey marker.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, barX + barW * prog, barY + 5, 8, 8);
    // Farmer marker trails behind by gap.
    const farmerProg = Math.max(0, prog - state.farmerGap / (1500 * 40) * 40);
    ctx.fillStyle = PALETTE.farmerShirt;
    ellipse(ctx, barX + barW * Math.max(0, farmerProg), barY + 5, 7, 7);
    // Combo meter.
    if (state.mult > 1) {
      ctx.textAlign = 'left';
      ctx.font = `bold 26px ${FONT}`;
      ctx.strokeStyle = 'rgba(30, 16, 40, 0.8)';
      ctx.lineWidth = 5;
      ctx.strokeText(`COMBO x${state.mult}`, 24, 84);
      ctx.fillStyle = PALETTE.combo;
      ctx.fillText(`COMBO x${state.mult}`, 24, 84);
      ctx.fillStyle = 'rgba(20, 14, 32, 0.55)';
      rr(ctx, 24, 94, 140, 8, 4);
      ctx.fill();
      ctx.fillStyle = PALETTE.combo;
      rr(ctx, 24, 94, 140 * (state.comboTimer / 4), 8, 4);
      ctx.fill();
    }
    // Power-up timers.
    let py = 120;
    ctx.textAlign = 'left';
    ctx.font = 'bold 20px ' + FONT;
    if (state.shield) {
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText('🛡 SHIELD', 24, py);
      py += 28;
    }
    if (state.sauce > 0) {
      ctx.fillStyle = '#ff6a4a';
      ctx.fillText(`🌶 HOT SAUCE ${state.sauce.toFixed(0)}s`, 24, py);
      py += 28;
    }
    if (state.magnet > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(`🧲 MAGNET ${state.magnet.toFixed(0)}s`, 24, py);
    }
    // Farmer danger warning.
    if (state.farmerGap < 110 && screen === SCREEN_PLAY) {
      const pulse = 0.6 + Math.sin(state.elapsed * 10) * 0.4;
      ctx.globalAlpha = pulse;
      ctx.textAlign = 'center';
      ctx.font = 'bold 30px ' + FONT;
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(30, 16, 40, 0.85)';
      ctx.strokeText('⚠ THE FARMER IS RIGHT BEHIND YOU! ⚠', FIELD.width / 2, 130);
      ctx.fillStyle = '#ff6a4a';
      ctx.fillText('⚠ THE FARMER IS RIGHT BEHIND YOU! ⚠', FIELD.width / 2, 130);
      ctx.globalAlpha = 1;
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    rr(ctx, x, y, w, h, 18);
    ctx.stroke();
  }

  function drawTitle(state, best) {
    panel(290, 120, 700, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 64px ' + FONT;
    ctx.fillText('🦃 GOBBLE RUN 2', FIELD.width / 2, 200);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillText('The Great Turkey Escape', FIELD.width / 2, 246);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '22px ' + FONT;
    ctx.fillText('Thanksgiving is coming. The farmer is right behind you.', FIELD.width / 2, 292);
    ctx.fillText('Run 1500m to the forest. Jump, double-jump, slide —', FIELD.width / 2, 324);
    ctx.fillText('grab corn, build combos, and don\'t get caught!', FIELD.width / 2, 352);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText('SPACE / ↑ / TAP — jump (twice!)    ↓ / S — slide', FIELD.width / 2, 402);
    ctx.fillText('→ / D — sprint    P — pause    M — mute', FIELD.width / 2, 432);
    const pulse = 0.65 + Math.sin(state.elapsed * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 28px ' + FONT;
    ctx.fillText('▶ PRESS SPACE OR TAP TO START ◀', FIELD.width / 2, 484);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '20px ' + FONT;
      ctx.fillText(`Best escape: ${Math.floor(best)}m`, FIELD.width / 2, 516 - 8);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 14, 32, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(440, 260, 400, 160);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 44px ' + FONT;
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '22px ' + FONT;
    ctx.fillText('P or Space to keep running', FIELD.width / 2, 372);
  }

  function drawOver(state, best) {
    const escaped = state.outcome === 'escaped';
    ctx.fillStyle = 'rgba(20, 14, 32, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(340, 150, 600, 380);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? PALETTE.gold : '#ff6a4a';
    ctx.font = 'bold 56px ' + FONT;
    ctx.fillText(escaped ? '🎉 YOU ESCAPED!' : '😱 CAUGHT!', FIELD.width / 2, 230);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '26px ' + FONT;
    ctx.fillText(
      escaped
        ? 'The turkey reached the forest — Thanksgiving is cancelled!'
        : 'The farmer got the turkey... this time. Run again!',
      FIELD.width / 2, 282,
    );
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillText(`SCORE ${state.score}`, FIELD.width / 2, 340);
    ctx.font = '24px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(
      `Distance ${Math.floor(state.distance)}m  •  Corn ${state.corn}  •  Best ${Math.floor(best)}m`,
      FIELD.width / 2, 382,
    );
    const pulse = 0.65 + Math.sin(state.elapsed * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText('▶ PRESS SPACE OR TAP TO RUN AGAIN ◀', FIELD.width / 2, 452);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    fit();
    // Screen shake.
    if (state.shake > 0) {
      const s = state.shake * 14;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    drawSky(state);
    drawHills(state);
    drawGround(state);
    for (const o of state.obstacles) if (o.active) drawObstacle(state, o);
    for (const p of state.pickups) if (p.active) drawPickup(state, p);
    drawFarmer(state);
    drawTurkey(state);
    drawParticles(state);
    drawPopups(state);
    if (screen === SCREEN_TITLE) {
      drawHud(state, screen, best);
      drawTitle(state, best);
    } else if (screen === SCREEN_PLAY) {
      drawHud(state, screen, best);
    } else if (screen === SCREEN_PAUSED) {
      drawHud(state, screen, best);
      drawPaused();
    } else if (screen === SCREEN_OVER) {
      drawHud(state, screen, best);
      drawOver(state, best);
    }
    // Hit flash.
    if (state.hitStop > 0) {
      ctx.fillStyle = 'rgba(255, 80, 60, 0.18)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    // Vignette.
    const v = ctx.createRadialGradient(
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.45,
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.85,
    );
    v.addColorStop(0, 'rgba(20, 10, 30, 0)');
    v.addColorStop(1, 'rgba(20, 10, 30, 0.35)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  return { draw, resize };
}
