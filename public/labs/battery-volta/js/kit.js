// כלי ציור משותפים לסדרת הסוללות. קנבס, בלי ספריות ובלי גישה לדף, כדי שאפשר לצייר גם מחוץ לדפדפן.
export const INK = '#14223a', MUTED = '#50607a', NIGHT = '#0d1c36', SOFT = '#a9bbd8', BLUE = '#1f5fc4';
// שני הצבעים שנשארים קבועים בכל הפרקים: אלקטרון צהוב וקטן, יון ורוד וגדול
export const E_COL = '#ffd34d', I_COL = '#ff9ad5';
const FONT = '"IBM Plex Sans Hebrew", system-ui, "Segoe UI", Arial, sans-serif';
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const mix = (a, b, k) => a + (b - a) * k;
export const ltr = (s) => `\u2066${s}\u2069`;
export function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
export function text(ctx, s, x, y, px, { w = 400, fill = '#fff', align = 'center', dir = 'rtl', max } = {}) {
  ctx.direction = dir; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = fill;
  ctx.font = `${w} ${px}px ${FONT}`;
  if (max) while (px > 8 && ctx.measureText(s).width > max) ctx.font = `${w} ${(px -= 0.5)}px ${FONT}`;
  ctx.fillText(s, x, y);
}
export function pill(ctx, s, x, y, px, { fill = '#fff', bg = 'rgba(13,28,54,.86)', w = 600, dir = 'rtl', max } = {}) {
  ctx.font = `${w} ${px}px ${FONT}`; ctx.direction = dir;
  const bw = Math.min(max ?? 1e4, ctx.measureText(s).width + px * 1.1);
  rr(ctx, x - bw / 2, y - px * 1.1, bw, px * 1.65, px * 0.8); ctx.fillStyle = bg; ctx.fill();
  text(ctx, s, x, y + px * 0.12, px, { w, fill, dir, max: bw - px * 0.6 });
}
export function fade(ctx, a, f) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= clamp(a, 0, 1); f(); ctx.restore(); }
export function arrow(ctx, x0, y0, x1, y1, col, lw = 2.5, head = 8, dash) {
  const a = Math.atan2(y1 - y0, x1 - x0), bx = x1 - head * 0.8 * Math.cos(a), by = y1 - head * 0.8 * Math.sin(a);
  ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'butt';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - head * Math.cos(a - 0.5), y1 - head * Math.sin(a - 0.5)); ctx.lineTo(x1 - head * Math.cos(a + 0.5), y1 - head * Math.sin(a + 0.5)); ctx.fill();
}
export function electron(ctx, x, y, r) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.4); g.addColorStop(0, 'rgba(255,211,77,.6)'); g.addColorStop(1, 'rgba(255,211,77,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, 7); ctx.fill();
  ctx.fillStyle = E_COL; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.fillStyle = INK; ctx.fillRect(x - r * 0.55, y - r * 0.15, r * 1.1, r * 0.3);
  ctx.restore();
}
export function ion(ctx, x, y, r, label) {
  ctx.fillStyle = I_COL; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.lineWidth = 1.2; ctx.strokeStyle = '#fff'; ctx.stroke();
  text(ctx, label, x, y + r * 0.34, r * (label.length > 2 ? 0.82 : 1.3), { w: 700, fill: '#3d0b2a', dir: 'ltr', max: r * 1.9 });
}
