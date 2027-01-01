// פרק 2: סוגי הקרינה. שמונה סצנות, לפי קטעי ההסבר הקולי (js/cues.js).
// הבסיס המשותף לשלושת הפרקים: ../../em-wave/js/core.js. ציורים קטנים: ../../em-wave/js/art.js.
import { Story, frame, layout, wiggle, rings, photon, BANDS, BAND, ION, at, clamp, ease, mix, rr, text, pill, fade, arrow, electron, ltr, lines, title, foot, note, fsOf, caption2, cross, tick, INK, SOFT, EF, BF, GOOD, BAD, E_COL } from '../../em-wave/js/core.js';
import { sun, car, fob, atom, torch, tube, head, tower } from '../../em-wave/js/art.js';
import { CUES } from './cues.js';

export const ORDER = ['all', 'long', 'mid', 'short', 'ask', 'photon', 'line', 'parts'];
export const INFO = {
  all: ['אותו גל, בגדלים שונים', 'קרינה אלקטרומגנטית', 'מגלים באורך של קילומטרים ועד גלים קטנים יותר מאטום. לכולם קוראים קרינה אלקטרומגנטית.'],
  long: ['הגלים הארוכים', 'רדיו ומיקרו', 'גלי רדיו מביאים לרכב את הרדיו ואת האות מהשלט. בגלי מיקרו המכ"ם מודד מרחק, והתנור מחמם מים.'],
  mid: ['סביב האור', 'אינפרה אדום, אור, אולטרה סגול', 'כל גוף חם פולט אינפרה אדום. אחריו הפס הצר שהעין רואה, ואז אולטרה סגול, שגורם לכוויות שמש.'],
  short: ['הגלים הקצרים', 'רנטגן וגמא', 'קרני רנטגן עוברות דרך בשר ופחות דרך עצם. קרינת גמא מגיעה מגרעין האטום וחודרת מאוד.'],
  ask: ['נחשו', 'פנס חזק או רנטגן חלש', 'מי מהם יכול לתלוש אלקטרון מאטום: פנס חזק מאוד, או מכשיר רנטגן חלש?'],
  photon: ['מנות של אנרגיה', 'פוטונים ויינון', 'עוצמה גבוהה היא יותר פוטונים. תדר גבוה הוא פוטון חזק יותר, ורק הוא יכול לתלוש אלקטרון.'],
  line: ['איפה עובר הקו', 'מייננת ובלתי מייננת', 'הקו עובר בתוך האולטרה סגול. גם קרינה בלתי מייננת יכולה להזיק: בעוצמה גבוהה היא מחממת, ואולטרה סגול פוגע בעור.'],
  parts: ['לא כל קרינה היא גל', 'אלפא, בטא ונייטרונים', 'אלפא, בטא ונייטרונים הם חלקיקים. ההשפעה על הגוף תלויה בסוג הקרינה, באנרגיה, בכמות ובמשך החשיפה.'],
};
const COL = { radio: '#ff9a8a', micro: '#ffb764', ir: '#ef7f9c', light: '#ffe06a', uv: '#b99cf5', x: '#7fd0f0', gamma: '#6fd6a0' };
const GAME = ['radio', 'micro', 'ir', 'light', 'uv', 'x', 'gamma'];
const WL = { radio: 60, micro: 34, ir: 22, light: 15, uv: 11, x: 7.5, gamma: 5.5 };
const gameOf = (s) => (s.x.b ? [s.x.b, !!s.x.p] : ['light', true]);
export const UI = {
  ask: { opts: [['הפנס החזק', false], ['הרנטגן החלש', true]], right: 'נכון. לחצו על המשך כדי לראות למה.', wrong: 'לא. גם פנס חזק מאוד לא יצליח. לחצו על המשך כדי לראות למה.' },
  buttons: (s) => (s.mode === 'line' ? [['lower', 'תדר נמוך יותר'], ['higher', 'תדר גבוה יותר'], ['power', 'עוצמה חזקה', s.free ? gameOf(s)[1] : false]] : []),
  note: (s) => { if (!s.free || s.mode !== 'line') return ''; const [b, p] = gameOf(s), e = BAND[b].ion; return `${BAND[b].name}, ${p ? 'עוצמה חזקה' : 'עוצמה חלשה'}: ${e === 1 ? 'האלקטרון יוצא. זה יינון.' : e ? 'רק הקצה הגבוה של התחום מיינן. אולטרה סגול מהשמש לא.' : 'האלקטרון נשאר באטום.'}`; },
  formula: (s) => (s.mode === 'photon' || s.mode === 'line' ? 'E = h · f' : ''),
  still: ['all', 9],
};
const dot = (ctx, x, y, r, c) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = c; ctx.fill(); };

