// The 5 ramen types: what each costs, what colour its broth and bowl are, and what
// topping sits on top. The world only ever deals in indexes into RAMEN (config.js);
// this file is the one place that knows what a bowl of each kind looks like on a plate.

import { RAMEN } from './config.js';

export const RAMEN_COUNT = RAMEN.length;

/** Price in dollars of one bowl of ramen `index`. */
export function ramenPrice(index) {
  return RAMEN[index].price;
}

/** Short name shown on the order bubble and the menu ("MISO", "SPICY", ...). */
export function ramenShort(index) {
  return RAMEN[index].short;
}

/** Full name ("Tonkotsu") for banners and the game-over breakdown. */
export function ramenName(index) {
  return RAMEN[index].name;
}

/**
 * Draw one bowl of ramen `index` centred at (x, y) with radius `r` on `ctx`:
 * coloured bowl, steaming broth, noodles and one topping. Pure canvas shapes, no assets.
 */
export function drawBowl(ctx, index, x, y, r) {
  const kind = RAMEN[index];
  ctx.save();
  ctx.translate(x, y);
  // Bowl body.
  ctx.fillStyle = kind.bowl;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-r, -r * 0.12, r * 2, r * 0.14);
  // Broth surface.
  ctx.fillStyle = kind.broth;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.08, r * 0.92, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Noodle swirls.
  ctx.strokeStyle = '#f7e3a1';
  ctx.lineWidth = Math.max(1.5, r * 0.09);
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.08, r * 0.28, 0.3, Math.PI * 1.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(r * 0.32, -r * 0.1, r * 0.22, Math.PI * 0.9, Math.PI * 2.1);
  ctx.stroke();
  // Topping: egg half + spring onion.
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(r * 0.42, -r * 0.16, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kind.topping;
  ctx.beginPath();
  ctx.arc(r * 0.42, -r * 0.16, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ed957';
  ctx.fillRect(-r * 0.55, -r * 0.3, r * 0.16, r * 0.1);
  ctx.fillRect(-r * 0.3, -r * 0.34, r * 0.16, r * 0.1);
  ctx.restore();
}

/** Draw a small steam wisp above (x, y); `phase` animates it. Pure canvas shapes. */
export function drawSteam(ctx, x, y, phase, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i += 1) {
    const wob = Math.sin(phase * 2 + i * 2.1) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 6 + i * 12 + wob, y);
    ctx.quadraticCurveTo(x - 8 + i * 12 - wob, y - 10, x - 6 + i * 12 + wob, y - 20);
    ctx.stroke();
  }
  ctx.restore();
}
