// הציורים המשותפים לשני הפרקים על לחיצת היד בטעינה: פני השקע, העמדה, התקע, הרכב והסקופ. קנבס, בלי ספריות ובלי גישה לדף.
import { clamp, ease, mix, rr, text, pill, fade, arrow, NIGHT, INK, SOFT } from '../../battery-volta/js/kit.js';
import { wire, dots, toggle, acSource, battery, resistor, CUR } from '../../rlc/js/parts.js';
import { on, ltr, F, isWide, title } from '../../rlc/js/story.js';
const TAU = Math.PI * 2;
export const CP = '#c3aeff', PP = '#6fe0ac', PE = '#a9d95b', PH = '#ff8f7d', NU = '#7fb0ff', DCC = '#ffa257', LINE = '#8fa0b8', PANEL = 'rgba(255,255,255,.07)';
export const volts = (v, d = 0) => ltr(`${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)} V`), amps = (a) => ltr(`${Math.round(a)} A`);
export const since = (s) => (s.still ? 99 : s.time - (s.x.t0 ?? -99));
export const band = (t, a, z, d = 0.4) => on(t, a, d) * (1 - on(t, z, d));

/* ---------------- השקע שברכב, במבט מלפנים ---------------- */
// המקומות לפי השרטוט של IEC 62196: ביחידות של חצי רוחב החלק העליון
export const PINS = { PP: [-0.29, -0.41, PP], CP: [0.29, -0.41, CP], L1: [-0.58, 0, PH], PE: [0, 0, PE], N: [0.58, 0, NU], L2: [-0.29, 0.51, PH], L3: [0.29, 0.51, PH] };
const DPINS = { 'DC−': [-0.44, 1.78], 'DC+': [0.44, 1.78] };
function shell(ctx, cx, cy, R) { const fl = 0.76, a0 = Math.asin(fl); ctx.beginPath(); ctx.arc(cx, cy, R, -a0, Math.PI + a0); ctx.closePath(); }
// hi: {שם: 0..1}. combo: 0..1, החלק התחתון של CCS2. gone: פינים שלא קיימים. mirror: פני התקע (נקבה), תמונת ראי של השקע
export function face(ctx, cx, cy, R, { hi = {}, combo = 0, gone = [], mirror = false, labels = true, base = 0.35, fs = 13 } = {}) {
  const m = mirror ? -1 : 1; ctx.lineWidth = Math.max(3, R * 0.06);
  if (combo > 0.01) fade(ctx, combo, () => { rr(ctx, cx - R * 0.98, cy + R * 1.27, R * 1.96, R * 1.02, R * 0.5); ctx.fillStyle = '#26374f'; ctx.fill(); ctx.strokeStyle = '#9fb2cc'; ctx.stroke(); });
  shell(ctx, cx, cy, R * 1.0); ctx.fillStyle = '#26374f'; ctx.fill(); ctx.strokeStyle = '#9fb2cc'; ctx.stroke();
  const pin = (k, x, y, r, col) => {
    const h = hi[k] ?? base, X = cx + m * x * R, Y = cy + y * R;
    if (gone.includes(k)) { ctx.setLineDash([4, 4]); ctx.strokeStyle = '#6f819d'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X, Y, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); return; }
    fade(ctx, h > base ? (h - base) / (1 - base) * 0.45 : 0, () => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X, Y, r * 1.28, 0, TAU); ctx.fill(); });
    fade(ctx, mix(0.45, 1, clamp((h - base) / (1 - base), 0, 1)), () => { ctx.fillStyle = mirror ? '#0f1c31' : col; ctx.beginPath(); ctx.arc(X, Y, r, 0, TAU); ctx.fill(); ctx.strokeStyle = mirror ? col : '#0f1c31'; ctx.lineWidth = mirror ? 3 : 1.5; ctx.stroke(); if (labels) text(ctx, k, X, Y + Math.min(fs, r * 0.95) * 0.36, Math.min(fs, r * 0.95), { w: 700, fill: mirror ? '#fff' : INK, dir: 'ltr', max: r * 1.85 }); });
  };
  for (const k in PINS) { const [x, y, c] = PINS[k]; pin(k, x, y, R * (k === 'PP' || k === 'CP' ? 0.165 : 0.235), c); }
  if (combo > 0.01) fade(ctx, combo, () => { for (const k in DPINS) pin(k, DPINS[k][0], DPINS[k][1], R * 0.34, DCC); });
}

