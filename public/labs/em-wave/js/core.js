// הבסיס המשותף לשלושת הפרקים על גלים אלקטרומגנטיים וקרינה: זמן, סצנות, סרגל התדרים שבתחתית, והגל בשלושה ממדים.
// כלי הציור הכלליים (טקסט, תוויות, חצים, אלקטרון): ../../battery-volta/js/kit.js. הסיפור של כל פרק ב־js/scenes.js שלו.
import { clamp, ease, mix, rr, text, pill, fade, arrow, electron, ltr, INK, NIGHT, SOFT, BLUE, MUTED, E_COL } from '../../battery-volta/js/kit.js';
export { clamp, ease, mix, rr, text, pill, fade, arrow, electron, ltr, INK, NIGHT, SOFT, BLUE, MUTED, E_COL };
// שני הצבעים שנשארים קבועים בכל הפרקים: שדה חשמלי אדום, שדה מגנטי כחול
export const EF = '#ff8a73', BF = '#62c4ff', GOOD = '#6fd6a0', BAD = '#ff6d5a';
export const C0 = 299792458;
export const at = (t, a, d = 0.5) => ease((t - a) / d);

/* ---------- סרגל התדרים. הציר: לוגריתם של התדר בהרץ ---------- */
const lg = Math.log10, F = (m) => lg(C0 / m);                 // אורך גל במטרים -> מקום על הציר
export const LO = 0.9, HI = 21.3, ION = F(100e-9), MAINS = lg(50);
export const BANDS = [
  { id: 'mains', name: 'רשת החשמל', s: 'חשמל', a: 1.25, b: 2.15, col: '#8fa3c4', row: 1, len: 'אורך גל של כ־6,000 ק"מ', src: 'כבלים ומכשירי חשמל, 50 הרץ', use: 'ליד המקור אלה שדות, ולא גל שיוצא לדרך', ion: 0 },
  { id: 'radio', name: 'גלי רדיו', s: 'רדיו', a: 4, b: 9, col: '#d9594c', row: 0, len: 'קילומטרים עד 30 ס"מ', src: 'זרם שמשתנה באנטנה', use: 'ברכב: רדיו, שלט, חיישני לחץ בצמיגים', ion: 0 },
  { id: 'micro', name: 'גלי מיקרו', s: 'מיקרו', a: 9, b: F(1e-3), col: '#e08a2e', row: 1, len: '30 ס"מ עד מילימטר', src: 'משדרים אלקטרוניים', use: 'ברכב: מכ"ם, Bluetooth, GPS', ion: 0 },
  { id: 'ir', name: 'אינפרה אדום', s: 'אינפרה', a: F(1e-3), b: F(700e-9), col: '#b8405e', row: 0, len: 'מילימטר עד 700 ננומטר', src: 'כל גוף חם', use: 'במוסך: מצלמה תרמית ומד חום', ion: 0 },
  { id: 'light', name: 'אור נראה', s: 'אור', a: F(700e-9), b: F(400e-9), col: '#f2d43d', row: 1, len: '700 עד 400 ננומטר', src: 'השמש, נורות ולדים', use: 'הפס היחיד שהעין רואה', ion: 0 },
  { id: 'uv', name: 'אולטרה סגול', s: 'סגול', a: F(400e-9), b: F(10e-9), col: '#8a63d2', row: 0, len: '400 עד 10 ננומטר', src: 'השמש, ומנורות מיוחדות', use: 'גורם לכוויות שמש. רק הקצה הגבוה שלו מיינן', ion: 0.5 },
  { id: 'x', name: 'קרני רנטגן', s: 'רנטגן', a: F(10e-9), b: F(0.01e-9), col: '#3f9fc9', row: 1, len: '10 ננומטר עד מאית הננומטר', src: 'שפופרת רנטגן', use: 'צילום של הגוף, ושל תאי סוללה במפעל', ion: 1 },
  { id: 'gamma', name: 'קרינת גמא', s: 'גמא', a: F(0.01e-9), b: HI - 0.15, col: '#3aa06a', row: 0, len: 'פחות ממאית הננומטר', src: 'גרעין האטום', use: 'טיפול בסרטן ובדיקות בתעשייה', ion: 1 },
];
export const BAND = Object.fromEntries(BANDS.map((b) => [b.id, b]));
export function layout(W, H) {
  const pad = W < 560 ? 8 : 16, wide = W >= 640, rh = clamp(H * 0.19, 74, 104), ry = H - pad - rh;
  return { W, H, pad, wide, rx: pad + 4, rw: W - 2 * pad - 8, ry, rh, stage: { x: pad, y: pad, w: W - 2 * pad, h: ry - pad - 8 } };
}
export const rx = (L, f) => L.rx + ((f - LO) / (HI - LO)) * L.rw;
const barY = (L) => [L.ry + L.rh * 0.27, L.rh * 0.25];
export function hit(L, x, y) { if (y < L.ry) return null; let best = null, d = 15; for (const b of BANDS) { const a = rx(L, b.a), z = rx(L, b.b), k = x < a ? a - x : x > z ? x - z : -1; if (k < d) { d = k; best = b.id; } } return best; }
// lit: שם התחום -> עוצמה. mark: מקום הסמן על הציר. ion: עוצמת הקו של היינון
export function drawRuler(ctx, L, { lit = {}, mark = null, ion = 0 }, time, pick) {
  const [y, h] = barY(L), fs = clamp(L.rh * 0.15, 11.5, 15), any = Object.values(lit).some((v) => v > 0.05);
  rr(ctx, L.rx - 4, y - 2, L.rw + 8, h + 4, 7); ctx.fillStyle = '#e7ecf5'; ctx.fill();
  for (const b of BANDS) {
    const k = Math.max(lit[b.id] ?? 0, pick === b.id ? 1 : 0), a = rx(L, b.a), w = Math.max(3.5, rx(L, b.b) - a);
    ctx.globalAlpha = any || pick ? mix(0.38, 1, k) : 0.85;
    if (b.id === 'light') { const g = ctx.createLinearGradient(a, 0, a + w, 0); ['#e2383f', '#f2d43d', '#37b36b', '#3f6fe0', '#8446c9'].forEach((c, i) => g.addColorStop(i / 4, c)); ctx.fillStyle = g; } else ctx.fillStyle = b.col;
    ctx.fillRect(a + 0.5, y, w - 1, h); ctx.globalAlpha = 1;
    if (k > 0.05) { ctx.globalAlpha = k; rr(ctx, a - 1.5, y - 3, w + 3, h + 6, 4); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); ctx.globalAlpha = 1; }
    const cx = clamp(a + w / 2, L.rx + 14, L.rx + L.rw - 14), ly = b.row ? y + h + fs * 1.12 : y - fs * 0.45;
    text(ctx, L.wide ? b.name : b.s, cx, ly, fs * (L.wide && ['light', 'uv', 'ir'].includes(b.id) ? 0.9 : 1), { w: k > 0.5 ? 700 : 400, fill: k > 0.5 ? INK : MUTED });
  }
  const yb = L.ry + L.rh - fs * 0.25;
  text(ctx, 'תדר נמוך, גל ארוך', L.rx - 2, yb, fs * 0.95, { align: 'left', fill: MUTED }); text(ctx, 'תדר גבוה, גל קצר', L.rx + L.rw + 2, yb, fs * 0.95, { align: 'right', fill: MUTED });
  arrow(ctx, L.rx + L.rw * 0.37, yb - fs * 0.3, L.rx + L.rw * 0.63, yb - fs * 0.3, '#7f8ca0', 1.6, 7);
  if (ion > 0.01) fade(ctx, ion, () => { const x = rx(L, ION); ctx.strokeStyle = '#b3261e'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x, y + h + 6); ctx.stroke(); ctx.setLineDash([]); });
  if (mark !== null) { const x = clamp(rx(L, mark), L.rx, L.rx + L.rw), g = 1 + 0.12 * Math.sin(time * 5); ctx.fillStyle = '#14223a'; ctx.beginPath(); ctx.moveTo(x, y + 3); ctx.lineTo(x - 7 * g, y - 9 * g); ctx.lineTo(x + 7 * g, y - 9 * g); ctx.fill(); ctx.fillRect(x - 1, y, 2, h + 2); }
}
export function wrap(ctx, s, px, w, max) { ctx.font = `${w} ${px}px "IBM Plex Sans Hebrew", system-ui, "Segoe UI", Arial, sans-serif`; const L = ['']; for (const q of s.split(' ')) { const n = `${L[L.length - 1]} ${q}`.trim(); if (ctx.measureText(n).width > max && L[L.length - 1]) L.push(q); else L[L.length - 1] = n; } return L; }
// כמה שורות ממורכזות. מחזיר את הגובה
export function lines(ctx, s, x, y, px, max, o = {}) { const L = wrap(ctx, s, px, o.w ?? 400, max); L.forEach((l, i) => text(ctx, l, x, y + i * px * 1.32, px, o)); return L.length * px * 1.32; }
function pickCard(ctx, b, id) {
  const e = BAND[id], f = clamp(b.h * 0.042, 13.5, 17), h = f * 7.4, y = b.y + b.h - h - 6, R = b.x + b.w - 18, o = { align: 'right', fill: INK, max: b.w - 36 };
  rr(ctx, b.x + 6, y, b.w - 12, h, 10); ctx.fillStyle = '#fff'; ctx.fill(); ctx.fillStyle = e.col; rr(ctx, b.x + 6, y, b.w - 12, 7, 4); ctx.fill();
  text(ctx, e.name, R, y + f * 1.85, f * 1.25, { ...o, w: 700 }); text(ctx, e.len, R, y + f * 3.25, f, { ...o, w: 600 }); text(ctx, `מקור: ${e.src}`, R, y + f * 4.5, f, o); text(ctx, e.use, R, y + f * 5.7, f, o);
  text(ctx, e.ion === 1 ? 'קרינה מייננת' : e.ion ? 'על הגבול, רובה בלתי מייננת' : 'קרינה בלתי מייננת', R, y + f * 6.9, f, { ...o, w: 700, fill: e.ion === 1 ? '#a3241b' : '#1d6b43' });
}

