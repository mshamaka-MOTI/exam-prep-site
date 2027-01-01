// פרק 2: הרזולבר במוסך. שמונה סצנות, לפי קטעי ההסבר הקולי (js/cues.js). ציור מקורי לאתר מוטיטק. הערכים והמקורות: data.js והכיתוב בדף.
import { Story as Base, frame, layout, at, pt, num, resolver, motor, shaft, scope, clamp, ease, mix, rr, text, pill, fade, arrow, NIGHT, INK, SOFT, EXC, SIN, COS, FIELD, NORTH, SOUTH, STEEL, STEEL2, PINK, TAU, RAD, PAIRS, wrap, coils } from '../../resolver/js/core.js';
import { withError } from '../../resolver/js/model.js';
import { CARS, mid, fmt, range, drain } from './data.js';
import { CUES } from './cues.js';
export const ORDER = ['types', 'safe', 'ask', 'plug', 'ohm', 'scope', 'zero', 'makers'];
export const INFO = {
  types: ['סוגים ברכבים קיימים', 'לא כולם נראים אותו דבר', 'מספר הבליטות לא תמיד שווה למספר זוגות הקטבים במנוע. הבקר משלים את ההפרש בחישוב. ויש רכבים עם חיישן זרמי מערבולת במקום רזולבר.'],
  safe: ['קודם בטיחות', 'מתח גבוה', 'מתח גבוה מנתק רק מי שהוסמך לכך, עם כפפות מבודדות. מוציאים את תקע השירות, מחכים לפי היצרן, ומודדים שאין מתח. רק אז נוגעים.'],
  ask: ['נחשו', 'מקרה אמיתי', 'שברולט בולט מאבדת הנעה בנסיעה, ואחרי הפעלה מחדש נוסעת כרגיל. מה בודקים קודם?'],
  plug: ['קודם המחבר', 'תקלה שבאה והולכת', 'מגע אחד שנפתח מעט מספיק כדי שהאות ייעלם לרגע. הבקר עוצר את ההנעה, כי הוא לא יודע איפה הרוטור.'],
  ohm: ['מדידת התנגדות', 'שלושה סלילים', 'המחבר מנותק, והמד על שני הקצוות של אותו סליל. משווים לספר של הדגם. אין קריאה: הסליל מנותק.'],
  scope: ['מדידה בסקופ', 'שלושה אותות ביחד', 'העירור קבוע, והסינוס והקוסינוס משתנים עם הציר. למעגלים אין אדמה משותפת, ולכן צריך כניסות נפרדות או גששים דיפרנציאליים.'],
  zero: ['למה צריך כיול', 'זווית האפס', 'לכל מנוע יש סטייה קטנה בהרכבה. אם המחשב לא מכיר אותה, השדה מושך בזווית לא נכונה והמומנט יורד.'],
  makers: ['איך מכיילים', 'כל יצרן בדרך שלו', 'בליף מקלידים מספר שכתוב על המנוע. בסונטה היברידית הסורק לומד בחניה. באיוניק החשמלית צריך לנסוע.'],
};
const ERR = { ok: 0, e30: 30, e90: 90 };
export const UI = {
  ask: { opts: [['את המחבר והחוטים', true], ['את המנוע', false]], right: 'נכון. לחצו על המשך כדי לראות למה.', wrong: 'לא כדאי להתחיל מהמנוע. לחצו על המשך כדי לראות מה מצאו.' },
  buttons: (s) => ({
    ohm: [...Object.keys(CARS).map((k) => [k, CARS[k].short, s.x.car === k]), ['open', 'סליל מנותק', s.free && !!s.x.open]],
    scope: [['good', 'תקין', s.free && s.x.f === 'good'], ['cut', 'סליל סינוס מנותק', s.free && s.x.f === 'cut'], ['slip', 'הטבעת זזה', s.free && s.x.f === 'slip']],
    zero: [['ok', 'מכויל', s.free && s.x.e === 'ok'], ['e30', 'סטייה 30°', s.free && s.x.e === 'e30'], ['e90', 'סטייה 90°', s.free && s.x.e === 'e90']],
  }[s.mode] ?? []),
  slider: () => null,
  note: (s) => {
    if (!s.free) return '';
    if (s.mode === 'ohm') { const c = CARS[s.x.car]; return s.x.open ? 'הסליל השני מנותק: המד מראה OL, ואין קריאה.' : `${c.name}: ${c.coils.map((n, i) => `${n} \u2066${range(c.r[i])}\u2069`).join(', ')}.`; }
    if (s.mode === 'scope') return { good: 'תקין: העירור קבוע, והסינוס והקוסינוס עולים ויורדים לסירוגין.', cut: 'סליל הסינוס מנותק: הקו שלו שטוח, והבקר לא יכול לחשב זווית.', slip: 'הטבעת זזה ממקומה: האותות נראים תקינים, אבל הזווית שהבקר מחשב לא נכונה.' }[s.x.f];
    return { ok: 'מכויל: השדה רבע מחזור לפני המגנטים, והמומנט מלא.', e30: 'סטייה של 30 מעלות חשמליות: באותו זרם נשארים בערך 87 אחוז מהמומנט.', e90: 'סטייה של 90 מעלות חשמליות: השדה מול המגנטים, ואין מומנט.' }[s.x.e];
  },
  formula: () => '',
  still: ['types', 6],
};
const F = (b, k = 0.042, a = 13, z = 20) => clamp(b.h * k, a, z);
const title = (ctx, b, fs, s, col = '#fff') => text(ctx, s, b.x + b.w / 2, b.y + fs * 1.6, fs, { w: 700, fill: col, max: b.w - 20 });

