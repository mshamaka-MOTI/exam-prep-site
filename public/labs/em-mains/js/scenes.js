// פרק 3: קרינה מרשת החשמל. שבע סצנות, לפי קטעי ההסבר הקולי (js/cues.js).
// הבסיס המשותף לשלושת הפרקים: ../../em-wave/js/core.js. ציורים קטנים: ../../em-wave/js/art.js.
// המספרים: מייבש שיער, הרשות הגרמנית להגנה מקרינה (BfS). ערך הייחוס 200 µT: ICNIRP 2010. 0.3 עד 0.4 µT: ארגון הבריאות העולמי, 2007. 4 mG: משרדי הבריאות והגנת הסביבה, 2020.
import { glide, Story, frame, layout, wiggle, rings, photon, MAINS, at, clamp, ease, mix, rr, text, pill, fade, arrow, electron, ltr, lines, title, foot, note, fsOf, caption2, INK, SOFT, EF, BF, GOOD, BAD, E_COL, NIGHT } from '../../em-wave/js/core.js';
import { car, fob, socket, lamp, dryer, head } from '../../em-wave/js/art.js';
import { CUES } from './cues.js';

export const ORDER = ['place', 'cord', 'near', 'ask', 'dist', 'health', 'car'];
export const INFO = {
  place: ['איפה החשמל בסרגל', '50 הרץ', 'ברשת החשמל יש 50 מחזורים בשנייה. אורך גל כזה הוא 6,000 קילומטר, רחוק מאוד מגלי הרדיו.'],
  cord: ['מתח, זרם ושני שדות', 'מנורה כבויה ודולקת', 'מתח יוצר שדה חשמלי, גם כשהמנורה כבויה. זרם יוצר שדה מגנטי, רק כשהיא דולקת.'],
  near: ['גל או שדה', 'למה המדויק הוא שדות', 'באנטנה הגל נפרד ויוצא לדרך. סביב כבל החשמל השדות נשארים קרובים ונחלשים מהר. בעברית קוראים לזה קרינה מרשת החשמל.'],
  ask: ['נחשו', 'קיר או מרחק', 'ליד מכשיר חשמלי יש שדה מגנטי. מה מקטין אותו יותר: קיר או מרחק?'],
  dist: ['המרחק עושה את העבודה', 'מייבש שיער', 'השדה של מייבש שיער: עד 2,000 מיקרו טסלה ב־3 ס"מ, עד 7 ב־30 ס"מ, ועד 0.3 במטר.'],
  health: ['מה ידוע על הבריאות', 'בדיוק כמו במקורות', 'הגבולות הבינלאומיים מונעים השפעה של שדות חזקים. לגבי חשיפה נמוכה לאורך שנים יש קשר סטטיסטי ללוקמיה בילדים, ולא הוכח שהשדה הוא הגורם.'],
  car: ['וברכב חשמלי?', 'ליד הרגליים, בהאצה ובבלימה', 'הזרם הגדול בכבלים יוצר שדה מגנטי, והוא הכי חזק ליד הרגליים. הסכנה הגדולה במתח גבוה היא התחשמלות, לא קרינה.'],
};
const DIST = [['d3', '3 ס"מ', 6, 2000, 'עד 2,000'], ['d30', '30 ס"מ', 0.01, 7, 'עד 7'], ['d100', 'מטר', 0.01, 0.3, 'עד 0.3']];
const distOf = (s) => { if (s.x.d !== undefined) return s.x.d; const c = s.cue().s; return s.t >= c[5] - 0.1 && s.t < (c[6] ?? 1e9) + 0.6 ? 2 : s.t >= c[6] ? 0 : s.t >= c[4] - 0.1 ? 1 : 0; };
const DRIVE = { accel: ['האצה', 1], cruise: ['מהירות קבועה', 0.3], brake: ['בלימה', 0.85] };
const driveOf = (s) => s.x.g ?? (s.t > s.cue().s[6] - 0.1 ? (s.t < s.cue().s[6] + 1.5 ? 'accel' : 'brake') : s.mode === 'car' && s.t > s.sub(2, 0.72) && s.t < s.cue().s[3] ? 'brake' : s.t > s.sub(2, 0.4) ? 'accel' : 'cruise');
const cordOf = (s) => { if (s.x.plug !== undefined) return [s.x.plug ? 1 : 0, s.x.plug && s.x.lamp ? 1 : 0]; return [s.k(1), s.k(3)]; };
export const UI = {
  ask: { opts: [['קיר', false], ['מרחק', true]], right: 'נכון. לחצו על המשך כדי לראות כמה.', wrong: 'לא. קיר רגיל כמעט לא עוצר שדה מגנטי. לחצו על המשך.' },
  buttons: (s) => { if (s.mode === 'cord') { const [p, l] = cordOf(s).map((v) => v > 0.5); return [['plug', p ? 'לנתק מהשקע' : 'לחבר לשקע'], ['lamp', l ? 'לכבות' : 'להדליק']]; } if (s.mode === 'dist') return DIST.map(([k, n], i) => [k, n, distOf(s) === i]); if (s.mode === 'car') return Object.entries(DRIVE).map(([k, [n]]) => [k, n, s.free && driveOf(s) === k]); return []; },
  note: (s) => { if (!s.free) return ''; if (s.mode === 'cord') { const [p, l] = cordOf(s); return l ? 'יש מתח וזורם זרם: שני השדות קיימים.' : p ? 'יש מתח ואין זרם: רק שדה חשמלי.' : 'אין מתח ואין זרם: אין שדות.'; } if (s.mode === 'dist') return `במרחק ${DIST[distOf(s)][1]} נמדדו ליד מייבשי שיער ${DIST[distOf(s)][4]} מיקרו טסלה.`; if (s.mode === 'car') return { accel: 'בהאצה הזרם גדול, ולכן השדה גדול יותר.', cruise: 'במהירות קבועה הזרם קטן יותר, וגם השדה.', brake: 'בבלימה הזרם חוזר לסוללה, והשדה שוב גדול.' }[driveOf(s)]; return ''; },
  formula: (s) => (s.mode === 'place' ? 'λ = c / f = 300,000 / 50 = 6,000 km' : ''),
  still: ['cord', 20],
};
const dot = (ctx, x, y, r, c) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = c; ctx.fill(); };