/* ---------- זמן וסצנות ---------- */
export class Story {
  constructor(def, still = false) { this.def = def; this.still = still; this.time = 0; this.mode = def.order[0]; this.t = 0; this.playing = false; this.free = false; this.ft = 0; this.pick = null; this.x = def.init?.() ?? {}; this.cam = null; }
  cue(m = this.mode) { return this.def.cues[m] ?? { dur: 10, s: [0, 1.5, 3, 4.5, 6, 7.5, 9], c: [0] }; }
  len(m = this.mode) { return this.cue(m).dur + (this.def.hold[m] ?? 1.2); }
  sub(i, f) { const { s, dur } = this.cue(), a = s[i], b = s[i + 1] ?? dur; return a + (b - a) * f; }
  k(i, d = 0.45, early = 0.1) { return at(this.t, this.cue().s[i] - early, d); }                       // הופעה עם המשפט ה־i
  only(i, d = 0.4) { const { s } = this.cue(); return this.k(i, d) * (s[i + 1] !== undefined ? 1 - at(this.t, s[i + 1] - 0.1, d) : 1); }   // רק בזמן המשפט ה־i
  command(c) {
    if (this.def.act?.(this, c)) return;
    if (!this.def.order.includes(c)) return;
    this.mode = c; this.t = 0; this.free = false; this.ft = 0; this.pick = null; this.cam = null; this.playing = !this.still; this.x = this.def.init?.() ?? {};
    if (this.still) this.t = this.cue(c).dur * (this.def.stillAt?.[c] ?? 1);
  }
  goFree() { this.free = true; this.ft = 0; this.pick = null; this.t = Math.max(this.t, this.len()); this.playing = !this.still; if (this.still) this.ft = 9; }
  get done() { return !this.free && this.t >= this.len(); }
  get state() { return `${this.mode}|${this.pick}|${this.free}|${JSON.stringify(this.x)}`; }
  play(on) { if (on && this.done) return this.command(this.mode); this.playing = on; }
  tap(L, x, y) { const z = hit(L, x, y); if (z) { if (this.def.band?.(this, z)) return z; this.pick = this.pick === z ? null : z; return z; } this.pick = null; this.def.tap?.(this, L, x, y); return null; }
  update(dt) { this.time += dt; if (!this.playing) return; this.ft += dt; if (this.free) return; this.t += dt; if (this.t >= this.len()) { this.t = this.len(); this.playing = false; } }
}
// מעבר חלק לערך חדש, לפי זמן ולא לפי מספר התמונות בשנייה
export function glide(s, key, to, rate = 7) { const g = (s.g ??= {}), o = g[key], k = o ? 1 - Math.exp(-rate * Math.max(0, s.time - o.t)) : 1; const v = !o || s.still || o.m !== s.mode ? to : mix(o.v, to, k); g[key] = { v, t: s.time, m: s.mode }; return v; }
export function frame(def, ctx, W, H, s) {
  const L = layout(W, H), b = L.stage; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.save(); rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fillStyle = NIGHT; ctx.fill(); ctx.clip();
  def.scenes[s.mode](ctx, b, s, L); if (s.pick) pickCard(ctx, b, s.pick); ctx.restore();
  drawRuler(ctx, L, def.ruler[s.mode]?.(s) ?? {}, s.time, s.pick); return L;
}
export const fsOf = (b, k = 0.055) => clamp(b.h * k, 14, 23);
export const title = (ctx, b, s, fs, o = {}) => text(ctx, s, b.x + b.w / 2, b.y + fs * 1.55, fs * 1.15, { w: 700, max: b.w - 20, ...o });
export const foot = (ctx, b, s, fs, o = {}) => text(ctx, s, b.x + b.w / 2, b.y + b.h - fs * 0.75, fs * 1.1, { w: 700, max: b.w - 18, ...o });
export const note = (ctx, b, s, fs, o = {}) => text(ctx, s, b.x + b.w / 2, b.y + b.h - fs * 0.6, Math.max(11.5, fs * 0.76), { fill: SOFT, max: b.w - 16, ...o });

