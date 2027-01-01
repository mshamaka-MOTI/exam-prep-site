// פרק 1: מהו גל אלקטרומגנטי. שבע סצנות, לפי קטעי ההסבר הקולי (js/cues.js).
// הבסיס המשותף לשלושת הפרקים: core.js. ציורים קטנים: art.js.
import { glide, Story, frame, layout, CAMS, wave3d, wiggle, rings, photon, BAND, C0, at, clamp, ease, mix, rr, text, pill, fade, arrow, electron, ltr, lines, title, foot, note, fsOf, caption2, cross, tick, INK, SOFT, EF, BF, GOOD, BAD, E_COL } from './core.js';
import { sun, earth, car, fob } from './art.js';
import { CUES } from './cues.js';

export const ORDER = ['what', 'fields', 'antenna', 'views', 'ask', 'together', 'speed'];
export const INFO = {
  what: ['גל של מה?', 'מים, אוויר, ומה באור', 'גל בים מזיז מים, וגל קול מזיז אוויר. אור מגיע מהשמש דרך חלל ריק, ולכן משהו אחר נע בו.'],
  fields: ['שני שדות', 'חשמלי ומגנטי', 'שדה חשמלי שמשתנה יוצר שדה מגנטי, ושדה מגנטי שמשתנה יוצר שדה חשמלי. כך הגל מתקדם בלי חומר.'],
  antenna: ['איך נולד גל', 'אלקטרונים באנטנה', 'אלקטרונים שנעים הלוך ושוב משנים את השדות סביבם, וחלק מהאנרגיה נפרד ויוצא לדרך.'],
  views: ['הגל מכל הצדדים', 'מהצד, מלמעלה, מלפנים', 'השדה החשמלי והשדה המגנטי מאונכים זה לזה, והגל מתקדם בניצב לשניהם. אפשר לבחור מאיפה מסתכלים.'],
  ask: ['נחשו', 'איפה השדה השני', 'השדה החשמלי נמצא עכשיו בשיא. איפה נמצא באותו רגע השדה המגנטי?'],
  together: ['עולים ויורדים יחד', 'הטעות הנפוצה', 'הרחק מהמקור שני השדות מגיעים לשיא באותו מקום ובאותו רגע. בהרבה ציורים מראים אותם בתורות, וזו טעות.'],
  speed: ['אותה מהירות, אורך אחר', 'תדר ואורך גל', 'כל הגלים האלקטרומגנטיים נעים בחלל באותה מהירות. ככל שהתדר גבוה יותר, הגל קצר יותר.'],
};
// המדרגות של הסצנה האחרונה: תדר, תחום, תדר במילים, אורך גל, גודל להשוואה
const STEPS = [[1e8, 'radio', '100 מגה הרץ', '3 מטר', 'תחנת רדיו'], [2.4e9, 'micro', '2.4 גיגה הרץ', '12.5 ס"מ', 'Bluetooth'], [7.7e10, 'micro', '77 גיגה הרץ', '4 מילימטר', 'מכ"ם של רכב'], [3e13, 'ir', '30 טרה הרץ', 'מאית המילימטר', 'חום של גוף'], [5.5e14, 'light', '550 טרה הרץ', '550 ננומטר', 'אור ירוק'], [3e18, 'x', '3 מיליארד גיגה הרץ', '0.1 ננומטר', 'רנטגן, בערך גודל של אטום']];
const stepOf = (s) => (s.x.f ?? (s.mode === 'speed' ? Math.round(clamp((s.t - s.cue().s[4]) / 2.6, 0, 1) * 4) : 0));
const VIEWS = [['iso', 'בזווית'], ['side', 'מהצד'], ['top', 'מלמעלה'], ['head', 'מלפנים']];
const viewOf = (s) => { if (s.x.v) return s.x.v; const c = s.cue().s; return s.t >= c[5] - 0.1 ? 'head' : s.t >= c[4] - 0.1 ? 'top' : s.t >= c[3] - 0.1 ? 'side' : 'iso'; };
export const UI = {
  ask: { opts: [['גם הוא בשיא', true], ['באפס, תורו מגיע אחר כך', false]], right: 'נכון. לחצו על המשך כדי לראות את שניהם יחד.', wrong: 'לא, הוא בשיא יחד איתו. לחצו על המשך כדי לראות למה מתבלבלים.' },
  buttons: (s) => (s.mode === 'fields' ? [['eq', s.x.eq ? 'בלי המשוואות' : 'המשוואות של מקסוול', !!s.x.eq]] : s.mode === 'views' ? VIEWS.map(([k, n]) => [`v-${k}`, n, viewOf(s) === k]) : s.mode === 'together' ? [['right', 'הציור הנכון', s.free && !s.x.bad], ['wrong', 'הציור השגוי', s.free && !!s.x.bad]] : s.mode === 'speed' ? [['lower', 'תדר נמוך יותר'], ['higher', 'תדר גבוה יותר']] : []),
  note: (s) => (!s.free ? '' : s.mode === 'fields' ? (s.x.eq ? 'למי שרוצה להעמיק: כל משוואה אומרת ששדה אחד שמשתנה בזמן יוצר סביבו את השני.' : '') : s.mode === 'views' ? { iso: 'שני השדות מאונכים זה לזה.', side: 'מהצד נשאר רק השדה החשמלי.', top: 'מלמעלה נשאר רק השדה המגנטי.', head: 'מלפנים שני השדות יוצרים צלב, והגל בא אליכם.' }[viewOf(s)] : s.mode === 'together' ? (s.x.bad ? 'ככה זה לא: כאן המגנטי מגיע לשיא אחרי החשמלי.' : 'שני השדות בשיא באותו מקום.') : s.mode === 'speed' ? `${STEPS[stepOf(s)][4]}: ${STEPS[stepOf(s)][2]}, אורך גל ${STEPS[stepOf(s)][3]}.` : ''),
  formula: (s) => (s.mode === 'speed' ? 'c = λ · f' : s.mode === 'together' ? 'E = c · B' : ''),
  still: ['views', 2.5],
};