/* 08 */
function sceneAll(ctx, b, s, L) {
  const fs = fsOf(b), T = s.time, c = s.cue().s, k4 = s.k(4), y = b.y + b.h * 0.34, cx = b.x + b.w / 2;
  fade(ctx, 1 - k4, () => {
    const X0 = b.x + 8, X1 = b.x + b.w - 8, W = X1 - X0, q = s.t < c[2] ? mix(0.3, 0.55, at(s.t, c[1], 1.5)) : mix(0.55, 1, at(s.t, c[2] - 0.2, 1.6)), N = 1600; let px = 0, py = 0;
    ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; for (let i = 0; i <= N * (s.t < 0.1 ? 0.3 : q); i++) { const u = i / N, ph = 9.5 * (Math.exp(2.95 * u) - 1) - T * 1.6, x = X0 + W * u, yy = y - b.h * 0.13 * Math.sin(ph); if (i) { const g = clamp(Math.floor(u * 7), 0, 6); ctx.strokeStyle = Object.values(COL)[g]; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, yy); ctx.stroke(); } px = x; py = yy; } ctx.lineJoin = 'miter';
    const yb = b.y + b.h * 0.67;
    fade(ctx, s.k(1), () => { const x = b.x + b.w * 0.24; ctx.fillStyle = '#7f93b5'; ctx.beginPath(); ctx.moveTo(x - b.w * 0.16, yb); ctx.lineTo(x - b.w * 0.05, yb - b.h * 0.13); ctx.lineTo(x + b.w * 0.02, yb - b.h * 0.05); ctx.lineTo(x + b.w * 0.08, yb - b.h * 0.1); ctx.lineTo(x + b.w * 0.17, yb); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - b.w * 0.05, yb - b.h * 0.13); ctx.lineTo(x - b.w * 0.076, yb - b.h * 0.1); ctx.lineTo(x - b.w * 0.028, yb - b.h * 0.1); ctx.fill(); text(ctx, 'קילומטרים', x, yb + fs * 1.4, fs * 1.05, { w: 700, fill: COL.radio }); });
    fade(ctx, s.k(2), () => { const x = b.x + b.w * 0.77; atom(ctx, x, yb - b.h * 0.065, Math.min(b.h * 0.085, 40), T, { r: 3.6 }); text(ctx, 'קטן יותר מאטום', x, yb + fs * 1.4, fs * 1.05, { w: 700, fill: COL.gamma, max: b.w * 0.44 }); });
    fade(ctx, s.k(3), () => foot(ctx, b, 'קרינה אלקטרומגנטית', fs * 1.2, { fill: E_COL }));
  });
  fade(ctx, k4, () => { const y2 = b.y + b.h * 0.47, x = b.x + b.w * 0.24; torch(ctx, x + b.w * 0.02, y2, Math.min(b.w * 0.12, 60), 1); for (let i = 0; i < 9; i++) { const q = ((T * 0.34 + i / 9) % 1), a = (i % 3 - 1) * 0.17, r = mix(20, b.w * 0.62, q); ctx.globalAlpha = Math.min(1, 5 * q, 4 * (1 - q)) * k4; photon(ctx, x + Math.cos(a) * r + b.w * 0.1, y2 + Math.sin(a) * r, 30, '#ffe06a', 10, a, 6); } ctx.globalAlpha = k4; text(ctx, 'מקור', x - b.w * 0.05, y2 + b.h * 0.2, fs, { w: 700 }); title(ctx, b, 'קרינה', fs * 1.35, { fill: E_COL }); foot(ctx, b, 'אנרגיה שיוצאת ומתקדמת הלאה', fs); });
}

