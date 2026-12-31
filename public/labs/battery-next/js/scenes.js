// פרק 4 בסדרת הסוללות: נתרן, מצב מוצק, והסיכום. שבע סצנות, לפי קטעי ההסבר הקולי (js/cues.js).
// התא, הטבלה וכלי הציור משותפים: ../../battery-volta/js/.
import { clamp, ease, mix, rr, text, pill, fade, arrow, electron, ltr, INK, SOFT, E_COL, I_COL } from '../../battery-volta/js/kit.js';
import { MATS, geom, drawCell } from '../../battery-volta/js/cell.js';
import { tile } from '../../battery-volta/js/table.js';
import { cellBox, car } from '../../battery-volta/js/scenes.js';
import { Story, frame, at, FULL, equations, eqRoom, layout } from '../../battery-volta/js/story.js';
import { CUES } from './cues.js';

export const ORDER = ['sodium', 'ask', 'trade', 'solid', 'gap', 'line', 'build'];
export const INFO = {
  sodium: ['נתרן, השכן מלמטה', 'אותו טור בטבלה', 'לנתרן יש אלקטרון אחד בקליפה החיצונית, כמו לליתיום, ולכן אותו עיקרון עובד. יש ממנו בעולם הרבה יותר.'],
  ask: ['נחשו', 'למה לא כולם בנתרן', 'נתרן הוא חומר זול ונפוץ. אז למה לא כל הרכבים החשמליים עברו אליו?'],
  trade: ['מה נתרן נותן ומה הוא לוקח', 'פחות אנרגיה, טוב בקור', 'היון גדול וכבד יותר, ולכן האנרגיה לכל קילו נמוכה יותר. בקור הסוללה ממשיכה לעבוד טוב.'],
  solid: ['מצב מוצק', 'בלי נוזל דליק', 'מחליפים את הנוזל בחומר מוצק שמעביר יונים. אז אפשר לשים ליתיום מתכתי במקום הגרפיט, ולאגור יותר אנרגיה.'],
  gap: ['למה זה לוקח זמן', 'רווחים ומחטים', 'בין שני מוצקים נפתחים רווחים, וליתיום יכול לגדול כמו מחט ולעשות קצר. כדאי לשאול כמה נוזל נשאר בסוללה.'],
  line: ['מה לא השתנה', 'רק החומרים', 'תמיד שתי אלקטרודות ואלקטרוליט, תמיד יונים בפנים ואלקטרונים בחוץ. לחצו על שנה כדי לראות את החומרים שלה.'],
  build: ['עכשיו תורכם', 'בונים סוללה', 'לחצו על חומר לצד השלילי ועל חומר לצד החיובי, ובדקו איזו סוללה יצאה.'],
};
const NEG = [['אבץ', [30], '#b4c1d6'], ['עופרת', [82], '#9fb0c9'], ['סגסוגת עם מימן', [1, 57, 28], '#e8f3ff'], ['גרפיט עם ליתיום', [6, 3], '#c9b6ff'], ['פחמן קשיח עם נתרן', [6, 11], '#ffcf9a']];
const POS = [['נחושת', [29], '#dd8d50'], ['עופרת דו־חמצנית', [82, 8], '#c98a6c'], ['תרכובת ניקל', [28, 8], '#62c48f'], ['ניקל, מנגן, קובלט', [28, 25, 27, 8], '#8fd0b4'], ['ניקל, קובלט, אלומיניום', [28, 27, 13, 8], '#8db4f0'], ['ברזל וזרחן', [26, 15, 8], '#e0874f'], ['תרכובת נתרן', [11, 8], '#ffcf9a']];
// הזוגות שקיימים: שם, מתח תא, איפה, בלי ליתיום, בלי קובלט
const PAIRS = { '0,0': ['הסוללה של וולטה', 'פחות מ־1 וולט', 'לא ברכב', 0, 0], '1,1': ['מצבר עופרת', 'בערך 2 וולט לתא', 'מצבר 12 וולט', 1, 1], '2,2': ['ניקל מטאל הידריד', '1.2 וולט לתא', 'טויוטה פריוס הראשונה', 1, 0], '3,3': ['ליתיום NMC', '3.6 עד 3.7 וולט לתא', 'רכב חשמלי לטווח ארוך', 0, 0], '3,4': ['ליתיום NCA', '3.6 וולט לתא', 'טסלה מודל S', 0, 0], '3,5': ['ליתיום LFP', '3.2 וולט לתא', 'BYD אטו 3', 0, 1], '4,6': ['נתרן יון', '3.0 עד 3.1 וולט לתא', 'רכב קטן של JAC בסין', 1, 1] };
const pairOf = (s) => (s.x.L >= 0 && s.x.R >= 0 ? PAIRS[`${s.x.L},${s.x.R}`] ?? null : undefined);
export const UI = {
  ask: { opts: [['הוא גדול וכבד יותר', true], ['אי אפשר לטעון אותו', false]], right: 'נכון. לחצו על המשך כדי לראות מה זה עושה לסוללה.', wrong: 'לא, הוא נטען כמו ליתיום. לחצו על המשך כדי לראות מה ההבדל.' },
  buttons: (s) => (s.mode === 'build' ? [['clear', 'לבנות מחדש', false]] : []),
  note: (s) => (s.mode === 'build' && s.free ? (pairOf(s) ? `${pairOf(s)[0]}. ${pairOf(s)[1]}. ${pairOf(s)[2]}.` : pairOf(s) === null ? 'אין סוללה כזאת ברכב. נסו חומר אחר.' : 'בחרו חומר אחד בכל צד.') : s.mode === 'line' && s.free ? `${YEARS[s.x.st]?.[0] ?? ''}: ${YEARS[s.x.st]?.[1] ?? ''}` : ''),
  formula: (s) => (s.mode === 'sodium' ? 'Na₁₋ₓMO₂ + xNa⁺ + xe⁻ → NaMO₂' : ''),
  still: ['solid', 12],
};
const LI = '#c9b6ff', NA = '#ffcf9a', K_COL = '#9fd3c7', RED = '#ff6d5a';
const ball = (ctx, x, y, r, col, s, ink = INK, k = 1.02) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.stroke(); if (s) text(ctx, s, x, y + r * 0.36, r * k, { w: 700, fill: ink, dir: 'ltr', max: r * 1.8 }); };
const spark = (ctx, x, y, r, time) => { const g = 0.6 + 0.4 * Math.sin(time * 14); ctx.strokeStyle = '#ffb24d'; ctx.lineWidth = 4; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * r * (1.4 + 0.4 * g), y + Math.sin(a) * r * (1.4 + 0.4 * g)); ctx.stroke(); } };