/* 01 */
function sceneWhat(ctx, b, s) {
  const fs = fsOf(b), h = b.h / 3, T = s.time, X0 = b.x + b.w * 0.05, X1 = b.x + b.w * 0.95, row = (i) => b.y + h * i;
  const lab = (i, t1, k) => pill(ctx, t1, b.x + b.w * 0.5, row(i) + fs * 1.5, fs * 0.95, { bg: 'rgba(255,255,255,.14)', max: b.w * 0.8 });
  ctx.strokeStyle = 'rgba(201,214,234,.25)'; ctx.lineWidth = 1; for (const i of [1, 2]) { ctx.beginPath(); ctx.moveTo(X0, row(i)); ctx.lineTo(X1, row(i)); ctx.stroke(); }
  fade(ctx, s.k(0), () => {                                                  // ים
    const y = row(0) + h * 0.72, A = h * 0.1, wl = b.w * 0.42, f = (x) => y - A * Math.sin(2 * Math.PI * (x / wl - T * 0.35));
    ctx.beginPath(); ctx.moveTo(b.x, row(1)); for (let x = b.x; x <= b.x + b.w; x += 4) ctx.lineTo(x, f(x)); ctx.lineTo(b.x + b.w, row(1)); ctx.fillStyle = '#2b6cb5'; ctx.fill();
    for (let x = b.x + 10; x < b.x + b.w; x += b.w / 16) { ctx.beginPath(); ctx.arc(x, f(x) + h * 0.13, 2.6, 0, 7); ctx.fillStyle = '#9fd0ff'; ctx.fill(); }
    const u = b.x + b.w * 0.5, yy = f(u); ctx.save(); ctx.translate(u, yy); ctx.rotate(Math.atan(-A * 2 * Math.PI / wl * Math.cos(2 * Math.PI * (u / wl - T * 0.35)))); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-h * 0.17, -h * 0.03); ctx.lineTo(h * 0.17, -h * 0.03); ctx.lineTo(h * 0.11, h * 0.08); ctx.lineTo(-h * 0.11, h * 0.08); ctx.fill(); ctx.beginPath(); ctx.moveTo(h * 0.01, -h * 0.06); ctx.lineTo(h * 0.01, -h * 0.26); ctx.lineTo(h * 0.13, -h * 0.06); ctx.fillStyle = EF; ctx.fill(); ctx.restore();
    lab(0, 'גל בים: המים זזים');
  });
  fade(ctx, s.k(1), () => {                                                  // קול
    const y = row(1) + h * 0.63, n = b.w < 500 ? 26 : 44; rr(ctx, X0, y - h * 0.2, h * 0.24, h * 0.4, 5); ctx.fillStyle = '#7f93b5'; ctx.fill(); ctx.beginPath(); ctx.arc(X0 + h * 0.12, y, h * 0.09 + Math.sin(T * 9) * 1.5, 0, 7); ctx.fillStyle = INK; ctx.fill();
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const x0 = X0 + h * 0.34 + (i + (j % 2) * 0.5) * (X1 - X0 - h * 0.36) / n, x = x0 + b.w * 0.016 * Math.sin(2 * Math.PI * ((x0 - X0) / (b.w * 0.3) - T * 0.9)); ctx.beginPath(); ctx.arc(x, y + (j - 1.5) * h * 0.13, 2.4, 0, 7); ctx.fillStyle = '#c9d6ea'; ctx.fill(); }
    lab(1, 'גל קול: האוויר זז');
  });
  fade(ctx, s.k(2), () => {                                                  // אור
    const y = row(2) + h * 0.66, r = h * 0.16, a = X0 + r * 1.6, e = X1 - r * 1.1, q = at(s.t, s.sub(2, 0.25), 1.6), k = s.k(3); sun(ctx, a, y, r, T); earth(ctx, e, y, r * 0.95);
    for (let i = 0; i < 14; i++) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(b.x + ((i * 97) % 100) / 100 * b.w, row(2) + 6 + ((i * 61) % 100) / 100 * (h - 12), 1.6, 1.6); }
    const x1 = mix(a + r * 1.7, e - r * 1.2, q); wiggle(ctx, a + r * 1.7, x1, y, h * 0.07, b.w * 0.07, T, '#ffd34d', { v: 50 }); lab(2, k > 0.5 ? 'ומה זז באור?' : 'אור: חלל ריק');
    fade(ctx, k, () => { const g = 1 + 0.07 * Math.sin(T * 5), cx = (a + e) / 2; ctx.beginPath(); ctx.arc(cx, y, fs * 1.15 * g, 0, 7); ctx.fillStyle = E_COL; ctx.fill(); text(ctx, '?', cx, y + fs * 0.55, fs * 1.6, { w: 700, fill: INK }); });
  });
}