/* 09 */
function sceneLong(ctx, b, s) {
  const fs = fsOf(b), T = s.time, k = [0, 1, 2, 3, 4].map((i) => s.only(i)), cx = b.x + b.w / 2, y = b.y + b.h * 0.56;
  fade(ctx, k[0], () => { const x = b.x + b.w * 0.2, h = Math.min(b.h * 0.5, 220), yb = b.y + b.h * 0.76; rings(ctx, x, yb - h, b.w * 0.8, T, { gap: 64, v: 50, r0: 14, cols: [COL.radio, 'rgba(255,154,138,.45)'], a0: -0.6, a1: 0.9, both: 0, lw: 3.4 }); tower(ctx, x, yb, h); title(ctx, b, 'גלי רדיו', fs * 1.2, { fill: COL.radio }); foot(ctx, b, `מ־${ltr('30')} ס"מ ועד קילומטרים`, fs); });
  fade(ctx, k[1], () => { const w = Math.min(b.w * 0.52, 310), x = b.x + b.w * 0.24, yy = b.y + b.h * 0.47; rings(ctx, b.x + b.w * 0.1, b.y + b.h * 0.3, b.w * 0.62, T, { gap: 56, v: 50, cols: [COL.radio, 'rgba(255,154,138,.4)'], a0: -0.3, a1: 1, both: 0, k: k[1], lw: 3 }); tower(ctx, b.x + b.w * 0.1, b.y + b.h * 0.72, b.h * 0.42); rings(ctx, b.x + b.w * 0.9, yy + b.h * 0.1, b.w * 0.34, T, { gap: 36, v: 50, r0: 20, cols: [COL.radio, 'rgba(255,154,138,.4)'], a0: Math.PI - 0.6, a1: Math.PI + 0.6, both: 0, lw: 3 }); car(ctx, x, yy, w, { dir: 1, lights: 1 }); fob(ctx, b.x + b.w * 0.9, yy + b.h * 0.1, Math.min(70, b.h * 0.19), 1); for (const [d, n] of [[0, '♪'], [0.5, '♫']]) { const q = (T * 0.5 + d) % 1; ctx.globalAlpha = k[1] * (1 - q); text(ctx, n, x + w * (0.45 + d * 0.15), yy - 6 - q * b.h * 0.14, fs * 1.5, { fill: '#fff' }); } ctx.globalAlpha = k[1]; title(ctx, b, 'גלי רדיו', fs * 1.2, { fill: COL.radio }); foot(ctx, b, 'תחנת רדיו, שלט וחיישני לחץ בצמיגים', fs * 0.95); });
  const k3 = s.k(2) * (1 - s.k(4));
  fade(ctx, k3, () => { const w = Math.min(b.w * 0.34, 220), xa = b.x + b.w * 0.05, xb = b.x + b.w * 0.95 - w, yy = b.y + b.h * 0.44, h = w * 0.36, e = s.k(3); title(ctx, b, 'גלי מיקרו', fs * 1.2, { fill: COL.micro });
    fade(ctx, e, () => { const a = xa + w + 4, z = xb - 4; for (let i = 0; i < 3; i++) { const q = (T * 0.45 + i / 3) % 1, go = q < 0.5, u = go ? q * 2 : 2 - q * 2; photon(ctx, mix(a + (go ? 30 : 0), z - (go ? 0 : 30), u), yy + h * (go ? 0.42 : 0.66), 28, go ? COL.micro : '#ffe2b8', 9, go ? 0 : Math.PI, 6); } const yl = yy + h * 1.32; arrow(ctx, (a + z) / 2, yl, a, yl, '#fff', 2, 9); arrow(ctx, (a + z) / 2, yl, z, yl, '#fff', 2, 9); text(ctx, 'מרחק', (a + z) / 2, yl + fs * 1.4, fs, { w: 700 }); });
    car(ctx, xa, yy, w, { dir: 1, spin: T * 5 }); car(ctx, xb, yy, w, { dir: 1, body: '#8fa0bd', spin: T * 5 }); fade(ctx, 1 - e, () => foot(ctx, b, `מ־${ltr('30')} ס"מ ועד מילימטר`, fs)); fade(ctx, e, () => foot(ctx, b, `מכ"ם: ${ltr('77')} גיגה הרץ`, fs)); });
  fade(ctx, k[4], () => { const w = Math.min(b.w * 0.8, 380), h = Math.min(b.h * 0.5, w * 0.62), x = cx - w / 2, yy = b.y + b.h * 0.47 - h / 2; rr(ctx, x, yy, w, h, 12); ctx.fillStyle = '#c5d1e4'; ctx.fill(); const iw = w * 0.74, gx = x + w * 0.03, gy = yy + h * 0.07, ih = h * 0.86; rr(ctx, gx, gy, iw, ih, 8); ctx.fillStyle = '#2a1f14'; ctx.fill(); ctx.save(); rr(ctx, gx, gy, iw, ih, 8); ctx.clip();
    for (const v of [0.2, 0.45]) wiggle(ctx, gx, gx + iw, gy + ih * v, ih * 0.07, iw * 0.24, T, COL.micro, { lw: 2.4, v: 70 }); for (let i = 0; i < 9; i++) { const mx = gx + iw * (0.12 + 0.095 * i), my = gy + ih * (0.56 + 0.1 * (i % 2)), a = Math.sin(T * 6 + i) * 1.1; dot(ctx, mx, my, 6, '#7fc4f0'); dot(ctx, mx + Math.cos(a) * 8, my + Math.sin(a) * 8, 3.4, '#fff'); dot(ctx, mx + Math.cos(a + 1.8) * 8, my + Math.sin(a + 1.8) * 8, 3.4, '#fff'); } ctx.beginPath(); ctx.ellipse(gx + iw / 2, gy + ih * 0.86, iw * 0.36, ih * 0.07, 0, 0, 7); ctx.fillStyle = '#e9f0fb'; ctx.fill(); ctx.restore();
    for (let i = 0; i < 3; i++) dot(ctx, x + w * 0.885, yy + h * (0.5 + i * 0.16), w * 0.032, '#5d6e8c'); rr(ctx, x + w * 0.82, yy + h * 0.13, w * 0.13, h * 0.16, 3); ctx.fillStyle = '#14301f'; ctx.fill(); text(ctx, '0:30', x + w * 0.885, yy + h * 0.25, h * 0.1, { w: 700, fill: GOOD, dir: 'ltr' }); title(ctx, b, 'גלי מיקרו', fs * 1.2, { fill: COL.micro }); foot(ctx, b, 'מולקולות המים מתחממות', fs); });
}