/* ---------------- 20 ---------------- */
function sceneSodium(ctx, b, s, L) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.055, 14, 21), k4 = at(t, c[4] - 0.15);
  fade(ctx, 1 - k4, () => {
    const sz = Math.min(b.w * 0.23, (b.h - 34) / 3), x = b.x + b.w - sz - 12, gap = 6, y0 = b.y + (b.h - sz * 3 - gap * 2) / 2, down = at(t, s.sub(0, 0.45), 0.8), yy = (i) => y0 + i * (sz + gap);
    [3, 11, 19].forEach((z, i) => fade(ctx, at(t, i * 0.2) * (i === 2 ? 0.45 : i === 0 ? mix(1, 0.6, down) : 1), () => tile(ctx, z, x, yy(i), sz)));
    rr(ctx, x - 3, mix(yy(0), yy(1), down) - 3, sz + 6, sz + 6, sz * 0.14); ctx.strokeStyle = E_COL; ctx.lineWidth = 4; ctx.stroke();
    const k3 = at(t, c[3] - 0.15), ax = b.x + (b.w - sz - 12) / 2, ay = b.y + b.h * 0.46, R = Math.min(b.w * 0.27, b.h * 0.3), out = at(t, s.sub(2, 0.45), 1);
    fade(ctx, at(t, c[1]) * (1 - k3), () => {
      for (const r of [0.4, 0.7, 1]) { ctx.beginPath(); ctx.arc(ax, ay, R * r, 0, 7); ctx.strokeStyle = 'rgba(201,214,234,.55)'; ctx.lineWidth = 2; ctx.stroke(); }
      ball(ctx, ax, ay, R * 0.25, NA, 'Na');
      for (let i = 0; i < 2; i++) electron(ctx, ax + Math.cos(s.time * 1.5 + i * Math.PI) * R * 0.4, ay + Math.sin(s.time * 1.5 + i * Math.PI) * R * 0.4, 4.5);
      for (let i = 0; i < 8; i++) electron(ctx, ax + Math.cos(-s.time * 0.8 + i * Math.PI / 4) * R * 0.7, ay + Math.sin(-s.time * 0.8 + i * Math.PI / 4) * R * 0.7, 4.5);
      const a = -2.4; electron(ctx, ax + Math.cos(a) * R - out * R * 0.45, ay + Math.sin(a) * R - out * R * 0.3, 8);
      fade(ctx, 1 - at(t, c[2]), () => text(ctx, 'נתרן, כמו במלח', ax, b.y + b.h - fs * 1.2, fs * 1.15, { w: 700, fill: NA }));
      fade(ctx, at(t, c[2]), () => text(ctx, 'אלקטרון אחד בחוץ', ax, b.y + b.h - fs * 1.2, fs * 1.1, { w: 700, fill: E_COL, max: b.w - sz - 24 }));
    });
    fade(ctx, k3, () => {                                   // כמות: נקודה אחת מול ערימה
      const w = b.w - sz - 36, x0 = b.x + 12, yb = b.y + b.h * 0.84, n = 11, d = Math.min(w * 0.66 / n, 13); text(ctx, 'כמה יש בעולם', ax, b.y + fs * 1.7, fs * 1.1, { w: 700 });
      const g = clamp((t - c[3]) / 1.6, 0, 1); let k = 0; for (let r = 0; r < n; r++) for (let q = 0; q < n - r; q++, k++) if (k / 66 <= g) { ctx.beginPath(); ctx.arc(x0 + d * (q + 0.5 + r / 2), yb - d * (r * 0.88 + 0.5), d * 0.46, 0, 7); ctx.fillStyle = NA; ctx.fill(); }
      ctx.beginPath(); ctx.arc(x0 + w * 0.88, yb - d * 0.5, d * 0.46, 0, 7); ctx.fillStyle = LI; ctx.fill(); text(ctx, 'נתרן', x0 + n * d / 2, yb + fs * 1.3, fs, { w: 700, fill: NA }); text(ctx, 'ליתיום', x0 + w * 0.88, yb + fs * 1.3, fs, { w: 700, fill: LI }); text(ctx, 'להמחשה בלבד', ax, yb + fs * 2.5, fs * 0.78, { fill: SOFT });
    });
  });
  fade(ctx, k4, () => { const e = clamp(b.h * 0.048, 12.5, 18), G = geom(cellBox(b, L.wide ? e * 1.9 : e * 3.3)); drawCell(ctx, G, MATS.naion, { q: s.q(), time: s.time, wire: 1, showWire: 1, dev: 'motor', spin: s.spin, names: 1 });
    fade(ctx, at(t, s.sub(4, 0.45)), () => pill(ctx, 'בלי ליתיום, בלי קובלט', b.x + b.w / 2, b.y + b.h - e * 0.9, e * 1.35, { bg: E_COL, fill: INK, max: b.w - 16 })); });
}

