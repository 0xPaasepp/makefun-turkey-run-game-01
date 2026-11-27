// All drawing: a sunset farm in parallax layers, the turkey and the farmer chasing it, the
// hazards, the HUD and the title / pause / end screens. The renderer only reads world state.
import { ESCAPE_DISTANCE, FIELD, PALETTE, FONT } from './config.js';
import { KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN } from './world.js';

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

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.45, PALETTE.skyMid);
    g.addColorStop(0.75, PALETTE.skyLow);
    g.addColorStop(1, '#e8b06a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low sun with a warm glow.
    const sx = 1020;
    const sy = 300;
    const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 220);
    glow.addColorStop(0, PALETTE.sunGlow);
    glow.addColorStop(1, 'rgba(255, 217, 122, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 220, sy - 220, 440, 440);
    ctx.fillStyle = PALETTE.sun;
    ellipse(ctx, sx, sy, 58, 58);
    ctx.fillStyle = 'rgba(255, 240, 200, 0.85)';
    ellipse(ctx, sx, sy, 44, 44);
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 214, 170, 0.5)';
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 340 - state.scrollX * 0.08 + state.elapsed * 6) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + i * 38;
      ellipse(ctx, cx, cy, 62, 18);
      ellipse(ctx, cx + 42, cy + 6, 44, 14);
      ellipse(ctx, cx - 44, cy + 8, 38, 12);
    }
  }

  function drawHills(state) {
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const wx = x + state.scrollX * 0.25;
      ctx.lineTo(x, 500 + Math.sin(wx * 0.004) * 26);
    }
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.lineTo(0, FIELD.height);
    ctx.closePath();
    ctx.fill();
    // Tree line.
    ctx.fillStyle = PALETTE.treeDark;
    for (let i = 0; i < 14; i += 1) {
      const wx = i * 190 - ((state.scrollX * 0.5) % 190);
      const tx = ((wx % 1500) + 1500) % 1500 - 110;
      ctx.beginPath();
      ctx.moveTo(tx - 34, 560);
      ctx.lineTo(tx, 470 + (i % 3) * 12);
      ctx.lineTo(tx + 34, 560);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(tx - 4, 556, 8, 26);
    }
    // The barn, passing by every stretch of the farm.
    const barnX = 900 - ((state.scrollX * 0.8) % 1900);
    if (barnX > -260 && barnX < FIELD.width + 60) {
      ctx.fillStyle = PALETTE.barn;
      ctx.fillRect(barnX, 420, 200, 200);
      ctx.fillStyle = PALETTE.barnRoof;
      ctx.beginPath();
      ctx.moveTo(barnX - 12, 424);
      ctx.lineTo(barnX + 100, 350);
      ctx.lineTo(barnX + 212, 424);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a1c12';
      ctx.fillRect(barnX + 78, 520, 44, 100);
      ctx.fillStyle = '#ffd97a';
      ctx.fillRect(barnX + 30, 450, 34, 34);
      ctx.fillRect(barnX + 136, 450, 34, 34);
    }
    // Fence posts scrolling past.
    ctx.fillStyle = PALETTE.fence;
    const off = state.scrollX * 0.8 % 120;
    for (let x = -off; x < FIELD.width; x += 120) {
      ctx.fillRect(x, 566, 8, 54);
      ctx.fillRect(x + 8, 576, 112, 6);
      ctx.fillRect(x + 8, 596, 112, 6);
    }
  }

  function drawGround(state) {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(0, FIELD.groundY + 26, FIELD.width, FIELD.height - FIELD.groundY - 26);
    // Scrolling dirt dashes and grass tufts.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    const off = state.scrollX % 90;
    for (let x = -off; x < FIELD.width; x += 90) {
      ctx.fillRect(x, FIELD.groundY + 52, 44, 5);
      ctx.fillRect(x + 50, FIELD.groundY + 76, 30, 4);
    }
    ctx.strokeStyle = PALETTE.grassDark;
    ctx.lineWidth = 3;
    for (let x = -((state.scrollX * 1.0) % 70); x < FIELD.width; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 8);
      ctx.lineTo(x - 5, FIELD.groundY - 8);
      ctx.moveTo(x + 8, FIELD.groundY + 8);
      ctx.lineTo(x + 12, FIELD.groundY - 10);
      ctx.stroke();
    }
  }

  function drawShadow(x, y, w) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ellipse(ctx, x, y, w, 9);
  }

  function drawTurkey(p, state) {
    const blink = p.invulnerable > 0 && Math.floor(state.elapsed * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    const cx = p.x + p.width / 2;
    const feetY = p.y + p.height;
    drawShadow(cx, FIELD.groundY + 6, p.width * 0.55);
    const legSwing = p.onGround ? Math.sin(p.runPhase * 0.045) * 10 : 6;
    // Legs.
    ctx.strokeStyle = '#f2a33c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 8, feetY - 12);
    ctx.lineTo(cx - 10 + legSwing, feetY);
    ctx.moveTo(cx + 8, feetY - 12);
    ctx.lineTo(cx + 10 - legSwing, feetY);
    ctx.stroke();
    if (p.sliding) {
      // Low slide: body flattened, tail up.
      ctx.fillStyle = PALETTE.turkeyBody;
      ellipse(ctx, cx, p.y + 24, 42, 18);
      ctx.fillStyle = PALETTE.turkeyHead;
      ellipse(ctx, cx + 36, p.y + 12, 13, 11);
      ctx.fillStyle = PALETTE.beak;
      ctx.beginPath();
      ctx.moveTo(cx + 46, p.y + 10);
      ctx.lineTo(cx + 58, p.y + 14);
      ctx.lineTo(cx + 46, p.y + 18);
      ctx.closePath();
      ctx.fill();
    } else {
      // Tail fan.
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI * 0.85 + (i * Math.PI * 0.7) / 4;
        ctx.strokeStyle = PALETTE.turkeyTail[i % 4];
        ctx.lineWidth = 13;
        ctx.beginPath();
        ctx.moveTo(cx - 26, p.y + 34);
        ctx.lineTo(cx - 26 + Math.cos(a) * 46, p.y + 34 + Math.sin(a) * 46);
        ctx.stroke();
      }
      // Body.
      ctx.fillStyle = PALETTE.turkeyBody;
      ellipse(ctx, cx, p.y + 34, 34, 26);
      ctx.fillStyle = PALETTE.turkeyDark;
      ellipse(ctx, cx - 6, p.y + 40, 24, 16);
      // Wing.
      ctx.fillStyle = PALETTE.turkeyDark;
      ctx.beginPath();
      ctx.ellipse(cx - 4, p.y + 32, 18, 11, -0.4 + (p.onGround ? Math.sin(p.runPhase * 0.05) * 0.25 : -0.5), 0, Math.PI * 2);
      ctx.fill();
      // Neck and head.
      ctx.fillStyle = PALETTE.turkeyHead;
      ellipse(ctx, cx + 24, p.y + 12, 12, 15);
      ctx.fillStyle = PALETTE.wattle;
      ellipse(ctx, cx + 30, p.y + 26, 5, 8);
      // Beak.
      ctx.fillStyle = PALETTE.beak;
      ctx.beginPath();
      ctx.moveTo(cx + 32, p.y + 8);
      ctx.lineTo(cx + 48, p.y + 13);
      ctx.lineTo(cx + 32, p.y + 18);
      ctx.closePath();
      ctx.fill();
      // Eye.
      ctx.fillStyle = '#1a1a1a';
      ellipse(ctx, cx + 27, p.y + 8, 3, 3.4);
    }
    ctx.globalAlpha = 1;
  }

  function drawFarmer(state) {
    const p = state.player;
    const fx = p.x - state.farmerGap;
    if (fx < -140) return;
    const feetY = FIELD.groundY;
    const bob = Math.sin(p.runPhase * 0.05) * 4;
    drawShadow(fx + 38, FIELD.groundY + 6, 40);
    const legSwing = Math.sin(p.runPhase * 0.045 + 1) * 12;
    // Legs (overalls).
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx + 30, feetY - 52);
    ctx.lineTo(fx + 26 + legSwing, feetY);
    ctx.moveTo(fx + 46, feetY - 52);
    ctx.lineTo(fx + 50 - legSwing, feetY);
    ctx.stroke();
    // Body: shirt + overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(ctx, fx + 12, feetY - 108 + bob, 52, 58, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(fx + 18, feetY - 78 + bob, 40, 30);
    // Reaching arm.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(fx + 58, feetY - 92 + bob);
    ctx.lineTo(fx + 88, feetY - 78 + bob);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, fx + 90, feetY - 77 + bob, 8, 8);
    // Head + straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, fx + 38, feetY - 126 + bob, 20, 20);
    ctx.fillStyle = '#c98a5a';
    ctx.fillRect(fx + 30, feetY - 118 + bob, 16, 8);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, fx + 38, feetY - 142 + bob, 30, 7);
    ctx.fillRect(fx + 22, feetY - 156 + bob, 32, 14);
    // Angry eyes.
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, fx + 44, feetY - 128 + bob, 2.6, 2.6);
    ellipse(ctx, fx + 54, feetY - 128 + bob, 2.6, 2.6);
    if (state.farmerGap < 130) {
      ctx.fillStyle = '#ff5a4a';
      ctx.font = `bold 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', fx + 38, feetY - 168 + bob);
    }
  }

  function drawObstacle(o, state) {
    const x = o.x;
    const y = o.y;
    if (o.kind === KIND_HAY) {
      drawShadow(x + o.width / 2, FIELD.groundY + 6, o.width * 0.5);
      ctx.fillStyle = PALETTE.hay;
      ellipse(ctx, x + o.width / 2, y + o.height / 2, o.width / 2, o.height / 2);
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x + o.width / 2, y + o.height / 2, o.width / 2 - 12, 0.3, Math.PI * 1.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + o.width / 2, y + o.height / 2, o.width / 4, 0.6, Math.PI * 1.9);
      ctx.stroke();
    } else if (o.kind === KIND_FENCE) {
      drawShadow(x + o.width / 2, FIELD.groundY + 6, o.width * 0.5);
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(x + 4, y, 10, o.height);
      ctx.fillRect(x + o.width - 14, y, 10, o.height);
      ctx.fillRect(x, y + 14, o.width, 9);
      ctx.fillRect(x, y + 44, o.width, 9);
      ctx.beginPath();
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x + 9, y - 8);
      ctx.lineTo(x + 14, y);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + o.width - 14, y);
      ctx.lineTo(x + o.width - 9, y - 8);
      ctx.lineTo(x + o.width - 4, y);
      ctx.closePath();
      ctx.fill();
    } else if (o.kind === KIND_OVEN) {
      drawShadow(x + o.width / 2, FIELD.groundY + 6, o.width * 0.55);
      const flicker = 0.75 + Math.sin(state.elapsed * 9 + x) * 0.25;
      const glow = ctx.createRadialGradient(x + o.width / 2, y + o.height - 30, 6, x + o.width / 2, y + o.height - 30, 90);
      glow.addColorStop(0, `rgba(255, 122, 42, ${0.5 * flicker})`);
      glow.addColorStop(1, 'rgba(255, 122, 42, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 60, y - 60, o.width + 120, o.height + 90);
      ctx.fillStyle = PALETTE.ovenBrick;
      rr(ctx, x, y, o.width, o.height, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 3;
      for (let row = 0; row < 3; row += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 26 + row * 28);
        ctx.lineTo(x + o.width - 6, y + 26 + row * 28);
        ctx.stroke();
      }
      // Fire mouth.
      ctx.fillStyle = '#2a0f08';
      rr(ctx, x + 22, y + o.height - 52, o.width - 44, 44, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenGlow;
      ctx.beginPath();
      ctx.moveTo(x + 34, y + o.height - 12);
      ctx.quadraticCurveTo(x + 44, y + o.height - 44 * flicker, x + 52, y + o.height - 12);
      ctx.quadraticCurveTo(x + 62, y + o.height - 50 * flicker, x + 72, y + o.height - 12);
      ctx.quadraticCurveTo(x + 82, y + o.height - 40 * flicker, x + 90, y + o.height - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd97a';
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', x + o.width / 2, y - 10);
    } else if (o.kind === KIND_KNIFE) {
      const ky = y + Math.sin(o.bob) * 6;
      // Motion streak.
      ctx.fillStyle = 'rgba(215, 220, 228, 0.25)';
      ctx.fillRect(x - 70, ky + 6, 70, 12);
      // Blade.
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(x, ky);
      ctx.lineTo(x + o.width - 18, ky);
      ctx.lineTo(x + o.width, ky + o.height / 2);
      ctx.lineTo(x + o.width - 18, ky + o.height);
      ctx.lineTo(x, ky + o.height);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillRect(x + 10, ky + 4, o.width - 40, 3);
      // Handle.
      ctx.fillStyle = PALETTE.knifeHandle;
      rr(ctx, x - 22, ky - 3, 24, o.height + 6, 5);
      ctx.fill();
    }
  }

  function drawPickup(p) {
    const bobY = p.y + Math.sin(p.bob) * 4;
    if (p.kind === KIND_CORN) {
      ctx.fillStyle = PALETTE.corn;
      ellipse(ctx, p.x + p.width / 2, bobY + p.height / 2, 11, 14);
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath();
      ctx.moveTo(p.x + 2, bobY + 14);
      ctx.lineTo(p.x - 4, bobY + 26);
      ctx.lineTo(p.x + 10, bobY + 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(p.x + 7, bobY + 2, 2, 22);
      ctx.fillRect(p.x + 15, bobY + 2, 2, 22);
    } else if (p.kind === KIND_FEATHER) {
      ctx.fillStyle = PALETTE.featherGold;
      ctx.beginPath();
      ctx.ellipse(p.x + 12, bobY + 12, 7, 14, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9a13c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + 12, bobY);
      ctx.lineTo(p.x + 12, bobY + 26);
      ctx.stroke();
    }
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

  function drawHud(state, best) {
    // Top bar.
    ctx.fillStyle = 'rgba(20, 14, 32, 0.55)';
    rr(ctx, 16, 14, 1248, 64, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`SCORE ${state.score}`, 34, 44);
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`CORN ${state.corn}`, 34, 68);
    // Distance progress: turkey to the forest gate.
    const frac = Math.min(1, state.distance / ESCAPE_DISTANCE);
    const bx = 330;
    const bw = 560;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, bx, 30, bw, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#7ac74f';
    rr(ctx, bx, 30, Math.max(16, bw * frac), 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(state.distance)}m / ${ESCAPE_DISTANCE}m  —  FOREST`, bx + bw / 2, 66);
    ctx.fillStyle = '#7ac74f';
    ctx.beginPath();
    ctx.moveTo(bx + bw + 18, 22);
    ctx.lineTo(bx + bw + 30, 46);
    ctx.lineTo(bx + bw + 6, 46);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(bx + bw + 15, 46, 6, 8);
    // Lives + best.
    ctx.textAlign = 'right';
    for (let i = 0; i < 3; i += 1) {
      const hx = 1212 - i * 34;
      const hy = 34;
      ctx.fillStyle = i < state.lives ? PALETTE.heart : PALETTE.heartEmpty;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 10);
      ctx.bezierCurveTo(hx - 12, hy - 2, hx - 6, hy - 12, hx, hy - 4);
      ctx.bezierCurveTo(hx + 6, hy - 12, hx + 12, hy - 2, hx, hy + 10);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT}`;
    ctx.fillText(`BEST ${Math.floor(best)}m`, 1246, 68);
    // Farmer closing in: flashing warning.
    if (state.farmerGap < 130 && !state.outcome) {
      const pulse = 0.6 + Math.sin(state.elapsed * 8) * 0.4;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ff5a4a';
      ctx.font = `bold 24px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('THE FARMER IS RIGHT BEHIND YOU - RUN!', FIELD.width / 2, 116);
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
    ctx.fillStyle = 'rgba(20, 10, 30, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 92, 700, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd97a';
    ctx.font = `bold 84px ${FONT}`;
    ctx.fillText('GOBBLE RUN', 640, 196);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText('The Great Turkey Escape', 640, 244);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', 640, 284);
    ctx.fillText('Outrun him 1,500m to the forest — jump the hay and', 640, 316);
    ctx.fillText('fences, slide under the carving knives, dodge the oven.', 640, 348);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('SPACE / ↑ / CLICK — jump      ↓ / S — slide', 640, 402);
    ctx.fillText('→ / D — sprint      ← / A — slow down      P — pause', 640, 436);
    if (best > 0) {
      ctx.fillStyle = '#ffd97a';
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillText(`Best escape so far: ${Math.floor(best)}m`, 640, 476);
    }
    const pulse = 0.85 + Math.sin(state.elapsed * 4) * 0.15;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd97a';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('▶  PRESS SPACE OR CLICK TO RUN  ◀', 640, 528);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 10, 30, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(440, 260, 400, 160);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText('PAUSED', 640, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('P or Esc to keep running', 640, 372);
  }

  function drawOver(state, best) {
    const escaped = state.outcome === 'escaped';
    ctx.fillStyle = escaped ? 'rgba(10, 40, 16, 0.5)' : 'rgba(40, 8, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(330, 130, 620, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? '#7ac74f' : '#ff5a4a';
    ctx.font = `bold 72px ${FONT}`;
    ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 232);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `24px ${FONT}`;
    ctx.fillText(
      escaped ? 'You made it to the forest. Free at last —' : 'The farmer got you. Dinner is served…',
      640, 282,
    );
    if (escaped) {
      ctx.fillText('no Thanksgiving dinner for this turkey!', 640, 314);
    } else {
      ctx.fillText('So close — the forest was waiting.', 640, 314);
    }
    ctx.fillStyle = '#ffd97a';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`Score ${state.score}    •    Distance ${Math.floor(state.distance)}m    •    Corn ${state.corn}`, 640, 372);
    if (state.distance >= best && state.distance > 0) {
      ctx.fillStyle = '#ffd97a';
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText('★ NEW BEST DISTANCE! ★', 640, 410);
    } else {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `20px ${FONT}`;
      ctx.fillText(`Best distance: ${Math.floor(best)}m`, 640, 410);
    }
    const pulse = 0.85 + Math.sin(state.elapsed * 4) * 0.15;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('▶  PRESS SPACE OR CLICK TO RUN AGAIN  ◀', 640, 500);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0) {
      const s = state.shake * 22;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    drawSky(state);
    drawHills(state);
    drawGround(state);
    for (const o of state.obstacles) if (o.active) drawObstacle(o, state);
    for (const p of state.pickups) if (p.active) drawPickup(p);
    drawFarmer(state);
    drawTurkey(state.player, state);
    drawParticles(state);
    ctx.restore();
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