/* 02 */
function bubble(ctx, x, y, w, h, col, name, v, k) { rr(ctx, x - w / 2, y - h / 2, w, h, 14); ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2 + 2 * k; ctx.stroke(); text(ctx, name, x, y - h * 0.5 + h * 0.24, h * 0.17, { w: 700, fill: col, max: w - 10 }); const L = h * 0.24 * v, yy = y + h * 0.17; ctx.fillStyle = col; for (const d of [-0.28, 0, 0.28]) if (Math.abs(L) > 2) arrow(ctx, x + w * d, yy + L, x + w * d, yy - L, col, 4, Math.min(10, Math.abs(L))); else { ctx.beginPath(); ctx.arc(x + w * d, yy, 2.5, 0, 7); ctx.fill(); } }
function sceneFields(ctx, b, s, L) {
  const fs = fsOf(b), T = s.time, cx = b.x + b.w / 2, k3 = s.free ? 0 : s.k(3), eq = s.x.eq ? 1 : 0, c = s.cue().s;
  fade(ctx, 1 - k3, () => {
    const w = Math.min(b.w * 0.4, 230), h = Math.min(b.h * (eq ? 0.32 : 0.42), 190), y = b.y + b.h * (eq ? 0.32 : 0.47), d = Math.min(b.w * 0.27, 210), e = Math.sin(T * 2.2), m = Math.cos(T * 2.2), a1 = s.free ? 1 : s.k(1), a2 = s.free ? 1 : s.k(2);
    bubble(ctx, cx + d, y, w, h, EF, 'שדה חשמלי', e, s.free ? 0 : s.only(1)); fade(ctx, Math.max(at(s.t, 0.5), a1), () => bubble(ctx, cx - d, y, w, h, BF, 'שדה מגנטי', m, s.free ? 0 : s.only(2)));
    const ar = (k, up, col) => fade(ctx, k, () => { const yy = y + (up ? -1 : 1) * (h / 2 + 8), q = up ? -1 : 1; ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - q * -d * 0.8, yy); ctx.quadraticCurveTo(cx, yy + q * fs * 2.1, cx - q * d * 0.72, yy + q * 7); ctx.stroke(); const x = cx - q * d * 0.72; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - q * 11, yy - q * 1); ctx.lineTo(x + q * 5, yy + q * 1); ctx.lineTo(x - q * 1, yy + q * 15); ctx.fill(); });
    ar(a1, true, EF); ar(a2, false, BF);
    fade(ctx, a1 * (s.free ? 0 : 1 - a2), () => foot(ctx, b, 'החשמלי משתנה, והמגנטי נוצר', fs, { fill: EF })); fade(ctx, s.free ? 0 : a2, () => foot(ctx, b, 'המגנטי משתנה, והחשמלי נוצר', fs, { fill: BF })); if (!eq) fade(ctx, s.free ? 1 : 0, () => foot(ctx, b, 'כל אחד יוצר את השני', fs));
    if (eq) { const f = clamp(b.w * 0.05, 17, 26), y2 = b.y + b.h * 0.67; [['∇ × E = −∂B/∂t', 'מגנטי שמשתנה יוצר חשמלי (פאראדיי)', BF], ['∇ × B = μ₀ε₀ ∂E/∂t', 'חשמלי שמשתנה יוצר מגנטי (מקסוול, בריק)', EF]].forEach(([q, w1, col], i) => { const yy = y2 + i * b.h * 0.165; text(ctx, q, cx, yy, f, { w: 600, fill: col, dir: 'ltr', max: b.w - 24 }); text(ctx, w1, cx, yy + fs * 1.25, fs * 0.9, { max: b.w - 20 }); }); }
  });
  fade(ctx, k3, () => {
    const u = Math.min(b.w * 0.27, b.h * 0.42), q = at(s.t, c[3], 1.4); ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w * mix(0.1, 1, q), b.h); ctx.clip(); wave3d(ctx, cx - u * 0.05, b.y + b.h * 0.47, u, T, {}); ctx.restore();
    fade(ctx, 1 - s.k(4), () => foot(ctx, b, 'ולא צריך שום חומר בדרך', fs)); fade(ctx, s.k(4), () => foot(ctx, b, 'גל אלקטרומגנטי', fs * 1.25, { fill: E_COL }));
  });
}

