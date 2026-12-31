// פרק 1 בסדרת הסוללות: מה מחבר בין כל הסוללות, והסוללה של וולטה. שבע סצנות, לפי קטעי ההסבר הקולי (js/cues.js).
// התא: cell.js. הסולם: ladder.js. הטבלה: table.js. כאן רק הסיפור: מה קורה ומתי.
import { clamp, ease, mix, rr, text, pill, fade, arrow, electron, INK, NIGHT, SOFT, E_COL, I_COL } from './kit.js';
import { MATS, geom, drawCell, flowArrow, SITES, FLIGHT } from './cell.js';
import { layout, hit, drawTable, tile, pickCard, USED } from './table.js';
import { RUNGS, ladderGeom, drawLadder, hitRung } from './ladder.js';
import { CUES } from './cues.js';

export const ORDER = ['all', 'pile', 'ask', 'flow', 'paths', 'volt', 'charge'];
export const INFO = {
  all: ['כל הסוללות', 'אותו רעיון', 'בכל סוללה חומר אחד מוסר אלקטרונים, וחומר אחר מקבל אותם. היסודות הכחולים בטבלה הם אלה שנפגוש בסדרה.'],
  pile: ['הסוללה של וולטה', 'שנת 1800', 'אבץ, בד רטוב במי מלח, נחושת. ואז שוב, קומה מעל קומה. כל קומה היא תא.'],
  ask: ['נחשו', 'לאן הם זורמים', 'חיברנו חוט בין האבץ לנחושת. לאן זורמים האלקטרונים בחוט?'],
  flow: ['מי מוסר ומי מקבל', 'מהאבץ לנחושת', 'כל אטום אבץ משאיר שני אלקטרונים במתכת ועובר לנוזל. ליד הנחושת המים מקבלים אותם, ועולות בועות מימן.'],
  paths: ['שני מסלולים', 'בפנים ובחוץ', 'היונים עוברים בפנים, דרך האלקטרוליט. האלקטרונים הולכים בחוץ, דרך החוט, ושם הם עושים עבודה.'],
  volt: ['מאיפה בא המתח', 'סולם החומרים', 'המתח הוא ההפרש בין מי שמוסר לבין מי שמקבל. אפשר ללחוץ על שני חומרים בסולם ולראות את ההפרש.'],
  charge: ['מה עושה טעינה', 'החומרים חוזרים', 'בטעינה דוחפים את האלקטרונים נגד הכיוון הטבעי. היונים חוזרים, והחומרים נבנים מחדש.'],
};
const HOLD = { all: 1.2, pile: 0.6, ask: 0, flow: 1.5, paths: 4.2, volt: 1.2, charge: 1.5 };      // כמה זמן הסצנה ממשיכה אחרי הקול
const cue = (m) => CUES[m] ?? { dur: 10, s: [0, 1.5, 3, 4.5, 6, 7.5, 9] };
export const sceneLen = (m) => cue(m).dur + HOLD[m];
const at = (t, a, d = 0.6) => ease((t - a) / d);

// מה שהדף שסביב הציור צריך: כפתורים, תשובות וכיתובים
export const UI = {
  ask: { opts: [['מהאבץ לנחושת', true], ['מהנחושת לאבץ', false]], right: 'נכון. לחצו על המשך כדי לראות למה.', wrong: 'לא. לחצו על המשך כדי לראות מה קורה.' },
  buttons: (s) => (s.mode === 'flow' || s.mode === 'paths' ? [['cut', s.cut ? 'חיבור החוט' : 'ניתוק החוט']] : s.mode === 'charge' ? [['discharge', 'פריקה', s.free && s.dir > 0], ['chargeup', 'טעינה', s.free && s.dir < 0]] : []),
  note: (s) => (s.free ? (s.mode === 'charge' ? (s.dir < 0 ? 'טעינה: האלקטרונים והיונים חוזרים אחורה.' : 'פריקה: הסוללה מפעילה את הנורה.') : s.cut ? 'החוט מנותק. גם האלקטרונים וגם היונים נעצרים.' : 'החוט מחובר. שני המסלולים פועלים.') : s.mode === 'volt' && s.done ? 'לחצו על שני חומרים בסולם, ותראו את ההפרש ביניהם.' : ''),
  formula: (s) => (s.mode === 'flow' || s.mode === 'paths' ? 'Zn → Zn²⁺ + 2e⁻ · 2H₂O + 2e⁻ → H₂ + 2OH⁻' : ''),
  still: ['paths', 9.5],
};