/* 15 */
function scenePlace(ctx, b, s, L) {
  const fs = fsOf(b), T = s.time, cx = b.x + b.w / 2, k1 = s.k(1), k2 = s.only(2), k3 = s.k(3);
  fade(ctx, 1 - s.k(2), () => { const u = Math.min(b.w * 0.15, b.h * 0.17), y = b.y + b.h * mix(0.48, 0.31, k1); socket(ctx, cx, y, u, 1); fade(ctx, 1 - k1, () => title(ctx, b, 'החשמל שבשקע', fs * 1.1)); fade(ctx, k1, () => { wiggle(ctx, b.x + b.w * 0.08, b.x + b.w * 0.92, b.y + b.h * 0.64, b.h * 0.085, b.w * 0.28, T, E_COL, { v: 70, lw: 3.2 }); foot(ctx, b, `${ltr('50')} מחזורים בשנייה = ${ltr('50')} הרץ`, fs * 1.05, { fill: E_COL }); }); });
  fade(ctx, k2, () => { text(ctx, `${ltr('50')} הרץ`, cx, b.y + b.h * 0.34, fs * 2, { w: 700, fill: E_COL }); text(ctx, 'גלי רדיו: החל מאלפי הרץ', cx, b.y + b.h * 0.47, fs * 1.05, { w: 600 }); text(ctx, 'ועד מיליארד הרץ', cx, b.y + b.h * 0.47 + fs * 1.5, fs * 1.05, { w: 600 }); const x = b.x + b.w * 0.07; arrow(ctx, x + b.w * 0.2, b.y + b.h * 0.74, x, b.y + b.h * 0.95, E_COL, 4, 14); text(ctx, 'כאן, בקצה הסרגל', x + b.w * 0.24, b.y + b.h * 0.76, fs, { w: 700, fill: E_COL, align: 'left' }); });
  fade(ctx, k3, () => { const R = Math.min(b.h * 0.29, b.w * 0.36), y = b.y + b.h * 0.5; for (const [q, c] of [[1, '#2f6fc0'], [0.97, '#8a5a3c'], [0.55, '#d9822e'], [0.19, '#ffd98a']]) dot(ctx, cx, y, R * q, c); const g = at(s.t, s.sub(3, 0.35), 1.6), a = -2.1, X = cx + Math.cos(a) * R, Y = y + Math.sin(a) * R; ctx.save(); ctx.beginPath(); ctx.arc(cx, y, R, 0, 7); ctx.restore(); dot(ctx, X, Y, 5, '#fff'); if (g > 0.05) arrow(ctx, X, Y, mix(X, cx + Math.cos(a) * R * 0.08, g), mix(Y, y + Math.sin(a) * R * 0.08, g), '#fff', 4, 12); title(ctx, b, `אורך גל: ${ltr('6,000')} ק"מ`, fs * 1.2, { fill: E_COL }); foot(ctx, b, `עד מרכז כדור הארץ: ${ltr('6,371')} ק"מ`, fs * 0.98); });
}