/* 03 */
function sceneAntenna(ctx, b, s) {
  const fs = fsOf(b), T = s.time, c = s.cue().s, k4 = s.k(4), cx = b.x + b.w / 2, cy = b.y + b.h * 0.47;
  fade(ctx, 1 - k4, () => {
    const h = Math.min(b.h * 0.5, 230), R = Math.hypot(b.w, b.h) * 0.52, k2 = s.k(2), from = clamp((s.t - c[2] + 0.1) * 46, 0, 2000);
    if (k2 > 0) rings(ctx, cx, cy, R, T, { gap: Math.min(b.w * 0.2, 74), v: 46, r0: 14, k: k2, from, lw: 3.2 });
    rr(ctx, cx - 7, cy - h / 2, 14, h, 7); ctx.fillStyle = '#35476a'; ctx.fill(); ctx.strokeStyle = '#a9bbd8'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#a9bbd8'; ctx.fillRect(cx - 9, cy - 4, 18, 8);
    fade(ctx, s.k(1, 0.4) * 0.999 + 0.001, () => { const y = Math.sin(T * 3.9) * h * 0.16; for (let i = -2; i <= 2; i++) electron(ctx, cx, cy + i * h * 0.13 + y, 5.5); });
    fade(ctx, s.only(1), () => { arrow(ctx, cx + 30, cy, cx + 30, cy - h * 0.3, E_COL, 3, 10); arrow(ctx, cx + 30, cy, cx + 30, cy + h * 0.3, E_COL, 3, 10); });
    fade(ctx, 1 - s.k(1), () => title(ctx, b, 'אנטנה', fs)); fade(ctx, s.only(1), () => foot(ctx, b, 'אלקטרונים הלוך ושוב', fs, { fill: E_COL })); fade(ctx, s.only(2), () => foot(ctx, b, 'השדות סביבם משתנים', fs)); fade(ctx, s.only(3), () => foot(ctx, b, 'האנרגיה יוצאת לדרך', fs));
  });
  fade(ctx, k4, () => {
    const w = Math.min(b.w * 0.56, 330), x = b.x + b.w * 0.04, y = b.y + b.h * 0.44, fx = b.x + b.w * 0.86, fy = b.y + b.h * 0.5, on = (T * 1.3) % 1.6 < 0.8 ? 1 : 0; rings(ctx, fx, fy, b.w * 0.75, T, { gap: 46, v: 70, r0: 26, both: 1, a0: Math.PI - 0.7, a1: Math.PI + 0.7, k: 0.9, lw: 3 });
    car(ctx, x, y, w, { dir: 1, lights: on }); fob(ctx, fx, fy, Math.min(b.h * 0.24, 92), 1); title(ctx, b, 'שלט של רכב: אנטנה קטנה', fs); foot(ctx, b, 'לחיצה אחת, וגל רדיו יוצא לרכב', fs * 0.95);
  });
}