/* ---------------- 01 ---------------- */
function eddy(ctx, cx, cy, R, a) {                           // חיישן זרמי מערבולת: גלגלת מתכת עם בליטות, וחיישן קטן בצורת קשת
  ctx.beginPath(); for (let i = 0; i <= 200; i++) { const p = i / 200 * TAU, [x, y] = pt(cx, cy, R * (0.58 + 0.09 * Math.tanh(4 * Math.cos(4 * (p - a)))), p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); ctx.fillStyle = STEEL; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); shaft(ctx, cx, cy, R * 0.16, a);
  const m = Math.PI / 2, d = 0.52; ctx.fillStyle = '#1f7a4d'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.98, -m - d, -m + d); ctx.arc(cx, cy, R * 0.74, -m + d, -m - d, true); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#8fe0b5'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = EXC; for (const q of [-0.32, 0, 0.32]) { const [x, y] = pt(cx, cy, R * 0.86, m + q); for (const r of [0.07, 0.04]) { ctx.beginPath(); ctx.arc(x, y, R * r, 0, TAU); ctx.stroke(); } }
}
function types(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), pp = at(t, c[2]), k = [1 - at(t, c[3] - 0.15), at(t, c[3]) * (1 - at(t, c[4] - 0.15)), at(t, c[4])], R = Math.min(b.w * 0.42, b.h * 0.35), cy = b.y + b.h * 0.48, y = b.y + b.h - fs * 1.1;
  const D = [[(x) => resolver(ctx, cx, cy, x, { a: s.a, car: Math.sin(s.time * 9) }), 'טויוטה פריוס', 'פלדה אליפטית: שני קצוות'], [(x) => resolver(ctx, cx, cy, x, { a: s.a, n: 3, car: Math.sin(s.time * 9) }), 'יונדאי סונטה היברידית, המתנע־גנרטור', 'שלוש בליטות, שלושה זוגות קטבים'], [(x) => eddy(ctx, cx, cy, x, s.a), 'רנו, רכבים חשמליים ראשונים', 'חיישן זרמי מערבולת (ציור עקרוני)']];
  D.forEach(([f, a, z], i) => fade(ctx, k[i], () => { f(R); title(ctx, b, fs * 1.1, a); fade(ctx, i ? 1 : at(t, c[1]), () => text(ctx, i === 0 && pp > 0.5 ? 'במנוע ארבעה זוגות קטבים: הבקר משלים' : z, cx, y, fs * 1.05, { w: 700, fill: i === 2 ? '#8fe0b5' : EXC, max: b.w - 16 })); }));
}
/* ---------------- 02 ---------------- */
// כפפה מבודדת. q: יד ימין או שמאל
function glove(ctx, x, y, h, q) {
  ctx.save(); ctx.translate(x, y); ctx.scale(q, 1); const w = h * 0.5; ctx.fillStyle = FIELD; for (let i = 0; i < 4; i++) { rr(ctx, -w * 0.5 + i * w * 0.255, -h * (0.5 - Math.abs(i - 1.4) * 0.035), w * 0.23, h * 0.5, w * 0.11); ctx.fill(); }
  rr(ctx, -w * 0.5, -h * 0.14, w * 0.995, h * 0.38, w * 0.14); ctx.fill(); ctx.save(); ctx.translate(-w * 0.44, h * 0.14); ctx.rotate(-0.7); rr(ctx, -w * 0.12, -h * 0.34, w * 0.25, h * 0.36, w * 0.12); ctx.fill(); ctx.restore(); rr(ctx, -w * 0.43, h * 0.2, w * 0.86, h * 0.26, w * 0.07); ctx.fill(); ctx.fillStyle = '#b55a14'; rr(ctx, -w * 0.47, h * 0.42, w * 0.94, h * 0.07, 3); ctx.fill(); ctx.restore();
}
function safe(ctx, b, s, L, cx) {
  const { s: c, dur } = s.cue(), t = s.t, fs = F(b), p0 = 1 - at(t, c[1] - 0.2), pq = at(t, c[1]) * (1 - at(t, c[2] - 0.2)), p1 = at(t, c[2]) * (1 - at(t, c[3] - 0.2)), p2 = at(t, c[3]) * (1 - at(t, c[4] - 0.2)), p3 = at(t, c[4]), my = b.y + b.h * 0.46, U = Math.min(b.w, b.h);
  const tri = (x, y, r) => { ctx.fillStyle = EXC; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.95, y + r * 0.72); ctx.lineTo(x - r * 0.95, y + r * 0.72); ctx.closePath(); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x + r * 0.12, y - r * 0.5); ctx.lineTo(x - r * 0.3, y + r * 0.16); ctx.lineTo(x - r * 0.02, y + r * 0.16); ctx.lineTo(x - r * 0.14, y + r * 0.6); ctx.lineTo(x + r * 0.3, y - r * 0.06); ctx.lineTo(x + r * 0.03, y - r * 0.06); ctx.closePath(); ctx.fill(); };
  fade(ctx, p0, () => { tri(cx, my, U * 0.24 * (1 + 0.03 * Math.sin(s.time * 4))); text(ctx, 'מתח גבוה', cx, my + U * 0.34, fs * 1.8, { w: 700, fill: EXC }); });
  fade(ctx, pq, () => { title(ctx, b, fs * 1.1, 'רק מי שהוסמך למתח גבוה'); tri(cx, b.y + b.h * 0.24, U * 0.1); for (const q of [-1, 1]) glove(ctx, cx + q * U * 0.2, b.y + b.h * 0.56, U * 0.3, q); text(ctx, 'כפפות מבודדות', cx, b.y + b.h * 0.56 + U * 0.27, fs * 1.3, { w: 700, fill: FIELD }); pill(ctx, 'לפי הוראות היצרן', cx, b.y + b.h - fs * 1.2, fs * 1.1, { bg: EXC, fill: INK }); });
  fade(ctx, p1, () => {                                        // תקע השירות יוצא מהסוללה ונכנס לכיס
    const g = ease((t - c[2] - 0.3) / 1.3), h = ease((t - c[4] + 2.2) / 1.2), bw = b.w * 0.8, by = b.y + b.h * 0.24, bh = b.h * 0.16; rr(ctx, cx - bw / 2, by, bw, bh, 8); ctx.fillStyle = '#54657f'; ctx.fill(); text(ctx, 'סוללת המתח הגבוה', cx + bw * 0.16, by + bh * 0.62, fs, { w: 700, max: bw * 0.6 }); rr(ctx, cx - bw * 0.38, by + bh * 0.24, bw * 0.13, bh * 0.52, 4); ctx.fillStyle = NIGHT; ctx.fill();
    const px = cx + b.w * 0.02, py = b.y + b.h * 0.74, pw = b.w * 0.4, ph = b.h * 0.24, x = mix(cx - bw * 0.315, px, h), y = mix(by + bh / 2, mix(by + bh * 1.9, py - ph * 0.1, h), g), q = bw * 0.065; ctx.strokeStyle = SOFT;
    rr(ctx, x - q, y - q * 1.15, q * 2, q * 2.3, 4); ctx.fillStyle = FIELD; ctx.fill(); rr(ctx, x - q * 0.55, y - q * 0.7, q * 1.1, q * 1.4, 3); ctx.fillStyle = '#b55a14'; ctx.fill(); ctx.fillStyle = '#2b4d86'; ctx.beginPath(); ctx.moveTo(px - pw / 2, py); ctx.lineTo(px + pw / 2, py); ctx.lineTo(px + pw / 2, py + ph * 0.7); ctx.quadraticCurveTo(px, py + ph * 1.1, px - pw / 2, py + ph * 0.7); ctx.closePath(); ctx.fill(); ctx.setLineDash([5, 4]); ctx.strokeStyle = '#a9c4ee'; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]); text(ctx, 'הכיס שלכם', px, py + ph * 0.56, fs * 1.05, { w: 700 }); title(ctx, b, fs * 1.1, 'תקע השירות');
  });
  fade(ctx, p2, () => {
    const q = clamp((t - c[3] - 0.4) / Math.max(1, c[4] - c[3] - 1), 0, 1), min = 10 * q, r = Math.min(b.w * 0.27, b.h * 0.22), y = b.y + b.h * 0.38; ctx.lineWidth = r * 0.16; ctx.strokeStyle = '#33476b'; ctx.beginPath(); ctx.arc(cx, y, r, 0, TAU); ctx.stroke(); ctx.strokeStyle = EXC; ctx.beginPath(); ctx.arc(cx, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * q); ctx.stroke(); text(ctx, String(Math.floor(min)), cx, y + r * 0.2, r * 0.8, { w: 700, dir: 'ltr' }); text(ctx, 'דקות', cx, y + r * 0.58, fs, { w: 700, fill: SOFT });
    const w = b.w * 0.8, x = cx - w / 2, yy = b.y + b.h * 0.79, hh = fs * 1.1, v = drain(min); text(ctx, 'המתח בקבלים (דוגמה)', cx, yy - fs * 0.7, fs, { w: 700 }); rr(ctx, x, yy, w, hh, hh / 2); ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fill(); rr(ctx, x, yy, Math.max(hh, w * v / 360), hh, hh / 2); ctx.fillStyle = v > 60 ? NORTH : SIN; ctx.fill(); text(ctx, 'ניסאן ליף: לפחות 10 דקות', cx, b.y + b.h - fs * 1, fs, { w: 700, fill: EXC }); title(ctx, b, fs * 1.1, 'מחכים לפריקה');
  });
  fade(ctx, p3, () => { const k = at(t, c[4] + 2); meterBox(ctx, cx, my - b.h * 0.02, U * 0.52, '0 V', SIN); title(ctx, b, fs * 1.1, 'מודדים ומוודאים'); fade(ctx, k, () => pill(ctx, 'אין מתח. אפשר לעבוד', cx, b.y + b.h - fs * 1.4, fs * 1.2, { bg: SIN, fill: INK })); });
}
function meterBox(ctx, cx, cy, w, val, col = '#fff') {         // מד דיגיטלי
  const h = w * 0.78; rr(ctx, cx - w / 2, cy - h / 2, w, h, w * 0.07); ctx.fillStyle = '#e8a33c'; ctx.fill(); rr(ctx, cx - w * 0.44, cy - h * 0.43, w * 0.88, h * 0.86, w * 0.05); ctx.fillStyle = '#26364f'; ctx.fill(); rr(ctx, cx - w * 0.38, cy - h * 0.35, w * 0.76, h * 0.38, 5); ctx.fillStyle = '#081226'; ctx.fill(); text(ctx, val, cx, cy - h * 0.07, w * 0.19, { w: 700, fill: col, dir: 'ltr', max: w * 0.7 });
  ctx.fillStyle = '#54657f'; ctx.beginPath(); ctx.arc(cx, cy + h * 0.24, w * 0.095, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx, cy + h * 0.24); ctx.lineTo(cx - w * 0.05, cy + h * 0.24 - w * 0.065); ctx.stroke(); return h;
}
/* ---------------- 03 ---------------- */
function carDraw(ctx, x, y, w, body = '#e9f0fb') { const h = w * 0.4, X = (u) => x + u * w, Y = (v) => y + v * h; ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(X(0.02), Y(0.76)); ctx.quadraticCurveTo(X(0), Y(0.52), X(0.12), Y(0.46)); ctx.lineTo(X(0.26), Y(0.38)); ctx.quadraticCurveTo(X(0.38), Y(0.04), X(0.52), Y(0.03)); ctx.lineTo(X(0.78), Y(0.05)); ctx.quadraticCurveTo(X(0.95), Y(0.1), X(0.97), Y(0.5)); ctx.lineTo(X(0.98), Y(0.78)); ctx.closePath(); ctx.fill(); ctx.fillStyle = NIGHT; ctx.beginPath(); ctx.moveTo(X(0.33), Y(0.38)); ctx.quadraticCurveTo(X(0.43), Y(0.13), X(0.52), Y(0.12)); ctx.lineTo(X(0.76), Y(0.13)); ctx.quadraticCurveTo(X(0.87), Y(0.17), X(0.89), Y(0.38)); ctx.closePath(); ctx.fill(); for (const u of [0.2, 0.8]) { ctx.beginPath(); ctx.arc(X(u), Y(0.8), h * 0.2, 0, 7); ctx.fillStyle = '#26364f'; ctx.fill(); ctx.lineWidth = h * 0.05; ctx.strokeStyle = '#c5d1e4'; ctx.stroke(); } }
function lamp(ctx, x, y, r, on, col = EXC) { ctx.globalAlpha *= on ? 1 : 0.25; ctx.fillStyle = on ? col : '#54657f'; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * 0.75); ctx.lineTo(x - r, y + r * 0.75); ctx.closePath(); ctx.fill(); text(ctx, '!', x, y + r * 0.55, r * 1.2, { w: 700, fill: INK, dir: 'ltr' }); }
function askS(ctx, b, s, L, cx) {
  const { s: c, c: k } = s.cue(), t = s.t, fs = F(b), w = Math.min(b.w * 0.66, b.h * 0.85), y = b.y + b.h * 0.3, road = y + w * 0.4, stop = at(t, k[1] + 1.6, 1.2), bk = c[1] + (c[2] - c[1]) * 0.66, go = at(t, bk, 0.8), sp = s.playing || t > 0 ? (1 - stop * (1 - go)) : 1, off = (Math.min(t, k[1] + 2.2) + Math.max(0, Math.min(t, c[2] + 9) - bk)) * 120;
  title(ctx, b, fs * 1.1, 'שברולט בולט: מקרה אמיתי'); carDraw(ctx, cx - w / 2, y + Math.sin(s.time * 14) * sp, w); ctx.strokeStyle = SOFT; ctx.lineWidth = 3; ctx.setLineDash([26, 20]); ctx.lineDashOffset = -off; ctx.beginPath(); ctx.moveTo(b.x, road + 6); ctx.lineTo(b.x + b.w, road + 6); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
  const yy = b.y + b.h * 0.76; fade(ctx, at(t, c[1]), () => { ctx.save(); lamp(ctx, cx + fs * 4.6, yy - fs * 0.5, fs * 1.4, go < 0.5); ctx.restore(); text(ctx, 'P0A3F', cx - fs * 1.2, yy + fs * 0.1, fs * 2, { w: 700, fill: go < 0.5 ? EXC : SOFT, dir: 'ltr' }); text(ctx, 'חיישן המיקום של מנוע ההנעה', cx, yy + fs * 2.1, fs, { w: 600, max: b.w - 20 }); });
  fade(ctx, stop * (1 - go) * (1 - at(t, c[2])), () => pill(ctx, 'אין הנעה', cx, y - fs * 1.1, fs * 1.2, { bg: NORTH })); fade(ctx, go * (1 - at(t, c[2])), () => pill(ctx, 'נוסעת כרגיל', cx, y - fs * 1.1, fs * 1.2, { bg: SIN, fill: INK }));
  fade(ctx, at(t, c[2]), () => { text(ctx, 'מה בודקים קודם?', cx, y - fs * 0.9, fs * 1.5, { w: 700, fill: EXC }); });
}
/* ---------------- 04 ---------------- */
function plug(ctx, b, s, L, cx) {
  const { s: c, c: k } = s.cue(), t = s.t, fs = F(b), bad = at(t, c[1] + 1.2), fl = t > c[2] - 0.2 && t < c[3] + 9 ? (Math.sin(s.time * 2.1) > 0.25 ? 1 : 0) : bad > 0.5 ? (Math.sin(s.time * 5) > 0.2 ? 1 : 0) : 0, w = Math.min(b.w * 0.86, b.h * 0.9), y0 = b.y + b.h * 0.13, h = b.h * 0.42, gx = cx, n = 6, ph = h / n;
  title(ctx, b, fs * 1.1, 'המחבר של הרזולבר, בחתך');
  rr(ctx, cx - w / 2, y0, w * 0.45, h, 8); ctx.fillStyle = '#3c5077'; ctx.fill(); rr(ctx, cx + w * 0.05, y0, w * 0.45, h, 8); ctx.fillStyle = '#54657f'; ctx.fill(); const cols = [EXC, EXC, SIN, SIN, COS, COS];
  for (let i = 0; i < n; i++) { const y = y0 + ph * (i + 0.5), q = i === 2, sp = q ? bad : 0, a = ph * (0.13 + 0.17 * sp), d = ph * 0.07; ctx.fillStyle = STEEL; rr(ctx, cx - w * 0.02, y - ph * 0.085, w * 0.3, ph * 0.17, 2); ctx.fill(); ctx.strokeStyle = q && bad > 0.1 ? NORTH : '#e3c27a'; ctx.lineWidth = Math.max(3, d * 2); ctx.beginPath(); ctx.moveTo(cx - w * 0.3, y); ctx.lineTo(cx - w * 0.2, y); for (const z of [-1, 1]) { ctx.moveTo(cx - w * 0.2, y); ctx.lineTo(cx - w * 0.15, y + z * a * 1.1); ctx.lineTo(cx - w * 0.005, y + z * a); } ctx.stroke(); ctx.strokeStyle = cols[i]; ctx.lineWidth = Math.max(3, ph * 0.13); ctx.beginPath(); ctx.moveTo(cx - w * 0.5, y); ctx.lineTo(cx - w * 0.3, y); ctx.moveTo(cx + w * 0.28, y); ctx.lineTo(cx + w * 0.5, y); ctx.stroke(); }
  fade(ctx, bad, () => { const y = y0 + ph * 2.5; ctx.strokeStyle = PINK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx - w * 0.07, y, w * 0.14, ph * 0.72, 0, 0, TAU); ctx.stroke(); pill(ctx, 'המגע נפתח מעט', cx, y0 + h + fs * 1.3, fs, { bg: PINK, fill: INK }); });
  const y = b.y + b.h * 0.79, x0 = b.x + b.w * 0.05, gw = b.w * 0.56, A = b.h * 0.075; ctx.strokeStyle = SIN; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 300; i++) { const tm = s.time - 3 * (1 - i / 300), gone = (t > c[1] + 1.2 || s.still) && Math.sin(tm * 2.1) > 0.25 && tm > s.time - (t - c[1] - 1.2) ? 0 : 1, yy = y - A * gone * Math.sin(tm * 16) * (0.55 + 0.45 * Math.cos(tm * 1.3)); i ? ctx.lineTo(x0 + gw * i / 300, yy) : ctx.moveTo(x0, yy); } ctx.stroke(); text(ctx, 'האות של הסינוס', x0 + gw / 2, b.y + b.h - fs * 0.8, fs * 0.95, { w: 700, fill: SIN });
  const mk = at(t, c[2] + (c[3] - c[2]) * 0.66), r = Math.min(b.w * 0.14, b.h * 0.12), M = [b.x + b.w * 0.81, y - fs * 0.3], dead = mk > 0.5; motor(ctx, ...M, r, { a: s.a, field: dead ? 0 : 1, cur: dead ? 0 : 1, arrows: 0 }); text(ctx, dead ? 'ההנעה נעצרה' : 'המנוע', M[0], b.y + b.h - fs * 0.8, fs * 0.95, { w: 700, fill: dead ? NORTH : '#fff', max: b.w * 0.34 });
}
/* ---------------- 05 ---------------- */
function ohm(ctx, b, s, L, cx) {
  const { s: c, c: k, dur } = s.cue(), t = s.t, fs = F(b, 0.04, 12.5, 19), bd = c[4] + (dur - c[4]) * 0.56, oth = !s.free && t > c[3] + 0.5 && t < c[4], C = CARS[oth ? ['leaf', 'niro', 'crz'][Math.min(2, Math.floor((t - c[3] - 0.5) / (c[4] - c[3] - 0.5) * 3))] : s.x.car], open = s.free ? s.x.open : t > c[4] && t < bd, body = !s.free && t >= bd, wide = b.w > b.h * 1.15;
  const sel = s.free ? (s.x.open ? 1 : Math.floor(s.time / 1.5) % 3) : t < c[2] ? 0 : t < c[3] ? (t < c[2] + (c[3] - c[2]) * 0.6 ? 0 : t < c[2] + (c[3] - c[2]) * 0.8 ? 1 : 2) : t < c[4] ? Math.floor(s.time / 1.2) % 3 : 1, show = s.free || t > c[1] + 0.8;
  title(ctx, b, fs * 1.15, s.free || t > c[2] ? C.name : 'המחבר של הרזולבר, מנותק');
  // המחבר: שישה פינים, זוג לכל סליל
  const pw = wide ? b.w * 0.4 : b.w * 0.8, ph = wide ? b.h * 0.34 : b.h * 0.2, px = wide ? b.x + b.w * 0.73 : cx, py = wide ? b.y + b.h * 0.34 : b.y + b.h * 0.21, col = [EXC, SIN, COS], X = (i) => px + (1 - i) * pw * 0.3, r = Math.min(ph * 0.14, pw * 0.05);
  rr(ctx, px - pw / 2, py - ph / 2, pw, ph, 10); ctx.fillStyle = '#54657f'; ctx.fill(); for (let i = 0; i < 3; i++) for (const q of [-1, 1]) { ctx.fillStyle = NIGHT; ctx.beginPath(); ctx.arc(X(i), py + q * ph * 0.24, r * 1.5, 0, TAU); ctx.fill(); ctx.fillStyle = col[i]; ctx.beginPath(); ctx.arc(X(i), py + q * ph * 0.24, r, 0, TAU); ctx.fill(); }
  const mw = wide ? Math.min(b.w * 0.34, b.h * 0.56) : Math.min(b.w * 0.5, b.h * 0.33), mx = wide ? b.x + b.w * 0.24 : cx, my = wide ? b.y + b.h * 0.42 : b.y + b.h * 0.5, v = C.r[sel], val = !show ? '- - -' : body ? 'OL' : open ? 'OL' : `${fmt(mid(v))} Ω`;
  const mh = mw * 0.78; if (show) { const ends = body ? [[X(1), py + ph * 0.24], [px - pw / 2 + 5, py]] : [[X(sel), py - ph * 0.24], [X(sel), py + ph * 0.24]]; ends.forEach(([x, y], i) => { const sx = mx + (i ? 1 : -1) * mw * 0.3, sy = my - mh / 2; ctx.strokeStyle = i ? '#20262f' : NORTH; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx, sy + (wide ? mh : 0)); if (wide) ctx.bezierCurveTo(sx, sy + mh + b.h * 0.2, x + (i ? -1 : 1) * pw * 0.1, y + b.h * 0.3, x, y); else ctx.bezierCurveTo(sx, sy - b.h * 0.05, x + (i ? 1 : -1) * pw * 0.1, y + b.h * 0.1, x, y); if (i) { ctx.strokeStyle = '#7d8ca6'; } ctx.stroke(); ctx.fillStyle = i ? '#c7d0de' : '#ff8d8a'; ctx.beginPath(); ctx.arc(x, y, r * 0.7, 0, TAU); ctx.fill(); }); }
  meterBox(ctx, mx, my, mw, val, open && show && !body ? NORTH : '#fff');
  const ty = wide ? b.y + b.h * 0.8 : b.y + b.h * 0.755, rows = s.free || t > c[2]; fade(ctx, rows ? 1 : 0, () => { const lw = b.w * 0.9, cw = lw / 3; C.coils.forEach((n, i) => { const x = cx + (1 - i) * cw, on = i === sel && !body; rr(ctx, x - cw * 0.47, ty - fs * 0.3, cw * 0.94, fs * 3.2, 7); ctx.fillStyle = on ? 'rgba(255,255,255,.17)' : 'rgba(255,255,255,.06)'; ctx.fill(); text(ctx, n, x, ty + fs, fs * 0.95, { w: 700, fill: col[i], max: cw * 0.88 }); text(ctx, range(C.r[i]), x, ty + fs * 2.4, fs, { w: 700, dir: 'ltr', max: cw * 0.88 }); }); });
  const foot = b.y + b.h - fs * 0.7; fade(ctx, open ? 1 : 0, () => text(ctx, 'OL: אין קריאה, הסליל מנותק', cx, foot, fs, { w: 700, fill: NORTH })); fade(ctx, body ? 1 : 0, () => text(ctx, 'מול הגוף: אין קצר', cx, foot, fs, { w: 700, fill: SIN })); fade(ctx, !s.free && t > c[3] && t < c[4] ? 1 : 0, () => text(ctx, 'כל דגם והספר שלו', cx, foot, fs, { w: 700, fill: EXC }));
}
/* ---------------- 06 ---------------- */
function scopeS(ctx, b, s, L, cx) {
  const { s: c, c: k } = s.cue(), t = s.t, fs = F(b, 0.038, 12, 18), cut = s.free ? s.x.f === 'cut' : t > c[2] && t < c[3] - 0.2, slip = s.free && s.x.f === 'slip', warn = s.free ? 0 : at(t, c[3] + 1), wide = b.w > b.h * 1.15, t1 = s.time - (t - c[2]);
  title(ctx, b, fs * 1.15, cut ? 'קו שטוח: כאן התקלה' : slip ? 'נראה תקין, אבל הזווית שגויה' : warn > 0.5 ? 'זהירות עם הסקופ' : 'שלושת האותות ביחד', cut || slip ? NORTH : '#fff');
  const r = wide ? Math.min(b.w * 0.14, b.h * 0.24) : Math.min(b.w * 0.2, b.h * 0.145), A = wide ? [b.x + b.w * 0.83, b.y + b.h * 0.42] : [cx, b.y + b.h * 0.24]; ctx.save(); if (slip) { ctx.translate(...A); ctx.rotate(-0.35); ctx.translate(-A[0], -A[1]); } resolver(ctx, ...A, r, { a: s.a - (slip ? 0.35 : 0), car: Math.sin(s.time * 9), off: cut ? 'sin' : '' }); ctx.restore(); if (slip) { ctx.strokeStyle = PINK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(...A, r * 1.1, -Math.PI / 2 - 0.35, -Math.PI / 2); ctx.stroke(); }
  const box = wide ? { x: b.x + 12, y: b.y + b.h * 0.14, w: b.w * 0.63, h: b.h * 0.8 } : { x: b.x + 8, y: b.y + b.h * 0.42, w: b.w - 16, h: b.h * 0.56 }, f = s.free ? (cut ? 0 : 1) : (tm) => (cut && tm > t1 ? 0 : 1); fade(ctx, 1 - 0.8 * warn, () => scope(ctx, box.x, box.y, box.w, box.h, s, { fs, env: 0.8, shift: slip ? -0.35 : 0, amp: { exc: 1, sin: f, cos: 1 }, show: 1 }));
  fade(ctx, warn, () => { const y = box.y + box.h * 0.5, w = Math.min(box.w * 0.92, 420), x = box.x + box.w / 2; rr(ctx, x - w / 2, y - fs * 4.6, w, fs * 9.2, 10); ctx.fillStyle = '#4a1f22'; ctx.fill(); ctx.strokeStyle = NORTH; ctx.lineWidth = 2; ctx.stroke(); text(ctx, 'אין אדמה משותפת', x, y - fs * 2.5, fs * 1.4, { w: 700, fill: EXC, max: w - 16 }); text(ctx, 'סקופ עם אדמה משותפת: קצר בין הסלילים', x, y - fs * 0.3, fs, { w: 600, max: w - 16 }); text(ctx, 'משתמשים בסקופ עם כניסות נפרדות,', x, y + fs * 1.7, fs, { w: 700, fill: SIN, max: w - 16 }); text(ctx, 'או בגששים דיפרנציאליים', x, y + fs * 3.2, fs, { w: 700, fill: SIN, max: w - 16 }); });
}
/* ---------------- 07 ---------------- */
function zero(ctx, b, s, L, cx) {
  const { s: c, c: k } = s.cue(), t = s.t, fs = F(b, 0.04, 12.5, 19), wide = b.w > b.h * 1.15, err = (s.free ? ERR[s.x.e] * (s.x.k = Math.min(1, (s.x.k ?? 1) + 0.04)) : 30 * at(t, c[1] + 1, 0.8) * 1) * RAD, e2 = s.free ? err : t > c[2] ? err * (1 - at(t, (k[4] ?? c[2] + 2) - 0.1) * 0) : 0, T = withError(e2), R = wide ? Math.min(b.w * 0.24, b.h * 0.37) : Math.min(b.w * 0.37, b.h * 0.29), M = wide ? [b.x + b.w * 0.7, b.y + b.h * 0.53] : [cx, b.y + fs * 2.6 + R];
  const mnt = s.free ? 0 : at(t, c[1]) * (1 - at(t, c[2] - 0.2)), z = 1 - mnt;
  title(ctx, b, fs * 1.15, mnt > 0.5 ? 'האפס של החיישן והאפס של המנוע' : t < c[1] && !s.free ? 'אחרי החלפת מנוע או מהפך' : e2 > 0.05 ? 'השדה בזווית לא נכונה' : 'השדה במקום הנכון');
  fade(ctx, z, () => motor(ctx, ...M, R, { a: s.a, lead: (Math.PI / 2 + e2) / PAIRS }));
  fade(ctx, mnt, () => { resolver(ctx, ...M, R, { a: err / PAIRS, flux: 0 }); const l = (p, col) => { ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.moveTo(...pt(...M, R * 0.16, p)); ctx.lineTo(...pt(...M, R * 1.06, p)); ctx.stroke(); ctx.setLineDash([]); }; l(0, '#fff'); l(err / PAIRS, PINK); ctx.strokeStyle = PINK; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(...M, R * 0.94, 0, -err / PAIRS, true); ctx.stroke(); pill(ctx, 'הסטייה', ...[M[0], M[1] + R + fs * 1.6], fs * 1.05, { bg: PINK, fill: INK }); });
  fade(ctx, z * (s.free ? 1 : at(t, c[2])), () => { const w = wide ? b.w * 0.36 : b.w * 0.8, x = wide ? b.x + b.w * 0.06 : cx - w / 2, y = wide ? b.y + b.h * 0.5 : b.y + b.h * 0.82, h = fs * 1.3, q = Math.max(0, T); text(ctx, 'המומנט, באותו זרם', x + w / 2, y - fs * 0.7, fs * 1.05, { w: 700 }); rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fill(); if (q > 0.02) { rr(ctx, x, y, Math.max(h, w * q), h, h / 2); ctx.fillStyle = q > 0.95 ? SIN : q > 0.5 ? EXC : NORTH; ctx.fill(); } text(ctx, `${Math.round(q * 100)}%`, x + w / 2, y + h + fs * 1.6, fs * 1.4, { w: 700, dir: 'ltr', fill: q > 0.95 ? SIN : q > 0.5 ? EXC : NORTH }); });
  fade(ctx, s.free ? 0 : at(t, c[3]), () => pill(ctx, 'יונדאי, איוניק חשמלית: בלי כיול, פחות הספק וטווח', cx, b.y + b.h * (wide ? 0.95 : 0.72), fs, { bg: EXC, fill: INK, max: b.w - 12 }));
}
/* ---------------- 08 ---------------- */
function makers(ctx, b, s, L, cx) {
  const { s: c, c: k, dur } = s.cue(), t = s.t, fs = F(b, 0.04, 12.5, 19), rows = [['ניסאן ליף', 'מספר מהמנוע, מקלידים בסורק', c[1]], ['סונטה היברידית', 'בחניה, מוכן לנסיעה, 20 שניות', c[2]], ['איוניק חשמלית', 'בנסיעה, 50 קמ״ש ומעלה', c[3]]], top = b.y + fs * 3, h = (b.h - fs * 3.6) / 3, end = at(t, c[4]);
  title(ctx, b, fs * 1.15, 'כל יצרן מכייל בדרך אחרת');
  fade(ctx, 1 - 0.75 * end, () => rows.forEach(([a, z, w], i) => { const y = top + i * h, on = at(t, w), now = on > 0.5 && (i === 2 || t < rows[i + 1][2]), x = b.x + 10, W = b.w - 20; fade(ctx, 0.22 + 0.78 * on, () => {
    rr(ctx, x, y, W, h - 8, 10); ctx.fillStyle = now ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.06)'; ctx.fill(); const iw = Math.min(W * 0.34, h * 1.25), ix = x + iw / 2 + 6, iy = y + (h - 8) / 2, tx = x + W - 12, mw = W - iw - 26; text(ctx, a, tx, iy - fs * 0.25, fs * 1.25, { w: 700, fill: now ? EXC : '#fff', align: 'right', max: mw }); const P = z.split(', '); text(ctx, P.slice(0, P.length > 2 ? 2 : 1).join(', '), tx, iy + fs * 1.15, fs * 0.98, { w: 600, align: 'right', max: mw }); text(ctx, P.slice(P.length > 2 ? 2 : 1).join(', '), tx, iy + fs * 2.45, fs * 0.98, { w: 600, align: 'right', max: mw });
    const r = Math.min(iw * 0.36, h * 0.34), q = t - w;
    if (i === 0) { motor(ctx, ix, iy, r, { a: 0.5, field: 0, cur: 0.5, arrows: 0 }); pill(ctx, '\u2066No. ···\u2069', ix, iy + r * 0.95, fs * 0.9, { bg: '#fff', fill: INK, max: iw }); }
    if (i === 1) { const g = clamp(q / Math.max(3, (c[3] - c[2]) * 0.92), 0, 1); ctx.lineWidth = r * 0.2; ctx.strokeStyle = '#33476b'; ctx.beginPath(); ctx.arc(ix, iy, r, 0, TAU); ctx.stroke(); if (g > 0) { ctx.strokeStyle = SIN; ctx.beginPath(); ctx.arc(ix, iy, r, -Math.PI / 2, -Math.PI / 2 + TAU * g); ctx.stroke(); } text(ctx, String(Math.round(20 * g)), ix, iy + r * 0.25, r * 0.75, { w: 700, dir: 'ltr' }); }
    if (i === 2) { const v = 60 * ease(q / 2.5), A = (u) => Math.PI * (1.15 - 1.3 * u); ctx.lineWidth = r * 0.16; ctx.strokeStyle = '#33476b'; ctx.beginPath(); ctx.arc(ix, iy + r * 0.2, r, -A(0), -A(1)); ctx.stroke(); ctx.strokeStyle = SIN; ctx.beginPath(); ctx.arc(ix, iy + r * 0.2, r, -A(50 / 120), -A(1)); ctx.stroke(); const [x1, y1] = pt(ix, iy + r * 0.2, r * 0.8, A(v / 120)); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ix, iy + r * 0.2); ctx.lineTo(x1, y1); ctx.stroke(); text(ctx, String(Math.round(v)), ix, iy + r * 0.85, r * 0.5, { w: 700, dir: 'ltr' }); }
  }); }));
  fade(ctx, end, () => { const y = b.y + b.h * 0.5, w = Math.min(b.w * 0.8, 380); rr(ctx, cx - w / 2, y - fs * 4.4, w, fs * 8.4, 12); ctx.fillStyle = '#16294d'; ctx.fill(); ctx.strokeStyle = EXC; ctx.lineWidth = 2; ctx.stroke(); ctx.save(); lamp(ctx, cx, y - fs * 1, fs * 2.1, Math.sin(s.time * 5) > -0.4); ctx.restore(); text(ctx, 'הרכב יזכיר לכם', cx, y + fs * 2.9, fs * 1.4, { w: 700 }); });
}
const DEF = {
  order: ORDER, cues: CUES, hold: { ask: 0.5, makers: 2.5 }, init: { ohm: { car: 'prius', open: false }, scope: { f: 'good' }, zero: { e: 'ok' } },
  stillAt: { types: 0.3, safe: 0.5, plug: 0.5, ohm: 0.5, scope: 0.5, zero: 0.6, makers: 0.75 },
  angle: { types: (t) => 0.7 * t, scope: (t) => 0.9 * t, plug: (t, s) => 1.4 * Math.min(t, s.cue().s[2]), zero: (t) => 0.5 * t },
  act(s, c) {
    if (s.mode === 'ohm' && CARS[c]) { s.goFree(); s.x = { car: c, open: false }; return true; } if (s.mode === 'ohm' && c === 'open') { const o = s.free && s.x.open; s.goFree(); s.x = { ...s.x, open: !o }; return true; }
    if (s.mode === 'scope' && ['good', 'cut', 'slip'].includes(c)) { s.goFree(); s.spin = true; s.x = { f: c }; return true; }
    if (s.mode === 'zero' && c in ERR) { s.goFree(); s.spin = true; s.x = { e: c }; return true; } return false;
  },
  scenes: { types, safe, ask: askS, plug, ohm, scope: scopeS, zero, makers },
};
export class Battery extends Base { constructor(still) { super(DEF, still); } }
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export const sceneLen = (m) => CUES[m].dur + (DEF.hold[m] ?? 1.2);
export { layout };