/* ---------------- 21 ---------------- */
function sceneAsk(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.055, 14, 22), cx = b.x + b.w / 2, u = Math.min(b.w * 0.2, b.h * 0.24), y = b.y + b.h * 0.42;
  fade(ctx, 1 - at(t, c[1]), () => text(ctx, 'למה לא כולם בנתרן?', cx, b.y + b.h * 0.5, fs * 1.8, { w: 700, fill: E_COL, max: b.w - 20 }));
  fade(ctx, at(t, c[1]), () => {
    [[0.27, 11, u, NA, 'Na', 'נתרן'], [0.73, 3, u * 152 / 186, LI, 'Li', 'ליתיום']].forEach(([f, , r, col, sy, nm], i) => fade(ctx, at(t, c[1] + i * 0.4), () => { ball(ctx, b.x + b.w * f, y, r, col, sy, INK, 0.8); text(ctx, nm, b.x + b.w * f, y + u + fs * 1.6, fs * 1.15, { w: 700, fill: col }); }));
    fade(ctx, at(t, s.sub(1, 0.5)), () => pill(ctx, 'זול ונפוץ', b.x + b.w * 0.27, b.y + fs * 1.9, fs * 1.05, { bg: NA, fill: INK }));
    fade(ctx, at(t, c[2]), () => { const g = 1 + 0.06 * Math.sin(s.time * 5); ctx.beginPath(); ctx.arc(cx, y, fs * 1.15 * g, 0, 7); ctx.fillStyle = E_COL; ctx.fill(); text(ctx, '?', cx, y + fs * 0.55, fs * 1.6, { w: 700, fill: INK }); text(ctx, 'למה לא כולם עברו לנתרן?', cx, b.y + b.h - fs * 1.1, fs * 1.15, { w: 700, max: b.w - 16 }); });
    text(ctx, 'הגודל של האטומים בקנה מידה', cx, y + u + fs * 3, fs * 0.8, { fill: SOFT });
  });
}