/* 10 */
const heat = (u) => { const S = [[0, [34, 18, 74]], [0.35, [150, 30, 110]], [0.65, [240, 110, 50]], [1, [255, 245, 170]]]; let i = 0; while (i < 2 && u > S[i + 1][0]) i++; const [a, A] = S[i], [z, B] = S[i + 1], k = clamp((u - a) / (z - a), 0, 1); return `rgb(${A.map((v, j) => Math.round(mix(v, B[j], k))).join()})`; };
function disc(ctx, x, y, r, T, th) { const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r); if (th) { g.addColorStop(0, heat(0.3)); g.addColorStop(0.55, heat(0.75)); g.addColorStop(0.85, heat(1)); g.addColorStop(1, heat(0.7)); } else { g.addColorStop(0, '#93a2bb'); g.addColorStop(1, '#c5d1e4'); } ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = g; ctx.fill(); dot(ctx, x, y, r * 0.34, th ? heat(0.25) : '#5d6e8c'); for (let i = 0; i < 5; i++) dot(ctx, x + Math.cos(i * 1.257 + T) * r * 0.22, y + Math.sin(i * 1.257 + T) * r * 0.22, r * 0.045, th ? heat(0.1) : INK); for (let i = 0; i < 12; i++) dot(ctx, x + Math.cos(i * 0.5236 + T) * r * 0.68, y + Math.sin(i * 0.5236 + T) * r * 0.68, r * 0.045, th ? heat(0.6) : '#5d6e8c'); ctx.beginPath(); ctx.arc(x, y, r * 0.95, -0.55, 0.55); ctx.arc(x, y, r * 0.5, 0.5, -0.5, true); ctx.closePath(); ctx.fillStyle = th ? heat(0.5) : '#a3362c'; ctx.fill(); }
function sceneMid(ctx, b, s) {
  const fs = fsOf(b), T = s.time, cx = b.x + b.w / 2, cy = b.y + b.h * 0.5, k0 = 1 - s.k(2), k1 = s.k(1), k2 = s.k(2) * (1 - s.k(4)), k4 = s.k(4);
  fade(ctx, k0, () => { const r = Math.min(b.h * 0.26, b.w * 0.26); title(ctx, b, 'אינפרה אדום', fs * 1.2, { fill: COL.ir }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2, q = (T * 0.5 + (i % 2) * 0.5) % 1; ctx.globalAlpha = k0 * (1 - q) * (1 - k1); photon(ctx, cx + Math.cos(a) * (r * 1.1 + q * r * 0.8), cy + Math.sin(a) * (r * 1.1 + q * r * 0.8), 26, COL.ir, 13, a, 6); } ctx.globalAlpha = k0; disc(ctx, cx, cy, r, 0.3, false);
    fade(ctx, k1, () => { const w = Math.min(b.w * 0.74, r * 2.9), h = r * 2.35; ctx.save(); rr(ctx, cx - w / 2, cy - h / 2, w, h, 12); ctx.fillStyle = heat(0); ctx.fill(); ctx.clip(); disc(ctx, cx, cy, r, 0.3, true); ctx.restore(); rr(ctx, cx - w / 2, cy - h / 2, w, h, 12); ctx.strokeStyle = '#a9bbd8'; ctx.lineWidth = 5; ctx.stroke(); text(ctx, 'חם', cx + r * 0.75, cy - r * 0.75, fs, { w: 700, fill: '#fff' }); });
    fade(ctx, 1 - k1, () => foot(ctx, b, 'כל גוף חם פולט אותה', fs)); fade(ctx, k1, () => foot(ctx, b, 'בלם שהתחמם, במצלמה תרמית', fs)); });
  fade(ctx, k2, () => { const w = b.w * 0.86, x = cx - w / 2, h = b.h * 0.24, y = cy - h * 0.45, g = ctx.createLinearGradient(x, 0, x + w, 0), lw = 3, top = b.y + b.h * 0.22; ['#7a1420', '#e2383f', '#f2913d', '#f2d43d', '#37b36b', '#3f8fe0', '#5b46d9', '#8446c9', '#3a1b66'].forEach((c, i) => g.addColorStop(i / 8, c)); title(ctx, b, 'אור נראה', fs * 1.2, { fill: '#ffe06a' }); rr(ctx, x, y, w, h, 10); ctx.fillStyle = g; ctx.fill(); wiggle(ctx, x + 6, x + w - 6, y + h / 2, h * 0.22, w * 0.06, T, 'rgba(255,255,255,.92)', { lw });
    text(ctx, `${ltr('700')} ננומטר`, x, y + h + fs * 1.5, fs, { w: 600, align: 'left' }); text(ctx, `${ltr('400')} ננומטר`, x + w, y + h + fs * 1.5, fs, { w: 600, align: 'right' }); foot(ctx, b, s.k(3) > 0.5 ? 'זה כל מה שהעין רואה' : 'בין אדום לסגול', fs); });
  fade(ctx, k4, () => { const r = Math.min(b.w, b.h) * 0.1, sx = b.x + b.w * 0.2, sy = b.y + b.h * 0.33, hx = b.x + b.w * 0.68, hy = b.y + b.h * 0.56; sun(ctx, sx, sy, r, T); const a = Math.atan2(hy - sy, hx - sx), D = Math.hypot(hx - sx, hy - sy); for (let i = 0; i < 6; i++) { const q = (T * 0.5 + i / 6) % 1, o = (i % 3 - 1) * r * 0.75; ctx.globalAlpha = k4 * Math.min(1, 5 * (1 - q)); const d = mix(r * 1.9, D - r * 1.7, q); photon(ctx, sx + Math.cos(a) * d - Math.sin(a) * o, sy + Math.sin(a) * d + Math.cos(a) * o, 28, COL.uv, 8, a, 6); } ctx.globalAlpha = k4; head(ctx, hx, hy, r * 1.7, { red: at(s.t, s.cue().s[4] + 1, 2) }); title(ctx, b, 'אולטרה סגול', fs * 1.2, { fill: COL.uv }); foot(ctx, b, 'לא רואים, ובכל זאת נשרפים', fs); });
}

