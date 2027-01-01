// הציור של הרכיבים, המעגלים והגרפים. קנבס, בלי ספריות ובלי גישה לדף.
import { clamp, ease, mix, rr, text, pill, fade, arrow, NIGHT, INK, SOFT } from '../../battery-volta/js/kit.js';
import { TAU } from './model.js';
export const CUR = '#ffd34d', COL = { R: '#ff7d6b', L: '#b9a2ff', C: '#5fd39a', S: '#ffffff' }, NAME = { R: 'נגד', L: 'סליל', C: 'קבל' }, WIRE = '#8fa0b8', COPPER = '#d98a4e';
// רכיב: מרכז, כיוון הזרם החיובי (rad) ואורך. P הופך מקום יחסי לרכיב למקום על המסך
export const P = (q, u, v) => [q.x + u * Math.cos(q.a) - v * Math.sin(q.a), q.y + u * Math.sin(q.a) + v * Math.cos(q.a)];
const inside = (ctx, q, f) => { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a); f(); ctx.restore(); };
const TURNS = 5;
// הליפוף, מהקצה אל הקצה. הצד הקדמי והאחורי מצוירים בנפרד
export function helix(q) { const r = q.len * 0.3, rx = q.len * 0.07, adv = (q.len - 0) / TURNS, O = []; for (let i = 0; i <= TURNS * 24; i++) { const th = i / 24 * TAU; O.push([-q.len / 2 + adv * i / 24 + rx * Math.sin(th), -r * (1 - Math.cos(th)) / 2 * 1.5 + 0, i % 24]); } return O; }
export function coil(ctx, q, { i = 0, dim = 1 } = {}) {
  const H = helix(q), top = q.len * 0.45;
  inside(ctx, q, () => {
    ctx.save(); ctx.globalAlpha *= dim;
    // השדה המגנטי: חזק כמו הזרם, וכיוונו מתהפך איתו
    for (const z of [1, 1.45]) { ctx.save(); ctx.globalAlpha *= 0.75 * Math.abs(i); ctx.strokeStyle = COL.L; ctx.lineWidth = 2; for (const g of [-1, 1]) { ctx.beginPath(); ctx.ellipse(0, -top / 2 + g * top * 0.28 * z, q.len * 0.56 * z ** 0.5, top * 0.3 * z, 0, 0, TAU); ctx.stroke(); } ctx.restore(); }
    for (const front of [0, 1]) { ctx.strokeStyle = front ? COPPER : '#8a5730'; ctx.lineWidth = Math.max(3, q.len * 0.045); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (let k = 0; k < TURNS; k++) { ctx.beginPath(); const s = k * 24 + (front ? 12 : 0); for (let j = 0; j <= 12; j++) { const p = H[s + j]; j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); } }
    ctx.restore();
  });
}
export function resistor(ctx, q, { i = 0, dim = 1 } = {}) {
  const h = q.len * 0.34; inside(ctx, q, () => {
    ctx.save(); ctx.globalAlpha *= dim; const hot = i * i;
    if (hot > 0.02) { ctx.save(); ctx.globalAlpha *= hot * 0.55; ctx.fillStyle = '#ff6a3d'; rr(ctx, -q.len / 2 - 7, -h / 2 - 7, q.len + 14, h + 14, h * 0.55); ctx.fill(); ctx.restore(); }
    rr(ctx, -q.len / 2, -h / 2, q.len, h, h * 0.3); ctx.fillStyle = '#5a3a22'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = COL.R; ctx.stroke(); ctx.restore();
  });
}
// הקבל: שני לוחות וביניהם חומר מבודד. q0: המטען, בין 1- ל־1. חיובי: הלוח שהזרם נכנס אליו הוא הפלוס
export const GAP = 0.32;
export function capacitor(ctx, q, { charge = 0, dim = 1 } = {}) {
  const g = q.len * GAP / 2, h = q.len * 0.95, w = Math.max(5, q.len * 0.085); inside(ctx, q, () => {
    ctx.save(); ctx.globalAlpha *= dim; ctx.fillStyle = 'rgba(95,211,154,.16)'; ctx.fillRect(-g, -h / 2, g * 2, h); ctx.fillStyle = COL.C; rr(ctx, -g - w, -h / 2, w, h, 2); ctx.fill(); rr(ctx, g, -h / 2, w, h, 2); ctx.fill(); ctx.restore();
  });
  const n = 5, k = Math.abs(charge) * n, r = clamp(q.len * 0.075, 3.8, 10);
  for (let j = 0; j < n; j++) { const on = clamp(k - [2, 1, 3, 0, 4].indexOf(j), 0, 1); if (on < 0.03) continue; for (const side of [-1, 1]) { const plus = side * charge < 0, [x, y] = P(q, side * (g + w * 0.5), (j - 2) * h / n); ctx.save(); ctx.globalAlpha *= on * dim; ctx.fillStyle = plus ? '#ff8d8b' : '#8fb8ff'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, r * 0.3); ctx.beginPath(); ctx.moveTo(x - r * 0.55, y); ctx.lineTo(x + r * 0.55, y); if (plus) { ctx.moveTo(x, y - r * 0.55); ctx.lineTo(x, y + r * 0.55); } ctx.stroke(); ctx.restore(); } }
}
export const part = (ctx, kind, q, o) => (kind === 'R' ? resistor : kind === 'L' ? coil : capacitor)(ctx, q, o);
// המתח: פס בין שני הקצוות של הרכיב. מתמלא מצד הפלוס, יחסית לגודל המתח. side: באיזה צד של הרכיב
export function volt(ctx, q, v, { side = -1, off = q.len * 0.75, col = '#fff', fs = 13, show = 1 } = {}) {
  fade(ctx, show, () => {
    const L = q.len / 2, h = Math.max(7, fs * 0.62), A = P(q, -L, side * off), B = P(q, L, side * off); ctx.strokeStyle = col; ctx.globalAlpha *= 1; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]); for (const [e, z] of [[-L, A], [L, B]]) { const s0 = P(q, e, 0); ctx.beginPath(); ctx.moveTo(...s0); ctx.lineTo(...z); ctx.stroke(); } ctx.setLineDash([]);
    inside(ctx, { ...q, x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2 }, () => { rr(ctx, -L, -h / 2, 2 * L, h, h / 2); ctx.fillStyle = '#22324f'; ctx.fill(); const w = clamp(Math.abs(v), 0, 1) * 2 * L; if (w > 1) { ctx.save(); rr(ctx, -L, -h / 2, 2 * L, h, h / 2); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(v > 0 ? -L : L - w, -h / 2, w, h); ctx.restore(); } });
    const d = fs * 0.62 + h / 2; for (const [u, plus] of [[-L, v > 0], [L, v < 0]]) { const [x, y] = P(q, u * 0.9, side * (off + d)); ctx.save(); ctx.globalAlpha *= clamp(Math.abs(v) * 4, 0, 1); ctx.strokeStyle = col; ctx.lineWidth = 2.4; const r = fs * 0.34; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); if (plus) { ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); } ctx.stroke(); ctx.restore(); }
  });
}
/* ---------------- מסלול של חוט, ומטען שזורם בו ---------------- */
export function wire(ctx, pts, col = WIRE, lw = 4) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); }
export const coilPath = (q) => helix(q).map(([u, v]) => P(q, u, v));
const cum = (pts) => { const C = [0]; for (let i = 1; i < pts.length; i++) C.push(C[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return C; };
// move: כמה המטען זז לאורך המסלול, בפיקסלים. closed: מעגל סגור בלי קבל. במסלול פתוח המטען נעצר על הלוחות ולא חוצה את הרווח
export function dots(ctx, pts, move, { closed = false, r = 3.6, gap = 24, show = 1 } = {}) {
  const C = cum(pts), L = C[C.length - 1], n = Math.round(L / gap), g = closed ? L / n : gap; ctx.save(); ctx.globalAlpha *= show; ctx.fillStyle = CUR; let k = 1;
  const at = (d) => { while (k < C.length - 1 && C[k] < d) k++; while (k > 1 && C[k - 1] > d) k--; const z = (d - C[k - 1]) / Math.max(1e-6, C[k] - C[k - 1]); return [mix(pts[k - 1][0], pts[k][0], z), mix(pts[k - 1][1], pts[k][1], z)]; };
  const m = ((move % g) + g) % g; for (let j = -1; j <= L / g + 1; j++) { const d = j * g + m; if (d < 0 || d > L - (closed ? 0.01 : 0)) continue; const [x, y] = at(d); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); } ctx.restore();
}
// חץ הזרם, באורך שיחסי לזרם
export function current(ctx, x, y, a, i, len, show = 1, lw = 4) { fade(ctx, show, () => { const l = len * i; if (Math.abs(l) < 3) { ctx.fillStyle = CUR; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); return; } const c = Math.cos(a) * l / 2, s = Math.sin(a) * l / 2; arrow(ctx, x - c, y - s, x + c, y + s, CUR, lw, Math.min(11, Math.abs(l))); }); }
export function meterA(ctx, x, y, r, s, fs) { ctx.fillStyle = NIGHT; ctx.strokeStyle = CUR; ctx.lineWidth = 2.5; rr(ctx, x - r * 1.65, y - r * 0.8, r * 3.3, r * 1.6, r * 0.8); ctx.fill(); ctx.stroke(); text(ctx, s, x, y + fs * 0.36, fs, { w: 700, fill: CUR, dir: 'ltr' }); }
/* ---------------- גרף ---------------- */
// C: [{f, col, lw, dash, show}] בין 1- ל־1 (או 0 ל־1 כש־base: 'zero'). now: איפה העכשיו, בין 0 ל־1. ahead: כמה רואים מההמשך
export function plot(ctx, g, C, now, { base = 'mid', ahead = 0, grid = 0, fs = 12, axis = 'זמן', neg = 0 } = {}) {
  rr(ctx, g.x, g.y, g.w, g.h, 8); ctx.fillStyle = '#081226'; ctx.fill(); ctx.strokeStyle = '#33476b'; ctx.lineWidth = 1; ctx.stroke();
  const px = g.x + 10, pw = g.w - 20, zero = base === 'mid', A = zero ? g.h * 0.41 : (g.h - fs * 1.7 - g.h * 0.12) / (1 + neg), y0 = zero ? g.y + g.h / 2 : g.y + g.h - fs * 1.7 - neg * A, X = (u) => px + pw * u, Y = (v) => y0 - A * v;
  ctx.strokeStyle = 'rgba(255,255,255,.1)'; for (let k = 1; k < grid; k++) { ctx.beginPath(); ctx.moveTo(X(k / grid), g.y + 4); ctx.lineTo(X(k / grid), g.y + g.h - 4); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px, y0); ctx.lineTo(px + pw, y0); ctx.stroke();
  text(ctx, axis, px + pw, (zero ? g.y + g.h : y0 + neg * A + fs * 1.7) - fs * 0.45, fs, { fill: SOFT, align: 'right', w: 600 });
  const N = Math.round(pw), line = (c, a, b, al) => { if (b <= a) return; ctx.save(); ctx.globalAlpha *= al * (c.show ?? 1); ctx.strokeStyle = c.col; ctx.lineWidth = c.lw ?? 3; ctx.lineJoin = 'round'; if (c.dash) ctx.setLineDash(c.dash); ctx.beginPath(); for (let k = 0; k <= N; k++) { const u = a + (b - a) * k / N; k ? ctx.lineTo(X(u), Y(c.f(u))) : ctx.moveTo(X(u), Y(c.f(u))); } ctx.stroke(); ctx.restore(); };
  for (const c of C) { if ((c.show ?? 1) < 0.01) continue; if (ahead) line(c, now, 1, ahead); line(c, 0, now, 1); }
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X(now), g.y + 4); ctx.lineTo(X(now), zero ? g.y + g.h - 4 : y0 + neg * A); ctx.stroke();
  for (const c of C) fade(ctx, c.show ?? 1, () => { ctx.fillStyle = c.col; ctx.strokeStyle = '#081226'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(now), Y(c.f(now)), 5.5, 0, TAU); ctx.fill(); ctx.stroke(); });
  return { X, Y, y0, A };
}
// מקרא: [[שם, צבע, הופעה, קו מקווקו]] בשורה אחת, מימין לשמאל
export function legend(ctx, x, y, w, items, fs) {
  const n = items.length, cw = w / n; items.forEach(([s, col, show = 1, dash], i) => fade(ctx, show, () => { const c = x + w - cw * (i + 0.5); ctx.strokeStyle = col; ctx.lineWidth = 3.5; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(c + cw * 0.5 - 24, y - fs * 0.35); ctx.lineTo(c + cw * 0.5 - 4, y - fs * 0.35); ctx.stroke(); ctx.setLineDash([]); text(ctx, s, c + cw * 0.5 - 29, y, fs, { w: 700, fill: col, align: 'right', max: cw - 32 }); }));
}
export function span(ctx, xa, xb, y, s, fs, show = 1, col = '#fff') { fade(ctx, show, () => { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xa, y - 6); ctx.lineTo(xa, y + 6); ctx.moveTo(xb, y - 6); ctx.lineTo(xb, y + 6); ctx.moveTo(xa, y); ctx.lineTo(xb, y); ctx.stroke(); pill(ctx, s, (xa + xb) / 2, y - 11, fs, { bg: col, fill: INK }); }); }
// תווית שנשארת בתוך הגרף
export function tag(ctx, g, s, x, y, px, o) { ctx.font = `600 ${px}px "IBM Plex Sans Hebrew", system-ui, "Segoe UI", Arial, sans-serif`; ctx.direction = 'rtl'; const w = Math.min(g.w - 12, ctx.measureText(s).width + px * 1.1); pill(ctx, s, clamp(x, g.x + w / 2 + 6, g.x + g.w - w / 2 - 6), y, px, { ...o, max: g.w - 12 }); }
/* ---------------- מקורות ---------------- */
export function acSource(ctx, x, y, r) { ctx.fillStyle = NIGHT; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.lineWidth = 2.5; ctx.beginPath(); for (let k = 0; k <= 24; k++) { const X = x - r * 0.6 + r * 1.2 * k / 24, Y = y - r * 0.38 * Math.sin(k / 24 * TAU); k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke(); }
// סוללה אנכית, הפלוס למעלה
export function battery(ctx, x, y, w, h) { rr(ctx, x - w * 0.22, y - h / 2 - 5, w * 0.44, 7, 2); ctx.fillStyle = '#c3cedd'; ctx.fill(); rr(ctx, x - w / 2, y - h / 2, w, h, 5); ctx.fillStyle = '#31435f'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#e5615f'; ctx.fillRect(x - w / 2, y - h / 2, w, h * 0.34); ctx.restore(); ctx.strokeStyle = '#c3cedd'; ctx.lineWidth = 2; rr(ctx, x - w / 2, y - h / 2, w, h, 5); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; const r = w * 0.2; ctx.beginPath(); ctx.moveTo(x - r, y - h * 0.33); ctx.lineTo(x + r, y - h * 0.33); ctx.moveTo(x, y - h * 0.33 - r); ctx.lineTo(x, y - h * 0.33 + r); ctx.moveTo(x - r, y + h * 0.3); ctx.lineTo(x + r, y + h * 0.3); ctx.stroke(); }
// מתג אופקי: k=0 פתוח, 1 סגור
export function toggle(ctx, x, y, w, k, col = '#fff') { ctx.fillStyle = NIGHT; ctx.fillRect(x - w / 2, y - 5, w, 10); for (const s of [-1, 1]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + s * w / 2, y, 5, 0, TAU); ctx.fill(); } const a = (1 - k) * 0.6; ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2 + w * Math.cos(a), y - w * Math.sin(a)); ctx.stroke(); }
export { clamp, ease, mix, rr, text, pill, fade, arrow, NIGHT, INK, SOFT };