/* ---------------- 22 ---------------- */
function host(ctx, x, y, w, h, messy, col = '#8b95a8') { rr(ctx, x - 4, y - 4, w + 8, h + 8, 7); ctx.fillStyle = 'rgba(8,18,38,.55)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 4; const N = 5; for (let k = 0; k < N; k++) { const yy = y + 6 + k * (h - 12) / (N - 1); ctx.beginPath(); if (messy) { for (const [p, q] of [[0, 0.4], [0.5, 1]]) { ctx.moveTo(x + w * p, yy + Math.sin(k * 2.3 + p * 9) * h * 0.05); ctx.quadraticCurveTo(x + w * (p + q) / 2, yy + Math.cos(k * 1.7 + p * 5) * h * 0.1, x + w * q, yy + Math.sin(k * 3.1 + q * 7) * h * 0.05); } } else { ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); } ctx.stroke(); } }
function flake(ctx, x, y, r) { ctx.strokeStyle = '#cfe6ff'; ctx.lineWidth = 2.2; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); } }
function sceneTrade(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.055, 14, 22), cx = b.x + b.w / 2, k = c.map((v, i) => at(t, v - 0.12, 0.4) * (i < 4 ? 1 - at(t, c[i + 1] - 0.12, 0.4) : 1));
  fade(ctx, k[0], () => { const u = Math.min(b.w * 0.17, b.h * 0.22), y = b.y + b.h * 0.42; text(ctx, 'היונים, בקנה מידה', cx, b.y + fs * 1.6, fs, { w: 600, fill: SOFT }); [[0.27, u, 'Na⁺', 'נתרן', '23'], [0.73, u * 0.76 / 1.02, 'Li⁺', 'ליתיום', '7']].forEach(([f, r, sy, nm, m]) => { ball(ctx, b.x + b.w * f, y, r, I_COL, sy, '#3d0b2a', 0.75); text(ctx, nm, b.x + b.w * f, y + u + fs * 1.7, fs * 1.15, { w: 700 }); text(ctx, 'מסה ' + m, b.x + b.w * f, y + u + fs * 3.2, fs * 1.1, { w: 700, fill: E_COL }); }); });
  fade(ctx, k[1], () => {                                    // גרפיט: נתקע. פחמן קשיח: נכנס
    const w = b.w * 0.4, h = b.h * 0.44, y = b.y + b.h * 0.34, r = h * 0.105, p = t - c[1], half = (c[2] - c[1]) * 0.42, xs = [b.x + b.w * 0.75 - w / 2, b.x + b.w * 0.25 - w / 2];
    host(ctx, xs[0], y, w, h, false); text(ctx, 'גרפיט', xs[0] + w / 2, y + h + fs * 1.7, fs * 1.1, { w: 700 });
    const hit = Math.abs(Math.sin(clamp(p / half, 0, 1) * Math.PI * 1.5)); fade(ctx, 1 - at(p, half + 0.2, 0.3), () => ball(ctx, xs[0] + w * 0.4, y - r - 6 - (1 - hit) * h * 0.28, r, I_COL, 'Na⁺', '#3d0b2a', 0.8));
    fade(ctx, at(p, half * 0.75, 0.3), () => { const X = xs[0] + w / 2, Y = y + h / 2, z = fs * 1.4; ctx.strokeStyle = RED; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(X - z, Y - z); ctx.lineTo(X + z, Y + z); ctx.moveTo(X + z, Y - z); ctx.lineTo(X - z, Y + z); ctx.stroke(); });
    fade(ctx, at(p, half, 0.4), () => { host(ctx, xs[1], y, w, h, true, NA); text(ctx, 'פחמן קשיח', xs[1] + w / 2, y + h + fs * 1.7, fs * 1.1, { w: 700, fill: NA });
      [[0.22, 0.37], [0.72, 0.62], [0.3, 0.87]].forEach(([u, v], i) => { const g = ease((p - half - 0.5 - i * 0.45) / 0.8); if (g > 0) ball(ctx, xs[1] + w * u, mix(y - r * 2, y + h * v, g), r, I_COL, 'Na⁺', '#3d0b2a', 0.8); }); });
    text(ctx, 'איפה היון נכנס?', cx, b.y + fs * 1.6, fs * 1.1, { w: 700, fill: E_COL });
  });
  fade(ctx, k[2], () => { const base = b.y + b.h * 0.78, hh = b.h * 0.5, w = b.w * 0.22; text(ctx, 'אנרגיה לכל קילו, בתאים החדשים', cx, b.y + fs * 1.7, fs, { w: 700, max: b.w - 16 }); [[0.7, 205, 'LFP', '#e0874f'], [0.3, 175, 'נתרן', NA]].forEach(([f, v, nm, col], i) => { const g = at(t, c[2] + i * 0.35, 0.7), h = hh * v / 205 * g, x = b.x + b.w * f; rr(ctx, x - w / 2, base - h, w, h, 6); ctx.fillStyle = col; ctx.fill(); text(ctx, 'עד ' + v, x, base - h - fs * 0.45, fs * 1.3, { w: 700, fill: col }); text(ctx, nm, x, base + fs * 1.35, fs * 1.1, { w: 700 }); }); text(ctx, 'וט־שעה לקילו. מקור: IEA, 2026', cx, b.y + b.h - fs * 0.7, fs * 0.8, { fill: SOFT }); });
  fade(ctx, k[3], () => {                                    // מד חום יורד, והסוללה ממשיכה
    const p = clamp((t - c[3]) / Math.max(1, (c[4] - c[3]) * 0.6), 0, 1), x = b.x + b.w * 0.82, y0 = b.y + b.h * 0.12, h = b.h * 0.6, w = clamp(b.w * 0.05, 14, 24), lv = mix(0.86, 0.22, ease(p)), cold = ease(p);
    for (let i = 0; i < 16; i++) fade(ctx, cold * 0.8, () => flake(ctx, b.x + ((i * 0.618) % 1) * b.w, b.y + (((i * 0.37) + s.time * 0.05) % 1) * b.h, 5 + (i % 3) * 2));
    rr(ctx, x - w / 2, y0, w, h, w / 2); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fill(); ctx.strokeStyle = '#e6eefb'; ctx.lineWidth = 2.5; ctx.stroke(); const col = cold > 0.5 ? '#5aa9ff' : '#ff8b5a'; rr(ctx, x - w * 0.26, y0 + h * (1 - lv), w * 0.52, h * lv + w * 0.6, 4); ctx.fillStyle = col; ctx.fill(); ctx.beginPath(); ctx.arc(x, y0 + h + w * 0.45, w * 0.95, 0, 7); ctx.fill(); ctx.stroke();
    const bw = b.w * 0.42, bh = b.h * 0.24, bx = b.x + b.w * 0.36 - bw / 2, by = b.y + b.h * 0.42; rr(ctx, bx + bw * 0.12, by - 9, bw * 0.16, 12, 3); ctx.fillStyle = '#8d9bb5'; ctx.fill(); rr(ctx, bx + bw * 0.72, by - 9, bw * 0.16, 12, 3); ctx.fill(); rr(ctx, bx, by, bw, bh, 9); ctx.fillStyle = NA; ctx.fill(); text(ctx, 'נתרן', bx + bw / 2, by + bh * 0.62, fs * 1.5, { w: 700, fill: INK });
    const ly = by - bh * 0.62, lr = clamp(b.w * 0.05, 14, 24), g = ctx.createRadialGradient(bx + bw / 2, ly, 2, bx + bw / 2, ly, lr * 2.6); g.addColorStop(0, 'rgba(255,232,150,.8)'); g.addColorStop(1, 'rgba(255,232,150,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx + bw / 2, ly, lr * 2.6, 0, 7); ctx.fill(); ctx.strokeStyle = '#c9d6ea'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx + bw * 0.2, by - 8); ctx.lineTo(bx + bw * 0.2, ly); ctx.lineTo(bx + bw * 0.8, ly); ctx.lineTo(bx + bw * 0.8, by - 8); ctx.stroke(); ctx.beginPath(); ctx.arc(bx + bw / 2, ly, lr, 0, 7); ctx.fillStyle = '#ffec9e'; ctx.fill(); ctx.strokeStyle = '#e6eefb'; ctx.stroke();
    fade(ctx, at(t, s.sub(3, 0.5)), () => pill(ctx, 'ממשיך לעבוד גם בקור', b.x + b.w * 0.4, b.y + b.h * 0.86, fs * 1.15, { bg: '#cfe6ff', fill: INK, max: b.w * 0.7 }));
  });
  fade(ctx, k[4], () => { const cw = Math.min(b.w * 0.42, b.h * 0.6), cl = Math.min(b.w * 0.6, b.h * 0.86); fade(ctx, 1, () => { car(ctx, b.x + b.w * 0.5 - cw / 2, b.y + b.h * 0.16, cw, true); pill(ctx, 'רכב קטן: מתאים קודם כול', cx, b.y + b.h * 0.16 + cw * 0.4 + fs * 1.4, fs * 1.1, { bg: NA, fill: INK, max: b.w - 16 }); }); fade(ctx, at(t, s.sub(4, 0.5)) * 0.8, () => { car(ctx, cx - cl / 2, b.y + b.h * 0.52, cl, false); text(ctx, 'טווח ארוך: פחות', cx, b.y + b.h * 0.52 + cl * 0.4 + fs * 1.3, fs * 1.1, { w: 700, fill: SOFT }); }); });
}