/* 16 */
function sceneCord(ctx, b, s) {
  const fs = fsOf(b), T = s.time, [v, i] = cordOf(s), y = b.y + b.h * 0.5, xs = b.x + b.w * 0.12, xl = b.x + b.w * 0.86, u = Math.min(b.w * 0.085, 44), ls = Math.min(b.h * 0.15, 62), un = s.x.plug === false, x0 = xs + u + (un ? 26 : 2), x1 = xl - ls * 0.05, cy = y, sw = Math.sin(T * 3.2);
  socket(ctx, xs, y, u, 1); lamp(ctx, xl, y - ls * 0.95, ls, i, T);
  ctx.strokeStyle = '#e9f0fb'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1, cy); ctx.stroke(); ctx.lineCap = 'butt'; rr(ctx, x0 - 10, cy - 9, 20, 18, 4); ctx.fillStyle = '#7f93b5'; ctx.fill();
  const N = b.w < 500 ? 4 : 6, a = x0 + b.w * 0.09, z = x1 - b.w * 0.13;
  fade(ctx, v, () => { for (let j = 0; j < N; j++) { const x = mix(a, z, j / (N - 1)) - (z - a) / (N - 1) * 0.28, l = b.h * 0.17 * Math.abs(sw); for (const q of [-1, 1]) if (l > 6) { const y0 = cy + q * 10; if (sw > 0) arrow(ctx, x, y0, x, y0 + q * l, EF, 3, 9); else arrow(ctx, x, y0 + q * l, x, y0, EF, 3, 9); } } });
  fade(ctx, i, () => { for (let j = 0; j < N; j++) { const x = mix(a, z, j / (N - 1)) + (z - a) / (N - 1) * 0.1; for (const r of [0.08, 0.145]) { ctx.strokeStyle = BF; ctx.lineWidth = 3; ctx.globalAlpha = i * (0.35 + 0.65 * Math.abs(sw)) * (r > 0.1 ? 0.6 : 1); ctx.beginPath(); ctx.ellipse(x, cy, b.h * r * 0.28, b.h * r, 0, 0.35, 2 * Math.PI - 0.35); ctx.stroke(); const ty = sw > 0 ? 1 : -1, ex = x - b.h * r * 0.28, ey = cy; ctx.fillStyle = BF; ctx.beginPath(); ctx.moveTo(ex, ey + ty * 7); ctx.lineTo(ex - 5, ey - ty * 3); ctx.lineTo(ex + 5, ey - ty * 3); ctx.fill(); } } ctx.globalAlpha = i; for (let j = 0; j < 7; j++) { const x = mix(a, z, (j + 0.5) / 7) + sw * 12; electron(ctx, x, cy, 3.6); } });
  const r1 = b.y + b.h * 0.83, r2 = b.y + b.h * 0.935, row = (yy, k, on, off, col) => { dot(ctx, b.x + b.w - 20, yy - fs * 0.34, fs * 0.36, k > 0.5 ? col : '#3b4c6b'); text(ctx, k > 0.5 ? on : off, b.x + b.w - 20 - fs * 0.8, yy, fs * 1.02, { w: 700, fill: k > 0.5 ? col : SOFT, align: 'right', max: b.w - 50 }); };
  const ready = s.x.plug !== undefined ? 1 : s.k(1); fade(ctx, ready, () => { row(r1, v, 'יש מתח: שדה חשמלי', 'אין מתח: אין שדה חשמלי', EF); fade(ctx, s.x.plug !== undefined ? 1 : s.k(2), () => row(r2, i, 'זורם זרם: שדה מגנטי', 'אין זרם: אין שדה מגנטי', BF)); });
  title(ctx, b, s.x.plug === undefined && s.k(5) > 0.5 ? 'מתח: חשמלי. זרם: מגנטי' : i > 0.5 ? 'המנורה דולקת' : un ? 'מנותק מהשקע' : v > 0.5 ? 'המנורה כבויה' : 'מה יש סביב הכבל?', fs * 1.1);
}