export class Battery {
  constructor(still = false) { this.still = still; this.time = 0; this.mode = 'all'; this.t = 0; this.playing = false; this.free = false; this.fq = 0; this.dir = 1; this.cut = false; this.wire = 1; this.pair = null; this.pick = 0; this.pickAge = 9; this.wait = 0; }
  command(c) {
    if (c === 'cut') { this.goFree(); this.cut = !this.cut; if (this.still) this.wire = this.cut ? 0 : 1; return; }
    if (c === 'discharge' || c === 'chargeup') { if (this.mode !== 'charge') { this.mode = 'charge'; this.t = 99; } this.goFree(); this.dir = c === 'chargeup' ? -1 : 1; if (this.still) this.fq = this.dir > 0 ? SITES + FLIGHT : 0; return; }
    if (!ORDER.includes(c)) return;
    this.mode = c; this.t = 0; this.free = false; this.cut = false; this.wire = 1; this.pair = null; this.pick = 0; this.playing = !this.still;
    if (this.still) this.t = c === 'flow' ? cue(c).dur * 0.97 : c === 'charge' ? cue(c).dur * 0.72 : cue(c).dur;
  }
  goFree() { if (this.free) { this.playing = !this.still; return; } this.fq = this.q(); this.free = true; this.cut = false; this.t = Math.max(this.t, cue(this.mode).dur); this.playing = !this.still; }
  get done() { return !this.free && this.t >= sceneLen(this.mode); }
  get state() { return `${this.mode}|${this.pick}|${this.free}|${this.cut}|${this.dir}|${this.pair}`; }
  play(on) { if (on && this.done) return this.command(this.mode); this.playing = on; }
  tap(L, x, y) {                                            // לחיצה: יסוד בטבלה, או שני חומרים בסולם
    const z = hit(L, x, y); if (z) { this.pick = this.pick === z ? 0 : z; this.pickAge = 0; return z; }
    this.pick = 0;
    if (this.mode === 'volt' && this.t > cue('volt').s[3]) {
      const i = hitRung(ladderGeom(voltBox(L)), x, y);
      if (i >= 0) { this.t = Math.max(this.t, sceneLen('volt')); const p = this.pair && this.pair.length === 1 ? this.pair : []; this.pair = p[0] === i ? [] : [...p, i]; }
    }
    return 0;
  }
  update(dt) {
    this.time += dt; this.pickAge += dt;
    if (!this.playing) return;
    this.wire = clamp(this.wire + (this.cut ? -dt : dt) * 5, 0, 1);
    if (!this.free) { this.t += dt; if (this.t >= sceneLen(this.mode)) { this.t = sceneLen(this.mode); this.playing = false; } return; }
    const full = SITES + FLIGHT;
    if (this.mode === 'charge') this.fq = clamp(this.fq + this.dir * dt * 2.4, 0, full);
    else { this.fq += this.wire * dt * 0.9; if (this.fq >= full) { this.fq = full; if ((this.wait += dt) > 1.6) { this.fq = 0; this.wait = 0; } } }
  }
  q() {                                                     // כמה אטומים כבר מסרו, לפי הזמן בסצנה
    if (this.free) return this.fq;
    const t = this.t, { s, dur } = cue(this.mode), full = SITES + FLIGHT;
    if (this.mode === 'flow') return Math.max(0, (t - s[2] - 0.5) * 0.95);
    if (this.mode === 'paths') { const a = dur + 0.4, b = a + 2.2; return 3 + 0.85 * (Math.min(t, a) + Math.max(0, t - b)); }
    if (this.mode === 'charge') {
      if (t < s[1]) return mix(12, full + 1, clamp(t / (s[1] - 0.7), 0, 1));
      if (t < s[2]) return mix(7, full, ease((t - s[1]) / (s[2] - s[1] - 0.2)));
      return mix(full, 0, clamp((t - s[2] - 0.9) / (s[4] - s[2] - 0.3), 0, 1));
    }
    return 0;
  }
  cutNow() { if (this.free) return this.wire; if (this.mode !== 'paths') return 1; const a = cue('paths').dur + 0.4; return 1 - ease((this.t - a) / 0.2) + ease((this.t - a - 2) / 0.2); }
}