/* ---------------- 23 ---------------- */
function flame(ctx, x, y, h, time) { for (const [k, col] of [[1, '#ff7a3d'], [0.58, '#ffd34d']]) { const w = h * 0.42 * k, H = h * k * (1 + 0.08 * Math.sin(time * 11 + k * 5)); ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - w * 1.5, y - H * 0.35, x - w * 0.2, y - H * 0.55, x + Math.sin(time * 7) * w * 0.2, y - H); ctx.bezierCurveTo(x + w * 0.4, y - H * 0.6, x + w * 1.5, y - H * 0.35, x, y); ctx.fillStyle = col; ctx.fill(); } }
function sceneSolid(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.05, 13, 19), hard = at(t, s.sub(2, 0.4), 1.4), li = at(t, s.sub(4, 0.35), 0.9), B = cellBox(b, fs * 2.2), thin = 0.24 * ease((t - s.sub(4, 0.6)) / 1.2), box = { ...B, x: B.x + B.w * thin / 2, w: B.w * (1 - thin) }, G = geom(box);
  const st = { q: s.q(), time: s.time, wire: 1, showWire: 1, dev: 'motor', spin: s.spin, names: 1 };
  fade(ctx, 1 - li, () => drawCell(ctx, G, MATS.liion, { ...st, solid: hard, liquidName: (1 - at(t, c[1] + 0.2)) * at(t, 0.4), liquidText: 'נוזל' }));
  fade(ctx, li, () => drawCell(ctx, G, MATS.solid, { ...st, q: 3 + 9 * clamp((t - s.sub(4, 0.3)) / Math.max(1, s.cue().dur - s.sub(4, 0.3) + 1.2), 0, 1) }));
  fade(ctx, at(t, c[1]) * (1 - at(t, c[2])), () => { flame(ctx, G.v.x + G.v.w / 2, G.v.y + G.v.h * 0.72, G.v.h * 0.5, s.time); pill(ctx, 'דליק', G.v.x + G.v.w / 2, G.v.y + G.v.h * 0.9, fs * 1.3, { bg: '#ff7a3d', fill: INK }); });
  const y = b.y + b.h - fs * 0.75, cx = b.x + b.w / 2; fade(ctx, at(t, c[3]) * (1 - at(t, c[4])), () => pill(ctx, 'סוללת מצב מוצק', cx, y, fs * 1.4, { bg: E_COL, fill: INK }));
  fade(ctx, at(t, c[4]) * (1 - at(t, c[5])), () => pill(ctx, 'ליתיום מתכתי במקום הגרפיט', cx, y, fs * 1.2, { bg: LI, fill: INK, max: b.w - 12 }));
  fade(ctx, at(t, c[5]), () => pill(ctx, 'תא דק יותר, יותר אנרגיה', cx, y, fs * 1.3, { bg: E_COL, fill: INK, max: b.w - 12 }));
}
function qSolid(s) { const { s: c, dur } = s.cue(), t = s.t; return t < c[1] ? 9 * clamp(t / c[1], 0, 1) : t < c[3] ? 9 : t < c[4] ? 9 + 5 * (t - c[3]) / Math.max(0.5, c[4] - c[3]) : t < s.sub(4, 0.6) ? 14 : 14 + 9 * clamp((t - s.sub(4, 0.6)) / (dur - s.sub(4, 0.6) + 1.2), 0, 1); }