/* 04 */
function sceneViews(ctx, b, s, L) {
  const fs = fsOf(b), v = viewOf(s), to = CAMS[v]; s.cam = [glide(s, 'yaw', to[0], 6), glide(s, 'pit', to[1], 6)];
  const near = Math.hypot(s.cam[0] - to[0], s.cam[1] - to[1]) < 0.14 ? 1 : 0, cx = b.x + b.w / 2, cy = b.y + b.h * 0.5, u = Math.min(b.w * 0.27, b.h * 0.42), c = s.cue().s;
  const aE = s.free || s.t > c[3] - 0.1 ? 1 : s.t > c[2] - 0.1 && s.t <= c[3] ? 0.35 : 1, aB = s.free || s.t > c[3] - 0.1 || s.t > c[2] - 0.1 || s.t < c[1] - 0.1 ? 1 : 0.25;
  const W = wave3d(ctx, cx - (v === 'head' ? 0 : u * 0.06), cy, u, s.time, { cam: s.cam, aE, aB, speed: 0.4 });
  const big = { iso: '', side: 'מבט מהצד', top: 'מבט מלמעלה', head: 'מבט מלפנים' }[v]; if (big && near) title(ctx, b, big, fs * 1.1);
  const tag = (t1, col, x, y) => text(ctx, t1, x, y, fs, { w: 700, fill: col });
  if (near && v === 'iso') { const p = W.P(-W.half, W.amp * 1.25, 0), q = W.P(-W.half, 0, W.amp * 1.3); fade(ctx, aE, () => tag('חשמלי', EF, p[0] + fs * 1.4, Math.max(p[1] - fs * 0.5, b.y + fs * 1.5))); fade(ctx, aB, () => tag('מגנטי', BF, q[0] + fs * 1.5, q[1] + fs * 2.6)); const e = W.P(W.half + 0.3, 0, 0); tag('כיוון הגל', '#fff', Math.min(e[0], b.x + b.w - fs * 2.4), e[1] + fs * 2.1); }
  if (near && v === 'side') foot(ctx, b, 'רק השדה החשמלי', fs, { fill: EF }); if (near && v === 'top') foot(ctx, b, 'רק השדה המגנטי', fs, { fill: BF });
  if (near && v === 'head') { ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.beginPath(); ctx.arc(cx, cy, 13, 0, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); foot(ctx, b, 'צלב, והגל בא אליכם', fs); }
}

/* 05 */
function marker(ctx, W, p, aE, aB, z = W.amp) { const o = W.P(p, 0, 0), e = W.P(p, W.amp, 0), m = W.P(p, 0, z); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; fade(ctx, aE, () => { ctx.beginPath(); ctx.moveTo(...o); ctx.lineTo(...e); ctx.stroke(); ctx.beginPath(); ctx.arc(...e, 6, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); }); fade(ctx, aB, () => { ctx.beginPath(); ctx.moveTo(...o); ctx.lineTo(...m); ctx.stroke(); ctx.beginPath(); ctx.arc(...m, 6, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); }); return { o, e, m }; }
function sceneAsk(ctx, b, s) {
  const fs = fsOf(b), cx = b.x + b.w / 2, u = Math.min(b.w * 0.27, b.h * 0.42), W = wave3d(ctx, cx - u * 0.06, b.y + b.h * 0.47, u, 0, { aB: 0 }), p = W.peak(1);
  const q = marker(ctx, W, p, s.k(1), 0); fade(ctx, s.k(1), () => text(ctx, 'חשמלי: בשיא', q.e[0], q.e[1] - fs * 0.9, fs * 1.05, { w: 700, fill: EF }));
  fade(ctx, s.k(2), () => { const g = 1 + 0.07 * Math.sin(s.time * 5), x = q.m[0] - fs * 0.3, y = q.m[1] + fs * 1.9; ctx.beginPath(); ctx.arc(x, y, fs * 1.15 * g, 0, 7); ctx.fillStyle = BF; ctx.fill(); text(ctx, '?', x, y + fs * 0.55, fs * 1.6, { w: 700, fill: INK }); foot(ctx, b, 'איפה השדה המגנטי עכשיו?', fs, { fill: BF }); });
}