/* 11 */
function sceneShort(ctx, b, s) {
  const fs = fsOf(b), T = s.time, cx = b.x + b.w / 2, k = [0, 1, 2, 3].map((i) => s.only(i));
  const rays = (x0, y0, y1, n, dy, col, wl, kk, stop) => { for (let i = 0; i < n; i++) { const q = (T * 0.5 + i * 0.37) % 1, x = mix(x0, y0, q), y = y1 + (i - (n - 1) / 2) * dy; ctx.globalAlpha = kk * Math.min(1, 6 * q, 6 * (1 - q)); if (!stop || !stop(x, i)) photon(ctx, x, y, 28, col, wl, 0, 5); } ctx.globalAlpha = kk; };
  fade(ctx, k[0], () => { const y = b.y + b.h * 0.47, R = Math.min(b.w * 0.19, b.h * 0.24), lx = b.x + b.w * 0.55, r = R * 0.42, px = b.x + b.w * 0.87; tube(ctx, b.x + b.w * 0.24, y, Math.min(b.w * 0.14, 62));      // חתך של רגל: עצם באמצע, בשר מסביב
    ctx.beginPath(); ctx.ellipse(lx, y, R, R * 1.1, 0, 0, 7); ctx.fillStyle = 'rgba(233,201,168,.38)'; ctx.fill(); ctx.strokeStyle = '#e9c9a8'; ctx.lineWidth = 2; ctx.stroke(); dot(ctx, lx, y, r, '#f4f7fc'); dot(ctx, lx, y, r * 0.42, '#d9b98f');
    rays(b.x + b.w * 0.29, px, y, 7, R * 0.33, COL.x, 6, k[0], (X, i) => i > 1 && i < 5 && X > lx - r * 0.55); rr(ctx, px, y - R * 1.3, b.w * 0.07, R * 2.6, 4); ctx.fillStyle = '#0a1324'; ctx.fill(); ctx.strokeStyle = COL.x; ctx.stroke(); ctx.fillStyle = '#f4f7fc'; ctx.fillRect(px + 2, y - r, b.w * 0.07 - 4, r * 2); ctx.fillStyle = 'rgba(244,247,252,.28)'; ctx.fillRect(px + 2, y - R * 1.1, b.w * 0.07 - 4, R * 2.2);
    text(ctx, 'העצם באמצע', lx, y + R * 1.3 + fs * 1.3, fs * 0.95, { w: 700 }); text(ctx, 'התמונה', b.x + b.w * 0.88, y + R * 1.3 + fs * 1.3, fs * 0.9, { w: 600 }); title(ctx, b, 'קרני רנטגן', fs * 1.2, { fill: COL.x }); foot(ctx, b, 'העצם בולמת, הבשר פחות', fs); });
  fade(ctx, k[1], () => { const w = Math.min(b.w * 0.74, 400), h = w * 0.52, x = cx - w / 2, y = b.y + b.h * 0.47 - h / 2, q = (T * 0.35) % 1; rr(ctx, x, y, w, h, 10); ctx.fillStyle = '#0a1324'; ctx.fill(); ctx.strokeStyle = COL.x; ctx.lineWidth = 2; ctx.stroke(); for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? 'rgba(127,208,240,.55)' : 'rgba(127,208,240,.22)'; rr(ctx, x + w * 0.08, y + h * (0.12 + i * 0.086), w * 0.84, h * 0.055, 3); ctx.fill(); } const fx = x + w * 0.66, fy = y + h * 0.49; dot(ctx, fx, fy, h * 0.055, BAD); ctx.strokeStyle = BAD; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(fx, fy, h * 0.13 * (1 + 0.08 * Math.sin(T * 5)), 0, 7); ctx.stroke(); const sx = x + w * q; ctx.fillStyle = 'rgba(127,208,240,.8)'; ctx.fillRect(sx, y + 3, 3, h - 6); text(ctx, 'פגם', fx, fy - h * 0.18, fs, { w: 700, fill: '#ffb3a8' }); title(ctx, b, 'קרני רנטגן', fs * 1.2, { fill: COL.x }); foot(ctx, b, 'תא סוללה בצילום רנטגן', fs); });
  fade(ctx, k[2], () => { const y = b.y + b.h * 0.47, R = Math.min(b.h, b.w) * 0.13, sh = Math.sin(T * 22) * 1.6; for (let i = 0; i < 14; i++) { const a = i * 2.4, r = R * Math.sqrt(i / 14); dot(ctx, cx + Math.cos(a) * r + sh, y + Math.sin(a) * r, R * 0.3, i % 2 ? '#ff9a86' : '#c9d6ea'); } for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, q = (T * 0.6 + (i % 3) / 3) % 1, d = mix(R * 1.6, b.w * 0.48, q); ctx.globalAlpha = k[2] * (1 - q); photon(ctx, cx + Math.cos(a) * d, y + Math.sin(a) * d, 34, COL.gamma, 5, a, 7); } ctx.globalAlpha = k[2]; title(ctx, b, 'קרינת גמא', fs * 1.2, { fill: COL.gamma }); foot(ctx, b, 'מתוך גרעין האטום', fs); });
  fade(ctx, k[3], () => { const y = b.y + b.h * 0.48, R = Math.min(b.h * 0.27, b.w * 0.3); ctx.beginPath(); ctx.ellipse(cx, y, R * 1.25, R, 0, 0, 7); ctx.fillStyle = 'rgba(233,201,168,.3)'; ctx.fill(); ctx.strokeStyle = '#e9c9a8'; ctx.lineWidth = 2; ctx.stroke(); for (let i = 0; i < 7; i++) { const a = i * 2 * Math.PI / 7 + 0.2, X = cx + Math.cos(a) * b.w * 0.47, Y = y + Math.sin(a) * b.h * 0.36; ctx.strokeStyle = 'rgba(111,214,160,.28)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(cx, y); ctx.stroke(); const q = (T * 0.55 + i * 0.3) % 1; photon(ctx, mix(X, cx, q), mix(Y, y, q), 30, COL.gamma, 5, Math.atan2(y - Y, cx - X), 5); } dot(ctx, cx, y, R * 0.16, BAD); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); title(ctx, b, 'קרינת גמא', fs * 1.2, { fill: COL.gamma }); foot(ctx, b, 'מכל הכיוונים, אל הגידול', fs); });
}

/* 12 */
function sceneAsk(ctx, b, s) {
  const fs = fsOf(b), T = s.time, k1 = s.k(1), y1 = b.y + b.h * 0.24, y2 = b.y + b.h * 0.64, ax = b.x + b.w * 0.8, R = Math.min(b.h * 0.1, 44), x0 = b.x + b.w * 0.3, u = Math.min(b.w * 0.13, 58);
  fade(ctx, k1, () => { torch(ctx, x0, y1, u, 1); for (let i = 0; i < 14; i++) { const q = (T * 0.55 + i * 0.618) % 1; photon(ctx, mix(x0 + 30, ax - R * 1.2, q), y1 + ((i % 5) - 2) * R * 0.34, 20, COL.light, 12, 0, 4.5); } atom(ctx, ax, y1, R, T, { r: 4.4 }); text(ctx, 'פנס חזק מאוד', b.x + b.w * 0.27, y1 + b.h * 0.15, fs, { w: 700, fill: COL.light }); });
  fade(ctx, at(s.t, s.sub(1, 0.5)), () => { tube(ctx, x0, y2, u); const q = (T * 0.4) % 1; photon(ctx, mix(x0 + 30, ax - R * 1.2, q), y2, 24, COL.x, 6, 0, 6); atom(ctx, ax, y2, R, T, { r: 4.4 }); text(ctx, 'רנטגן חלש', b.x + b.w * 0.27, y2 + b.h * 0.15, fs, { w: 700, fill: COL.x }); });
  fade(ctx, 1 - k1, () => text(ctx, 'מי יתלוש אלקטרון?', b.x + b.w / 2, b.y + b.h * 0.5, fs * 1.7, { w: 700, fill: E_COL, max: b.w - 20 })); fade(ctx, s.k(2), () => foot(ctx, b, 'מי מהם יתלוש אלקטרון?', fs * 1.05, { fill: E_COL }));
}

/* 13 */
function shoot(ctx, x0, ax, y, R, T, col, wl, n, ion, k, len = 24, lab) {   // ion: הפוטון תולש אלקטרון. הכול במחזור של 2.4 שניות
  const P = 2.4, p = (T % P) / P, hitAt = 0.42, out = ion ? ease(clamp((p - hitAt) / 0.3, 0, 1)) * (p > 0.92 ? 1 - (p - 0.92) / 0.08 : 1) : 0;
  for (let i = 0; i < n; i++) { const q = ion ? (p - (i / n) * 0.3) / hitAt + 0 : (T * 0.6 + i * 0.618) % 1, yy = y + (n > 1 ? ((i % 5) - 2) * R * 0.34 : -R * 0.34); if (q > 0 && q < 1) photon(ctx, mix(x0, ax - R * 1.02, q), yy, len, col, wl, 0, 6); }
  atom(ctx, ax, y, R, T, { out, dir: -0.55, kick: ion ? 0 : n > 1 ? 0.7 : 0.25, r: 5 }); return out;
}
function scenePhoton(ctx, b, s) {
  const fs = fsOf(b), T = s.time, k0 = s.only(0) + 0, k1 = s.only(1), cx = b.x + b.w / 2, R = Math.min(b.h * 0.11, 50), kk = s.k(2), y1 = b.y + b.h * 0.24, y2 = b.y + b.h * 0.64, x0 = b.x + b.w * 0.28, ax = b.x + b.w * 0.72, u = Math.min(b.w * 0.12, 56);
  fade(ctx, k0, () => { tube(ctx, x0, b.y + b.h * 0.47, u * 1.2); shoot(ctx, x0 + 20, ax, b.y + b.h * 0.47, R * 1.35, s.t * 1.3 + 0.5, COL.x, 6, 1, true, 1); title(ctx, b, 'רק הרנטגן', fs * 1.2, { fill: COL.x }); });
  fade(ctx, k1, () => { const rows = [['radio', 34], ['light', 16], ['uv', 10], ['x', 6]]; rows.forEach(([id, wl], i) => { const y = b.y + b.h * (0.24 + i * 0.155); photon(ctx, b.x + b.w * 0.6 + Math.sin(T * 2 + i) * 6, y, b.w * 0.36, COL[id], wl, 0, b.h * 0.035, 3); text(ctx, BAND[id].name, b.x + b.w - 14, y + fs * 0.35, fs, { w: 700, fill: COL[id], align: 'right', max: b.w * 0.32 }); }); title(ctx, b, 'פוטון: מנה אחת של קרינה', fs); foot(ctx, b, 'תדר גבוה יותר, מנה חזקה יותר', fs); });
  fade(ctx, kk, () => { torch(ctx, x0, y1, u, 1); shoot(ctx, x0 + 24, ax, y1, R, T, COL.light, 13, 15, false, 1, 20); text(ctx, 'הרבה מנות חלשות', b.x + b.w * 0.3, y1 + b.h * 0.155, fs, { w: 700, fill: COL.light, max: b.w * 0.55 }); fade(ctx, at(s.t, s.sub(2, 0.6)), () => text(ctx, 'נשאר', ax, y1 + R + fs * 1.35, fs, { w: 700 })); });
  fade(ctx, s.k(3), () => { tube(ctx, x0, y2, u); const o = shoot(ctx, x0 + 20, ax, y2, R, Math.max(0, s.time - 0), COL.x, 6, 1, true, 1); text(ctx, 'מנה אחת חזקה', b.x + b.w * 0.3, y2 + b.h * 0.155, fs, { w: 700, fill: COL.x }); fade(ctx, o, () => text(ctx, 'יוצא', ax, y2 + R + fs * 1.35, fs, { w: 700, fill: E_COL })); });
  fade(ctx, s.k(4), () => foot(ctx, b, 'יינון', fs * 1.35, { fill: E_COL }));
}

/* 14 */
function sceneLine(ctx, b, s) {
  const fs = fsOf(b), T = s.time, cx = b.x + b.w / 2, k5 = s.free ? 1 : s.k(5);
  fade(ctx, 1 - k5, () => {
    const mx = b.x + b.w * 0.5, k1 = s.k(1), k2 = s.k(2), y = b.y + b.h * 0.3, R = Math.min(b.h * 0.1, 44); fade(ctx, k2, () => { ctx.fillStyle = 'rgba(111,214,160,.13)'; ctx.fillRect(b.x, b.y, b.w / 2, b.h); }); fade(ctx, k1, () => { ctx.fillStyle = 'rgba(255,109,90,.15)'; ctx.fillRect(mx, b.y, b.w / 2, b.h); });
    ctx.strokeStyle = '#ff8a73'; ctx.lineWidth = 3.5; ctx.setLineDash([9, 6]); ctx.beginPath(); ctx.moveTo(mx, b.y + 4); ctx.lineTo(mx, b.y + b.h * at(s.t, s.cue().s[0], 0.9)); ctx.stroke(); ctx.setLineDash([]);
    fade(ctx, 1 - k1, () => pill(ctx, `בערך ${ltr('100')} ננומטר`, mx, b.y + b.h * 0.47, fs * 1.1, { bg: '#ff8a73', fill: INK }));
    fade(ctx, k1, () => { const x = b.x + b.w * 0.75; text(ctx, 'מייננת', x, b.y + fs * 1.7, fs * 1.25, { w: 700, fill: '#ffb3a8' }); const o = shoot(ctx, x - b.w * 0.17, x + 6, y + b.h * 0.03, R * 0.8, T, COL.x, 6, 1, true, 1, 18); ['אולטרה סגול קיצוני', 'רנטגן', 'גמא'].forEach((n, i) => text(ctx, n, x, b.y + b.h * 0.58 + i * fs * 1.6, fs * 1.02, { w: 600, max: b.w * 0.45 })); });
    fade(ctx, k2, () => { const x = b.x + b.w * 0.25; text(ctx, 'בלתי מייננת', x, b.y + fs * 1.7, fs * 1.25, { w: 700, fill: GOOD, max: b.w * 0.46 }); const q = s.k(3); fade(ctx, 1 - q, () => { shoot(ctx, x - b.w * 0.17, x + 6, y + b.h * 0.03, R * 0.8, T, COL.light, 11, 7, false, 1, 16); ['רדיו ומיקרו', 'אינפרה אדום ואור', 'רוב האולטרה סגול'].forEach((n, i) => text(ctx, n, x, b.y + b.h * 0.58 + i * fs * 1.6, fs * 1.02, { w: 600, max: b.w * 0.45 })); });
      fade(ctx, q, () => { text(ctx, 'אבל יכולה להזיק', x, b.y + b.h * 0.24, fs * 0.98, { w: 700, fill: E_COL, max: b.w * 0.46 }); fade(ctx, s.k(4), () => { const fy = b.y + b.h * 0.47, h = b.h * 0.14; for (const [w, c] of [[1, '#ff8a3d'], [0.55, '#ffd34d']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, fy - h * w * (1 + 0.08 * Math.sin(T * 9))); ctx.bezierCurveTo(x + h * 0.75 * w, fy - h * 0.25 * w, x + h * 0.55 * w, fy, x, fy); ctx.bezierCurveTo(x - h * 0.55 * w, fy, x - h * 0.6 * w, fy - h * 0.35 * w, x, fy - h * w); ctx.fill(); } text(ctx, 'עוצמה גבוהה מחממת', x, fy + fs * 1.3, fs * 0.95, { w: 600, max: b.w * 0.46 }); }); fade(ctx, at(s.t, s.sub(4, 0.45)), () => { const y3 = b.y + b.h * 0.76; sun(ctx, x, y3, Math.min(b.h * 0.05, 22), T); text(ctx, 'השמש פוגעת בעור', x, y3 + b.h * 0.14, fs * 0.95, { w: 600, max: b.w * 0.46 }); }); }); });
  });
  fade(ctx, k5, () => { const [id, p] = gameOf(s), e = BAND[id].ion === 1, n = p ? 12 : 1, y = b.y + b.h * 0.45, x0 = b.x + b.w * 0.1, ax = b.x + b.w * 0.66, R = Math.min(b.h * 0.15, b.w * 0.15, 74); text(ctx, BAND[id].name, cx, b.y + fs * 1.7, fs * 1.3, { w: 700, fill: COL[id] }); text(ctx, p ? 'עוצמה חזקה: הרבה פוטונים' : 'עוצמה חלשה: מעט פוטונים', cx, b.y + fs * 3.1, fs * 0.95, { fill: '#fff' });
    shoot(ctx, x0, ax, y + b.h * 0.05, R, s.free ? s.ft + 0.2 : T, COL[id], WL[id], n, e, 1, Math.max(26, WL[id] * 1.5)); rr(ctx, b.x + b.w * 0.1, b.y + b.h * 0.78, b.w * 0.8, b.h * 0.14, 10); ctx.fillStyle = e ? 'rgba(255,109,90,.2)' : 'rgba(111,214,160,.18)'; ctx.fill(); ctx.strokeStyle = e ? BAD : GOOD; ctx.lineWidth = 2; ctx.stroke(); text(ctx, e ? 'האלקטרון יוצא: יינון' : id === 'uv' ? 'נשאר. רק הקצה הגבוה מיינן' : 'האלקטרון נשאר', cx, b.y + b.h * 0.85 + fs * 0.4, fs * 1.1, { w: 700, fill: e ? '#ffb3a8' : '#9ff0c4', max: b.w * 0.76 }); });
}

/* 15 */
function sceneParts(ctx, b, s) {
  const fs = fsOf(b), T = s.time, k3 = s.k(3), cx = b.x + b.w / 2, k1 = s.k(1);
  fade(ctx, 1 - k1, () => { title(ctx, b, 'לא כל קרינה היא גל', fs * 1.1); wiggle(ctx, b.x + b.w * 0.1, b.x + b.w * 0.9, b.y + b.h * 0.34, b.h * 0.07, b.w * 0.1, T, COL.gamma); for (let i = 0; i < 6; i++) { const q = (T * 0.3 + i / 6) % 1; dot(ctx, b.x + b.w * mix(0.08, 0.92, q), b.y + b.h * 0.62 + Math.sin(i * 2) * 10, 9, i % 2 ? '#ff9a86' : '#c9d6ea'); } text(ctx, 'גל', cx, b.y + b.h * 0.49, fs, { w: 700, fill: COL.gamma }); text(ctx, 'חלקיקים', cx, b.y + b.h * 0.77, fs, { w: 700 }); });
  fade(ctx, k1 * (1 - k3), () => { title(ctx, b, 'חלקיקים', fs * 1.2, { fill: E_COL }); const r = Math.min(b.h * 0.032, 13); [['אלפא', 'שני פרוטונים ושני נייטרונים', 0], ['בטא', 'אלקטרון מהיר', 1], ['נייטרון', 'חלקיק בלי מטען', 2]].forEach(([n, d, i]) => fade(ctx, at(s.t, s.sub(1, 0.18 * i)), () => { const y = b.y + b.h * (0.27 + i * 0.205), h = b.h * 0.175; rr(ctx, b.x + 10, y - h / 2, b.w - 20, h, 10); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill(); const x = b.x + b.w * 0.15 + Math.sin(T * 2 + i) * 5; if (i === 0) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([p, q]) => dot(ctx, x + p * r * 0.85, y + q * r * 0.85, r, p * q > 0 ? '#ff9a86' : '#c9d6ea')); else if (i === 1) electron(ctx, x, y, r * 0.9); else dot(ctx, x, y, r * 1.15, '#c9d6ea'); text(ctx, n, b.x + b.w - 22, y - fs * 0.1, fs * 1.2, { w: 700, align: 'right' }); text(ctx, d, b.x + b.w - 22, y + fs * 1.2, fs * 0.92, { align: 'right', max: b.w * 0.66 }); })); fade(ctx, s.k(2), () => foot(ctx, b, 'מייננים, אבל לא בסרגל הגלים', fs)); });
  fade(ctx, k3, () => { title(ctx, b, 'מה קובע את ההשפעה?', fs * 1.1); [['הסוג', 'איזו קרינה'], ['האנרגיה', 'של כל מנה או חלקיק'], ['הכמות', 'כמה נקלט בגוף'], ['משך החשיפה', 'שנייה או שנים']].forEach(([n, d], i) => fade(ctx, at(s.t, s.sub(4, 0.05 + 0.2 * i), 0.35), () => { const w = b.w * 0.45, h = b.h * 0.27, x = cx + (i % 2 ? -1 : 1) * b.w * 0.235, y = b.y + b.h * (0.34 + 0.33 * (i >> 1)); rr(ctx, x - w / 2, y - h / 2, w, h, 12); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); ctx.strokeStyle = [COL.gamma, COL.x, COL.micro, COL.uv][i]; ctx.lineWidth = 2.5; ctx.stroke(); text(ctx, n, x, y - fs * 0.05, fs * 1.2, { w: 700, fill: [COL.gamma, COL.x, COL.micro, COL.uv][i], max: w - 10 }); text(ctx, d, x, y + fs * 1.45, fs * 0.92, { max: w - 10 }); })); });
}