/* ---------------- 24 ---------------- */
const rough = (y, k = 0) => Math.sin(y * 0.11 + k) * 7 + Math.sin(y * 0.27 + k * 2) * 4;
function face(ctx, x, y, w, h, col, side, open, k, label, fs) { ctx.beginPath(); if (side < 0) { ctx.moveTo(x, y); for (let j = 0; j <= h; j += 3) ctx.lineTo(x + w + rough(j, k) - open, y + j); ctx.lineTo(x, y + h); } else { ctx.moveTo(x + w, y); for (let j = 0; j <= h; j += 3) ctx.lineTo(x + rough(j, k) + open, y + j); ctx.lineTo(x + w, y + h); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); if (label) text(ctx, label, x + w / 2 + side * 4, y + h / 2, fs, { w: 700, fill: INK, max: w * 0.8 }); }
function sceneGap(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.055, 14, 21), cx = b.x + b.w / 2, k = c.map((v, i) => at(t, v - 0.12, 0.4) * (i < 4 ? 1 - at(t, c[i + 1] - 0.12, 0.4) : 1)), y = b.y + b.h * 0.2, h = b.h * 0.6, x0 = b.x + b.w * 0.08, W = b.w * 0.84, half = W / 2;
  fade(ctx, k[0], () => { const e = clamp(b.h * 0.05, 13, 19), G = geom(cellBox(b, e * 2)); drawCell(ctx, G, MATS.solid, { q: 9, time: s.time, wire: 1, showWire: 1, dev: 'none', names: 1 }); const r = G.v.h * 0.16, X = G.L.x + G.L.w, Y = G.v.y + G.v.h * 0.55, z = at(t, 0.5); fade(ctx, z, () => { ctx.beginPath(); ctx.arc(X, Y, r * (1 + 0.05 * Math.sin(s.time * 4)), 0, 7); ctx.strokeStyle = E_COL; ctx.lineWidth = 4; ctx.stroke(); }); text(ctx, 'נתקרב לגבול בין החומרים', cx, b.y + b.h - e * 0.7, e * 1.15, { w: 700, fill: E_COL, max: b.w - 12 }); });
  fade(ctx, k[1], () => { ctx.fillStyle = '#4a63b8'; ctx.fillRect(x0 + half * 0.7, y, half * 1.3, h); face(ctx, x0, y, half, h, '#8b95a8', -1, 0, 1, 'אלקטרודה', fs); text(ctx, 'נוזל', x0 + half * 1.5, y + h / 2, fs * 1.2, { w: 700 }); text(ctx, 'נוזל נצמד לכל פינה', cx, b.y + fs * 1.7, fs * 1.2, { w: 700, fill: '#a9c4ff' }); });
  fade(ctx, k[2], () => { const o = 9 * at(t, s.sub(2, 0.42), 1.4); ctx.fillStyle = '#050c1c'; ctx.fillRect(x0 + half * 0.6, y, half * 0.8, h); face(ctx, x0, y, half, h, '#8b95a8', -1, o * 0.4, 1, 'אלקטרודה', fs); face(ctx, x0 + half, y, half, h, '#b9a56a', 1, o, 2.4, 'חומר מוצק', fs); text(ctx, 'בין שני מוצקים נפתחים רווחים', cx, b.y + fs * 1.7, fs * 1.15, { w: 700, fill: '#ffb24d', max: b.w - 12 }); fade(ctx, at(t, s.sub(2, 0.6)), () => { text(ctx, 'כאן יון לא עובר', cx, y + h + fs * 1.6, fs, { w: 700, fill: RED }); arrow(ctx, cx, y + h + fs * 0.6, cx + 3, y + h * 0.86, RED, 3, 10); }); });
  fade(ctx, k[3], () => {                                    // מחט ליתיום
    const lw = W * 0.17, g = ease((t - c[3] - 0.3) / Math.max(1.4, (c[4] - c[3]) * 0.62)), span = W - 2 * lw, Y = y + h * 0.52, X = x0 + lw; ctx.fillStyle = '#b9a56a'; ctx.fillRect(X, y, span, h); ctx.fillStyle = LI; ctx.fillRect(x0, y, lw, h); ctx.fillStyle = '#d95f4b'; ctx.fillRect(x0 + W - lw, y, lw, h);
    text(ctx, 'ליתיום', x0 + lw / 2, y + h + fs * 1.4, fs * 0.95, { w: 700, fill: LI }); text(ctx, 'צד חיובי', x0 + W - lw / 2, y + h + fs * 1.4, fs * 0.95, { w: 700, fill: '#ff9d8c' }); text(ctx, 'חומר מוצק', cx, y + fs * 1.4, fs * 0.95, { w: 700, fill: INK });
    const n = 9, P = Array.from({ length: n + 1 }, (_, i) => [X - 2 + span * g * i / n, Y + Math.sin(i * 2.1) * h * 0.045 * (i > 0) * (i < n)]); ctx.fillStyle = '#e9e2ff'; ctx.beginPath(); P.forEach(([px, py], i) => ctx.lineTo(px, py - (n - i) * h * 0.011 - 1.5)); [...P].reverse().forEach(([px, py], i) => ctx.lineTo(px, py + i * h * 0.011 + 1.5)); ctx.fill(); ctx.strokeStyle = '#6c5aa8'; ctx.lineWidth = 1.5; ctx.stroke();
    if (g >= 0.999) { spark(ctx, X + span, Y, fs, s.time); pill(ctx, 'קצר!', cx, b.y + fs * 1.7, fs * 1.4, { bg: RED, fill: INK }); } else text(ctx, 'מחט של ליתיום', cx, b.y + fs * 1.7, fs * 1.2, { w: 700, fill: LI });
  });
  fade(ctx, k[4], () => {                                    // סרגל הנוזל
    const w = b.w * 0.86, x = cx + w / 2, yy = b.y + b.h * 0.36, hh = b.h * 0.2, mx = 30, X = (p) => x - w * p / mx; text(ctx, 'כמה נוזל נשאר בסוללה?', cx, b.y + fs * 2, fs * 1.3, { w: 700, fill: E_COL });
    [[0, 5, '#e6d08a', 'מוצקה', 'עד 5%'], [5, 20, '#7fa0e0', 'מעורבת', '5% עד 20%'], [20, 30, '#2f57b8', 'נוזלית', 'מעל 20%']].forEach(([p, q, col, nm, rg], i) => fade(ctx, at(t, c[4] + 0.3 + i * 0.5), () => { ctx.fillStyle = col; ctx.fillRect(X(q), yy, X(p) - X(q) - 2, hh); const mid = i === 0 ? X(2.5) : (X(p) + X(q)) / 2, narrow = w * 5 / mx; text(ctx, nm, mid, yy + hh + fs * 1.6, i ? fs * 1.1 : Math.min(fs * 1.1, narrow * 0.36), { w: 700, fill: i === 2 ? '#a9c4ff' : col }); text(ctx, rg, mid, yy + hh + fs * 3, i ? fs * 0.9 : Math.min(fs * 0.9, narrow * 0.32), { w: 600 }); }));
    text(ctx, 'לפי התקן הסיני, יולי 2026', cx, b.y + b.h - fs * 0.9, fs * 0.8, { fill: SOFT });
  });
}