/* ---------------- חלקים קטנים ---------------- */
export function lock(ctx, x, y, h, k) { const w = h * 0.82; ctx.strokeStyle = k > 0.5 ? '#fff' : SOFT; ctx.lineWidth = Math.max(2.2, h * 0.11); ctx.beginPath(); ctx.arc(x + (1 - k) * w * 0.5, y - h * 0.16, w * 0.3, Math.PI, 0); ctx.lineTo(x + w * 0.3 + (1 - k) * w * 0.5, y - h * 0.02); ctx.moveTo(x - w * 0.3 + (1 - k) * w * 0.5, y - h * 0.16); ctx.lineTo(x - w * 0.3 + (1 - k) * w * 0.5, y + (k > 0.5 ? 0 : -h * 0.06)); ctx.stroke(); rr(ctx, x - w / 2, y - h * 0.02, w, h * 0.55, 3); ctx.fillStyle = k > 0.5 ? '#fff' : SOFT; ctx.fill(); }
export function diode(ctx, x, y, r, ok = true) { ctx.fillStyle = ok ? '#fff' : '#ff7d6b'; ctx.strokeStyle = ctx.fillStyle; ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x - r, y + r); ctx.lineTo(x + r * 0.7, y); ctx.fill(); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + r * 0.8, y - r); ctx.lineTo(x + r * 0.8, y + r); ctx.stroke(); }
const vres = (ctx, x, y, len, col = '#ffb3a6') => { const w = len * 0.42; rr(ctx, x - w / 2, y - len / 2, w, len, 3); ctx.fillStyle = '#4a3222'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke(); };
const hres = (ctx, x, y, len, col = '#ffb3a6') => { const w = len * 0.42; rr(ctx, x - len / 2, y - w / 2, len, w, 3); ctx.fillStyle = '#4a3222'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke(); };
// מגע אנכי קטן (המתג שברכב): k=1 סגור
const vswitch = (ctx, x, y0, y1, k, col) => { ctx.fillStyle = NIGHT; ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; const L = y1 - y0, a = (1 - k) * 0.65; ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x + L * Math.sin(a), y1 - L * Math.cos(a)); ctx.stroke(); for (const y of [y0, y1]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, TAU); ctx.fill(); } };
const glow = (ctx, x, y, w, h, k, col = CUR) => fade(ctx, k * 0.9, () => { ctx.strokeStyle = col; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 9); ctx.stroke(); });
function panel(ctx, x, y, w, h, name, fs, col = '#fff') { rr(ctx, x, y, w, h, 10); ctx.fillStyle = PANEL; ctx.fill(); ctx.strokeStyle = '#4a5f86'; ctx.lineWidth = 1.5; ctx.stroke(); text(ctx, name, x + w / 2, y - fs * 0.45, fs, { w: 700, fill: col }); }
// התקע: k=1 מחובר
function plugBox(ctx, x, y, w, h, fs, { k, lk, live, lockY = 0.7 }) {
  rr(ctx, x, y, w, h, 9); ctx.fillStyle = '#31435f'; ctx.fill(); ctx.strokeStyle = live > 0.5 ? CUR : '#a9b8cf'; ctx.lineWidth = live > 0.5 ? 3.5 : 2; ctx.stroke(); text(ctx, 'תקע', x + w / 2, y + h + fs * 1.15, fs * 0.95, { w: 700, fill: '#fff' });
  fade(ctx, k, () => lock(ctx, x + w / 2, y + h * lockY, fs * 1.25, lk));
}
// שורת "יש מתח / אין מתח": תמיד באותו מקום, מעל התקע
export function lamp(ctx, x, y, fs, live, max) { pill(ctx, live > 0.5 ? 'יש מתח בתקע' : 'אין מתח בתקע', x, y, fs, { bg: live > 0.5 ? CUR : '#31435f', fill: live > 0.5 ? INK : '#fff', w: 700, max }); }