/* 06 */
function sceneTogether(ctx, b, s) {
  const fs = fsOf(b), T = s.time, cx = b.x + b.w / 2, k2 = s.free ? 0 : s.k(2), k3 = s.free ? 0 : s.k(3), k4 = s.free ? 0 : s.k(4), one = s.free || k2 < 0.01;
  if (one) { const bad = !!s.x.bad, u = Math.min(b.w * 0.27, b.h * 0.42), tt = s.t < s.cue().s[1] && !s.free ? 0 : T, W = wave3d(ctx, cx - u * 0.06, b.y + b.h * 0.47, u, tt, { lag: bad ? Math.PI / 2 : 0, speed: 0.3 }); const f = (0.25 + 0.3 * tt) % 1, p = W.half * (f - (f < 0.5 ? 0 : 1));      // השיא שקרוב לאמצע
    marker(ctx, W, p, 1, 1, bad ? 0 : W.amp); if (bad) { title(ctx, b, 'ציור שגוי', fs, { fill: BAD }); foot(ctx, b, 'כשהחשמלי בשיא, המגנטי באפס', fs, { fill: BAD }); } else { title(ctx, b, 'שניהם בשיא, באותו מקום', fs, { fill: GOOD }); if (s.free || s.k(1) > 0.5) foot(ctx, b, 'עולים ויורדים יחד', fs); } return; }
  const w = b.w, h = b.h * 0.42, u = Math.min(w * 0.2, h * 0.44), ys = [b.y + b.h * 0.25, b.y + b.h * 0.67];
  fade(ctx, 1, () => { wave3d(ctx, cx + w * 0.06, ys[0], u, T, { speed: 0.3, lw: 2.2 }); text(ctx, 'יחד', b.x + w - 12, ys[0] - h * 0.3, fs * 1.1, { w: 700, fill: GOOD, align: 'right' }); tick(ctx, b.x + w * 0.1, ys[0], fs * 0.8); });
  fade(ctx, k2, () => { fade(ctx, 1 - 0.45 * k3, () => wave3d(ctx, cx + w * 0.06, ys[1], u, T, { lag: Math.PI / 2, speed: 0.3, lw: 2.2 })); text(ctx, 'בתורות', b.x + w - 12, ys[1] - h * 0.3, fs * 1.1, { w: 700, fill: BAD, align: 'right' }); fade(ctx, k3, () => cross(ctx, b.x + w * 0.1, ys[1], fs * 0.7)); });
  fade(ctx, k3 * (1 - k4), () => foot(ctx, b, 'יפה, אבל לא נכון', fs)); fade(ctx, k4, () => pill(ctx, 'קרוב למקור זה אחרת: בפרק 3', cx, b.y + b.h - fs * 0.95, fs * 0.95, { bg: E_COL, fill: INK, max: b.w - 16 }));
}