/* ---------------- 25 ---------------- */
const YEARS = [['1800', 'וולטה', 'volta', [30, 29]], ['1859', 'עופרת', 'lead', [82, 8, 16]], ['1991', 'ליתיום יון', 'liion', [3, 6, 8]], ['1997', 'ניקל מטאל', 'nimh', [28, 1]], ['2024', 'נתרן', 'naion', [11, 6, 8]]];
function station(s) { if (s.free) return s.x.st; const { s: c } = s.cue(), t = s.t; if (t < c[1]) return clamp(Math.floor(5 * t / (c[1] - 0.1)), 0, 4); if (t < c[3]) return -1; if (t < c[4]) return clamp(Math.floor(5 * (t - c[3]) / Math.max(0.4, c[4] - c[3])), 0, 4); return 4; }
const lineGeom = (b) => ({ y: b.y + b.h * 0.86, X: (i) => b.x + b.w * (0.1 + 0.2 * i) });
function sceneLine(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.05, 13, 19), i = station(s), T = lineGeom(b), G = geom({ ...cellBox(b, b.h * 0.23), y: b.y + 6 }), gen = i < 0, M = gen ? MATS.generic : MATS[YEARS[i][2]], hl = s.free || !gen ? null : t > c[2] ? (t < s.sub(2, 0.45) ? 'in' : 'out') : null;
  drawCell(ctx, G, M, { q: s.free ? (s.time * 2.6) % 26 : gen || t > c[3] ? (t * 2.6) % 26 : 6 + (t * 2) % 14, time: s.time, wire: 1, showWire: 1, dev: 'lamp', light: 1, names: 1, liquidName: gen && t < c[2] ? 1 : 0, hl });
  if (hl) fade(ctx, 1, () => pill(ctx, hl === 'in' ? 'יונים בפנים' : 'אלקטרונים בחוץ', b.x + b.w / 2, hl === 'in' ? G.v.y + G.v.h * 0.5 : G.wy + G.dev.r + fs * 1.6, fs * 1.25, { bg: hl === 'in' ? I_COL : E_COL, fill: INK }));
  ctx.strokeStyle = 'rgba(201,214,234,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(T.X(0), T.y); ctx.lineTo(T.X(4), T.y); ctx.stroke();
  YEARS.forEach(([yr, nm], j) => { const on = j === i; ctx.beginPath(); ctx.arc(T.X(j), T.y, on ? 9 : 6, 0, 7); ctx.fillStyle = on ? E_COL : '#c9d6ea'; ctx.fill(); text(ctx, yr, T.X(j), T.y - fs * 0.95, fs * (on ? 1.12 : 0.92), { w: 700, fill: on ? E_COL : '#fff', dir: 'ltr' }); text(ctx, nm, T.X(j), T.y + fs * 1.65, fs * 0.82, { w: on ? 700 : 400, fill: on ? E_COL : SOFT, max: b.w * 0.195 }); });
}