/* ---------------- הסקופ על קו CP ---------------- */
// at(t): המצב על הקו (model.cp). tm: העכשיו. win: כמה שניות רואים. per: זמן מחזור מצויר. ripple: הודעות שרוכבות על הגל
export function scope(ctx, g, fs, at, tm, { win = 5, per = 0.8, ripple = () => 0, marks = [12, 9, 6, 0, -12], mute = false } = {}) {
  rr(ctx, g.x, g.y, g.w, g.h, 9); ctx.fillStyle = '#081226'; ctx.fill(); ctx.strokeStyle = '#33476b'; ctx.lineWidth = 1; ctx.stroke();
  const lw = fs * 2.5, x0 = g.x + lw, W = g.w - lw - 10, Y = (v) => g.y + g.h * 0.09 + (13.2 - v) / 26.4 * g.h * 0.82, c = at(tm), now = Math.round(c.hi);
  for (const v of marks) { const act = now === v || (v === -12 && c.pwm && c.lo < -11.4); ctx.strokeStyle = act ? 'rgba(195,174,255,.55)' : 'rgba(255,255,255,.13)'; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x0, Y(v)); ctx.lineTo(x0 + W, Y(v)); ctx.stroke(); ctx.setLineDash([]); text(ctx, v < 0 ? `−${-v}` : `${v}`, x0 - 7, Y(v) + fs * 0.33, fs * 0.9, { w: act ? 700 : 400, fill: act ? CP : SOFT, align: 'right', dir: 'ltr' }); }
  ctx.strokeStyle = CP; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.beginPath(); let prev = null; const n = Math.round(W * 2);
  for (let i = 0; i <= n; i++) { const t = tm - win * (1 - i / n), q = at(t), ph = ((t / per) % 1 + 1) % 1, r = ripple(t), v = (q.pwm ? (ph < q.duty / 100 ? q.hi : q.lo) : q.hi) + (r ? r * 1.1 * Math.sin(t * 95) * (0.55 + 0.45 * Math.sin(t * 9)) : 0), x = x0 + W * i / n; if (prev === null) ctx.moveTo(x, Y(v)); else { if (Math.abs(v - prev) > 4) ctx.lineTo(x, Y(prev)); ctx.lineTo(x, Y(v)); } prev = v; }
  ctx.stroke(); ctx.fillStyle = CP; ctx.beginPath(); ctx.arc(x0 + W, Y(prev), 4.5, 0, TAU); ctx.fill();
  if (!mute) text(ctx, 'קו \u2066CP\u2069, בוולט', g.x + 2, g.y - fs * 0.5, fs * 0.95, { w: 600, fill: CP, align: 'left' });
  return { Y, x0, W };
}
export const C_P = ltr('CP'), P_P = ltr('PP');
export const STATE = { A: 'לא מחובר', B: 'מחובר', C: 'מבקש לטעון', E: 'קצר' };
export function stateChip(ctx, x, y, fs, c, max) { pill(ctx, `${volts(c.hi)}, ${c.say ?? STATE[c.name]}`, x, y, fs, { bg: CP, fill: INK, w: 700, max }); }