/* ---------------- הטבלה: מה מודגש בכל סצנה ---------------- */
function lit(s) {
  const m = new Map(), t = s.t, { s: c, dur } = cue(s.mode), put = (z, a, k = 1) => m.set(z, k * at(t, a, 0.4)), late = s.free;
  const all = (k) => USED.forEach((z) => m.set(z, k));
  if (s.mode === 'all') USED.forEach((z, i) => put(z, 0.4 + i * (dur - 1.2) / USED.length));
  if (s.mode === 'pile') { put(30, sub('pile', 1, 0.1)); put(29, sub('pile', 1, 0.72)); }
  if (s.mode === 'ask') { put(30, -1); put(29, -1); }
  if (s.mode === 'flow') { put(30, -1); put(1, c[4]); put(8, c[4]); m.set(29, late ? 1 : Math.max(1 - at(t, c[1]), at(t, c[5]))); }
  if (s.mode === 'paths') { put(30, -1); put(29, -1); }
  if (s.mode === 'volt') RUNGS.forEach((r, i) => put(r.z, voltAt(i)));
  if (s.mode === 'charge') { const k = 1 - at(t, c[1]); m.set(30, k); m.set(29, k); if (k < 1) all(Math.max(0.55 * (1 - k), 0)); }
  return m;
}
const sub = (m, i, f) => { const { s, dur } = cue(m), a = s[i], b = s[i + 1] ?? dur; return a + (b - a) * f; };

