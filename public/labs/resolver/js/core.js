// הבסיס המשותף לשני הפרקים על הרזולבר: זמן, סצנות, זווית הציר והציורים של הרזולבר ושל המנוע. קנבס, בלי ספריות ובלי גישה לדף.
import { clamp, ease, mix, rr, text, pill, fade, arrow, NIGHT, INK, SOFT } from '../../battery-volta/js/kit.js';
import { TAU, RAD, LOBES, PAIRS, wrap, shape, tooth, coils, phases, slot } from './model.js';
export const EXC = '#ffd34d', SIN = '#5fd39a', COS = '#b9a2ff', FIELD = '#ff9d4a', NORTH = '#e5615f', SOUTH = '#5b93ea', STEEL = '#c3cedd', STEEL2 = '#8fa0b8', PINK = '#ff9ad5';
export const at = (t, a, d = 0.5) => ease((t - a) / d);
export const pt = (cx, cy, r, a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
export const num = (v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace('-', '−');

export class Story {
  constructor(def, still = false) { this.def = def; this.still = still; this.time = 0; this.hist = []; this.a = 0; this.start(def.order[0]); this.playing = false; }
  start(m) { this.mode = m; this.t = 0; this.free = false; this.spin = false; this.x = { ...(this.def.init?.[m] ?? {}) }; this.a = this.def.angle?.[m]?.(0, this) ?? 0; this.hist = []; this.pick = 0; }
  cue(m = this.mode) { return this.def.cues[m] ?? { dur: 12, s: [0, 2, 4, 6, 8, 10, 12], c: [0, 2, 4, 6, 8, 10, 12] }; }
  len(m = this.mode) { return this.cue(m).dur + (this.def.hold[m] ?? 1.2); }
  command(c) {
    if (c.startsWith('a:')) { this.goFree(); this.spin = false; this.a = +c.slice(2) * RAD; return; }
    if (c === 'spin') { const on = !(this.free && this.spin); this.goFree(); this.spin = on && !this.still; return; }
    if (this.def.act?.(this, c)) return;
    if (!this.def.order.includes(c)) return;
    this.start(c); this.playing = !this.still;
    if (this.still) { this.t = this.cue(c).dur * (this.def.stillAt?.[c] ?? 1); this.a = this.def.angle?.[c]?.(this.t, this) ?? 0; }
  }
  goFree() { if (!this.free) { this.free = true; this.spin = false; this.t = Math.max(this.t, this.cue().dur); } this.playing = !this.still; }
  get done() { return !this.free && this.t >= this.len(); }
  get state() { return `${this.mode}|${this.free}|${this.spin}|${JSON.stringify(this.x)}`; }
  play(on) { if (on && this.done) return this.command(this.mode); this.playing = on; }
  tap(L, x, y) { this.def.tap?.(this, L, x, y); return 0; }
  update(dt) {
    this.time += dt; if (!this.playing) return;
    if (this.free) { if (this.spin) this.a += dt * 0.9; } else { this.t = Math.min(this.t + dt, this.len()); this.a = this.def.angle?.[this.mode]?.(this.t, this) ?? this.a; if (this.t >= this.len()) this.playing = false; }
    this.hist.push([this.time, this.a]); while (this.hist.length > 2 && this.time - this.hist[0][0] > 6) this.hist.shift();
  }
}
export const layout = (W, H) => ({ W, H, wide: W > H * 1.2, stage: { x: 6, y: 4, w: W - 12, h: H - 8 } });
export function frame(def, ctx, W, H, s) {
  const L = layout(W, H), b = L.stage; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.save(); rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fillStyle = NIGHT; ctx.fill(); ctx.clip(); def.scenes[s.mode](ctx, b, s, L, b.w / 2 + b.x); ctx.restore(); return L;
}

/* ---------------- הרזולבר מלפנים ---------------- */
// hi: 0..1 לכל חלק (exc, sin, cos, rotor, ring). off: סליל שלא עובד. car: הגל המהיר עכשיו, בין 1 ל־־1
export function resolver(ctx, cx, cy, R, { a = 0, n = LOBES, hi = {}, car = 1, flux = 1, off = '', plain = false } = {}) {
  const N = 4 * n, tip = R * 0.54, yoke = R * 0.83, H = (k) => hi[k] ?? 1, w = TAU / N * tip * 0.5;
  ctx.save(); ctx.globalAlpha *= mix(0.35, 1, H('ring')); ctx.fillStyle = '#54657f'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.arc(cx, cy, yoke, 0, TAU, true); ctx.fill(); ctx.strokeStyle = '#a9b8cf'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke(); ctx.restore();
  for (let k = 0; k < N; k++) {
    const t = tooth(k, n), near = (1 + shape(t.phi, a, n)) / 2, glow = flux * Math.abs(car) * (0.12 + 0.88 * near);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-t.phi);
    ctx.globalAlpha *= mix(0.35, 1, H('ring')); rr(ctx, tip, -w / 2, yoke - tip + 2, w, 1.5); ctx.fillStyle = '#54657f'; ctx.fill(); rr(ctx, tip, -w * 0.85, R * 0.05, w * 1.7, 1.5); ctx.fill();
    if (!plain && flux > 0) { ctx.globalAlpha = glow; ctx.fillStyle = EXC; rr(ctx, tip, -w * 0.28, yoke - tip, w * 0.56, 2); ctx.fill(); ctx.globalAlpha = 1; }
    const coil = (x, len, col, h, dead) => { ctx.save(); ctx.globalAlpha *= mix(0.16, 1, h); for (const q of [-1, 1]) { rr(ctx, x, q > 0 ? w * 0.56 : -w * 0.56 - w * 0.52, len, w * 0.52, 2); ctx.fillStyle = dead ? '#3b4b68' : col; ctx.fill(); } ctx.restore(); };
    coil(R * 0.70, R * 0.115, EXC, H('exc'), off === 'exc'); coil(R * 0.595, R * 0.085, t.coil === 'sin' ? SIN : COS, H(t.coil), off === t.coil);
    ctx.restore();
  }
  // הפלדה שעל הציר
  ctx.save(); ctx.globalAlpha *= mix(0.3, 1, H('rotor')); ctx.beginPath(); const r0 = R * 0.425, r1 = R * 0.083; for (let i = 0; i <= 120; i++) { const p = i / 120 * TAU, [x, y] = pt(cx, cy, r0 + r1 * shape(p, a, n), p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath();
  ctx.fillStyle = STEEL; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  shaft(ctx, cx, cy, R * 0.15, a); ctx.restore();
}
export function shaft(ctx, cx, cy, r, a) { ctx.fillStyle = '#3c4c66'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill(); const [x, y] = pt(cx, cy, r * 0.62, a); ctx.fillStyle = PINK; ctx.beginPath(); ctx.arc(x, y, r * 0.26, 0, TAU); ctx.fill(); }

/* ---------------- המנוע מלפנים ---------------- */
// lead: הזווית המכנית של השדה לפני המגנטים. field: 0..1. cur: 0..1 עוצמת הזרמים
const UVW = ['#ffd34d', '#5fd39a', '#b9a2ff'];
export function motor(ctx, cx, cy, R, { a = 0, lead = Math.PI / 4, field = 1, cur = 1, mag = 1, coil = 1, arrows = 1, arcs = 1, fa } = {}) {
  const inn = R * 0.64, f = fa ?? a + lead, I = phases(PAIRS * f), rr0 = R * 0.57;
  ctx.fillStyle = '#54657f'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.arc(cx, cy, inn, 0, TAU, true); ctx.fill(); ctx.strokeStyle = '#a9b8cf'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  for (let k = 0; k < 12; k++) {
    const q = slot(k), i = I[q.ph] * q.sign * cur, [x, y] = pt(cx, cy, R * 0.8, q.phi), r = R * 0.105;
    ctx.save(); ctx.globalAlpha *= coil; ctx.fillStyle = NIGHT; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.save(); ctx.globalAlpha *= 0.22 + 0.78 * Math.abs(i); ctx.fillStyle = UVW[q.ph]; ctx.beginPath(); ctx.arc(x, y, r * 0.9, 0, TAU); ctx.fill(); ctx.restore();
    if (Math.abs(i) > 0.25) { ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = Math.max(1.2, r * 0.18); if (i > 0) { ctx.beginPath(); ctx.arc(x, y, r * 0.24, 0, TAU); ctx.fill(); } else { ctx.beginPath(); for (const z of [1, -1]) { ctx.moveTo(x - r * 0.4, y - z * r * 0.4); ctx.lineTo(x + r * 0.4, y + z * r * 0.4); } ctx.stroke(); } } ctx.restore();
  }
  ctx.fillStyle = STEEL2; ctx.beginPath(); ctx.arc(cx, cy, rr0, 0, TAU); ctx.fill();
  for (let k = 0; k < 2 * PAIRS; k++) {
    const p = a + k * Math.PI / PAIRS, north = k % 2 === 0, d = Math.PI / PAIRS * 0.36; ctx.save(); ctx.globalAlpha *= mix(0.4, 1, mag); ctx.fillStyle = north ? NORTH : SOUTH; ctx.beginPath(); ctx.arc(cx, cy, rr0 * 0.96, -p - d, -p + d); ctx.arc(cx, cy, rr0 * 0.72, -p + d, -p - d, true); ctx.closePath(); ctx.fill();
    const [x, y] = pt(cx, cy, rr0 * 0.84, p); text(ctx, north ? 'N' : 'S', x, y + R * 0.045, R * 0.13, { w: 700, dir: 'ltr' }); ctx.restore();
  }
  // השדה של הסטטור: קשתות על הצד הפנימי. קוטב S של הסטטור מושך את ה־N של הרוטור
  if (field * arcs > 0.01) for (let k = 0; k < 2 * PAIRS; k++) { const p = f + k * Math.PI / PAIRS, d = Math.PI / PAIRS * 0.34; ctx.save(); ctx.globalAlpha *= field * arcs; ctx.strokeStyle = k % 2 ? NORTH : SOUTH; ctx.lineWidth = R * 0.05; ctx.beginPath(); ctx.arc(cx, cy, inn * 0.985, -p - d, -p + d); ctx.stroke(); ctx.restore(); }
  shaft(ctx, cx, cy, R * 0.13, a);
  if (arrows) { const A = (p, col, l) => { const [x0, y0] = pt(cx, cy, R * 0.17, p), [x1, y1] = pt(cx, cy, l, p); arrow(ctx, x0, y0, x1, y1, col, Math.max(2.5, R * 0.035), Math.max(8, R * 0.11)); }; A(a, '#fff', rr0 * 0.72); fade(ctx, field, () => A(f, FIELD, inn * 1.02)); }
}
export const carrier = (s) => Math.sin(s.time * 7);
// מד אחד: פס בין 1- ל־1 עם מספר
export function meter(ctx, x, y, w, fs, name, v, col, k = 1) {
  const h = fs * 0.62, m = x + w / 2; text(ctx, name, x + w, y, fs, { w: 700, fill: col, align: 'right' }); text(ctx, num(v), x, y, fs, { w: 700, fill: col, align: 'left', dir: 'ltr' });
  const yy = y + fs * 0.45; rr(ctx, x, yy, w, h, h / 2); ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fill(); const q = v * k * w / 2; if (Math.abs(q) > 1) { rr(ctx, Math.min(m, m + q), yy, Math.abs(q), h, 2); ctx.fillStyle = col; ctx.fill(); } ctx.fillStyle = '#fff'; ctx.fillRect(m - 0.75, yy - 3, 1.5, h + 6);
}
// סקופ: שלושה ערוצים, החלון האחרון של 5 שניות. amp: 0..1 לכל ערוץ
export const CARRIER = 15;
export function scope(ctx, x, y, w, h, s, { amp = { exc: 1, sin: 1, cos: 1 }, env = 0, shift = 0, fs = 13, show = 1, n = LOBES } = {}) {
  const WIN = 5, rows = [['exc', 'עירור', EXC], ['sin', 'סינוס', SIN], ['cos', 'קוסינוס', COS]], lab = fs * 4.1, gw = w - lab - 6, rh = h / 3;
  rr(ctx, x, y, w, h, 8); ctx.fillStyle = '#081226'; ctx.fill(); ctx.strokeStyle = '#33476b'; ctx.lineWidth = 1; ctx.stroke();
  const H = s.hist.length > 2 && !s.still ? s.hist : null, N = Math.max(160, Math.round(gw / 0.9));
  rows.forEach(([k, nm, col], i) => {
    const my = y + rh * (i + 0.5), A = rh * 0.38; text(ctx, nm, x + w - 8, my + fs * 0.35, fs, { w: 700, fill: col, align: 'right', max: lab - 8 }); ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 6, my); ctx.lineTo(x + 6 + gw, my); ctx.stroke(); if (i) { ctx.beginPath(); ctx.moveTo(x, y + rh * i); ctx.lineTo(x + w, y + rh * i); ctx.stroke(); }
    let j = 0; const P = []; for (let q = 0; q <= N * show; q++) { const u = q / N, tm = s.time - WIN * (1 - u); let a; if (H) { if (tm < H[0][0]) continue; while (j < H.length - 2 && H[j + 1][0] < tm) j++; const [t0, a0] = H[j], [t1, a1] = H[j + 1]; a = a0 + (a1 - a0) * clamp((tm - t0) / Math.max(1e-6, t1 - t0), 0, 1); } else a = s.still ? s.a - TAU * (1 - u) / 2 : s.a; const c = coils(a + shift, n), e = (k === 'exc' ? 1 : c[k]) * (typeof amp[k] === 'function' ? amp[k](tm) : amp[k]); P.push([x + 6 + gw * u, e, e * Math.sin(tm * CARRIER)]); }
    if (P.length < 2) return; const L = (f, lw, a = 1, dash) => { ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.beginPath(); P.forEach((p, z) => (z ? ctx.lineTo(p[0], my - A * f(p)) : ctx.moveTo(p[0], my - A * f(p)))); ctx.stroke(); ctx.restore(); };
    if (env > 0.01 && k !== 'exc') { L((p) => p[1], 2, env * 0.9, [5, 4]); L((p) => -p[1], 1, env * 0.45, [5, 4]); } L((p) => p[2], 1.9);
  });
}
// עיגול הזווית: הקוסינוס לרוחב, הסינוס לגובה, והחץ הוא הזווית החשמלית
export function dial(ctx, cx, cy, R, e, k = 1, fs = 13, show = 1) {
  ctx.strokeStyle = '#4a5f86'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke(); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
  const c = Math.cos(e) * R * k, q = Math.sin(e) * R * k; fade(ctx, show, () => { ctx.lineWidth = 3.5; ctx.strokeStyle = COS; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + c, cy); ctx.stroke(); ctx.strokeStyle = SIN; ctx.beginPath(); ctx.moveTo(cx + c, cy); ctx.lineTo(cx + c, cy - q); ctx.stroke();
    if (R * k > 6) arrow(ctx, cx, cy, cx + c, cy - q, '#fff', 3, 10); ctx.strokeStyle = PINK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, R * 0.3, 0, -wrap(e), true); ctx.stroke(); });
}
export { clamp, ease, mix, rr, text, pill, fade, arrow, NIGHT, INK, SOFT, TAU, RAD, LOBES, PAIRS, wrap, coils };