/* ---------------- 26 ---------------- */
function buildGeom(b) { const top = b.y + clamp(b.h * 0.085, 24, 36), res = clamp(b.h * 0.27, 84, 130), n = POS.length, rh = (b.y + b.h - res - top - 4) / n, w = b.w / 2 - 9; return { top, rh, w, res, xl: b.x + 6, xr: b.x + b.w / 2 + 3, ry: b.y + b.h - res }; }
function demo(s) { if (s.free || s.x.user) return [s.x.L, s.x.R]; const { s: c } = s.cue(), t = s.t; return [t > s.sub(1, 0.35) && t < c[3] ? 1 : -1, t > s.sub(1, 0.8) && t < c[3] ? 1 : -1]; }
function sceneBuild(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, B = buildGeom(b), fs = clamp(B.rh * 0.5, 12.5, 18), [l, r] = demo(s), fin = s.free || t > c[3];
  [[NEG, B.xl, l, 'צד שלילי (−)', 0], [POS, B.xr, r, 'צד חיובי (+)', 0.35]].forEach(([A, x, sel, ttl, d]) => fade(ctx, s.free ? 1 : at(t, 0.2 + d), () => { text(ctx, ttl, x + B.w / 2, B.top - 8, fs * 1.02, { w: 700, fill: E_COL });
    A.forEach(([nm, , col], i) => { const y = B.top + i * B.rh, on = i === sel; rr(ctx, x, y + 2, B.w, B.rh - 4, 7); ctx.fillStyle = on ? E_COL : 'rgba(255,255,255,.12)'; ctx.fill(); ctx.strokeStyle = on ? '#fff' : 'rgba(201,214,234,.45)'; ctx.lineWidth = on ? 2.5 : 1.2; ctx.stroke(); ctx.beginPath(); ctx.arc(x + B.w - 14, y + B.rh / 2, 6, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = on ? INK : 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.stroke(); text(ctx, nm, x + B.w - 26, y + B.rh / 2 + fs * 0.34, fs, { w: 600, fill: on ? INK : '#fff', align: 'right', max: B.w - 36 }); }); }));
  const p = l >= 0 && r >= 0 ? PAIRS[`${l},${r}`] ?? null : undefined, y = B.ry, cx = b.x + b.w / 2, f = clamp(B.res * 0.19, 14, 22), ok = !!p && p[2] !== 'לא ברכב', done = s.x.done;
  rr(ctx, b.x + 6, y + 2, b.w - 12, B.res - 8, 10); ctx.fillStyle = p ? 'rgba(111,214,160,.18)' : p === null ? 'rgba(255,109,90,.16)' : 'rgba(255,255,255,.07)'; ctx.fill(); ctx.strokeStyle = p ? '#6fd6a0' : p === null ? RED : 'rgba(201,214,234,.4)'; ctx.lineWidth = 2; ctx.stroke();
  if (p) { text(ctx, p[0], cx, y + f * 1.55, f * 1.2, { w: 700, fill: '#9ff0c4', max: b.w - 30 }); text(ctx, `${p[1]} · ${p[2]}`, cx, y + f * 2.75, f * 0.86, { w: 600, max: b.w - 30 }); } else text(ctx, p === null ? 'אין סוללה כזאת ברכב' : 'בחרו חומר אחד בכל צד', cx, y + f * 2, f * 1.1, { w: 700, fill: p === null ? '#ffb3a8' : '#fff' });
  if (fin) fade(ctx, s.free ? 1 : at(t, c[3]), () => [['בלי ליתיום', 3], ['בלי קובלט', 4]].forEach(([nm, k], i) => { const on = (ok && p[k]) || done[i], X = cx + (i ? -1 : 1) * b.w * 0.23; pill(ctx, (on ? '✓ ' : '') + nm, X, y + B.res - f * 0.95, f * 0.86, { bg: on ? '#6fd6a0' : 'rgba(13,28,54,.9)', fill: on ? INK : SOFT, max: b.w * 0.42 }); }));
}
function tapBuild(s, L, x, y) { const b = L.stage, B = buildGeom(b), i = Math.floor((y - B.top) / B.rh), left = x < b.x + b.w / 2; if (y < B.top || i >= (left ? NEG : POS).length) return; const d = demo(s); if (!s.x.user) { s.x.L = s.x.R = -1; if (!s.free && d[0] >= 0) s.x.L = s.x.R = -1; } s.goFree(); s.x.user = true; const k = left ? 'L' : 'R'; s.x[k] = s.x[k] === i ? -1 : i; const p = pairOf(s); if (p && p[2] !== 'לא ברכב') s.x.done = [s.x.done[0] || !!p[3], s.x.done[1] || !!p[4]]; }

const DEF = {
  order: ORDER, cues: CUES, hold: { sodium: 1.6, ask: 0, trade: 1.6, solid: 1.8, gap: 1.8, line: 1.8, build: 0.8 }, stillAt: { sodium: 0.5, trade: 0.3, solid: 0.9, line: 0.5, build: 0.6 }, init: () => ({ L: -1, R: -1, user: false, st: 0, done: [false, false] }),
  act: (s, c) => { if (c !== 'clear' || s.mode !== 'build') return false; s.goFree(); s.x = DEF.init(); s.x.user = true; return true; },
  tap: (s, L, x, y) => { if (s.mode === 'build') tapBuild(s, L, x, y); else if (s.mode === 'line') { const T = lineGeom(L.stage); if (Math.abs(y - T.y) < 34) { const i = Math.round(((x - L.stage.x) / L.stage.w - 0.1) / 0.2); if (i >= 0 && i < 5) { s.goFree(); s.x.st = i; } } } },
  q: (s) => (s.mode === 'solid' ? qSolid(s) : s.mode === 'sodium' ? FULL * clamp((s.t - s.cue().s[4]) / (s.cue().dur - s.cue().s[4] + 1.6), 0, 1) * 0.6 : 0),
  scenes: { sodium: sceneSodium, ask: sceneAsk, trade: sceneTrade, solid: sceneSolid, gap: sceneGap, line: sceneLine, build: sceneBuild },
  lit: {
    sodium: (s, put, set) => { const k = at(s.t, s.sub(0, 0.45)); set(3, 1 - 0.75 * k); put(11, s.sub(0, 0.3)); set(19, 0.5 * (1 - at(s.t, s.cue().s[1]))); }, ask: (s, put) => { put(3); put(11); }, trade: (s, put) => { put(11); put(6, s.cue().s[1]); },
    solid: (s, put, set) => { const c = s.cue().s; put(3); set(6, 1 - at(s.t, s.sub(4, 0.35))); put(16, s.sub(2, 0.4)); put(15, s.sub(2, 0.4)); }, gap: (s, put) => put(3),
    line: (s, put, set) => { const i = station(s); if (!s.free && s.t > s.cue().s[4] - 0.1) for (const y of YEARS) for (const z of y[3]) set(z, 1); else if (i >= 0) for (const z of YEARS[i][3]) set(z, 1); },
    build: (s, put, set) => { const [l, r] = demo(s); for (const z of [...(NEG[l]?.[1] ?? []), ...(POS[r]?.[1] ?? [])]) set(z, 1); },
  },
};
export class Battery extends Story { constructor(still) { super(DEF, still); } }
export const sceneLen = (m) => new Battery().len(m);
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export { layout };