/* ---------------- 01 ---------------- */
export function car(ctx, x, y, w, on) {
  const h = w * 0.4, X = (u) => x + u * w, Y = (v) => y + v * h;
  ctx.fillStyle = on ? '#e9f0fb' : '#7d8dab'; ctx.beginPath(); ctx.moveTo(X(0.02), Y(0.74)); ctx.quadraticCurveTo(X(0), Y(0.46), X(0.12), Y(0.42)); ctx.lineTo(X(0.27), Y(0.36)); ctx.quadraticCurveTo(X(0.36), Y(0.04), X(0.52), Y(0.04)); ctx.quadraticCurveTo(X(0.72), Y(0.04), X(0.84), Y(0.38)); ctx.quadraticCurveTo(X(1), Y(0.42), X(0.99), Y(0.74)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = NIGHT; ctx.beginPath(); ctx.moveTo(X(0.33), Y(0.36)); ctx.quadraticCurveTo(X(0.4), Y(0.13), X(0.5), Y(0.13)); ctx.lineTo(X(0.53), Y(0.13)); ctx.lineTo(X(0.53), Y(0.36)); ctx.fill(); ctx.beginPath(); ctx.moveTo(X(0.57), Y(0.13)); ctx.quadraticCurveTo(X(0.7), Y(0.15), X(0.76), Y(0.36)); ctx.lineTo(X(0.57), Y(0.36)); ctx.fill();
  rr(ctx, X(0.3), Y(0.62), w * 0.38, h * 0.15, 3); ctx.fillStyle = on ? E_COL : '#566886'; ctx.fill();
  for (const u of [0.2, 0.79]) { ctx.beginPath(); ctx.arc(X(u), Y(0.77), h * 0.2, 0, 7); ctx.fillStyle = '#26364f'; ctx.fill(); ctx.lineWidth = h * 0.05; ctx.strokeStyle = on ? '#c5d1e4' : '#5d6e8c'; ctx.stroke(); }
}
export function lead(ctx, x, y, w, on) {
  const h = w * 0.62; ctx.fillStyle = on ? '#e9f0fb' : '#7d8dab';
  rr(ctx, x + w * 0.12, y, w * 0.16, h * 0.16, 2); ctx.fill(); rr(ctx, x + w * 0.72, y, w * 0.16, h * 0.16, 2); ctx.fill();
  rr(ctx, x, y + h * 0.13, w, h * 0.87, 6); ctx.fill(); ctx.fillStyle = on ? E_COL : '#566886'; rr(ctx, x + w * 0.08, y + h * 0.46, w * 0.84, h * 0.34, 4); ctx.fill();
  text(ctx, '12 V', x + w / 2, y + h * 0.72, h * 0.26, { w: 700, fill: INK, dir: 'ltr' }); text(ctx, '−', x + w * 0.2, y + h * 0.4, h * 0.28, { w: 700, fill: INK, dir: 'ltr' }); text(ctx, '+', x + w * 0.8, y + h * 0.4, h * 0.28, { w: 700, fill: INK, dir: 'ltr' });
}
function sceneAll(ctx, b, s, L) {
  const { s: c } = cue('all'), t = s.t, k = at(t, c[3], 0.5), fs = clamp(b.h * 0.062, 14, 24);
  fade(ctx, 1 - k, () => {
    const iw = Math.min(b.w * 0.3, b.h * 0.42), y0 = b.y + b.h * 0.08, l1 = at(t, c[2], 0.3), l2 = at(t, sub('all', 2, 0.48), 0.3), cx = [b.x + b.w * 0.74, b.x + b.w * 0.27];
    fade(ctx, at(t, 0.2), () => { lead(ctx, cx[0] - iw * 0.36, y0, iw * 0.72, l1 > 0.5 || t < c[1]); car(ctx, cx[1] - iw * 0.6, y0 + iw * 0.02, iw * 1.2, l2 > 0.5 || t < c[1]); const ty = y0 + iw * 0.45 + fs * 1.5; text(ctx, 'מצבר', cx[0], ty, fs, { w: 600 }); text(ctx, 'סוללה של רכב חשמלי', cx[1], ty, fs, { w: 600, max: b.w * 0.48 }); });
    fade(ctx, at(t, 0.7), () => {
      const cy = b.y + b.h * 0.74, R = Math.min(b.w * 0.15, b.h * 0.155), xl = b.x + b.w * 0.2, xr = b.x + b.w * 0.8;
      ctx.beginPath(); ctx.arc(xl, cy, R, 0, 7); ctx.fillStyle = MATS.generic.left.fill; ctx.fill(); ctx.beginPath(); ctx.arc(xr, cy, R, 0, 7); ctx.fillStyle = MATS.generic.right.fill; ctx.fill();
      const m = at(t, c[1]); fade(ctx, m, () => text(ctx, 'מוסר', xl, cy + fs * 0.35, fs * 1.05, { w: 700, fill: INK, max: R * 1.8 })); fade(ctx, at(t, sub('all', 1, 0.4)), () => text(ctx, 'מקבל', xr, cy + fs * 0.35, fs * 1.05, { w: 700, fill: INK, max: R * 1.8 }));
      fade(ctx, m, () => { for (let i = 0; i < 6; i++) { const u = ((s.time * 0.35 + i / 6) % 1); electron(ctx, mix(xl + R + 8, xr - R - 8, u), cy - Math.sin(u * Math.PI) * b.h * 0.06, 5); }
      text(ctx, 'אלקטרונים', b.x + b.w / 2, cy + b.h * 0.1, fs * 0.92, { w: 600, fill: E_COL }); });
    });
  });
  fade(ctx, k, () => {
    const n = USED.length, cols = L.wide ? 8 : 4, rows = n / cols, g = 8, sz = Math.min((b.w - g * (cols + 1)) / cols, (b.h - fs * 1.9 - g * (rows + 1)) / rows), x0 = b.x + (b.w - cols * sz - (cols - 1) * g) / 2, y0 = b.y + Math.max(fs * 1.9, (b.h - rows * (sz + g)) / 2 + fs * 0.6);
    text(ctx, 'היסודות שנפגוש בדרך', b.x + b.w / 2, y0 - fs * 0.6, fs, { w: 700, fill: E_COL });
    USED.forEach((z, i) => tile(ctx, z, x0 + (cols - 1 - (i % cols)) * (sz + g), y0 + Math.floor(i / cols) * (sz + g), sz, k * at(t, c[3] + 0.1 + i * 0.09, 0.25)));
  });
}

/* ---------------- 02 ---------------- */
const LAYERS = [['#aab7cd', '#7f8da6', 0.34, 'אבץ'], ['#e9dfc6', '#b9ad8e', 0.24, 'בד עם מי מלח'], ['#dd8d50', '#a4602c', 0.3, 'נחושת']];
function disc(ctx, x, y, rx, ry, th, [top, side]) {        // y = התחתית
  ctx.fillStyle = side; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, y - th); ctx.lineTo(x + rx, y - th); ctx.closePath(); ctx.fill();
  ctx.fillStyle = top; ctx.beginPath(); ctx.ellipse(x, y - th, rx, ry, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke();
}
export function floor(ctx, x, y, rx, ry, fh) { let yy = y; for (const l of LAYERS) { disc(ctx, x, yy, rx, ry, fh * l[2], l); yy -= fh * l[2]; } }
const FLOORS = 7, FH = LAYERS.reduce((a, l) => a + l[2], 0);     // גובה קומה, כחלק מ־fh
function pileDim(b) { const fh = b.h * 0.82 / (FLOORS * FH + 0.4); return { fh, rx: Math.min(b.w * 0.21, b.h * 0.26), ry: Math.min(b.w, b.h) * 0.04, x: b.x + b.w * 0.33, y: b.y + b.h * 0.93 }; }
function scenePile(ctx, b, s) {
  const { s: c } = cue('pile'), t = s.t, P = pileDim(b), fs = clamp(b.h * 0.066, 14.5, 25), z = at(t, c[3], 1.0), mid = 3;
  const fy = P.y - (mid + 0.5) * P.fh * FH, k = 1 + z * 0.8;
  fade(ctx, at(t, 0.1) * (1 - z), () => { text(ctx, '1800', b.x + b.w - 14, b.y + fs * 2.2, fs * 2, { w: 700, fill: E_COL, align: 'right', dir: 'ltr' }); text(ctx, 'אלסנדרו וולטה', b.x + b.w - 14, b.y + fs * 3.5, fs, { fill: SOFT, align: 'right', max: b.w * 0.34 }); });
  ctx.save(); ctx.translate(mix(P.x, b.x + b.w * 0.395, z), mix(fy, b.y + b.h * 0.5, z)); ctx.scale(k, k); ctx.translate(-P.x, -fy);
  // בסיס ומוטות
  ctx.fillStyle = '#6b4a2c'; ctx.beginPath(); ctx.ellipse(P.x, P.y + P.ry * 0.7, P.rx * 1.28, P.ry * 1.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8d6a44'; ctx.lineWidth = 4; for (const q of [-1.1, 1.1]) { ctx.beginPath(); ctx.moveTo(P.x + q * P.rx, P.y + P.ry * 0.4); ctx.lineTo(P.x + q * P.rx, P.y - P.fh * FH * (FLOORS + 0.3)); ctx.stroke(); }
  const drop = [sub('pile', 1, 0.1), sub('pile', 1, 0.4), sub('pile', 1, 0.72)], span = (c[3] - c[2] - 0.2) / ((FLOORS - 1) * 3);
  let y = P.y;
  for (let f = 0; f < FLOORS; f++) for (let l = 0; l < 3; l++) {
    const a = f ? c[2] + ((f - 1) * 3 + l) * span : drop[l], u = at(t, a, f ? 0.22 : 0.55), th = P.fh * LAYERS[l][2];
    if (u > 0) fade(ctx, Math.min(1, u * 2), () => fade(ctx, f === mid ? 1 : 1 - 0.72 * z, () => disc(ctx, P.x, y - (1 - u) * b.h * 0.22, P.rx, P.ry, th, LAYERS[l])));
    y -= th;
  }
  if (z > 0) fade(ctx, z, () => { ctx.strokeStyle = E_COL; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); rr(ctx, P.x - P.rx * 1.04, fy - P.fh * FH / 2 - P.ry * 1.1, P.rx * 2.08, P.fh * FH + P.ry * 2.2, 6); ctx.stroke(); ctx.setLineDash([]); });
  ctx.restore();
  // שמות לשכבות של הקומה הראשונה, ואז של הקומה שמתקרבת
  let ly = P.y; LAYERS.forEach((l, i) => { const th = P.fh * l[2], yy = ly - th * 0.45, u = at(t, drop[i] + 0.35, 0.3) * (1 - at(t, c[2] + 0.1, 0.4)); ly -= th;
    const x0 = P.x + P.rx * 0.98, tx = P.x + P.rx * 1.42, ty = b.y + b.h * [0.92, 0.82, 0.72][i];
    fade(ctx, u, () => { ctx.strokeStyle = l[0]; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(tx, ty - fs * 0.35); ctx.stroke(); text(ctx, l[3], tx + 6, ty, fs * 1.05, { w: 700, fill: l[0], align: 'left', max: b.x + b.w - tx - 14 }); }); });
  fade(ctx, z, () => text(ctx, 'תא', b.x + b.w * 0.395 + P.rx * k * 1.1 + 8, b.y + b.h * 0.5 + fs * 0.6, fs * 1.6, { w: 700, fill: E_COL, align: 'left' }));
}

/* ---------------- 03 עד 05 ---------------- */
export function cellBox(b, bottom = 0) { const w = Math.min(b.w - 20, b.h * 1.75), h = b.h - 14 - bottom; return { x: b.x + (b.w - w) / 2, y: b.y + 8, w, h }; }
function sceneAsk(ctx, b, s) {
  const { s: c } = cue('ask'), t = s.t, k = clamp(t / 1.3, 0, 1), P = pileDim(b), G = geom(cellBox(b));
  fade(ctx, 1 - ease((k - 0.55) / 0.4), () => { ctx.save(); ctx.translate(mix(b.x + b.w * 0.395, b.x + b.w / 2, ease(k)), mix(b.y + b.h * 0.5, G.v.y + G.v.h * 0.55, ease(k))); ctx.rotate(ease(k / 0.75) * Math.PI / 2); const z = 1.8 + 1.4 * ease(k); ctx.scale(z, z); floor(ctx, 0, P.fh * FH / 2, P.rx * mix(1, 0.7, ease(k)), P.ry * (1 - ease(k) * 0.8), P.fh * (1 + ease(k))); ctx.restore(); });
  fade(ctx, ease((k - 0.5) / 0.45), () => {
    drawCell(ctx, G, MATS.volta, { q: 0, time: s.time, wire: 1, showWire: at(t, c[1] + 0.1, 0.7), dev: t > c[2] ? 'ask' : 'none', names: 1, liquidName: 1 });
    flowArrow(ctx, G, 0, at(t, c[2]) * (0.65 + 0.35 * Math.sin(s.time * 4)));
  });
}
const EQ = ['Zn → Zn²⁺ + 2e⁻', '2H₂O + 2e⁻ → H₂ + 2OH⁻'];
function sceneFlow(ctx, b, s, L) {
  const { s: c } = cue('flow'), t = s.t, fs = clamp(b.h * 0.052, 13, 20), eq = L.wide ? fs * 1.7 : fs * 3.1, G = geom(cellBox(b, eq));
  drawCell(ctx, G, MATS.volta, { q: s.q(), time: s.time, wire: s.cutNow(), dev: 'none', names: 1, liquidName: 1 - at(t, c[2]) });
  flowArrow(ctx, G, 1, s.cutNow(), 'אלקטרונים');
  const y = b.y + b.h - eq + fs * 0.75, a = s.free ? 1 : at(t, sub('flow', 2, 0.35)), d = s.free ? 1 : at(t, sub('flow', 4, 0.2));
  if (L.wide) { fade(ctx, a, () => text(ctx, EQ[0], b.x + b.w * 0.25, y + fs * 0.3, fs, { w: 600, fill: MATS.volta.left.fill, dir: 'ltr' })); fade(ctx, d, () => text(ctx, EQ[1], b.x + b.w * 0.72, y + fs * 0.3, fs, { w: 600, fill: MATS.volta.right.fill, dir: 'ltr' })); }
  else { fade(ctx, a, () => text(ctx, EQ[0], b.x + b.w / 2, y + fs * 0.35, fs, { w: 600, fill: MATS.volta.left.fill, dir: 'ltr' })); fade(ctx, d, () => text(ctx, EQ[1], b.x + b.w / 2, y + fs * 1.75, fs, { w: 600, fill: MATS.volta.right.fill, dir: 'ltr' })); }
}
function scenePaths(ctx, b, s) {
  const { s: c, dur } = cue('paths'), t = s.t, fs = clamp(b.h * 0.055, 14, 22), G = geom(cellBox(b, fs * 1.5)), intro = s.free ? 0 : 1 - at(t, c[1] - 0.2, 0.5), w = s.cutNow();
  const hl = s.free || t < c[2] ? null : t < c[4] ? 'in' : t < dur ? 'out' : null, lamp = s.free ? 1 : at(t, c[4] + 0.3), go = s.free ? (s.fq < SITES + FLIGHT ? 1 : 0) : 1;
  fade(ctx, 1 - 0.85 * intro, () => {
    drawCell(ctx, G, MATS.volta, { q: s.q(), time: s.time, wire: w, dev: lamp > 0.05 ? 'lamp' : 'none', light: (s.free ? go : at(t, c[5], 0.3)) * (w > 0.9 ? 1 : 0), names: 1, hl, bounce: s.free ? 0 : (t - c[4] - 0.2) / 2.2, liquidName: s.free ? 1 : at(t, c[3] + 0.4), liquidText: 'אלקטרוליט' });
  });
  fade(ctx, 1 - intro, () => {
    const y = b.y + b.h - fs * 0.55;
    if (w < 0.5) text(ctx, 'החוט מנותק. שני המסלולים נעצרים', b.x + b.w / 2, y, fs, { w: 700, fill: '#ff9d8f', max: b.w - 16 });
    else { fade(ctx, hl === 'out' ? 0.35 : at(t, c[2] - 0.2), () => text(ctx, 'יונים: בפנים', b.x + b.w * 0.75, y, fs, { w: 700, fill: I_COL })); fade(ctx, s.free ? 1 : at(t, c[4]), () => text(ctx, 'אלקטרונים: בחוץ', b.x + b.w * 0.27, y, fs, { w: 700, fill: E_COL })); }
  });
  fade(ctx, intro, () => {                                  // אטום אבץ שמוסר שני אלקטרונים והופך ליון
    const k = at(t, sub('paths', 0, 0.22), 0.7), p = at(t, sub('paths', 0, 0.55), 0.4), R = Math.min(b.w, b.h) * 0.19, x = b.x + b.w / 2, y = b.y + b.h * 0.5, big = R * 0.62;
    ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fillStyle = MATS.volta.left.fill; ctx.fill(); fade(ctx, p, () => { ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fillStyle = I_COL; ctx.fill(); }); ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    text(ctx, p > 0.5 ? 'Zn²⁺' : 'Zn', x, y + big * 0.35, big, { w: 700, fill: INK, dir: 'ltr' });
    for (const q of [-1, 1]) electron(ctx, x + q * R * mix(0.55, 1.75, k), y - R * mix(0.62, 1.25, k), 8);
    fade(ctx, p, () => text(ctx, 'יון, מטען חיובי', x, y + R + fs * 1.7, fs * 1.15, { w: 700, fill: I_COL }));
    fade(ctx, k, () => text(ctx, 'שני אלקטרונים', x, y - R * 1.25 - fs * 1.1, fs, { w: 600, fill: E_COL }));
  });
}

/* ---------------- 06 ---------------- */
const voltAt = (i) => { const c = cue('volt').s; return [c[4], c[3] + 0.9, c[1] + 0.1, c[1] + 0.9, c[3] + 0.2][i]; };
function voltBox(L) { const b = L.stage, w = Math.min(b.w * (L.wide ? 0.5 : 0.64), 460); return { x: b.x + b.w - w - (L.wide ? b.w * 0.04 : 4), y: b.y + 6, w, h: b.h - 12 }; }
function sceneVolt(ctx, b, s, L) {
  const { s: c } = cue('volt'), t = s.t, lb = voltBox(L), g = ladderGeom(lb), know = t >= c[5] - 0.05 || !!s.pair, fs = clamp(b.h * 0.052, 13, 20);
  fade(ctx, at(t, 0.1, 0.4) * (1 - at(t, c[1] - 0.25, 0.3)), () => { text(ctx, 'מתח', b.x + b.w / 2, b.y + b.h * 0.46, fs * 2.4, { w: 700, fill: E_COL }); text(ctx, 'מה קובע אותו?', b.x + b.w / 2, b.y + b.h * 0.46 + fs * 2, fs * 1.3, { w: 600 }); });
  const vis = RUNGS.map((_, i) => at(t, voltAt(i), 0.45)), pair = s.pair ?? [2, 3], pk = s.pair ? 1 : at(t, c[1] + 1.3, 0.9);
  const keep = RUNGS[0].name; if (!know) RUNGS[0].name = '?';
  drawLadder(ctx, g, vis, pair, pk, s.time, t > c[4] && !s.pair ? 0 : -1); RUNGS[0].name = keep;
  // צד שמאל: תא אחד, ואז הרבה תאים בטור
  const x0 = b.x + 6, w = lb.x - b.x - 4, cx = x0 + w / 2, pileT = sub('volt', 2, 0.68);
  const n = t < pileT ? 1 : Math.min(6, 1 + Math.floor((t - pileT) / 0.25)), fh = Math.min(b.h * 0.085, 34), rx = Math.min(w * 0.36, b.h * 0.17), ry = rx * 0.2, y0 = b.y + b.h * 0.8;
  fade(ctx, at(t, c[2] - 0.1), () => {
    for (let i = 0; i < n; i++) { const u = i ? at(t, pileT + (i - 1) * 0.25, 0.2) : 1; fade(ctx, u, () => floor(ctx, cx, y0 - i * fh - (1 - u) * 24, rx, ry, fh)); }
    const many = n > 1; text(ctx, many ? 'הרבה תאים בטור' : 'תא אחד', cx, b.y + b.h - fs * 1.75, fs, { w: 700, max: w - 4 }); text(ctx, many ? 'המתחים מצטברים' : 'פחות מוולט אחד', cx, b.y + b.h - fs * 0.45, fs, { w: 600, fill: E_COL, max: w - 4 });
  });
  fade(ctx, (1 - at(t, c[2] - 0.3)), () => { const R = Math.min(w * 0.3, b.h * 0.12); [[0.27, MATS.generic.left.fill, 'מוסר'], [0.75, MATS.generic.right.fill, 'מקבל']].forEach(([v, f, n], i) => fade(ctx, at(t, c[1] + i * 0.8 - 0.2), () => { const y = b.y + b.h * v; ctx.beginPath(); ctx.arc(cx, y, R, 0, 7); ctx.fillStyle = f; ctx.fill(); text(ctx, n, cx, y + fs * 0.36, fs * 1.05, { w: 700, fill: INK, max: R * 1.8 }); }));
    fade(ctx, at(t, c[1] + 0.6), () => arrow(ctx, cx, b.y + b.h * 0.27 + R + 6, cx, b.y + b.h * 0.75 - R - 6, E_COL, 4, 12)); });
}

/* ---------------- 07 ---------------- */
function sceneCharge(ctx, b, s) {
  const { s: c } = cue('charge'), t = s.t, fs = clamp(b.h * 0.054, 13.5, 21), full = SITES + FLIGHT, k = s.free ? 1 : at(t, c[1] - 0.15, 0.4), q = s.q();
  fade(ctx, 1 - k, () => { const G = geom(cellBox(b, fs * 1.7)); drawCell(ctx, G, MATS.volta, { q, time: s.time, wire: 1, dev: 'lamp', light: 1 - ease((q - SITES) / FLIGHT), names: 1 }); fade(ctx, ease((q - SITES) / 2), () => text(ctx, 'האבץ נגמר', b.x + b.w / 2, b.y + b.h - fs * 0.6, fs * 1.1, { w: 700, fill: E_COL })); });
  fade(ctx, k, () => {
    const G = geom(cellBox(b, fs * 2.1)), chg = s.free ? s.dir < 0 : t > c[2] - 0.1, soc = 1 - clamp((q - FLIGHT / 2) / SITES, 0, 1), run = s.free ? (chg ? q > 0 : q < full) : chg ? q > 0 : true;
    drawCell(ctx, G, MATS.generic, { q, time: s.time, wire: 1, dev: chg ? 'charger' : 'lamp', light: chg ? 0 : 1 - ease((q - SITES) / FLIGHT), names: 1 });
    if (run) flowArrow(ctx, G, chg ? -1 : 1, 1, chg ? 'טעינה' : 'פריקה');
    if (!s.free) { const my = G.v.y + G.v.h * 0.55, big = fs * 1.15; fade(ctx, at(t, c[4]) * (1 - at(t, c[5] - 0.1, 0.3)), () => pill(ctx, 'לא ממלאים חשמל', G.v.x + G.v.w / 2, my, big, { max: G.v.w * 0.42 })); fade(ctx, at(t, c[5] + 0.1), () => pill(ctx, 'מחזירים חומרים', G.v.x + G.v.w / 2, my, big, { fill: INK, bg: E_COL, max: G.v.w * 0.42 })); }
    socBar(ctx, b, fs, soc, MATS.generic.left.fill);
  });
}
// מד: באיזה מצב החומרים
export function socBar(ctx, b, fs, soc, col) {
  const y = b.y + b.h - fs * 1.0, bx = b.x + b.w * 0.24, bw = b.w * 0.52, h = fs * 0.85;
  text(ctx, 'פרוק', bx + bw + 10 + fs * 1.1, y + fs * 0.35, fs, { w: 600, fill: soc < 0.1 ? '#fff' : SOFT }); text(ctx, 'טעון', bx - 10 - fs, y + fs * 0.35, fs, { w: 700, fill: soc > 0.95 ? E_COL : SOFT });
  rr(ctx, bx, y - h / 2, bw, h, h / 2); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill(); if (soc > 0.02) { const w = Math.max(h, bw * soc); rr(ctx, bx + bw - w, y - h / 2, w, h, h / 2); ctx.fillStyle = col; ctx.fill(); }
  text(ctx, 'מצב החומרים', bx + bw / 2, y + fs * 0.27, fs * 0.74, { w: 700, fill: soc > 0.55 ? INK : '#fff' });
}

const SCENES = { all: sceneAll, pile: scenePile, ask: sceneAsk, flow: sceneFlow, paths: scenePaths, volt: sceneVolt, charge: sceneCharge };
export function draw(ctx, W, H, s) {
  const L = layout(W, H), b = L.stage;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.save(); rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fillStyle = NIGHT; ctx.fill(); ctx.clip();
  SCENES[s.mode](ctx, b, s, L);
  if (s.pick) pickCard(ctx, b, s.pick);                     // יסוד שנלחץ: איפה הוא בסוללות
  ctx.restore();
  drawTable(ctx, L, lit(s), s.time, s.pick);
  return L;
}
export { layout };