/* ---------------- העמדה, הכבל והרכב: זרם חילופין ---------------- */
export function acLayout(b, fs, bottom = 0.34) { const top = b.y + fs * 2.3, H = b.h - fs * 2.3 - 8, w = Math.min(b.w - 16, 760), x = b.x + b.w / 2 - w / 2, hs = H * bottom; return { p: { x, y: top + fs * 2.9, w, h: H - hs - fs * 5 }, g: { x, y: top + H - hs, w, h: hs }, lampY: top + fs * 0.95 }; }
// st: {plug, lock, s2, k (מגעני העמדה), i (זרם), cp (model.cp), dim: {power, cp}}. mv: התקדמות הזרם
export function acBridge(ctx, p, fs, st, mv) {
  const S = { x: p.x, w: p.w * 0.265 }, C = { x: p.x + p.w * 0.505, w: p.w * 0.495 }, yL = p.y + p.h * 0.2, yC = p.y + p.h * 0.52, yE = p.y + p.h * 0.93, pw = p.w * 0.1, gap = (1 - st.plug) * p.w * 0.07, px = C.x - pw - gap, f = fs * 0.88, live = st.k * 1, dp = st.dim?.power ?? 1, dc = st.dim?.cp ?? 1;
  panel(ctx, S.x, p.y, S.w, p.h, 'עמדה', fs); panel(ctx, C.x, p.y, C.w, p.h, 'רכב', fs);
  // הארקה
  wire(ctx, [[S.x + 8, yE], [px + pw / 2, yE]], PE, 3); wire(ctx, [[C.x, yE], [C.x + C.w - 8, yE]], PE, 3); if (gap < 2) wire(ctx, [[px, yE], [C.x + 2, yE]], PE, 3);
  text(ctx, 'הארקה', S.x + S.w - 6, yE - fs * 0.45, f, { w: 600, fill: PE, align: 'right' });
  // החשמל
  fade(ctx, dp, () => {
    const r = Math.min(S.w * 0.13, p.h * 0.1), sx = S.x + r + 7, kx = S.x + S.w * 0.66, kw = Math.min(S.w * 0.28, p.h * 0.26), cw = C.w * 0.36, ch = p.h * 0.21, hx = C.x + C.w * 0.14, bx = C.x + C.w * 0.84, col = live > 0.5 ? CUR : LINE;
    wire(ctx, [[sx + r, yL], [kx - kw / 2, yL]], CUR, 4); wire(ctx, [[kx + kw / 2, yL], [px + pw / 2, yL]], col, 4); wire(ctx, [[C.x, yL], [hx, yL]], gap < 2 ? col : LINE, 4); if (gap < 2) wire(ctx, [[px, yL], [C.x + 2, yL]], col, 4);
    acSource(ctx, sx, yL, r); toggle(ctx, kx, yL, kw, st.k); text(ctx, 'מגענים', kx, yL + fs * 1.35, f, { w: 600, fill: live > 0.5 ? '#fff' : SOFT, max: S.w * 0.62 });
    wire(ctx, [[hx + cw, yL], [bx - 13, yL]], st.i > 0.05 ? CUR : LINE, 4); rr(ctx, hx, yL - ch / 2, cw, ch, 7); ctx.fillStyle = '#31435f'; ctx.fill(); ctx.strokeStyle = st.i > 0.05 ? CUR : '#a9b8cf'; ctx.lineWidth = 2; ctx.stroke(); text(ctx, 'מטען', hx + cw / 2, yL + f * 0.35, f, { w: 700 });
    battery(ctx, bx, yL + 2, Math.min(26, C.w * 0.17), ch * 1.1);
    if (st.i > 0.02) { const A = Math.sin(mv * 2.2) * 11; dots(ctx, [[sx + r, yL], [hx, yL]], A, { gap: 18, r: 3.6, show: st.i }); dots(ctx, [[hx + cw, yL], [bx - 13, yL]], mv * 30, { gap: 16, r: 3.6, show: st.i }); }
  });
  // קו CP
  fade(ctx, dc, () => {
    const c = st.cp, cut = st.cut ?? 0, bxw = S.w * 0.36, rx = S.x + S.w * 0.68, rl = S.w * 0.3, n1 = C.x + C.w * 0.43, n2 = C.x + C.w * 0.9, dx = C.x + C.w * 0.14, rLen = (yE - yC) * 0.5, ry = yE - (yE - yC) * 0.38;
    wire(ctx, [[S.x + 6 + bxw, yC], [px + pw / 2, yC]], CP, 3); wire(ctx, [[C.x, yC], [n2, yC]], CP, 3); if (gap < 2) wire(ctx, [[px, yC], [C.x + 2, yC]], CP, 3);
    if (cut > 0.05) { const xx = (S.x + S.w + px) / 2; ctx.fillStyle = NIGHT; ctx.fillRect(xx - 9 * cut, yC - 6, 18 * cut, 12); for (const q of [-1, 1]) { ctx.strokeStyle = '#ff7d6b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xx + q * 9, yC - 6); ctx.lineTo(xx + q * 5, yC + 6); ctx.stroke(); } }
    rr(ctx, S.x + 6, yC - fs * 0.95, bxw, fs * 1.9, 6); ctx.fillStyle = '#31435f'; ctx.fill(); ctx.strokeStyle = CP; ctx.lineWidth = 2; ctx.stroke(); text(ctx, ltr('12 V'), S.x + 6 + bxw / 2, yC + f * 0.35, f, { w: 700, dir: 'ltr', max: bxw - 6 });
    hres(ctx, rx, yC, rl); text(ctx, ltr('1 kΩ'), rx, yC - rl * 0.21 - fs * 0.5, f * 0.95, { w: 600, fill: '#ffb3a6', dir: 'ltr' });
    wire(ctx, [[n1, yC], [n1, yE]], CP, 3); vres(ctx, n1, ry, rLen); diode(ctx, dx, yC, Math.min(8, C.w * 0.055), !st.badDiode);
    text(ctx, ltr('2.74 kΩ'), n1 - rLen * 0.21 - 5, ry + f * 0.35, f * 0.95, { w: 600, fill: '#ffb3a6', align: 'right', dir: 'ltr', max: n1 - C.x - rLen * 0.21 - 9 });
    const sw = (yE - yC) * 0.3; fade(ctx, mix(0.5, 1, st.s2), () => { wire(ctx, [[n2, yC + sw], [n2, yE]], st.s2 > 0.5 ? CP : LINE, 3); vres(ctx, n2, ry + (yE - yC) * 0.05, rLen * 0.9); text(ctx, ltr('1.3 kΩ'), n2 - rLen * 0.19 - 5, ry + (yE - yC) * 0.05 + f * 0.35, f * 0.95, { w: 600, fill: '#ffb3a6', align: 'right', dir: 'ltr', max: n2 - n1 - rLen * 0.42 - 8 }); }); vswitch(ctx, n2, yC + 1, yC + sw, st.s2, '#fff');
    text(ctx, 'מתג', n2 - fs * 0.6, yC - fs * 0.5, f * 0.95, { w: 600, fill: st.s2 > 0.5 ? '#fff' : SOFT });
    if (st.short > 0.05) fade(ctx, st.short, () => { const X = C.x + C.w * 0.06; wire(ctx, [[X, yC], [X, yE]], '#ff7d6b', 5); });
    text(ctx, 'CP', (S.x + S.w + px) / 2, yC - fs * 0.5, f, { w: 700, fill: CP, dir: 'ltr' });
  });
  plugBox(ctx, px, p.y + p.h * 0.06, pw, p.h * 0.94, fs, { k: st.plug, lk: st.lock ?? 0, live });
  // הקווים נראים גם בתוך התקע
  for (const [y, col, w] of [[yL, live > 0.5 ? CUR : LINE, 4], [yC, CP, 3], [yE, PE, 3]]) { wire(ctx, [[px + 3, y], [px + pw - 3, y]], col, w); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px + pw - 2, y, 4.5, 0, TAU); ctx.fill(); }
  return { S, C, px, pw, yL, yC, yE, mid: px + pw / 2 };
}
export { clamp, ease, mix, rr, text, pill, fade, arrow, wire, dots, toggle, battery, hres, vres, panel, plugBox, glow, NIGHT, INK, SOFT, CUR, on, ltr, F, isWide, title };