/* ---------- הגל בשלושה ממדים ---------- */
export const CAMS = { iso: [-0.62, 0.42], side: [0, 0], top: [0, Math.PI / 2], head: [-Math.PI / 2, 0] };
// p: לאורך הכיוון, e: למעלה, z: אל הצופה. כך E כפול B נותן את כיוון הגל
export const proj = ([yaw, pit], x0, y0, u) => (p, e, z) => { const d = -p * Math.sin(yaw) + z * Math.cos(yaw); return [x0 + u * (p * Math.cos(yaw) + z * Math.sin(yaw)), y0 - u * (e * Math.cos(pit) - d * Math.sin(pit))]; };
// o: cam, aE, aB (שקיפות), lag (פיגור של B, רק בציור השגוי), n אורכי גל, half חצי אורך ביחידות של u, axis
export function wave3d(ctx, x0, y0, u, time, { cam = CAMS.iso, aE = 1, aB = 1, lag = 0, n = 2, half = 1.55, amp = 0.62, speed = 0.55, axis = 1, lw = 2.6 } = {}) {
  const P = proj(cam, x0, y0, u), N = 30 * n, L = 2 * half, ph = (p) => 2 * Math.PI * (n * (p + half) / L - speed * time);
  const one = (col, al, f) => { if (al < 0.02) return; ctx.save(); ctx.globalAlpha *= al;
    ctx.beginPath(); for (let i = 0; i <= N; i++) { const p = -half + L * i / N, [x, y] = f(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } const e = P(half, 0, 0), a = P(-half, 0, 0); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); ctx.lineTo(...e); ctx.lineTo(...a); ctx.globalAlpha *= 0.2; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha /= 0.2;
    ctx.globalAlpha *= 0.65; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i <= N; i += 2.5) { const p = -half + L * i / N; ctx.moveTo(...P(p, 0, 0)); ctx.lineTo(...f(p)); } ctx.stroke(); ctx.restore(); };
  if (axis) fade(ctx, axis, () => { const a = P(-half - 0.12, 0, 0), e = P(half + 0.3, 0, 0); if (Math.hypot(e[0] - a[0], e[1] - a[1]) > 12) arrow(ctx, ...a, ...e, '#fff', 2, 10); });
  one(BF, aB, (p) => P(p, 0, amp * Math.sin(ph(p) - lag)));
  one(EF, aE, (p) => P(p, amp * Math.sin(ph(p)), 0));
  return { P, half, amp, peak: (k = 0) => { const q = ((0.25 + speed * time + k) % n + n) % n; return -half + L * q / n; } };
}
// גל שטוח לאורך קו. wl אורך גל בפיקסלים
export function wiggle(ctx, x0, x1, y, amp, wl, time, col, { lw = 2.6, v = 60, env = 0, dir = 1 } = {}) {
  ctx.beginPath(); const st = Math.max(0.5, Math.min(2, wl / 14)); for (let x = x0; x <= x1; x += st) { const k = env ? Math.sin(Math.PI * clamp((x - x0) / (x1 - x0), 0, 1)) : 1, Y = y - amp * k * Math.sin(2 * Math.PI * (x - dir * v * time) / wl); x === x0 ? ctx.moveTo(x, Y) : ctx.lineTo(x, Y); } ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); ctx.lineJoin = 'miter';
}
// מנה אחת של קרינה (פוטון): גל קצר עם חץ
export function photon(ctx, x, y, len, col, wl, a = 0, amp = 6, lw = 2.4) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); wiggle(ctx, -len, -6, 0, amp, wl, 0, col, { lw, env: 1 }); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-6, -5); ctx.lineTo(-6, 5); ctx.fill(); ctx.restore(); }
// טבעות שמתרחקות ממקור. ph: התקדמות בפיקסלים לשנייה
export function rings(ctx, x, y, R, time, { gap = 30, v = 46, r0 = 10, cols = [EF, BF], lw = 2.4, a0 = -0.95, a1 = 0.95, both = 1, k = 1, from = 1e9 } = {}) {
  for (let i = 0; ; i++) { const r = r0 + i * gap / 2 + (v * time) % (gap), id = i - 2 * Math.floor(v * time / gap); if (r > R) break; if (r - r0 > from) break; const al = k * clamp(1.15 - r / R, 0, 1) * clamp((r - r0) / 8, 0, 1); if (al < 0.02) continue; ctx.globalAlpha = al; ctx.strokeStyle = cols[((id % 2) + 2) % 2]; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.stroke(); if (both) { ctx.beginPath(); ctx.arc(x, y, r, Math.PI + a0, Math.PI + a1); ctx.stroke(); } ctx.globalAlpha = 1; }
}
export function caption2(ctx, x, y, a, b, fs, col = '#fff', max) { text(ctx, a, x, y, fs, { w: 700, fill: col, max }); if (b) text(ctx, b, x, y + fs * 1.25, fs * 0.85, { max }); }
export function cross(ctx, x, y, r, col = BAD) { ctx.strokeStyle = col; ctx.lineWidth = r * 0.34; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke(); ctx.lineCap = 'butt'; }
export function tick(ctx, x, y, r, col = GOOD) { ctx.strokeStyle = col; ctx.lineWidth = r * 0.34; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x - r * 0.25, y + r * 0.75); ctx.lineTo(x + r, y - r * 0.8); ctx.stroke(); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; }