/* 17 */
function bound(ctx, x, y, R, T, k = 1) { const sw = Math.sin(T * 3.2); for (let i = 1; i <= 4; i++) { const r = R * i / 4, a = k * Math.abs(sw) * Math.pow(1.02 - i / 4.6, 1.2); ctx.globalAlpha = clamp(a, 0, 1); ctx.strokeStyle = BF; ctx.lineWidth = 3.4 - i * 0.45; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; dot(ctx, x, y, 9, '#e9f0fb'); dot(ctx, x, y, 5, '#c98a4c'); }
function sceneNear(ctx, b, s) {
  const fs = fsOf(b), T = s.time, k1 = s.k(1), k2 = s.k(2), k4 = s.k(4), y1 = b.y + b.h * 0.25, y2 = b.y + b.h * 0.65, x = b.x + b.w * 0.2;
  fade(ctx, 1 - k1, () => text(ctx, 'אז זו קרינה?', b.x + b.w / 2, b.y + b.h * 0.5, fs * 2, { w: 700, fill: E_COL, max: b.w - 20 }));
  fade(ctx, k1, () => { ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h * 0.44); ctx.clip(); rings(ctx, x, y1, b.w * 0.76, T, { gap: 52, v: 58, both: 0, a0: -0.42, a1: 0.42, lw: 3.2, k: k1 }); ctx.restore(); ctx.globalAlpha = k1; rr(ctx, x - 5, y1 - b.h * 0.12, 10, b.h * 0.24, 5); ctx.fillStyle = '#a9bbd8'; ctx.fill(); electron(ctx, x, y1 + Math.sin(T * 7) * b.h * 0.08, 5.5); text(ctx, 'אנטנה: הגל יוצא לדרך', b.x + b.w - 14, b.y + fs * 1.5, fs * 1.05, { w: 700, align: 'right', max: b.w - 24 }); });
  fade(ctx, k2, () => { ctx.strokeStyle = 'rgba(201,214,234,.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b.x + 12, b.y + b.h * 0.445); ctx.lineTo(b.x + b.w - 12, b.y + b.h * 0.445); ctx.stroke(); ctx.save(); bound(ctx, x + 6, y2, Math.min(b.h * 0.16, b.w * 0.17), T, k2); ctx.restore(); ctx.globalAlpha = k2; text(ctx, 'כבל חשמל (בחתך):', b.x + b.w - 14, y2 - fs * 0.9, fs * 1.05, { w: 700, align: 'right', max: b.w * 0.58 }); text(ctx, s.k(3) > 0.5 ? 'שדות, לא גל' : 'נשארים קרובים', b.x + b.w - 14, y2 + fs * 0.75, fs * (s.k(3) > 0.5 ? 1.4 : 1.1), { w: 700, fill: BF, align: 'right', max: b.w * 0.58 }); });
  fade(ctx, k4, () => pill(ctx, 'בשפה היומיומית: "קרינה מרשת החשמל"', b.x + b.w / 2, b.y + b.h * 0.885, fs * 0.95, { bg: E_COL, fill: INK, max: b.w - 14 })); fade(ctx, s.k(5), () => text(ctx, 'ותמיד בלתי מייננת', b.x + b.w / 2, b.y + b.h * 0.975, fs * 0.95, { w: 700, fill: GOOD }));
}

/* 18 */
function brick(ctx, x, y, w, h) { ctx.fillStyle = '#9a6a50'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#d9c3b3'; ctx.lineWidth = 2; const r = Math.round(h / 20), q = h / r; for (let i = 0; i <= r; i++) { ctx.beginPath(); ctx.moveTo(x, y + i * q); ctx.lineTo(x + w, y + i * q); ctx.stroke(); if (i < r) { const m = x + w * (i % 2 ? 0.33 : 0.66); ctx.beginPath(); ctx.moveTo(m, y + i * q); ctx.lineTo(m, y + (i + 1) * q); ctx.stroke(); } } }
// השדה המגנטי של המנוע שבמכשיר: לולאות סגורות שיוצאות ממנו וחוזרות אליו, עומדות במקום, מתחלפות בכיוון ונחלשות עם המרחק. לא טבעות שמתרחקות
function field(ctx, x, y, R, T, k = 1, n = 6) {
  const sw = Math.sin(T * 3.2), pulse = 0.35 + 0.65 * Math.abs(sw); ctx.strokeStyle = ctx.fillStyle = BF;
  for (let i = 1; i <= n; i++) { const r = R * Math.pow(i / n, 1.35), al = k * clamp(1.12 - i / (n + 0.4), 0, 1); ctx.lineWidth = 3.6 - 2 * i / n;
    for (const q of [1, -1]) { ctx.globalAlpha = al * pulse; ctx.beginPath(); for (let j = 0; j <= 48; j++) { const a = Math.PI * j / 48, d = r * Math.sin(a) ** 2; ctx[j ? 'lineTo' : 'moveTo'](x + q * d * Math.sin(a), y - d * Math.cos(a)); } ctx.stroke();
      const h = clamp(r * 0.09, 4, 8), up = sw > 0 ? -1 : 1, X = x + q * r; ctx.beginPath(); ctx.moveTo(X, y + up * h); ctx.lineTo(X - h * 0.75, y - up * h * 0.7); ctx.lineTo(X + h * 0.75, y - up * h * 0.7); ctx.fill(); } }
  ctx.globalAlpha = 1;
}
function sceneAsk(ctx, b, s) {
  const fs = fsOf(b), T = s.time, y = b.y + b.h * 0.38, u = Math.min(b.w * 0.14, 62), x = b.x + b.w * 0.32; fade(ctx, 1, () => { dryer(ctx, x, y, u); field(ctx, x - u * 1.25, y, b.w * 0.5, T, s.k(1)); }); fade(ctx, s.k(1) * (1 - s.k(2)), () => foot(ctx, b, 'סביב המכשיר: שדה מגנטי', fs, { fill: BF }));
  fade(ctx, s.k(2), () => { const yy = b.y + b.h * 0.74, h = b.h * 0.15; brick(ctx, b.x + b.w * 0.67, yy - h / 2, b.w * 0.13, h); text(ctx, 'קיר?', b.x + b.w * 0.735, yy + h / 2 + fs * 1.4, fs * 1.1, { w: 700 }); arrow(ctx, b.x + b.w * 0.27, yy, b.x + b.w * 0.12, yy, '#fff', 3, 11); arrow(ctx, b.x + b.w * 0.27, yy, b.x + b.w * 0.42, yy, '#fff', 3, 11); text(ctx, 'מרחק?', b.x + b.w * 0.27, yy + h / 2 + fs * 1.4, fs * 1.1, { w: 700 }); });
}

/* 19 */
const lg = (v) => Math.log10(v), SC = [-2.2, 3.5], scx = (b, v) => b.x + b.w * (0.06 + 0.88 * (lg(v) - SC[0]) / (SC[1] - SC[0]));
function scale(ctx, b, y, fs) { ctx.strokeStyle = SOFT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(scx(b, 0.0075), y); ctx.lineTo(scx(b, 2800), y); ctx.stroke(); for (const [v, n] of [[0.01, '0.01'], [0.1, '0.1'], [1, '1'], [10, '10'], [100, '100'], [1000, '1,000']]) { const x = scx(b, v); ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4); ctx.stroke(); text(ctx, n, x, y + fs * 1.15, Math.max(11.5, fs * 0.76), { dir: 'ltr', fill: SOFT }); } }
function sceneDist(ctx, b, s) {
  const fs = fsOf(b), T = s.time, c = s.cue().s, wall = s.free ? 0 : s.k(1) * (1 - s.k(2)), k2 = s.free ? 1 : s.k(2), d = distOf(s), y = b.y + b.h * 0.3, u = Math.min(b.w * 0.12, b.h * 0.13, 56), x = b.x + b.w * 0.27;
  fade(ctx, 1 - k2, () => { fade(ctx, wall, () => brick(ctx, b.x + b.w * 0.5, b.y + b.h * 0.14, b.w * 0.09, b.h * 0.64)); dryer(ctx, x, b.y + b.h * 0.45, u); field(ctx, x - u * 1.25, b.y + b.h * 0.45, b.w * 0.66, T, 1 - k2, 7); ctx.globalAlpha = 1 - k2; fade(ctx, 1 - wall, () => foot(ctx, b, 'המרחק', fs * 1.3, { fill: E_COL })); fade(ctx, wall, () => foot(ctx, b, 'השדה עובר דרך הקיר', fs, { fill: BF })); });
  fade(ctx, k2, () => {
    const px = [0.37, 0.56, 0.84][d] * b.w + b.x; s.hx = glide(s, 'hx', px); ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h * 0.64); ctx.clip(); dryer(ctx, x, y, u); field(ctx, x - u * 1.25, y, b.w * 0.62, T, k2, 6); ctx.restore(); ctx.globalAlpha = k2;
    const k3 = s.free ? 1 : s.k(3); fade(ctx, k3, () => { const hy = y, r = Math.min(b.h * 0.075, 30); rr(ctx, s.hx, hy - r * 0.85, r * 1.5, r * 1.7, 5); ctx.fillStyle = '#e9f0fb'; ctx.fill(); rr(ctx, s.hx + r * 0.18, hy - r * 0.65, r * 1.14, r * 0.62, 3); ctx.fillStyle = '#14301f'; ctx.fill(); text(ctx, 'µT', s.hx + r * 0.75, hy - r * 0.2, r * 0.45, { w: 700, fill: GOOD, dir: 'ltr' }); dot(ctx, s.hx, hy, 4.5, E_COL);
      const yy = y + u * 1.62; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, yy - 5); ctx.lineTo(x, yy + 5); ctx.moveTo(x, yy); ctx.lineTo(s.hx, yy); ctx.moveTo(s.hx, yy - 5); ctx.lineTo(s.hx, yy + 5); ctx.stroke(); text(ctx, DIST[d][1], clamp((x + s.hx) / 2, x + fs * 1.6, b.x + b.w), yy + fs * 1.25, fs, { w: 700 });
      const sy = b.y + b.h * 0.82, [, , lo, hi, lab] = DIST[d]; scale(ctx, b, sy, fs); const A = scx(b, lo), Z = scx(b, hi); rr(ctx, A, sy - b.h * 0.062, Z - A, b.h * 0.045, 5); ctx.fillStyle = BF; ctx.fill(); text(ctx, `${lab.replace(/[\d.,]+/, (m) => ltr(m))} מיקרו טסלה`, clamp(Z, b.x + b.w * 0.4, b.x + b.w * 0.6), sy - b.h * 0.095, fs * 1.15, { w: 700, fill: BF, max: b.w * 0.76 }); const rx0 = scx(b, 200); ctx.strokeStyle = BAD; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(rx0, sy - b.h * 0.075); ctx.lineTo(rx0, sy + 5); ctx.stroke(); ctx.setLineDash([]); });
    fade(ctx, k3, () => note(ctx, b, `מיקרו טסלה. הקו האדום: ערך הייחוס של ICNIRP לציבור, ${ltr('200')}`, fs)); fade(ctx, 1 - k3, () => foot(ctx, b, 'מייבש שיער', fs * 1.1));
  });
}

