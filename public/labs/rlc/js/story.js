// הבסיס המשותף לשתי האנימציות על מתח וזרם: חלוקת המסך, ציר הזמן והמעגל הטורי. מקור מתח ישר: scenes.js. מקור מתח חילופין: ../../rlc-ac/js/scenes.js
import { Story } from '../../resolver/js/core.js';
import { COL, GAP, P, part, volt, wire, coilPath, dots, clamp, ease, mix, text } from './parts.js';
const PI = Math.PI;
export const on = (t, a, d = 0.5) => ease((t - a) / d), V = (x) => x.toFixed(1).replace(/^-0\.0$/, '0.0').replace('-', '−'), ltr = (s) => `\u2066${s}\u2069`;
export const F = (b) => clamp(Math.min(b.h * 0.036, b.w * 0.045), 12, 20), isWide = (b) => b.w > b.h * 1.15;
export const title = (ctx, b, fs, s, col = '#fff') => text(ctx, s, b.x + b.w / 2, b.y + fs * 1.7, fs * 1.15, { w: 700, fill: col, max: b.w - 20 });
// שני אזורים: הציור והגרף. במסך צר זה מעל זה, ובמסך רחב זה ליד זה
export function split(b, fs, k = 0.5) { const top = b.y + fs * 2.4, H = b.h - fs * 2.4 - 10; return isWide(b) ? { pic: { x: b.x + b.w * 0.52, y: top, w: b.w * 0.46, h: H }, gr: { x: b.x + 12, y: top + fs * 1.6, w: b.w * 0.49, h: H - fs * 1.6 } } : { pic: { x: b.x + 8, y: top, w: b.w - 16, h: H * k }, gr: { x: b.x + 10, y: top + H * k + fs * 1.6, w: b.w - 20, h: H * (1 - k) - fs * 1.6 } }; }

// המעגל הטורי השלם. המקור משמאל (source), ובמתח ישר גם מתג, לפני הנגד (sw)
export function loopGeo(p, fs, sw = false) {
  const w = Math.min(p.w * 0.74, p.h * 1.15), h = Math.min(p.h * 0.7, w * 1.05), x = p.x + p.w / 2 - w / 2, y = p.y + p.h / 2 - h / 2, len = Math.min(w * 0.3, h * 0.37), c = len * GAP / 2, r = clamp(len * 0.34, 14, 30);
  const q = { R: { x: x + w * (sw ? 0.66 : 0.5), y, a: 0, len }, L: { x: x + w, y: y + h / 2, a: PI / 2, len }, C: { x: x + w / 2, y: y + h, a: PI, len } }, S = { x, y: y + h / 2, r };
  return { x, y, w, h, len, q, S, sw: { x: x + w * 0.26, y, w: w * 0.19 }, path: [[q.C.x - c, y + h], [x, y + h], [x, y], [x + w, y], ...coilPath(q.L), [x + w, y + h], [q.C.x + c, y + h]] };
}
export function loopDraw(ctx, G, fs, { i, mv, ch, v, show = 1, d = 1, source }) {
  wire(ctx, G.path.slice(0, 4)); wire(ctx, [[G.x + G.w, G.y], P(G.q.L, -G.len / 2, 0)]); wire(ctx, [P(G.q.L, G.len / 2, 0), [G.x + G.w, G.y + G.h], [G.q.C.x + G.len * GAP / 2, G.y + G.h]]);
  part(ctx, 'R', G.q.R, { i }); part(ctx, 'L', G.q.L, { i }); part(ctx, 'C', G.q.C, { charge: ch });
  dots(ctx, G.path, mv * 30 * d, { gap: clamp(G.w * 0.075, 16, 26), r: clamp(G.w * 0.012, 3, 4.5) }); source();
  for (const k of ['R', 'L', 'C']) volt(ctx, G.q[k], v ? v[k] : 0, { side: 1, off: k === 'L' ? G.len * 0.34 : k === 'R' ? G.len * 0.42 : G.len * 0.68, col: COL[k], fs, show });
}
// שורת חיבור: [[טקסט, צבע]], משמאל לימין, ממורכזת
export function eq(ctx, B, items, y, fz) { ctx.font = `700 ${fz}px "IBM Plex Sans Hebrew", system-ui, sans-serif`; ctx.direction = 'ltr'; const wd = items.map(([x]) => ctx.measureText(x).width + fz * 0.34), W = wd.reduce((p, q) => p + q, 0), z = Math.min(1, B.w / W); let X = B.x + B.w / 2 - W * z / 2; items.forEach(([x, col], i) => { text(ctx, x, X, y, fz * z, { w: 700, fill: col, align: 'left', dir: 'ltr' }); X += wd[i] * z; }); }
// מסלול הזמן: [רגע בקטע, מקום על הציר]. path: תנועה חלקה בין שתי נקודות. lin: מהירות קבועה. שתי נקודות עם אותו מקום הן עצירה
export const path = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mix(K[i - 1][1], K[i][1], ease((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };
export const lin = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mix(K[i - 1][1], K[i][1], (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; };
export class Player extends Story { seek(m, t) { this.start(m); this.t = Math.min(t, this.len()); this.a = this.def.angle[m](this.t, this); this.playing = false; } }