/* 07 */
function sceneSpeed(ctx, b, s) {
  const fs = fsOf(b), T = s.time, c = s.cue().s, X0 = b.x + b.w * 0.06, X1 = b.x + b.w * 0.94, cx = b.x + b.w / 2, k4 = s.free ? 1 : s.k(4);
  fade(ctx, 1 - k4, () => {                                                 // מרוץ: שני גלים, אותה מהירות
    const q = clamp((s.t - 0.4) / (c[2] - 0.4), 0, 1), pos = mix(X0, X1 - 26, s.t > c[2] ? 1 : ease(q) * 0.15 + q * 0.85), k3 = s.k(3);
    [[0.34, b.w * 0.34, '#ff9a8a', 'גל רדיו'], [0.66, b.w * 0.05, '#ffd34d', 'אור']].forEach(([v, wl, col, nm]) => { const y = b.y + b.h * v; ctx.strokeStyle = 'rgba(201,214,234,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(X1, y); ctx.stroke(); wiggle(ctx, X0, pos, y, b.h * 0.06, wl, 0, col, { v: 0 }); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pos + 14, y); ctx.lineTo(pos, y - 8); ctx.lineTo(pos, y + 8); ctx.fill(); text(ctx, nm, X1, y - b.h * 0.09, fs, { w: 700, fill: col, align: 'right' });
      fade(ctx, k3, () => { const a = X0 + wl * 0.25, yy = y - b.h * 0.085; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(a, yy - 6); ctx.lineTo(a, yy + 6); ctx.moveTo(a + wl, yy - 6); ctx.lineTo(a + wl, yy + 6); ctx.moveTo(a, yy); ctx.lineTo(a + wl, yy); ctx.stroke(); text(ctx, 'אורך הגל', Math.max(a + wl / 2, X0 + fs * 2.2), yy - fs * 0.6, fs * 0.9, { w: 700 }); }); });
    fade(ctx, 1 - s.k(1), () => foot(ctx, b, 'אותה מהירות לכולם', fs)); fade(ctx, s.only(1) + s.only(2) * 0.999, () => foot(ctx, b, `${ltr('300,000')} ק"מ בשנייה`, fs * 1.2, { fill: E_COL })); fade(ctx, k3, () => foot(ctx, b, 'ההבדל: האורך של הגל', fs));
  });
  fade(ctx, k4, () => {
    const i = stepOf(s), S = STEPS[i], col = S[1] === 'light' ? '#5fd07f' : { radio: '#ff9a8a', micro: '#ffb764', ir: '#ef7f9c', x: '#7fd0f0' }[S[1]], y = b.y + b.h * 0.33, tgt = b.w * [0.62, 0.36, 0.21, 0.12, 0.065, 0.03][i]; s.wl = glide(s, 'wl', tgt);
    wiggle(ctx, X0, X1, y, b.h * 0.13, s.wl, T, col, { v: 60, lw: 3 }); caption2(ctx, cx, b.y + b.h * 0.6, S[4], '', fs * 1.25, col, b.w - 20);
    [['תדר', S[2]], ['אורך גל', S[3]]].forEach(([a, v], j) => { const w = b.w * 0.44, x = cx + (j ? -1 : 1) * b.w * 0.235, yy = b.y + b.h * 0.66; rr(ctx, x - w / 2, yy, w, b.h * 0.18, 10); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); text(ctx, a, x, yy + b.h * 0.07, fs * 0.9, { fill: SOFT }); text(ctx, v, x, yy + b.h * 0.14, fs * 1.05, { w: 700, max: w - 10 }); });
    note(ctx, b, 'הגל מצויר להמחשה, לא בקנה מידה', fs);
  });
}

const all = (k = 1) => Object.fromEntries(['radio', 'micro', 'ir', 'light', 'uv', 'x', 'gamma'].map((i) => [i, k]));
const DEF = {
  order: ORDER, cues: CUES, hold: { what: 1.4, fields: 1.6, antenna: 2, views: 2, ask: 0, together: 1.6, speed: 1 }, stillAt: { what: 1, fields: 0.6, antenna: 0.6, views: 0.1, together: 0.3, speed: 0.99 }, init: () => ({}),
  act: (s, c) => {
    if (c === 'eq' && s.mode === 'fields') { const on = !s.x.eq; s.goFree(); s.x = { eq: on }; return true; }
    if (c.startsWith('v-') && s.mode === 'views') { s.goFree(); s.x = { v: c.slice(2) }; return true; }
    if ((c === 'right' || c === 'wrong') && s.mode === 'together') { s.goFree(); s.x = { bad: c === 'wrong' }; return true; }
    if ((c === 'lower' || c === 'higher') && s.mode === 'speed') { const i = clamp(stepOf(s) + (c === 'higher' ? 1 : -1), 0, STEPS.length - 1); s.goFree(); s.x = { f: i }; return true; }
    return false;
  },
  scenes: { what: sceneWhat, fields: sceneFields, antenna: sceneAntenna, views: sceneViews, ask: sceneAsk, together: sceneTogether, speed: sceneSpeed },
  ruler: {
    what: (s) => ({ lit: { light: s.k(2) } }), fields: (s) => ({ lit: s.free ? {} : all(s.k(4)) }), antenna: (s) => ({ lit: { radio: s.k(3) } }),
    speed: (s) => { if (s.free || s.k(4) > 0.5) { const S = STEPS[stepOf(s)], m = Math.log10(S[0]); return { lit: { [S[1]]: 1 }, mark: glide(s, 'mk', m) }; } return { lit: s.k(2) > 0 ? { radio: s.k(2), light: s.k(2) } : all(s.k(0)) }; },
  },
};
export class Lab extends Story { constructor(still) { super(DEF, still); } }
export const sceneLen = (m) => new Lab().len(m);
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export { layout };