/* 20 */
function sceneHealth(ctx, b, s) {
  const fs = fsOf(b), T = s.time, cx = b.x + b.w / 2, c = s.cue().s, k = [1, 2, 3, 4].map((i) => s.k(i)), sy = b.y + b.h * 0.3;
  fade(ctx, 1 - k[0], () => text(ctx, 'מה ידוע, ומה עדיין לא', cx, b.y + b.h * 0.5, fs * 1.5, { w: 700, fill: E_COL, max: b.w - 20 }));
  fade(ctx, k[0], () => {
    text(ctx, 'שדה מגנטי, במיקרו טסלה', cx, b.y + fs * 1.35, fs * 0.9, { fill: SOFT }); scale(ctx, b, sy, fs);
    const mk = (v, t1, t2, col, up, kk, ax = 0) => fade(ctx, kk, () => { const x = scx(b, v), y0 = sy - 4, y1 = sy - b.h * 0.085; ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(x, y0 + 6); ctx.lineTo(x, y1); ctx.stroke(); text(ctx, t1, x + ax, y1 - fs * 0.35, fs * 0.95, { w: 700, fill: col, max: b.w * 0.5, align: up }); });
    fade(ctx, k[0], () => { const a = scx(b, 200); ctx.fillStyle = 'rgba(255,109,90,.22)'; ctx.fillRect(a, sy - b.h * 0.075, scx(b, 2800) - a, b.h * 0.075); }); mk(200, `ערך ייחוס: ${ltr('200')}`, '', '#ffb3a8', 'center', k[0], 2); mk(0.4, `${ltr('0.3-0.4')}`, '', E_COL, 'left', k[2], -6); mk(0.07, `בית: ${ltr('0.07')}`, '', GOOD, 'left', k[1], Math.max(b.x + 5 - scx(b, 0.07), 8 - fs * 4));
    const card = (i, kk, head1, body, col) => fade(ctx, kk, () => { const h = b.h * 0.165, y = b.y + b.h * (0.395 + i * 0.185); rr(ctx, b.x + 10, y, b.w - 20, h, 10); ctx.fillStyle = 'rgba(255,255,255,.09)'; ctx.fill(); ctx.fillStyle = col; rr(ctx, b.x + b.w - 16, y, 6, h, 3); ctx.fill(); text(ctx, head1, b.x + b.w - 26, y + h * 0.4, fs * 1.02, { w: 700, fill: col, align: 'right', max: b.w - 44 }); text(ctx, body, b.x + b.w - 26, y + h * 0.8, fs * 0.92, { align: 'right', max: b.w - 44 }); });
    card(0, k[0], 'שדות חזקים: השפעה ידועה', 'מגרים עצבים ושרירים, ולכן יש גבולות', '#ffb3a8'); card(1, k[2], 'חשיפה נמוכה לאורך שנים: לא ברור', 'קשר סטטיסטי ללוקמיה בילדים, בלי הוכחה', E_COL); card(2, k[3], 'סיווג IARC: "אולי מסרטן" (2B)', `בישראל: ממוצע יומי מתחת ל־${ltr('0.4')} (${ltr('4 mG')})`, BF);
  });
  const src = s.t < c[2] - 0.1 ? 'ICNIRP, 2010' : s.t < c[4] - 0.1 ? 'ארגון הבריאות העולמי, 2007' : 'IARC, 2002. משרדי הבריאות והגנת הסביבה, 2020'; fade(ctx, k[0], () => note(ctx, b, src, fs));
}