const seq = (s, i) => s.only(i);
const DEF = {
  order: ORDER, cues: CUES, hold: { all: 1.5, long: 1.8, mid: 1.6, short: 1.8, ask: 0, photon: 2.2, line: 1, parts: 2.2 }, stillAt: { all: 0.6, long: 0.99, mid: 0.99, short: 0.1, photon: 0.97, line: 0.8 }, init: () => ({}),
  act: (s, c) => { if (!['lower', 'higher', 'power'].includes(c) || s.mode !== 'line') return false; const [b, p] = gameOf(s), i = GAME.indexOf(b); s.goFree(); s.x = { b: c === 'power' ? b : GAME[clamp(i + (c === 'higher' ? 1 : -1), 0, 6)], p: c === 'power' ? (s.x.b ? !p : true) : p }; return true; },
  band: (s, z) => { if (s.mode !== 'line' || (!s.free && s.t < s.cue().s[5]) || z === 'mains') return false; const p = gameOf(s)[1]; s.goFree(); s.x = { b: z, p }; return true; },
  scenes: { all: sceneAll, long: sceneLong, mid: sceneMid, short: sceneShort, ask: sceneAsk, photon: scenePhoton, line: sceneLine, parts: sceneParts },
  ruler: {
    all: (s) => { const o = {}; ['radio', 'micro', 'ir', 'light', 'uv', 'x', 'gamma'].forEach((i, n) => { o[i] = s.k(3) > 0 ? s.k(3) : n === 0 ? s.k(1) : n === 6 ? s.k(2) : 0; }); return { lit: o }; },
    long: (s) => ({ lit: { radio: s.k(0) * (1 - s.k(2)), micro: s.k(2) } }), mid: (s) => ({ lit: { ir: 1 - s.k(2), light: s.k(2) * (1 - s.k(4)), uv: s.k(4) } }), short: (s) => ({ lit: { x: 1 - s.k(2), gamma: s.k(2) } }),
    ask: (s) => ({ lit: { light: s.k(1), x: at(s.t, s.sub(1, 0.5)) } }), photon: (s) => ({ lit: { light: s.only(2) + s.k(3), x: Math.max(s.only(0), s.k(3)) } }),
    line: (s) => { if (s.free || s.k(5) > 0.5) return { lit: { [gameOf(s)[0]]: 1 }, ion: 1 }; const a = s.k(1), n = s.k(2); return { lit: a < 0.01 ? { uv: 1 } : { uv: 0.4, x: a, gamma: a, radio: n, micro: n, ir: n, light: n }, ion: s.k(0) }; }, parts: () => ({}),
  },
};
export class Lab extends Story { constructor(still) { super(DEF, still); } }
export const sceneLen = (m) => new Lab().len(m);
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export { layout };
