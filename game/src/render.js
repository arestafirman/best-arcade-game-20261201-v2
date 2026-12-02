// All drawing: the night street, the warung, the customers, the chef, the HUD and
// the screens. Pure canvas 2D shapes — no images, no assets. The renderer never
// touches game rules; it only paints the world state it is given.

import { BOSS, CHEF, FIELD, FONT, MISSIONS, PALETTE, POWERUPS, RAMEN, STOOLS } from './config.js';
import { CUSTOMERS } from './config.js';
import { STATE_HAPPY, STATE_LEAVING, STATE_SEATED } from './customers.js';
import { drawBowl, drawSteam } from './ramen.js';
import { comboLabel, doubleTipActive, slowActive } from './scoring.js';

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

function text(ctx, str, x, y, size, color, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function glowText(ctx, str, x, y, size, color, glow) {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 18;
  text(ctx, str, x, y, size, color);
  ctx.restore();
}

function customerDef(c) {
  if (c.isBoss && c.bossKind === 'critic') {
    return { skin: BOSS.critic.skin, shirt: BOSS.critic.shirt, accent: BOSS.critic.accent, hat: 'critic', size: BOSS.critic.size };
  }
  const d = CUSTOMERS[c.typeIndex] ?? CUSTOMERS[0];
  return { skin: d.skin, shirt: d.shirt, accent: d.accent, hat: d.hat, size: d.size };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground(t) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.45, PALETTE.skyMid);
    g.addColorStop(0.75, PALETTE.skyLow);
    g.addColorStop(1, PALETTE.street);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 60; i += 1) {
      const x = (i * 197 + 31) % FIELD.width;
      const y = (i * 131 + 17) % 170;
      ctx.globalAlpha = 0.25 + ((i % 4) / 4) * 0.6;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Moon.
    ctx.fillStyle = '#ffeec2';
    ctx.beginPath();
    ctx.arc(1120, 84, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d9a0';
    ctx.beginPath();
    ctx.arc(1108, 76, 8, 0, Math.PI * 2);
    ctx.arc(1132, 92, 6, 0, Math.PI * 2);
    ctx.fill();
    // Distant buildings with lit windows.
    for (let i = 0; i < 9; i += 1) {
      const bx = i * 150 - 20;
      const bh = 120 + ((i * 67) % 90);
      ctx.fillStyle = '#0d0a18';
      ctx.fillRect(bx, 300 - bh, 120, bh);
      ctx.fillStyle = '#ffd166';
      for (let wy = 0; wy < 4; wy += 1) {
        for (let wx = 0; wx < 3; wx += 1) {
          if ((i * 7 + wy * 3 + wx) % 3 === 0) ctx.fillRect(bx + 14 + wx * 34, 300 - bh + 16 + wy * 26, 14, 16);
        }
      }
    }
    // Wet street.
    ctx.fillStyle = '#120e1e';
    ctx.fillRect(0, 560, FIELD.width, 160);
    ctx.globalAlpha = 0.16;
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i % 2 ? PALETTE.neonPink : PALETTE.neonCyan;
      ctx.fillRect(90 + i * 150, 560, 26, 150);
    }
    ctx.globalAlpha = 1;
    // String lights.
    ctx.strokeStyle = '#3d2c1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 210);
    ctx.quadraticCurveTo(640, 260, 1280, 210);
    ctx.stroke();
    const lightColors = ['#ffd166', '#ff2e88', '#29e6ff', '#7ed957'];
    for (let i = 0; i < 16; i += 1) {
      const lx = 40 + i * 78;
      const ly = 210 + Math.sin((i / 15) * Math.PI) * 38;
      ctx.fillStyle = lightColors[i % 4];
      ctx.beginPath();
      ctx.arc(lx, ly, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWarung(t) {
    // Back wall + noren curtain.
    ctx.fillStyle = '#241a12';
    ctx.fillRect(0, 180, FIELD.width, 250);
    ctx.fillStyle = '#8c2f39';
    ctx.fillRect(60, 180, 300, 74);
    ctx.fillStyle = '#fff7e6';
    text(ctx, 'ラーメン', 210, 216, 34, '#fff7e6');
    // Neon sign.
    ctx.save();
    ctx.shadowColor = PALETTE.neonPink;
    ctx.shadowBlur = 22;
    ctx.fillStyle = PALETTE.neonPink;
    rr(ctx, 880, 186, 340, 62, 10);
    ctx.fill();
    ctx.restore();
    text(ctx, 'NIGHT SHIFT RAMEN', 1050, 217, 26, '#fff7e6');
    // Paper lanterns.
    for (let i = 0; i < 4; i += 1) {
      const lx = 480 + i * 90;
      const sway = Math.sin(t * 1.2 + i) * 3;
      ctx.strokeStyle = '#2c1c10';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 180);
      ctx.lineTo(lx + sway, 232);
      ctx.stroke();
      ctx.fillStyle = i % 2 ? '#ff5a3c' : '#ffb703';
      ctx.beginPath();
      ctx.ellipse(lx + sway, 252, 26, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(lx + sway - 26, 246, 52, 5);
      ctx.fillRect(lx + sway - 26, 258, 52, 5);
    }
  }

  function drawCounter() {
    // Counter top + front face.
    ctx.fillStyle = PALETTE.counterTop;
    ctx.fillRect(0, FIELD.counterTop, FIELD.width, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, FIELD.counterTop, FIELD.width, 4);
    ctx.fillStyle = PALETTE.counterWood;
    ctx.fillRect(0, 456, FIELD.width, 104);
    ctx.fillStyle = PALETTE.counterDark;
    for (let x = 0; x < FIELD.width; x += 160) ctx.fillRect(x, 456, 3, 104);
    // Stool markers under the counter front.
    ctx.fillStyle = '#3a2410';
    for (const sx of STOOLS) {
      ctx.fillRect(sx - 26, 540, 52, 20);
    }
  }

  function drawCat(t) {
    const x = 1180;
    const y = FIELD.counterTop - 2;
    ctx.fillStyle = '#1a1a22';
    ctx.beginPath();
    ctx.ellipse(x, y - 14, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 6, y - 34, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 44);
    ctx.lineTo(x - 12, y - 56);
    ctx.lineTo(x - 6, y - 44);
    ctx.moveTo(x + 2, y - 46);
    ctx.lineTo(x + 8, y - 58);
    ctx.lineTo(x + 12, y - 44);
    ctx.fill();
    // Tail, swaying.
    ctx.strokeStyle = '#1a1a22';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 24, y - 6);
    ctx.quadraticCurveTo(x + 44, y - 18 + Math.sin(t * 2) * 5, x + 38, y - 34);
    ctx.stroke();
    ctx.fillStyle = PALETTE.neonYellow;
    ctx.beginPath();
    ctx.arc(x - 11, y - 36, 2.4, 0, Math.PI * 2);
    ctx.arc(x - 1, y - 36, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCustomer(c, t) {
    const def = customerDef(c);
    const s = def.size;
    const bob = c.state === STATE_SEATED ? Math.sin(c.bob) * 1.5 : Math.sin(c.bob) * 4;
    const x = c.x;
    const baseY = FIELD.seatY + bob;
    const ghost = c.kind === 'ghost';
    ctx.save();
    if (ghost) ctx.globalAlpha = 0.82;
    // Body.
    ctx.fillStyle = def.shirt;
    if (ghost) {
      ctx.beginPath();
      ctx.moveTo(x - 30 * s, baseY);
      ctx.quadraticCurveTo(x - 34 * s, baseY - 78 * s, x, baseY - 84 * s);
      ctx.quadraticCurveTo(x + 34 * s, baseY - 78 * s, x + 30 * s, baseY);
      ctx.quadraticCurveTo(x + 15 * s, baseY - 12, x, baseY);
      ctx.quadraticCurveTo(x - 15 * s, baseY - 12, x - 30 * s, baseY);
      ctx.fill();
    } else {
      rr(ctx, x - 30 * s, baseY - 82 * s, 60 * s, 82 * s, 14 * s);
      ctx.fill();
    }
    // Head.
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(x, baseY - 102 * s, 24 * s, 0, Math.PI * 2);
    ctx.fill();
    // Eyes.
    ctx.fillStyle = '#1a1a22';
    ctx.beginPath();
    ctx.arc(x - 9 * s, baseY - 104 * s, 3 * s, 0, Math.PI * 2);
    ctx.arc(x + 9 * s, baseY - 104 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
    // Mouth: happy when served, worried when patience is low.
    ctx.strokeStyle = '#1a1a22';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (c.state === STATE_HAPPY) {
      ctx.arc(x, baseY - 94 * s, 7 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    } else if (c.patience < 0.3) {
      ctx.arc(x, baseY - 86 * s, 6 * s, 1.15 * Math.PI, 1.85 * Math.PI);
    } else {
      ctx.moveTo(x - 6 * s, baseY - 92 * s);
      ctx.lineTo(x + 6 * s, baseY - 92 * s);
    }
    ctx.stroke();
    // Hat / hair per kind.
    ctx.fillStyle = def.accent;
    if (def.hat === 'tie') {
      ctx.fillStyle = '#1c1c22';
      ctx.beginPath();
      ctx.arc(x, baseY - 112 * s, 22 * s, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath();
      ctx.moveTo(x - 5 * s, baseY - 78 * s);
      ctx.lineTo(x + 5 * s, baseY - 78 * s);
      ctx.lineTo(x, baseY - 56 * s);
      ctx.closePath();
      ctx.fill();
    } else if (def.hat === 'cap') {
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.arc(x, baseY - 108 * s, 23 * s, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x - 24 * s, baseY - 110 * s, 48 * s, 6 * s);
    } else if (def.hat === 'beard') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(x, baseY - 84 * s, 18 * s, 14 * s, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#1a1a22';
      ctx.fillRect(x - 20 * s, baseY - 106 * s, 40 * s, 3 * s);
    } else if (def.hat === 'camera') {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.ellipse(x, baseY - 112 * s, 30 * s, 8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, baseY - 116 * s, 18 * s, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#22242e';
      rr(ctx, x - 12 * s, baseY - 66 * s, 24 * s, 16 * s, 3);
      ctx.fill();
      ctx.fillStyle = '#29e6ff';
      ctx.beginPath();
      ctx.arc(x, baseY - 58 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (def.hat === 'tallhat') {
      ctx.fillStyle = '#ffffff';
      rr(ctx, x - 16 * s, baseY - 138 * s, 32 * s, 22 * s, 6);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - 10 * s, baseY - 138 * s, 8 * s, 0, Math.PI * 2);
      ctx.arc(x + 10 * s, baseY - 138 * s, 8 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (def.hat === 'critic') {
      ctx.fillStyle = '#0c0c10';
      ctx.fillRect(x - 22 * s, baseY - 108 * s, 44 * s, 8 * s);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(x - 6 * s, baseY - 76 * s);
      ctx.lineTo(x + 6 * s, baseY - 76 * s);
      ctx.lineTo(x, baseY - 66 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    if (c.state !== STATE_SEATED || c.order < 0) return;
    // Patience bar above the head.
    const bw = 64;
    const bx = x - bw / 2;
    const by = baseY - 158 * s;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, bx - 2, by - 2, bw + 4, 11, 4);
    ctx.fill();
    ctx.fillStyle = c.patience > 0.5 ? '#7ed957' : c.patience > 0.25 ? '#ffd166' : '#ff3b30';
    rr(ctx, bx, by, Math.max(2, bw * c.patience), 7, 3);
    ctx.fill();
    // Order bubble: ramen name + how many bowls are still owed.
    const label = RAMEN[c.order].short + (c.orderLeft > 1 ? ` x${c.orderLeft}` : '');
    ctx.font = `700 15px ${FONT}`;
    const tw = ctx.measureText(label).width + 18;
    const ox = x - tw / 2;
    const oy = by - 34;
    ctx.fillStyle = 'rgba(255,247,230,0.96)';
    rr(ctx, ox, oy, tw, 24, 12);
    ctx.fill();
    ctx.strokeStyle = RAMEN[c.order].broth;
    ctx.lineWidth = 2.5;
    rr(ctx, ox, oy, tw, 24, 12);
    ctx.stroke();
    text(ctx, label, x, oy + 13, 15, '#241a12');
    if (c.isBoss && c.bossKind === 'critic') {
      text(ctx, 'FOOD CRITIC', x, oy - 12, 13, '#ffd166');
    }
  }

  function drawChef(state, t) {
    const x = CHEF.x;
    const baseY = FIELD.seatY;
    // Body + apron.
    ctx.fillStyle = '#f2ede4';
    rr(ctx, x - 34, baseY - 96, 68, 96, 16);
    ctx.fill();
    ctx.fillStyle = '#2e7d4f';
    rr(ctx, x - 26, baseY - 70, 52, 70, 10);
    ctx.fill();
    // Head + bandana.
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(x, baseY - 118, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff2e88';
    ctx.fillRect(x - 26, baseY - 138, 52, 10);
    ctx.beginPath();
    ctx.moveTo(x + 24, baseY - 132);
    ctx.lineTo(x + 40, baseY - 118);
    ctx.lineTo(x + 24, baseY - 124);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1a22';
    ctx.beginPath();
    ctx.arc(x - 10, baseY - 120, 3.2, 0, Math.PI * 2);
    ctx.arc(x + 10, baseY - 120, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a1a22';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, baseY - 110, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // Arm to the hand + the bowl he is about to throw.
    ctx.strokeStyle = '#f2ede4';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 20, baseY - 70);
    ctx.lineTo(CHEF.handX, CHEF.handY);
    ctx.stroke();
    drawBowl(ctx, state.selectedRamen, CHEF.handX, CHEF.handY - 6, 20);
    drawSteam(ctx, CHEF.handX, CHEF.handY - 26, t * 2, 0.7);
  }

  function drawHud(state, best) {
    // Top bar.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 66);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 66, FIELD.width, 2);
    // Score, big, top left.
    text(ctx, 'SKOR', 30, 18, 14, PALETTE.muted, 'left');
    text(ctx, String(state.score).replace(/\B(?=(\d{3})+(?!\d))/g, '.'), 30, 46, 40, PALETTE.text, 'left');
    const combo = comboLabel(state.streak);
    if (combo) {
      ctx.save();
      ctx.shadowColor = PALETTE.neonPink;
      ctx.shadowBlur = 12;
      text(ctx, `KOMBO ${combo}`, 240, 46, 26, '#ff7ab8', 'left');
      ctx.restore();
    }
    // Night, centre, with quota progress.
    text(ctx, `MALAM ${Math.min(state.night, 7)}/7`, 640, 24, 24, PALETTE.text);
    const qw = 220;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, 640 - qw / 2, 42, qw, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, 640 - qw / 2, 42, Math.max(4, qw * Math.min(1, state.servedThisNight / state.quota)), 10, 5);
    ctx.fill();
    text(ctx, `${state.servedThisNight}/${state.quota} disajikan`, 640, 60, 11, PALETTE.muted);
    // Lives: 3 bowls, top right. A lost life is a cracked grey bowl.
    text(ctx, 'MANGKUK', 1250, 18, 14, PALETTE.muted, 'right');
    for (let i = 0; i < 3; i += 1) {
      const bx = 1180 + i * 36;
      if (i < state.lives) {
        drawBowl(ctx, 0, bx, 46, 13);
      } else {
        ctx.fillStyle = '#555a66';
        ctx.beginPath();
        ctx.arc(bx, 46, 13, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ff3b30';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bx - 8, 38);
        ctx.lineTo(bx + 8, 52);
        ctx.moveTo(bx + 8, 38);
        ctx.lineTo(bx - 8, 52);
        ctx.stroke();
      }
    }
    // Tips tally under the lives.
    text(ctx, `TIP $${state.tips}`, 1250, 82, 15, '#7ed957', 'right');
    void best;
  }

  function drawMenu(state) {
    const y = 668;
    ctx.fillStyle = 'rgba(10,12,24,0.72)';
    rr(ctx, 380, y - 34, 520, 62, 12);
    ctx.fill();
    text(ctx, 'PILIH RAMEN  [1-5]:', 396, y - 2, 13, PALETTE.muted, 'left');
    for (let i = 0; i < RAMEN.length; i += 1) {
      const bx = 560 + i * 62;
      const sel = i === state.selectedRamen;
      if (sel) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bx, y - 2, 24, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawBowl(ctx, i, bx, y - 2, sel ? 19 : 16);
      text(ctx, RAMEN[i].key, bx, y + 24, 11, sel ? PALETTE.gold : PALETTE.muted);
      text(ctx, `$${RAMEN[i].price}`, bx, y - 34, 10, PALETTE.muted);
    }
    text(ctx, 'SPASI / KLIK = LEMPAR', 1160, y - 2, 13, PALETTE.text, 'right');
  }

  function drawMissions(state) {
    const x = 16;
    let y = 596;
    ctx.fillStyle = 'rgba(10,12,24,0.6)';
    rr(ctx, x - 6, y - 16, 250, 108, 10);
    ctx.fill();
    text(ctx, 'MISI HARIAN', x + 8, y - 2, 12, PALETTE.gold, 'left');
    y += 18;
    for (const m of MISSIONS) {
      const done = state.missionsDone.includes(m.id);
      text(ctx, done ? '✓' : '○', x + 8, y, 13, done ? '#7ed957' : PALETTE.muted, 'left');
      text(ctx, m.label, x + 28, y, 12, done ? '#7ed957' : PALETTE.text, 'left');
      y += 17;
    }
  }

  function drawPowerups(state) {
    const active = [];
    if (state.effects.goldenEgg) active.push(['GOLDEN EGG', '#ffb703']);
    if (doubleTipActive({ state })) active.push(['DOUBLE TIP', '#2ec4b6']);
    if (slowActive({ state })) active.push(['SLOW TIME', '#4cc9f0']);
    if (state.effects.luckyChopsticks) active.push(['LUCKY CHOPSTICKS', '#f72585']);
    if (active.length === 0) return;
    let y = 596;
    ctx.fillStyle = 'rgba(10,12,24,0.6)';
    rr(ctx, 1014, y - 16, 250, 16 + active.length * 18, 10);
    ctx.fill();
    for (const [label, color] of active) {
      text(ctx, '◆ ' + label, 1028, y, 13, color, 'left');
      y += 18;
    }
  }

  function drawTokens(state, t) {
    for (const token of state.tokens) {
      const pulse = 1 + Math.sin(t * 5) * 0.08;
      ctx.save();
      ctx.translate(token.x, token.y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = token.color;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff7e6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#241a12';
      ctx.beginPath();
      ctx.arc(-6, -2, 3, 0, Math.PI * 2);
      ctx.arc(6, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#241a12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 4, 6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.restore();
      text(ctx, token.label, token.x, token.y - 32, 12, token.color);
    }
  }

  function drawBanner(state) {
    if (!state.banner || state.elapsed > state.bannerUntil) return;
    const alpha = Math.min(1, (state.bannerUntil - state.elapsed) * 2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(10,12,24,0.72)';
    rr(ctx, 340, 130, 600, 92, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.neonPink;
    ctx.lineWidth = 2;
    rr(ctx, 340, 130, 600, 92, 14);
    ctx.stroke();
    glowText(ctx, state.banner, 640, 162, 40, '#fff7e6', PALETTE.neonPink);
    text(ctx, state.bannerSub, 640, 198, 18, PALETTE.muted);
    ctx.restore();
  }

  function drawMessage(state) {
    if (!state.message || state.elapsed > state.messageUntil) return;
    text(ctx, state.message, 640, 100, 22, '#ffd166');
  }

  function drawFloaters(state) {
    for (const f of state.floaters) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life);
      text(ctx, f.text, f.x, f.y, f.size, f.color);
      ctx.restore();
    }
  }

  function drawWorld(state, t) {
    drawBackground(t);
    drawWarung(t);
    for (const c of state.customers) drawCustomer(c, t);
    drawChef(state, t);
    drawCounter();
    drawCat(t);
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life * 0.4);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawTokens(state, t);
    for (const bowl of state.bowls) {
      drawBowl(ctx, bowl.ramen, bowl.x, bowl.y, 20);
      drawSteam(ctx, bowl.x, bowl.y - 18, t * 3, 0.8);
    }
    drawFloaters(state);
  }

  function drawTitle(state, t, best) {
    drawWorld(state, t);
    ctx.fillStyle = 'rgba(8,8,18,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    glowText(ctx, 'NIGHT SHIFT', 640, 170, 72, '#fff7e6', PALETTE.neonPink);
    glowText(ctx, 'RAMEN', 640, 248, 72, PALETTE.neonYellow, PALETTE.neonCyan);
    text(ctx, 'Lempar mangkuk ramen ke pelanggan yang lapar — sebelum kesabaran mereka habis!', 640, 312, 20, PALETTE.text);
    text(ctx, '6 pelanggan  •  5 ramen  •  7 malam  •  3 bos  •  6 power-up  •  5 misi  •  kombo x5  •  tip', 640, 344, 17, PALETTE.gold);
    // Missions panel.
    ctx.fillStyle = 'rgba(10,12,24,0.8)';
    rr(ctx, 440, 380, 400, 150, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(ctx, 440, 380, 400, 150, 12);
    ctx.stroke();
    text(ctx, 'MISI HARIAN', 640, 400, 15, PALETTE.gold);
    let y = 424;
    for (const m of MISSIONS) {
      const done = state.missionsDone.includes(m.id);
      text(ctx, (done ? '✓ ' : '○ ') + m.label, 640, y, 15, done ? '#7ed957' : PALETTE.text);
      y += 20;
    }
    const blink = Math.floor(t * 2) % 2 === 0;
    if (blink) text(ctx, 'TEKAN SPASI / KLIK UNTUK MULAI', 640, 566, 24, '#fff7e6');
    text(ctx, '1-5 pilih ramen  •  SPASI lempar  •  P jeda  •  R ulang', 640, 606, 15, PALETTE.muted);
    if (best > 0) text(ctx, `Best: ${best}`, 640, 636, 15, PALETTE.gold);
  }

  function drawOver(state, best) {
    drawWorld(state, 0);
    ctx.fillStyle = 'rgba(8,8,18,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const title = state.victory ? 'WARUNG LEGENDA!' : 'WARUNG TUTUP';
    glowText(ctx, title, 640, 150, 58, state.victory ? PALETTE.gold : '#ff7a6b', PALETTE.neonPink);
    text(ctx, state.overReason, 640, 200, 20, PALETTE.muted);
    text(ctx, 'SKOR AKHIR', 640, 258, 18, PALETTE.muted);
    glowText(ctx, String(state.score).replace(/\B(?=(\d{3})+(?!\d))/g, '.'), 640, 322, 72, PALETTE.gold, '#7a5a00');
    const rows = [
      ['Total tip', `$${state.tips}`],
      ['Malam tercapai', `${Math.min(state.night, 7)}/7`],
      ['Pelanggan disajikan', String(state.servedTotal)],
      ['Kombo terbaik', `x${Math.max(1, state.maxCombo >= 8 ? 5 : state.maxCombo >= 5 ? 3 : state.maxCombo >= 3 ? 2 : 1)} (${state.maxCombo} beruntun)`],
      ['Mangkuk pecah', String(state.brokenBowls)],
      ['Best', String(Math.max(best, state.score))],
    ];
    let y = 396;
    for (const [label, value] of rows) {
      text(ctx, label, 500, y, 18, PALETTE.muted, 'right');
      text(ctx, value, 780, y, 18, PALETTE.text, 'left');
      y += 30;
    }
    text(ctx, 'TEKAN R / KLIK — BUKA LAGI', 640, y + 16, 22, '#fff7e6');
  }

  function drawPaused(state) {
    drawWorld(state, 0);
    ctx.fillStyle = 'rgba(8,8,18,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'JEDA', 640, 330, 56, PALETTE.text);
    text(ctx, 'P / SPASI untuk lanjut', 640, 380, 20, PALETTE.muted);
  }

  /**
   * Paint one frame. The canvas is scaled to the window with letterboxing; the
   * logical field stays 1280x720, so screenshots are always the same frame.
   */
  function draw(state, screen, best, t) {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.fillStyle = '#05060c';
    ctx.fillRect(-ox / scale, -oy / scale, canvas.width / scale, canvas.height / scale);
    if (screen === SCREEN_TITLE) drawTitle(state, t, best);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused(state);
    else {
      drawWorld(state, t);
      drawHud(state, best);
      drawMenu(state);
      drawMissions(state);
      drawPowerups(state);
      drawBanner(state);
      drawMessage(state);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw };
}