/* 21 */
function sceneCar(ctx, b, s) {
  const fs = fsOf(b), T = s.time, c = s.cue().s, cx = b.x + b.w / 2, k3 = s.free ? 0 : s.only(3), k4 = s.free ? 0 : s.only(4), k5 = s.free ? 0 : s.only(5), main = 1 - Math.max(k4, k5), g = driveOf(s), I = DRIVE[g][1]; s.I = glide(s, 'I', I, 5); s.dist = (s.dist ?? 0) + Math.min(0.1, s.time - (s.dt0 ?? s.time)) * 7 * (g === 'accel' ? 1.6 : g === 'brake' ? 0.6 : 1); s.dt0 = s.time;
  fade(ctx, main, () => {
    const w = Math.min(b.w * 0.9, (b.h * 0.53 - fs * 2.4) / 0.36), h = w * 0.36, x = cx - w / 2, y = b.y + b.h * 0.2, C = car(ctx, x, y, w, { dir: 1, body: '#dfe8f6', glass: '#24375a', spin: s.dist }), sw = Math.sin(T * 5), k1 = s.free ? 1 : s.k(1), k2 = s.free ? 1 : s.k(2), cy = C.Y(0.69);
    ctx.strokeStyle = 'rgba(201,214,234,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x, C.Y(1.0)); ctx.lineTo(b.x + b.w, C.Y(1.0)); ctx.stroke(); for (let i = 0; i < 6; i++) { const X = b.x + (((i * 97 - s.dist * 26) % (b.w + 60)) + b.w + 60) % (b.w + 60) - 30; ctx.fillStyle = 'rgba(201,214,234,.5)'; ctx.fillRect(X, C.Y(1.0) + 7, 26, 3); }
    // נוסע: ראש, גוף ורגליים
    const px = C.X(0.5), P = (u, v) => [C.X(u), C.Y(v)]; ctx.strokeStyle = '#8fb4e8'; ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = w * 0.032; ctx.beginPath(); ctx.moveTo(...P(0.545, 0.27)); ctx.lineTo(...P(0.555, 0.5)); ctx.stroke(); ctx.lineWidth = w * 0.024; ctx.beginPath(); ctx.moveTo(...P(0.555, 0.5)); ctx.lineTo(...P(0.445, 0.47)); ctx.lineTo(...P(0.39, 0.64)); ctx.lineTo(...P(0.365, 0.64)); ctx.stroke(); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; dot(ctx, ...P(0.54, 0.185), w * 0.024, '#e9c9a8');
    rr(ctx, C.X(0.7), cy, w * 0.33, h * 0.13, 4); ctx.fillStyle = '#3c6fb8'; ctx.fill(); rr(ctx, C.X(0.245), C.Y(0.52), w * 0.09, h * 0.18, 5); ctx.fillStyle = '#c98a4c'; ctx.fill(); ctx.strokeStyle = '#ff9a3d'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(C.X(0.37), cy + h * 0.065); ctx.lineTo(C.X(0.2), cy + h * 0.065); ctx.lineTo(C.X(0.2), C.Y(0.66)); ctx.stroke();
    fade(ctx, k1, () => { const ex = C.X(0.33), ey = cy; for (let i = 1; i <= 4; i++) { ctx.globalAlpha = main * k1 * clamp(s.I * (1.15 - i / 4.6) * (0.55 + 0.45 * Math.abs(sw)), 0, 1); ctx.strokeStyle = '#2f9df0'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.ellipse(ex, ey, w * 0.035 * i, h * 0.1 * i, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = main * k1; for (let i = 0; i < 5; i++) { const q = (((T * (0.4 + s.I) * (g === 'brake' ? -1 : 1) + i / 5) % 1) + 1) % 1; electron(ctx, mix(C.X(0.37), C.X(0.2), q), cy + h * 0.065, 3.2 + s.I); } });
    fade(ctx, k1, () => { const ly = C.Y(1.0) + fs * 2.2; text(ctx, 'סוללה', C.X(0.535), ly, fs * 0.92, { w: 600, fill: '#8db9f5' }); text(ctx, 'מנוע', C.X(0.2), ly, fs * 0.92, { w: 600, fill: '#f0b27a' }); });
    fade(ctx, k2, () => { const yb = b.y + b.h * 0.83, H = b.h * 0.1; [['ראש', 0.12], ['רגליים', 1]].forEach(([n, q], i) => { const yy = yb - H * 0.55 + i * H * 0.95, x0 = b.x + b.w * 0.74, W = b.w * 0.6 * q * s.I; text(ctx, n, b.x + b.w * 0.96, yy + fs * 0.36, fs, { w: 700, align: 'right' }); rr(ctx, x0 - b.w * 0.6, yy - fs * 0.45, b.w * 0.6, fs * 0.9, 5); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill(); rr(ctx, x0 - W, yy - fs * 0.45, W, fs * 0.9, 5); ctx.fillStyle = BF; ctx.fill(); }); });
    title(ctx, b, s.free || s.t > c[6] - 0.1 || (k2 > 0.5 && s.t < c[3]) ? DRIVE[g][0] : k3 > 0.5 ? 'בתוך גבולות ההגנה' : 'רכב חשמלי', fs * 1.2, { fill: k3 > 0.5 && !s.free ? GOOD : '#fff' });
    fade(ctx, k3, () => note(ctx, b, `BfS, אפריל ${ltr('2025')}: ${ltr('11')} חשמליים, ${ltr('2')} היברידיים ורכב בנזין אחד`, fs)); fade(ctx, k2 * (1 - k3), () => note(ctx, b, 'עוצמת השדה, להמחשה', fs));
  });
  fade(ctx, k4, () => { const w = Math.min(b.w * 0.5, 300), y = b.y + b.h * 0.44, x = b.x + b.w * 0.24; rings(ctx, x + w * 0.99, y + w * 0.2, b.w * 0.32, T, { gap: 30, v: 52, cols: ['#ffb764', 'rgba(255,183,100,.4)'], a0: -0.35, a1: 0.35, both: 0, lw: 3 }); rings(ctx, b.x + b.w * 0.11, y + w * 0.16, b.w * 0.3, T, { gap: 36, v: 52, r0: 22, cols: ['#ff9a8a', 'rgba(255,154,138,.4)'], a0: -0.5, a1: 0.5, both: 0, lw: 3 }); car(ctx, x, y, w, { dir: 1, lights: 1 }); fob(ctx, b.x + b.w * 0.11, y + w * 0.16, Math.min(66, b.h * 0.18), 1); title(ctx, b, 'כאן יש גלים של ממש', fs * 1.1); foot(ctx, b, 'מפתח ומכ"ם, בהספק נמוך', fs); });
  fade(ctx, k5, () => { const y = b.y + b.h * 0.43, r = Math.min(b.h * 0.25, b.w * 0.3); ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(cx, y - r); ctx.lineTo(cx + r * 1.08, y + r * 0.82); ctx.lineTo(cx - r * 1.08, y + r * 0.82); ctx.closePath(); ctx.fillStyle = '#ffd34d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = r * 0.07; ctx.stroke(); ctx.lineJoin = 'miter'; ctx.fillStyle = INK; ctx.beginPath(); [[0.1, -0.5], [-0.28, 0.2], [-0.02, 0.2], [-0.14, 0.66], [0.3, 0.02], [0.03, 0.02], [0.2, -0.5]].forEach(([a, q], i) => (i ? ctx.lineTo(cx + a * r, y + q * r) : ctx.moveTo(cx + a * r, y + q * r))); ctx.fill(); foot(ctx, b, 'הסכנה: התחשמלות, לא קרינה', fs * 1.05, { fill: E_COL }); });
}

const M = (k = 1, ion = 0) => ({ lit: { mains: k }, mark: MAINS, ion });
const DEF = {
  order: ORDER, cues: CUES, hold: { place: 2, cord: 1.6, near: 1.8, ask: 0, dist: 1, health: 3, car: 1 }, stillAt: { place: 0.35, cord: 0.99, near: 0.99, dist: 0.5, health: 0.99, car: 0.4 }, init: () => ({}),
  act: (s, c) => {
    if (s.mode === 'cord' && (c === 'plug' || c === 'lamp')) { let [p, l] = cordOf(s).map((v) => v > 0.5); s.goFree(); if (c === 'plug') { p = !p; if (!p) l = false; } else { l = !l; if (l) p = true; } s.x = { plug: p, lamp: l }; return true; }
    if (s.mode === 'dist') { const i = DIST.findIndex((d) => d[0] === c); if (i >= 0) { s.goFree(); s.x = { d: i }; return true; } }
    if (s.mode === 'car' && DRIVE[c]) { s.goFree(); s.x = { g: c }; return true; }
    return false;
  },
  scenes: { place: scenePlace, cord: sceneCord, near: sceneNear, ask: sceneAsk, dist: sceneDist, health: sceneHealth, car: sceneCar },
  ruler: { place: (s) => (s.k(2) > 0 ? M(s.k(2)) : {}), cord: () => M(), near: (s) => (s.k(2) > 0.5 || s.k(1) < 0.5 ? M(1, s.k(5)) : { lit: { radio: 1 } }), ask: () => M(), dist: () => M(), health: () => M(), car: (s) => (!s.free && s.only(4) > 0.5 ? { lit: { radio: 1, micro: 1 } } : M()) },
};
export class Lab extends Story { constructor(still) { super(DEF, still); } }
export const sceneLen = (m) => new Lab().len(m);
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export { layout };
