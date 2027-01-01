// בדיקת הארקה של רכיבי מתח גבוה (השוואת פוטנציאלים). עשר סצנות, לפי קטעי ההסבר הקולי (js/cues.js). ציור מקורי לאתר מוטיטק. החישוב: model.js. המקורות: בשיעור 737919/hv-testing.
import { Story as Base, frame, layout, at } from '../../resolver/js/core.js';
import { clamp, ease, mix, rr, text, pill, fade, arrow, NIGHT, INK, SOFT } from '../../battery-volta/js/kit.js';
import { BAT, BOND, TOOLS, fault, two as twoWire, LIMIT, READ, pos, val, verdict, mohm } from './model.js';
import { CUES } from './cues.js';
const TAU = Math.PI * 2, PLUS = '#ff7d6b', MINUS = '#7fb2ff', GND = '#5fd39a', CUR = '#ffd34d', METAL = '#8fa0b8', STEEL = '#c3cedd', BODY = '#54657f', ORANGE = '#ff9d4a', RUST = '#b5602a', BAD = '#ff6f6c', DARK = '#081226';
const ltr = (s) => `\u2066${s}\u2069`;
export const ORDER = ['what', 'one', 'ask', 'two', 'safe', 'tools', 'kelvin', 'points', 'limit', 'fix'];
export const INFO = {
  what: ['מה בודקים', 'מעטפת ושלדה', 'בבדיקת בידוד רוצים התנגדות ענקית בין המתח הגבוה למעטפת. בבדיקת הארקה רוצים כמעט אפס בין המעטפת לשלדה.'],
  one: ['תקלה אחת', 'הפלוס נוגע במעטפת', 'אין לזרם דרך לחזור, ולכן עדיין לא קורה כלום. אבל בזכות ההארקה ניטור הבידוד רואה את התקלה ומזהיר.'],
  ask: ['נחשו', 'תקלה שנייה, חיבור חלוד', 'הפלוס על מעטפת המהפך, המינוס על מעטפת המדחס, והחיבור של המדחס לשלדה חלוד. האם הנתיך יישרף?'],
  two: ['שתי תקלות', 'חיבור טוב מול חיבור רע', 'חיבור טוב: קצר דרך השלדה, והנתיך נשרף. חיבור רע: הנתיך שלם, וכמעט כל מתח הסוללה נשאר בין שתי המעטפות.'],
  safe: ['קודם בטיחות', 'רמה 3, המתנה, אפס וולט', 'בעל הסמכה ברמה 3 מנתק לפי הוראות היצרן, מחכים שהקבלים יתפרקו, ומודדים שאין מתח. רק אז בודקים הארקה.'],
  tools: ['איזה מכשיר', 'מתח גבוה או זרם גבוה', 'המגר מפעיל מתח גבוה וזרם זעיר, ובודק את הבידוד. מד מיליאוהם מזרים זרם במתח נמוך, ובודק את ההארקה.'],
  kelvin: ['ארבעה חוטים', 'למה לא רב־מודד', 'שני חוטים מזרימים זרם, ושניים אחרים מודדים את המתח על החיבור עצמו. ההתנגדות של החוטים לא נכנסת לתוצאה.'],
  points: ['איפה מודדים', 'בורג ההארקה ומתכת חשופה', 'בין בורג ההארקה בשלדה למתכת חשופה במעטפת, בכמה נקודות. ניסאן דורשת גם בין הרכיב לרכיבי המתח הגבוה האחרים.'],
  limit: ['כמה מותר', 'פחות מעשירית האוהם', 'לפי תקנת האו״ם R100: פחות מ־0.1 אוהם, בזרם של 0.2 אמפר לפחות. משווים גם בין החיבורים, ולפי ספר הרכב.'],
  fix: ['ערך גבוה? מתקנים', 'לנקות, להדק, למדוד שוב', 'מחפשים צבע, חלודה או לכלוך, בורג רפוי ורצועה שלא חוברה. מנקים, מהדקים במומנט שבספר, מודדים שוב ורושמים.'],
};
const KIND = { good: 'חיבור טוב', rust: 'חיבור חלוד', off: 'לא מחובר' }, SPOT = { near: ['קרוב', 0.5], mid: ['באמצע', 0.6], far: ['רחוק', 0.7], paint: ['על צבע', null], other: ['בין שני רכיבים', 1.1] };
const VERD = { good: ['חיבור טוב', GND], ok: ['עובר. משווים לשאר', GND], odd: ['עובר, אבל חריג: בודקים', CUR], fail: ['לא עובר: מתקנים', BAD] };
const sliderVal = (s) => val(clamp(s.a / TAU, 0, 1));
export const UI = {
  ask: { opts: [['כן, הוא יישרף', false], ['לא, הוא יישאר שלם', true]], right: 'נכון. לחצו על המשך כדי לראות למה.', wrong: 'לא הפעם. לחצו על המשך כדי לראות למה.' },
  buttons: (s) => ({
    two: Object.keys(KIND).map((k) => [k, KIND[k], s.free && s.x.b === k]),
    tools: Object.keys(TOOLS).map((k) => [k, TOOLS[k].name, s.free && s.x.m === k]),
    kelvin: [['w2', 'שני חוטים', s.free && s.x.w === 'w2'], ['w4', 'ארבעה חוטים', s.free && s.x.w === 'w4']],
    points: Object.keys(SPOT).map((k) => [k, SPOT[k][0], s.free && s.x.p === k]),
  }[s.mode] ?? []),
  slider: (s) => (s.mode === 'limit' ? { label: 'הערך שנמדד', value: Math.round(clamp(s.a / TAU, 0, 1) * 360), say: `${mohm(sliderVal(s))} מיליאוהם. ${VERD[verdict(sliderVal(s))][0]}` } : null),
  note: (s) => {
    if (!s.free) return '';
    if (s.mode === 'two') return { good: 'חיבור טוב: זרם של אלפי אמפר, הנתיך נשרף והמתח מתנתק.', rust: 'חיבור של 50 אוהם: זרם של 8 אמפר בלבד. הנתיך שלם, וכמעט 400 וולט בין המעטפות.', off: 'לא מחובר: אין זרם, הנתיך שלם, ו־400 וולט בין המעטפות.' }[s.x.b];
    if (s.mode === 'tools') return TOOLS[s.x.m].note;
    if (s.mode === 'kelvin') return s.x.w === 'w2' ? 'שני חוטים: המד מראה 0.2 אוהם, וזו ההתנגדות של החוטים. את החיבור לא רואים.' : 'ארבעה חוטים: 0.6 מיליוולט בזרם של 1 אמפר, כלומר 0.6 מיליאוהם.';
    if (s.mode === 'points') return s.x.p === 'paint' ? 'על צבע אין מגע, ואין קריאה. מודדים על מתכת חשופה.' : s.x.p === 'other' ? 'בין מעטפת המהפך למעטפת המטען: 1.1 מיליאוהם. ערך לדוגמה.' : `${SPOT[s.x.p][0]} לחיבור ההארקה: ${SPOT[s.x.p][1]} מיליאוהם. ערך לדוגמה.`.replace('באמצע לחיבור ההארקה', 'באמצע המעטפת').replace('רחוק לחיבור', 'רחוק מחיבור');
    if (s.mode === 'limit') return `${mohm(sliderVal(s))} מיליאוהם. ${VERD[verdict(sliderVal(s))][0]}.`;
    return '';
  },
  formula: () => '',
  still: ['two', 6.5],
};
const F = (b) => clamp(Math.min(b.h * 0.04, b.w * 0.045), 12.5, 20), wide = (b) => b.w > b.h * 1.15;
const title = (ctx, b, fs, s, col = '#fff') => text(ctx, s, b.x + b.w / 2, b.y + fs * 1.65, fs * 1.12, { w: 700, fill: col, max: b.w - 20 });
const line = (ctx, P, col, lw = 4) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); };
// נקודות זרם לאורך מסלול
function dots(ctx, P, off, gap, r, col = CUR) {
  const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  for (let d = ((off % gap) + gap) % gap, i = 1; d < D[D.length - 1]; d += gap) { while (D[i] < d) i++; const k = (d - D[i - 1]) / (D[i] - D[i - 1] || 1); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(mix(P[i - 1][0], P[i][0], k), mix(P[i - 1][1], P[i][1], k), r, 0, TAU); ctx.fill(); }
}
function bolt(ctx, x, y, r, col = STEEL) { ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; ctx[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a)); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#3c4c66'; ctx.lineWidth = Math.max(1, r * 0.2); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, TAU); ctx.stroke(); }
function zap(ctx, x, y, r, col = CUR) { ctx.fillStyle = col; ctx.beginPath(); for (const [i, [u, v]] of [[0.15, -1], [-0.5, 0.12], [-0.05, 0.12], [-0.2, 1], [0.5, -0.2], [0.05, -0.2]].entries()) ctx[i ? 'lineTo' : 'moveTo'](x + u * r, y + v * r); ctx.closePath(); ctx.fill(); }
function chassis(ctx, x, y, w, h, fs, label = 'שלדת הרכב') { rr(ctx, x, y, w, h, h * 0.3); ctx.fillStyle = BODY; ctx.fill(); ctx.strokeStyle = '#a9b8cf'; ctx.lineWidth = 1.5; ctx.stroke(); text(ctx, label, x + w / 2, y + h / 2 + fs * 0.36, fs, { w: 700, max: w * 0.5 }); }
// מד: מסך עם מספר. לא תלוי ביצרן
function meter(ctx, x, y, w, h, val, col = '#fff', name = '', fs = 13) { rr(ctx, x - w / 2, y - h / 2, w, h, 9); ctx.fillStyle = '#26364f'; ctx.fill(); ctx.strokeStyle = '#a9b8cf'; ctx.lineWidth = 1.5; ctx.stroke(); const sh = name ? h * 0.52 : h * 0.72; rr(ctx, x - w * 0.43, y - h * 0.4, w * 0.86, sh, 5); ctx.fillStyle = DARK; ctx.fill(); text(ctx, val, x, y - h * 0.4 + sh * 0.72, sh * 0.62, { w: 700, fill: col, dir: 'ltr', max: w * 0.78 }); if (name) text(ctx, name, x, y + h * 0.38, fs, { w: 600, fill: SOFT, max: w * 0.9 }); }

/* ---------------- 01 ---------------- */
// רכב בצללית, והרכיבים בתוכו. כל קופסה: מעטפת, וקו ירוק לשלדה
function what(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), cmp = at(t, c[2] - 0.2), W = Math.min(b.w * 0.96, b.h * 1.2), H = W * 0.42, x = cx - W / 2, y = b.y + b.h * (wide(b) ? 0.5 : 0.5) - H / 2, X = (u) => x + u * W, Y = (v) => y + v * H, ly2 = Math.min(Y(1.3), b.y + b.h - fs * 2.9);
  title(ctx, b, fs, cmp > 0.5 ? 'שתי בדיקות הפוכות' : t > c[1] ? 'הארקה ברכב: חיבור לשלדה' : 'כל מעטפת מחוברת לשלדה');
  fade(ctx, 1 - cmp, () => {
    ctx.fillStyle = '#1d3157'; ctx.strokeStyle = '#a9b8cf'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(0.015), Y(0.8)); ctx.quadraticCurveTo(X(0), Y(0.5), X(0.1), Y(0.42)); ctx.lineTo(X(0.27), Y(0.34)); ctx.quadraticCurveTo(X(0.4), Y(-0.02), X(0.55), Y(0)); ctx.lineTo(X(0.72), Y(0.01)); ctx.quadraticCurveTo(X(0.86), Y(0.08), X(0.93), Y(0.34)); ctx.quadraticCurveTo(X(0.99), Y(0.4), X(0.985), Y(0.8)); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const u of [0.18, 0.82]) { ctx.fillStyle = '#26364f'; ctx.beginPath(); ctx.arc(X(u), Y(0.86), H * 0.17, 0, TAU); ctx.fill(); ctx.strokeStyle = STEEL; ctx.lineWidth = 3; ctx.stroke(); }
    const by = Y(0.79); line(ctx, [[X(0.06), by], [X(0.95), by]], BODY, 7);
    const C = [[0.34, 0.5, 0.34, 0.17, 'סוללה'], [0.085, 0.46, 0.105, 0.15, 'מהפך'], [0.215, 0.46, 0.1, 0.15, 'מנוע'], [0.72, 0.36, 0.105, 0.15, 'מטען'], [0.845, 0.46, 0.105, 0.15, 'מדחס']], on = at(t, c[0] + 2.2, 1.2), pulse = 0.65 + 0.35 * Math.sin(s.time * 4);
    C.forEach(([u, v, w, h, n], i) => { const mx = X(u + w / 2), k = clamp(on * 5 - i, 0, 1), bot = Y(v + h); line(ctx, [[mx, bot], [mx, mix(bot, by, k)]], GND, 4); if (k > 0.95) bolt(ctx, mx, by, 5.5, GND); rr(ctx, X(u), Y(v), w * W, h * H, 5); ctx.fillStyle = '#3a4a66'; ctx.fill(); ctx.strokeStyle = STEEL; ctx.lineWidth = 2.5; ctx.stroke(); if (i === 0) text(ctx, n, mx, Y(v + h * 0.7), fs * 0.95, { w: 700, max: w * W - 6 }); });
    if (fs) { const ly = Y(-0.16), N = [['מהפך', 0.1375, 0.46, 0.06], ['מנוע', 0.265, 0.46, 0.24], ['מטען', 0.7725, 0.36, 0.76], ['מדחס', 0.8975, 0.46, 0.94]]; N.forEach(([n, u, v, lu]) => { ctx.strokeStyle = SOFT; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X(lu), ly + fs * 0.4); ctx.lineTo(X(u), Y(v)); ctx.stroke(); text(ctx, n, clamp(X(lu), b.x + fs * 1.6, b.x + b.w - fs * 1.6), ly, fs, { w: 700 }); }); }
    fade(ctx, at(t, c[1]), () => { text(ctx, 'השוואת פוטנציאלים', cx, ly2, fs * 1.35, { w: 700, fill: GND, max: b.w - 20 }); text(ctx, 'לא חיבור לאדמה, אלא לגוף המתכת של הרכב', cx, ly2 + fs * 1.6, fs, { w: 600, fill: '#fff', max: b.w - 16 }); });
    fade(ctx, at(t, c[0] + 2.2) * (1 - at(t, c[1] - 0.2)), () => text(ctx, 'הקווים הירוקים: החיבור של כל מעטפת לשלדה', cx, ly2, fs, { w: 700, fill: GND, max: b.w - 16 }));
  });
  fade(ctx, cmp, () => {                                         // מימין בידוד, משמאל הארקה
    const two2 = at(t, c[3] - 0.1), w = b.w * 0.47, top = b.y + fs * 3, h = b.h - fs * 3.8;
    [[1, 'בדיקת בידוד', 1, ORANGE, 'מיליוני אוהמים', 'בין המתח הגבוה', 'למעטפת'], [-1, 'בדיקת הארקה', two2, GND, 'כמעט אפס', 'בין המעטפת', 'לשלדה']].forEach(([q, n, k, col, v, z1, z2]) => fade(ctx, 0.15 + 0.85 * k, () => {
      const mx = cx + q * b.w * 0.245, bx = mx - w / 2, hw = w * 0.72, hh = Math.min(h * 0.24, hw * 0.75), hy = top + h * 0.17, gy = top + h * 0.56; rr(ctx, bx, top, w, h, 10); ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill(); text(ctx, n, mx, top + fs * 1.6, fs * 1.08, { w: 700, fill: col, max: w - 8 });
      chassis(ctx, bx + 6, gy, w - 12, fs * 1.5, fs * 0.9, 'שלדה'); const sx = mx + q * hw * 0.3; line(ctx, [[sx, hy + hh], [sx, gy]], GND, 5); bolt(ctx, sx, gy, 6, GND);
      rr(ctx, mx - hw / 2, hy, hw, hh, 7); ctx.fillStyle = '#3a4a66'; ctx.fill(); ctx.strokeStyle = STEEL; ctx.lineWidth = 4; ctx.stroke(); rr(ctx, mx - hw * 0.28, hy + hh * 0.3, hw * 0.56, hh * 0.4, 6); ctx.fillStyle = ORANGE; ctx.fill(); text(ctx, 'מתח גבוה', mx, hy + hh * 0.5 + fs * 0.33, fs * 0.9, { w: 700, fill: INK, max: hw * 0.52 });
      const p = q > 0 ? [[mx - hw * 0.1, hy + hh * 0.7], [mx - hw * 0.1, hy + hh]] : [[mx - hw * 0.32, hy + hh], [mx - hw * 0.32, gy]], g = 0.6 + 0.4 * Math.sin(s.time * 4); ctx.save(); ctx.globalAlpha *= k > 0.5 ? g : 1; arrow(ctx, mix(p[0][0], p[1][0], 0.5), (p[0][1] + p[1][1]) / 2, ...p[0], '#fff', 3, 8); arrow(ctx, mix(p[0][0], p[1][0], 0.5), (p[0][1] + p[1][1]) / 2, ...p[1], '#fff', 3, 8); ctx.restore();
      const ty = gy + fs * 3.2; text(ctx, z1, mx, ty, fs, { w: 600, max: w - 10 }); text(ctx, z2, mx, ty + fs * 1.3, fs, { w: 600, max: w - 10 }); text(ctx, v, mx, ty + fs * 3.3, fs * 1.25, { w: 700, fill: col, max: w - 10 });
    }));
  });
}
/* ---------------- 02 עד 04: סוללה, שתי מעטפות, שלדה ---------------- */
// bond: מצב החיבור של כל מעטפת (good, rust, off). f1, f2: 0..1 תקלת הבידוד. blown: 0..1
function geo(b, fs) {
  const W = Math.min(b.w - 16, b.h * 1.35), x = b.x + b.w / 2 - W / 2, top = b.y + fs * 2.6, H = b.h - fs * 2.6 - fs * 2.6, cw = W * 0.29, ch = H * 0.2, cy = top + H * 0.37, gy = top + H * 0.84, l = { x: x + W * 0.02, y: cy, w: cw, h: ch }, r = { x: x + W * 0.98 - cw, y: cy, w: cw, h: ch }, bw = W * 0.34, bt = { x: x + W / 2 - bw / 2, y: top, w: bw, h: H * 0.13 };
  const yp = top + H * 0.2, ym = top + H * 0.265, lp = l.x + cw * 0.3, lm = l.x + cw * 0.7, rp = r.x + cw * 0.3, rm = r.x + cw * 0.7, bp = bt.x + bw * 0.2, bm = bt.x + bw * 0.8;
  return { W, H, x, top, l, r, bt, yp, ym, lp, lm, rp, rm, bp, bm, gy, gh: Math.max(fs * 1.5, H * 0.075), ls: l.x + cw * 0.5, rs: r.x + cw * 0.5, cx: x + W / 2, in: cy + ch * 0.5 };
}
function rig(ctx, G, fs, s, { f1 = 1, f2 = 0, b1 = 'good', b2 = 'good', blown = 0, flow = 0, n2 = true } = {}) {
  const live = 1 - blown, one = mix(0, 1, f1), fy = G.l.y + G.l.h * 0.5;
  rr(ctx, G.bt.x, G.bt.y, G.bt.w, G.bt.h, 7); ctx.fillStyle = '#2f4265'; ctx.fill(); ctx.strokeStyle = STEEL; ctx.lineWidth = 2; ctx.stroke(); text(ctx, 'סוללה', G.cx, G.bt.y + G.bt.h * 0.46, fs * 0.95, { w: 700 }); text(ctx, `${BAT.V} V`, G.cx, G.bt.y + G.bt.h * 0.9, fs * 0.9, { w: 700, fill: CUR, dir: 'ltr' });
  const p = live > 0.5 ? PLUS : '#6b4f58', m = live > 0.5 ? MINUS : '#4a5f86';
  line(ctx, [[G.bm, G.bt.y + G.bt.h], [G.bm, G.ym], [G.rm, G.ym], [G.rm, G.in]], m, 3.5); line(ctx, [[G.bm, G.ym], [G.lm, G.ym], [G.lm, G.in]], m, 3.5);
  line(ctx, [[G.bp, G.bt.y + G.bt.h], [G.bp, G.yp]], p, 3.5); line(ctx, [[G.bp, G.yp], [G.lp, G.yp], [G.lp, G.in]], p, 3.5); line(ctx, [[G.bp, G.yp], [G.rp, G.yp], [G.rp, G.in]], p, 3.5);
  for (const [x, plus] of [[G.bp, 1], [G.bm, 0]]) text(ctx, plus ? '+' : '−', x + (plus ? -1 : 1) * fs * 0.75, G.bt.y + G.bt.h + fs * 0.75, fs * 1.2, { w: 700, fill: plus ? PLUS : MINUS, dir: 'ltr' });
  chassis(ctx, G.x, G.gy, G.W, G.gh, fs);
  for (const [B, sx, name, f, col, px, kind, show] of [[G.l, G.ls, 'מהפך', f1, PLUS, G.lp, b1, true], [G.r, G.rs, 'מדחס', f2, MINUS, G.rm, b2, n2]]) {
    const y0 = B.y + B.h, gcol = kind === 'good' ? GND : kind === 'rust' ? RUST : '#6a7892';
    if (kind === 'off') { line(ctx, [[sx, y0], [sx, mix(y0, G.gy, 0.3)], [sx + B.w * 0.16, mix(y0, G.gy, 0.45)]], gcol, 5); } else line(ctx, [[sx, y0], [sx, G.gy]], gcol, 6);
    if (kind === 'rust') for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#d9803f' : '#7d3d17'; ctx.beginPath(); ctx.arc(sx + Math.cos(i * 2.4) * 7, G.gy + Math.sin(i * 2.4) * 6 - 2, 3.4, 0, TAU); ctx.fill(); } bolt(ctx, sx, G.gy, 6.5, kind === 'rust' ? RUST : STEEL);
    const hot = f * live; rr(ctx, B.x, B.y, B.w, B.h, 8); ctx.fillStyle = '#33435f'; ctx.fill(); ctx.strokeStyle = STEEL; ctx.lineWidth = 4; ctx.stroke(); fade(ctx, hot, () => { ctx.strokeStyle = col; ctx.lineWidth = 5; rr(ctx, B.x, B.y, B.w, B.h, 8); ctx.stroke(); ctx.globalAlpha *= 0.25; ctx.fillStyle = col; ctx.fill(); });
    for (const q of [0.3, 0.7]) { ctx.fillStyle = q < 0.5 ? p : m; ctx.fillRect(B.x + B.w * q - 1.75, B.y - 2, 3.5, B.h * 0.5); ctx.beginPath(); ctx.arc(B.x + B.w * q, G.in, 4.5, 0, TAU); ctx.fill(); }
    fade(ctx, f, () => { const ex = px < sx ? B.x + 3 : B.x + B.w - 3; line(ctx, [[px, G.in], [ex, G.in]], col, 3.5); if (live > 0.5) zap(ctx, (px + ex) / 2, G.in, fs * (0.72 + 0.1 * Math.sin(s.time * 11)), '#fff'); });
    text(ctx, name, sx, B.y + B.h * 0.9, fs, { w: 700, max: B.w - 8 });
  }
  // הנתיך, על קו הפלוס
  const fx = G.bp, fyy = (G.bt.y + G.bt.h + G.yp) / 2, fw = fs * 0.95, fh = Math.max(12, (G.yp - G.bt.y - G.bt.h) * 0.8); rr(ctx, fx - fw / 2, fyy - fh / 2, fw, fh, 4); ctx.fillStyle = '#f2efe4'; ctx.fill(); ctx.strokeStyle = blown > 0.5 ? BAD : INK; ctx.lineWidth = 2; ctx.stroke(); if (blown < 0.5) line(ctx, [[fx, fyy - fh / 2], [fx, fyy + fh / 2]], RUST, 2.5); else { line(ctx, [[fx, fyy - fh / 2], [fx - 2, fyy - fh * 0.2]], '#333', 2.5); line(ctx, [[fx, fyy + fh / 2], [fx + 2, fyy + fh * 0.2]], '#333', 2.5); }
  text(ctx, blown > 0.5 ? 'הנתיך נשרף' : 'נתיך', G.bp - fs * 1.6, fyy + fs * 0.1, fs * 0.95, { w: 700, fill: blown > 0.5 ? BAD : '#fff', align: 'right', dir: 'rtl' });
  if (flow > 0.01 && live > 0.5) { const P = [[G.bp, G.bt.y + G.bt.h], [G.bp, G.yp], [G.lp, G.yp], [G.lp, G.in], [G.l.x, G.in], [G.l.x, G.l.y + G.l.h], [G.ls, G.l.y + G.l.h], [G.ls, G.gy + 4], [G.rs, G.gy + 4], [G.rs, G.r.y + G.r.h], [G.r.x + G.r.w, G.r.y + G.r.h], [G.r.x + G.r.w, G.in], [G.rm, G.in], [G.rm, G.ym], [G.bm, G.ym], [G.bm, G.bt.y + G.bt.h]]; dots(ctx, P, s.time * (flow > 0.5 ? 260 : 26), flow > 0.5 ? 13 : 46, flow > 0.5 ? 4.6 : 3.4); }
}
function person(ctx, G, fs, mood, s) {                           // נוגע בשתי המעטפות. mood: danger / safe
  const col = mood === 'danger' ? BAD : GND, y0 = G.l.y + G.l.h * 0.72, hr = Math.min(G.W * 0.052, G.H * 0.05), sh = y0 + hr * 1.9, hip = mix(sh, G.gy, 0.5); const x = G.cx;
  const lw = hr * 0.72; line(ctx, [[x, sh - 2], [x, hip]], col, lw * 1.7); line(ctx, [[x, sh], [G.l.x + G.l.w + 5, G.l.y + G.l.h * 0.62]], col, lw); line(ctx, [[x, sh], [G.r.x - 5, G.r.y + G.r.h * 0.62]], col, lw); line(ctx, [[x, hip], [x - hr * 1.1, G.gy - 4]], col, lw); line(ctx, [[x, hip], [x + hr * 1.1, G.gy - 4]], col, lw); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, sh - hr * 1.75, hr, 0, TAU); ctx.fill();
  if (mood === 'danger') for (const q of [-1, 1]) zap(ctx, x + q * hr * 2.6, sh + hr * 1.1, fs * (0.75 + 0.12 * Math.sin(s.time * 12 + q)), CUR);
}
const foot = (ctx, b, fs, s, col = '#fff') => text(ctx, s, b.x + b.w / 2, b.y + b.h - fs * 0.9, fs * 1.05, { w: 700, fill: col, max: b.w - 14 });
function one(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), G = geo(b, fs), cut = at(t, c[3] - 0.1), f1 = at(t, c[0] + 2.2), warn = at(t, c[2] + 2) * (1 - cut), k = Math.sin(s.time * 5) > -0.3;
  title(ctx, b, fs, cut > 0.5 ? 'בלי חיבור: התקלה נסתרת' : f1 > 0.5 ? 'תקלה ראשונה: הפלוס נוגע במעטפת' : 'למה ההארקה חשובה');
  rig(ctx, G, fs, s, { f1, b1: cut > 0.5 ? 'off' : 'good' });
  const w = G.W * 0.27, h = G.H * 0.17, y = G.top + G.H * 0.58; line(ctx, [[G.cx, y], [G.cx, G.gy]], warn > 0.5 ? CUR : SOFT, 3); line(ctx, [[G.cx, y - h * 0.5], [G.cx, G.ym]], SOFT, 2); rr(ctx, G.cx - w / 2, y - h / 2, w, h, 7); ctx.fillStyle = warn > 0.5 && k ? '#5b4a12' : '#26364f'; ctx.fill(); ctx.strokeStyle = warn > 0.5 ? CUR : SOFT; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'ניטור', G.cx, y - fs * 0.1, fs * 0.95, { w: 700, max: w - 6 }); text(ctx, 'בידוד', G.cx, y + fs * 1.05, fs * 0.95, { w: 700, max: w - 6 });
  if (warn > 0.5) { ctx.fillStyle = CUR; const r = fs * 0.85, ty = y - h / 2 - r * 0.9; ctx.globalAlpha = k ? 1 : 0.5; ctx.beginPath(); ctx.moveTo(G.cx, ty - r); ctx.lineTo(G.cx + r, ty + r * 0.75); ctx.lineTo(G.cx - r, ty + r * 0.75); ctx.closePath(); ctx.fill(); text(ctx, '!', G.cx, ty + r * 0.58, r * 1.3, { w: 700, fill: INK, dir: 'ltr' }); ctx.globalAlpha = 1; }
  fade(ctx, at(t, c[1]) * (1 - at(t, c[2] - 0.2)), () => foot(ctx, b, fs, 'אין מעגל סגור, ואין זרם')); fade(ctx, warn, () => foot(ctx, b, fs, 'הרכב מזהה את התקלה ומזהיר', CUR)); fade(ctx, cut, () => foot(ctx, b, fs, 'המעטפת תחת מתח, והרכב לא יודע', BAD));
}
function askS(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), G = geo(b, fs), f2 = at(t, c[0] + 2), ru = at(t, c[1]); title(ctx, b, fs, t > c[2] ? 'האם הנתיך יישרף?' : f2 > 0.5 ? 'תקלה שנייה: המינוס נוגע במעטפת' : 'תקלה שנייה, ברכיב אחר', t > c[2] ? CUR : '#fff');
  rig(ctx, G, fs, s, { f1: 1, f2, b2: ru > 0.5 ? 'rust' : 'good' });
  fade(ctx, ru, () => { const k = 1 + 0.12 * Math.sin(s.time * 5); ctx.strokeStyle = ORANGE; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(G.rs, G.gy, 17 * k, 0, TAU); ctx.stroke(); pill(ctx, 'חלודה: 50 אוהם', clamp(G.rs - G.W * 0.16, 0, 1e4), mix(G.r.y + G.r.h, G.gy, 0.55), fs, { bg: ORANGE, fill: INK }); });
  if (t > c[2]) { ctx.strokeStyle = CUR; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(G.bp, (G.bt.y + G.bt.h + G.yp) / 2, fs * (1.25 + 0.12 * Math.sin(s.time * 5)), 0, TAU); ctx.stroke(); }
}
function two(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), G = geo(b, fs), kind = s.free ? s.x.b : t < c[2] ? 'rust' : 'good', v = fault(BOND[kind]), when = s.free ? (s.x.k ?? 9) > 1.3 : t > c[2] + (c[3] - c[2]) * 0.72, blown = v.blows && when ? 1 : 0;
  if (s.free) s.x.k = (s.x.k ?? 0) + (s.time - (s.x.l ?? s.time)), s.x.l = s.time;
  const flow = v.blows ? 1 : v.I > 0 ? 0.3 : 0, ppl = s.free || t > c[1];
  title(ctx, b, fs, blown ? 'הנתיך נשרף. אין מתח' : kind === 'good' ? 'חיבור טוב: קצר דרך השלדה' : kind === 'rust' ? 'חיבור חלוד: הנתיך לא נשרף' : 'בלי חיבור: הנתיך לא נשרף', blown ? GND : kind === 'good' ? '#fff' : BAD);
  rig(ctx, G, fs, s, { f1: 1, f2: 1, b2: kind, blown, flow }); if (ppl) person(ctx, G, fs, blown || v.blows ? 'safe' : 'danger', s);
  const I = blown ? 0 : v.I, U = blown ? 0 : v.U; pill(ctx, blown ? 'זרם: 0' : v.blows ? 'זרם: אלפי אמפר' : `זרם: ${ltr(`${Math.round(I)} A`)}`, cx, G.gy + G.gh + fs * 1.15, fs, { bg: 'rgba(8,18,38,.9)', fill: CUR });
  if (ppl && !(v.blows && !blown)) { foot(ctx, b, fs, `בין המעטפות: ${ltr(`${U > 300 && U < 400 ? '≈ ' : ''}${Math.round(U)} V`)}`, blown ? GND : BAD); } else if (ppl) foot(ctx, b, fs, 'הזרם הגדול שורף את הנתיך', CUR);
}
/* ---------------- 05 ---------------- */
function glove(ctx, x, y, h, q) { ctx.save(); ctx.translate(x, y); ctx.scale(q, 1); const w = h * 0.5; ctx.fillStyle = ORANGE; for (let i = 0; i < 4; i++) { rr(ctx, -w * 0.5 + i * w * 0.255, -h * (0.5 - Math.abs(i - 1.4) * 0.035), w * 0.23, h * 0.5, w * 0.11); ctx.fill(); } rr(ctx, -w * 0.5, -h * 0.14, w * 0.995, h * 0.38, w * 0.14); ctx.fill(); ctx.save(); ctx.translate(-w * 0.44, h * 0.14); ctx.rotate(-0.7); rr(ctx, -w * 0.12, -h * 0.34, w * 0.25, h * 0.36, w * 0.12); ctx.fill(); ctx.restore(); rr(ctx, -w * 0.43, h * 0.2, w * 0.86, h * 0.26, w * 0.07); ctx.fill(); ctx.restore(); }
function safe(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), mid = c[2] + 2.1, R = [['מנתקים', 'רק בעל הסמכה ברמה 3, עם כפפות', c[1]], ['מחכים', 'הקבלים מתפרקים, לפי היצרן', c[2]], ['מודדים', 'מוודאים שיש 0 וולט', mid]], top = b.y + fs * 2.8, h = (b.h - fs * 5.2) / 3, end = at(t, c[3]);
  title(ctx, b, fs, 'לפני שמודדים הארקה');
  R.forEach(([a, z, w], i) => { const y = top + i * h, on = at(t, w), x = b.x + 10, W = b.w - 20; fade(ctx, 0.2 + 0.8 * on, () => {
    rr(ctx, x, y, W, h - 8, 10); ctx.fillStyle = on > 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.05)'; ctx.fill(); const iw = Math.min(W * 0.3, h * 1.3), ix = x + iw / 2 + 8, iy = y + (h - 8) / 2, tx = x + W - 12, mw = W - iw - 30, r = Math.min(iw * 0.36, h * 0.33);
    text(ctx, `${i + 1}. ${a}`, tx, iy - fs * 0.25, fs * 1.3, { w: 700, fill: CUR, align: 'right', max: mw }); text(ctx, z, tx, iy + fs * 1.25, fs, { w: 600, align: 'right', max: mw });
    if (i === 0) { glove(ctx, ix - r * 0.62, iy, r * 1.9, -1); glove(ctx, ix + r * 0.62, iy, r * 1.9, 1); }
    if (i === 1) { const g = clamp((t - w) / 2, 0, 1); ctx.lineWidth = r * 0.2; ctx.strokeStyle = '#33476b'; ctx.beginPath(); ctx.arc(ix, iy, r, 0, TAU); ctx.stroke(); if (g > 0) { ctx.strokeStyle = CUR; ctx.beginPath(); ctx.arc(ix, iy, r, -TAU / 4, -TAU / 4 + TAU * g); ctx.stroke(); } line(ctx, [[ix, iy - r * 0.55], [ix, iy], [ix + r * 0.4, iy + r * 0.15]], '#fff', 3); }
    if (i === 2) meter(ctx, ix, iy, iw * 0.95, r * 1.5, '0 V', GND);
  }); });
  fade(ctx, end, () => pill(ctx, 'עכשיו אפשר לבדוק הארקה', cx, b.y + b.h - fs * 1.15, fs * 1.1, { bg: GND, fill: INK }));
}
/* ---------------- 06 ---------------- */
// שלושה מכשירים: כמה מתח, כמה זרם, ואיזו שאלה. אחרי ההסבר: כל מכשיר על חיבור טוב ועל חיבור רע
function tools(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b);
  if (s.free) {
    const T = TOOLS[s.x.m], top = b.y + fs * 3, H = b.h - fs * 3.6, w = b.w * 0.46; title(ctx, b, fs, T.full, T.sees ? GND : BAD); pill(ctx, `מתח: ${T.v}`, cx + b.w * 0.24, top + fs * 1.1, fs, { bg: ORANGE, fill: INK, max: w }); pill(ctx, `זרם: ${T.i}`, cx - b.w * 0.24, top + fs * 1.1, fs, { bg: CUR, fill: INK, max: w });
    [['חיבור טוב', 0.6, GND, T.good], ['חיבור רע', 25, RUST, T.bad]].forEach(([n, m, col, v], i) => { const mx = cx + (i ? -1 : 1) * b.w * 0.24, x = mx - w / 2, y = top + fs * 3, h = H * 0.62, jy = y + h * 0.76; rr(ctx, x, y, w, h, 10); ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill(); text(ctx, n, mx, y + fs * 1.6, fs * 1.1, { w: 700, fill: i ? '#e08a4c' : GND }); meter(ctx, mx, y + h * 0.37, w * 0.84, h * 0.25, v, T.sees ? (i ? CUR : GND) : '#fff');
      for (const q of [-1, 1]) line(ctx, [[mx + q * w * 0.2, y + h * 0.495], [mx + q * w * 0.24, jy - 6]], q > 0 ? CUR : '#7fd8ff', 3); line(ctx, [[mx - w * 0.24, jy], [mx + w * 0.24, jy]], col, 9); for (const q of [-1, 1]) bolt(ctx, mx + q * w * 0.24, jy, 7.5, i ? RUST : STEEL); text(ctx, ltr(`${m} mΩ`), mx, jy + fs * 2, fs * 0.95, { w: 700, dir: 'ltr', fill: SOFT }); });
    foot(ctx, b, fs, T.sees ? 'רואים את ההבדל' : 'אותה קריאה בשניהם. לא רואים את התקלה', T.sees ? GND : BAD); return;
  }
  const top = b.y + fs * 2.8, h = (b.h - fs * 5) / 3, R = [['megger', c[1]], ['mohm', c[2]], ['bond', c[3]]], end = at(t, c[3] + 4.5); title(ctx, b, fs, t < c[1] ? 'מתח גבוה או זרם גבוה?' : 'לכל מכשיר השאלה שלו');
  R.forEach(([k, w0], i) => { const T = TOOLS[k], y = top + i * h, on = at(t, w0), now = on > 0.5 && (i === 2 || t < R[i + 1][1]), ours = k === 'mohm' && on > 0.5, x = b.x + 10, W = b.w - 20; fade(ctx, 0.25 + 0.75 * on, () => {
    rr(ctx, x, y, W, h - 8, 10); ctx.fillStyle = now ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.06)'; ctx.fill(); if (ours) { ctx.strokeStyle = GND; ctx.lineWidth = 2.5; ctx.stroke(); }
    const tx = x + W - 12, hh = h - 8; text(ctx, T.name, tx, y + hh * 0.28 + fs * 0.1, fs * 1.25, { w: 700, fill: ours ? GND : '#fff', align: 'right', max: W * 0.42 }); text(ctx, T.q, x + 12, y + hh * 0.28 + fs * 0.1, fs, { w: 600, fill: CUR, align: 'left', max: W * 0.5 });
    [['מתח', T.v, T.vk, ORANGE], ['זרם', T.i, T.ik, CUR]].forEach(([n, v, q, col], j) => { const yy = y + hh * (0.53 + j * 0.27), bw = W * 0.42, bx = tx - fs * 2.6 - bw, k2 = ease((t - w0 - 0.3 - j * 0.3) / 0.8); text(ctx, n, tx, yy + fs * 0.35, fs, { w: 700, fill: col, align: 'right' }); rr(ctx, bx, yy - fs * 0.35, bw, fs * 0.75, fs * 0.37); ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fill(); const l = Math.max(fs * 0.75, bw * q * k2); rr(ctx, bx + bw - l, yy - fs * 0.35, l, fs * 0.75, fs * 0.37); ctx.fillStyle = col; ctx.fill(); text(ctx, v, x + 12, yy + fs * 0.35, fs, { w: 700, align: 'left', max: bx - x - 20 }); });
  }); });
  fade(ctx, end, () => pill(ctx, `ברכב, לפי התקנה, מספיקים ${ltr('0.2 A')}`, cx, b.y + b.h - fs * 1.05, fs * 1.05, { bg: GND, fill: INK }));
}
/* ---------------- 07 ---------------- */
function kelvin(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), w4 = s.free ? s.x.w === 'w4' : t > c[2] - 0.1, flow = s.free || t > c[3] || (!w4 && t > c[1]), sense = w4 && (s.free || t > c[4]), W = Math.min(b.w - 20, b.h * 1.25), x = cx - W / 2, top = b.y + fs * 2.8, H = b.h - fs * 3.4, my = top + H * 0.17, mh = H * 0.28, mw = W * 0.62, jy = top + H * 0.7;
  title(ctx, b, fs, w4 ? 'מד מיליאוהם: ארבעה חוטים' : 'רב־מודד רגיל: שני חוטים');
  const val = w4 ? (sense ? '0.6 mΩ' : '- - -') : t > c[1] || s.free ? '0.2 Ω' : '- - -'; meter(ctx, cx, my, mw, mh, val, w4 ? GND : BAD, w4 ? 'מד מיליאוהם' : 'רב־מודד: זרם של 1 מיליאמפר', fs);
  // החיבור שמודדים: מעטפת, בורג ורצועה, שלדה
  const hx = cx - W * 0.24, gx = cx + W * 0.24, pl = W * 0.34, ph = H * 0.1; for (const [px, n, col] of [[gx, 'מעטפת', '#3a4a66'], [hx, 'שלדה', BODY]]) { rr(ctx, px - pl / 2, jy - ph / 2, pl, ph, 5); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = STEEL; ctx.lineWidth = 2.5; ctx.stroke(); text(ctx, n, px + (px > cx ? 1 : -1) * pl * 0.1, jy + ph * 0.5 + fs * 1.25, fs, { w: 700 }); }
  line(ctx, [[hx + pl * 0.3, jy], [gx - pl * 0.3, jy]], GND, 9); bolt(ctx, hx + pl * 0.3, jy, 8); bolt(ctx, gx - pl * 0.3, jy, 8); text(ctx, 'החיבור', cx, jy + ph * 0.5 + fs * 1.25, fs, { w: 700, fill: GND }); text(ctx, ltr('0.0006 Ω'), cx, jy + ph * 0.5 + fs * 2.6, fs, { w: 700, fill: GND, dir: 'ltr' });
  const mb = my + mh / 2, oi = pl * 0.12, O = [[cx - mw * 0.38, mb], [hx - oi, jy - ph / 2]], Q = [[cx + mw * 0.38, mb], [gx + oi, jy - ph / 2]], I1 = [[cx - mw * 0.14, mb], [hx + pl * 0.3, jy - 8]], I2 = [[cx + mw * 0.14, mb], [gx - pl * 0.3, jy - 8]], via = ([p, q]) => [p, [p[0], mix(p[1], q[1], 0.35)], [q[0], mix(p[1], q[1], 0.6)], q];
  const A = via(O), B = via(Q); line(ctx, A, CUR, 4); line(ctx, B, CUR, 4); if (flow) dots(ctx, [...A, [hx + pl * 0.3, jy], [gx - pl * 0.3, jy], ...B.slice().reverse()].reverse(), s.time * 46, 17, 3.8, '#fff');
  if (!w4) fade(ctx, at(t, c[1]) + (s.free ? 1 : 0), () => { for (const [P, q] of [[A, -1], [B, 1]]) { const px = (P[1][0] + P[2][0]) / 2, py = (P[1][1] + P[2][1]) / 2; pill(ctx, '0.1 Ω', px, py + fs * 0.3, fs, { bg: BAD, fill: INK, dir: 'ltr' }); } text(ctx, 'החוטים של המד', cx, mix(mb, jy, 0.74), fs, { w: 700, fill: BAD, max: W * 0.5 }); });
  else { for (const P of [via(I1), via(I2)]) fade(ctx, sense ? 1 : 0.45, () => line(ctx, P, '#7fd8ff', 3.5)); fade(ctx, s.free ? 1 : at(t, c[3]), () => pill(ctx, 'זרם 1 A'.replace('1 A', ltr('1 A')), cx - W * 0.37, mix(mb, jy, 0.2), fs, { bg: CUR, fill: INK })); fade(ctx, sense ? 1 : 0, () => pill(ctx, `מתח ${ltr('0.6 mV')}`, cx, mix(mb, jy, 0.52), fs, { bg: '#7fd8ff', fill: INK })); }
  const ty = top + H * 0.985; fade(ctx, w4 ? (sense ? 1 : 0) : s.free ? 1 : at(t, c[1] + 1), () => text(ctx, w4 ? ltr('R = 0.6 mV ÷ 1 A = 0.6 mΩ') : 'המד מראה בעיקר את החוטים של עצמו', cx, ty, fs * 1.08, { w: 700, fill: w4 ? '#fff' : BAD, max: b.w - 14 }));
}
/* ---------------- 08 ---------------- */
function points(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), W = Math.min(b.w - 16, b.h * 1.3), x = cx - W / 2, top = b.y + fs * 2.8, H = b.h - fs * 3.2, hw = W * 0.56, hh = H * 0.2, hy = top + H * 0.38, hx = x + W - hw, gy = top + H * 0.78, gh = Math.max(fs * 1.5, H * 0.08), ow = W * 0.3, sx = hx + hw * 0.88, ox = x + ow / 2;
  const q = (c[3] - c[2] - 2) / 3, p = s.free ? s.x.p : t < c[1] ? 'near' : t < c[1] + (c[2] - c[1]) * 0.85 ? 'paint' : t < c[2] + 1.9 + q ? 'near' : t < c[2] + 1.9 + 2 * q ? 'mid' : t < c[3] ? 'far' : 'other';
  const S = { near: [hx + hw * 0.84, hy + hh * 0.5], mid: [hx + hw * 0.5, hy + hh * 0.5], far: [hx + hw * 0.13, hy + hh * 0.5], paint: [hx + hw * 0.67, hy + hh * 0.5], other: [hx + hw * 0.13, hy + hh * 0.5] }, A = p === 'other' ? [x + ow * 0.5, hy + hh * 0.5] : [sx - hw * 0.0, gy + gh * 0.5], V = SPOT[p][1], ok = V !== null, on = s.free || t > 2.2;
  title(ctx, b, fs, { near: 'בורג ההארקה, ומתכת חשופה', mid: 'באמצע המעטפת', far: 'הכי רחוק מהחיבור', paint: 'על צבע אין קריאה', other: 'בין שני רכיבי מתח גבוה' }[p], ok ? '#fff' : BAD);
  chassis(ctx, x, gy, W, gh, fs); for (const [ux, uw, n, bx] of [[x, ow, 'מטען', x + ow * 0.3], [hx, hw, 'מהפך', sx]]) { line(ctx, [[bx, hy + hh], [bx, gy + gh * 0.5]], GND, 6); bolt(ctx, bx, gy + gh * 0.5, 7.5); rr(ctx, ux, hy, uw, hh, 8); ctx.fillStyle = '#2b5a8f'; ctx.fill(); ctx.strokeStyle = '#5d8cc2'; ctx.lineWidth = 3; ctx.stroke(); text(ctx, n, ux + uw * (uw === ow ? 0.68 : 0.42), hy + hh + fs * 1.35, fs, { w: 700 }); }
  for (const z of ['near', 'mid', 'far']) { ctx.fillStyle = STEEL; ctx.beginPath(); ctx.arc(...S[z], fs * 0.72, 0, TAU); ctx.fill(); } ctx.fillStyle = STEEL; ctx.beginPath(); ctx.arc(x + ow * 0.5, hy + hh * 0.5, fs * 0.72, 0, TAU); ctx.fill();
  text(ctx, 'צבע', hx + hw * 0.315, hy + hh * 0.5 + fs * 0.33, fs * 0.9, { w: 600, fill: '#b9d4f2' });
  const mw = W * 0.5, mh = H * 0.19, mx = cx, my = top + H * 0.1; meter(ctx, mx, my, mw, mh, !on ? '- - -' : ok ? `${V} mΩ` : 'OL', ok ? GND : BAD);
  if (on) { const k = clamp(mh * 0.5, 0, 99), lead = (P, col, sd) => { ctx.strokeStyle = col; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(mx + sd * mw * 0.42, my + k); if (sd > 0 && p !== 'other') ctx.bezierCurveTo(x + W + 2, my + k + H * 0.1, x + W + 4, P[1] - H * 0.1, P[0] + 9, P[1]); else ctx.bezierCurveTo(mx + sd * mw * 0.42, my + k + H * 0.07, P[0], P[1] - H * 0.16, P[0], P[1] - 6); ctx.stroke(); ctx.strokeStyle = NIGHT; ctx.lineWidth = 1.6; ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(P[0] + (sd > 0 && p !== 'other' ? 8 : 0), P[1] - (sd > 0 && p !== 'other' ? 0 : 6), 6, 0, TAU); ctx.fill(); };
    if (p === 'other') { lead(A, CUR, -1); lead(S.other, '#7fd8ff', 0.1); } else { lead(A, CUR, 1); lead(S[p], '#7fd8ff', -1); } }
  const fy = gy + gh + fs * 1.75; if (p !== 'other' && !s.free && t > c[2]) ['near', 'mid', 'far'].forEach((z, i) => { const T0 = c[2] + 1.9 + i * q; fade(ctx, at(t, i ? T0 : c[2]), () => text(ctx, `${SPOT[z][0]}: ${ltr(SPOT[z][1])}`, x + W * (0.84 - i * 0.34), fy, fs, { w: 700, fill: z === p ? GND : '#fff' })); }); else text(ctx, { paint: 'מודדים רק על מתכת חשופה', other: 'כך דורשת ניסאן, בנוסף למדידה לשלדה' }[p] ?? 'גשש על הבורג בשלדה, וגשש על המעטפת', cx, fy, fs, { w: 600, max: b.w - 14 });
}
/* ---------------- 09 ---------------- */
function limit(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), W = Math.min(b.w - 44, b.h * 1.3), x = cx - W / 2, top = b.y + fs * 2.9, H = b.h - fs * 3.5, y = top + H * 0.2, h = Math.max(fs * 1.7, H * 0.1), X = (m) => x + pos(m) * W, good = s.free ? 1 : at(t, c[1]), cmp = s.free ? 0 : at(t, c[2]), odd = at(t, c[2] + 2.3), mk = s.free ? 1 : at(t, c[3]);
  title(ctx, b, fs, s.free ? 'הזיזו את הערך' : t < c[1] ? 'תקנת האו״ם R100: פחות מ־0.1 אוהם' : t < c[2] ? 'חיבור טוב: הרבה פחות' : t < c[3] ? 'משווים בין החיבורים' : 'יש יצרנים שמחמירים');
  // הסולם
  const seg = (a, z, col, al) => { ctx.save(); ctx.globalAlpha *= al; ctx.fillStyle = col; ctx.fillRect(X(a), y, X(z) - X(a), h); ctx.restore(); }; ctx.save(); rr(ctx, x, y, W, h, 7); ctx.clip(); ctx.fillStyle = '#22324f'; ctx.fillRect(x, y, W, h); seg(0.1, LIMIT, GND, 0.35); seg(0.1, 1, GND, 0.65 * good); seg(LIMIT, 1000, BAD, 0.85); fade(ctx, mk, () => seg(10, LIMIT, CUR, 0.55)); ctx.restore();
  for (const m of [0.1, 1, 10, 100, 1000]) { ctx.fillStyle = '#fff'; ctx.fillRect(X(m) - 1, y + h, 2, fs * 0.45); text(ctx, String(m), X(m), y + h + fs * 1.5, fs, { w: 700, dir: 'ltr', fill: m === LIMIT ? BAD : m === 10 && mk > 0.5 ? CUR : '#fff' }); } text(ctx, 'מיליאוהם (כל קו: פי עשרה)', cx, y + h + fs * 2.9, fs * 0.95, { w: 600, fill: SOFT });
  ctx.fillStyle = BAD; ctx.fillRect(X(LIMIT) - 1.5, y - fs * 0.7, 3, h + fs * 0.7); text(ctx, 'הגבול', X(LIMIT) + 5, y - fs * 0.35, fs, { w: 700, fill: BAD, align: 'left' });
  if (s.free) { const v = sliderVal(s), [z, col] = VERD[verdict(v)], px = X(v); arrow(ctx, px, y - fs * 2.6, px, y - 2, '#fff', 3.5, 11); rr(ctx, cx - W * 0.46, top + H * 0.56, W * 0.92, H * 0.3, 12); ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke(); text(ctx, `${mohm(v)} mΩ`, cx, top + H * 0.69, fs * 1.9, { w: 700, dir: 'ltr', fill: col }); text(ctx, z, cx, top + H * 0.8, fs * 1.15, { w: 700, max: W * 0.86 }); return; }
  const by = top + H * 0.56; fade(ctx, 1 - at(t, c[1] - 0.2), () => { text(ctx, ltr('100 mΩ = 0.1 Ω'), cx, by + fs * 1, fs * 1.5, { w: 700, dir: 'ltr' }); text(ctx, `זרם הבדיקה: ${ltr('0.2 A')} לפחות`, cx, by + fs * 3.2, fs * 1.1, { w: 700, fill: CUR }); });
  fade(ctx, at(t, c[1]) * (1 - at(t, c[2] - 0.2)), () => { const px = X(0.6); arrow(ctx, px, y - fs * 2.4, px, y - 2, '#fff', 3.5, 11); text(ctx, ltr('0.6 mΩ'), cx, by + fs * 1, fs * 1.7, { w: 700, dir: 'ltr', fill: GND }); text(ctx, 'חיבור נקי ומהודק, לדוגמה', cx, by + fs * 3.1, fs * 1.05, { w: 700 }); });
  fade(ctx, cmp * (1 - at(t, c[3] - 0.2)), () => READ.forEach((m, i) => { const r = by - fs * 0.6 + i * fs * 2.15, bad = i === 2, w = W * 0.5, k = at(t, c[2] + i * 0.5, 0.6); const px = X(m) + (i === 1 ? 4 : i === 0 ? -4 : 0); fade(ctx, k, () => { arrow(ctx, px, y - fs * 2, px, y - 2, bad ? CUR : '#fff', 3, 9); text(ctx, `חיבור ${i + 1}`, x + W, r + fs * 0.85, fs, { w: 700, align: 'right' }); rr(ctx, x + W * 0.24, r, w, fs * 1.1, 4); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); const q = Math.max(4, w * m / 30) * k; rr(ctx, x + W * 0.24 + w - q, r, q, fs * 1.1, 4); ctx.fillStyle = bad ? CUR : GND; ctx.fill(); text(ctx, mohm(m), x + W * 0.2, r + fs * 0.9, fs * 1.1, { w: 700, dir: 'ltr', align: 'right', fill: bad ? CUR : '#fff' }); }); }));
  fade(ctx, odd * (1 - at(t, c[3] - 0.2)), () => foot(ctx, b, fs, 'מתחת לגבול, אבל פי ארבעים מהאחרים', CUR));
  fade(ctx, at(t, c[3]), () => { text(ctx, ltr('< 10 mΩ'), cx, by + fs * 1, fs * 1.7, { w: 700, dir: 'ltr', fill: CUR }); text(ctx, 'הדרישה של חלק מהיצרנים', cx, by + fs * 3.1, fs * 1.05, { w: 700 }); pill(ctx, 'הקובע: ספר הרכב', cx, by + fs * 5.6, fs * 1.1, { bg: '#fff', fill: INK }); });
}
/* ---------------- 10 ---------------- */
function fix(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), A = 1 - at(t, c[3] - 0.2), W = Math.min(b.w - 24, b.h * 1.1), x = cx - W / 2, top = b.y + fs * 2.8, H = b.h - fs * 3.4, d3 = (c[3] - c[2]) / 3, cl = ease((t - c[2] - 0.1) / d3), ti = ease((t - c[2] - d3) / d3), re = t > c[2] + 2 * d3, loose = at(t, c[1]) * (1 - ti), gone = at(t, c[1] + 1.5) * (1 - at(t, c[2] - 0.3));
  title(ctx, b, fs, t < c[1] ? 'ערך גבוה? מסתכלים על החיבור' : t < c[2] ? 'בורג רפוי, או רצועה שנשכחה' : t < c[3] ? 'מנקים, מהדקים, מודדים שוב' : 'רושמים, ורק אז מחזירים מתח');
  fade(ctx, A, () => {                                           // חתך בחיבור: שלדה, שכבת לכלוך, נעל הרצועה, בורג
    const by = top + H * 0.68, bh = H * 0.14, lw = W * 0.5, ly0 = by - H * 0.035, lift = H * 0.07 * loose, lh = H * 0.055, lay = H * 0.035 * (1 - cl), off = gone * W * 0.2, ly = ly0 - lh - lift + (H * 0.035 - lay) * (lift < 1 ? 1 : 0.4);
    rr(ctx, x, by, W, bh, 6); ctx.fillStyle = BODY; ctx.fill(); ctx.strokeStyle = '#a9b8cf'; ctx.lineWidth = 2; ctx.stroke(); text(ctx, 'שלדה', x + W * 0.88, by + bh / 2 + fs * 0.35, fs, { w: 700 });
    for (let i = 0; i < 26; i++) { const u = (i + 0.5) / 26, px = cx - lw * 0.6 + u * lw * 1.2; if (u < cl) continue; ctx.fillStyle = [RUST, '#2b5a8f', '#3c3c3c'][Math.floor(i / 26 * 3)]; rr(ctx, px - lw * 0.024, by - H * 0.035, lw * 0.05, H * 0.036, 2); ctx.fill(); }
    fade(ctx, (1 - gone * 0.85), () => { line(ctx, [[cx - lw * 0.3 - off, ly + lh / 2], [cx - lw * 0.62 - off, ly + lh / 2 - H * 0.03], [x + 4, ly - H * 0.13]], GND, lh * 0.8); rr(ctx, cx - lw * 0.38 - off, ly, lw * 0.7, lh, 4); ctx.fillStyle = GND; ctx.fill(); });
    const hy = ly - H * 0.055, bw = W * 0.13; ctx.fillStyle = '#9fb0c9'; ctx.fillRect(cx - bw * 0.25, hy, bw * 0.5, by + bh * 0.8 - hy - lift * 0); rr(ctx, cx - bw / 2, hy - H * 0.02, bw, H * 0.075, 3); ctx.fillStyle = STEEL; ctx.fill(); ctx.strokeStyle = '#3c4c66'; ctx.lineWidth = 1.5; for (const u of [-0.17, 0.17]) { ctx.beginPath(); ctx.moveTo(cx + bw * u, hy - H * 0.02); ctx.lineTo(cx + bw * u, hy + H * 0.055); ctx.stroke(); }
    fade(ctx, at(t, c[0] + 1) * (1 - at(t, c[1] - 0.2)), () => [['חלודה', RUST, 0.2], ['צבע', '#5d9be0', 0.5], ['לכלוך', '#9a9a9a', 0.8]].forEach(([n, col, u], i) => { const px = cx - lw * 0.6 + u * lw * 1.2, py = by + bh + fs * 1.9; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, by - 2); ctx.lineTo(px, py - fs); ctx.stroke(); text(ctx, n, px, py, fs * 1.05, { w: 700, fill: i ? col : '#e08a4c' }); }));
    fade(ctx, loose * (1 - at(t, c[2])), () => text(ctx, gone > 0.5 ? 'הרצועה לא חוברה בחזרה' : 'הבורג לא מהודק', cx, by + bh + fs * 1.9, fs * 1.1, { w: 700, fill: BAD }));
    if (t > c[2] && cl < 1) { const px = cx - lw * 0.6 + cl * lw * 1.2 + Math.sin(s.time * 24) * 4; rr(ctx, px - 8, by - H * 0.16, 16, H * 0.1, 4); ctx.fillStyle = '#b98a52'; ctx.fill(); for (let i = -3; i <= 3; i++) line(ctx, [[px + i * 2.6, by - H * 0.06], [px + i * 3.2, by - 2]], '#e9edf4', 1.6); }
    if (ti > 0 && ti < 1) { ctx.save(); ctx.translate(cx, hy + H * 0.015); ctx.rotate(-0.5 + 0.6 * ti); rr(ctx, -4, -6, W * 0.36, 12, 5); ctx.fillStyle = CUR; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, bw * 0.72, 0, TAU); ctx.lineWidth = 7; ctx.strokeStyle = CUR; ctx.stroke(); ctx.restore(); }
    fade(ctx, at(t, c[2]), () => text(ctx, ti <= 0 ? '1. מנקים עד המתכת' : !re ? '2. מהדקים במומנט שבספר' : '3. מודדים שוב', cx, by + bh + fs * 1.9, fs * 1.15, { w: 700, fill: CUR }));
    meter(ctx, cx, top + H * 0.13, W * 0.5, H * 0.22, re ? '0.6 mΩ' : gone > 0.5 ? '> 100 mΩ' : t < c[2] ? '25 mΩ' : '- - -', re ? GND : BAD);
  });
  fade(ctx, 1 - A, () => { const w = Math.min(W * 0.86, 360), h = H * 0.66, y = top + H * 0.02, R = [['הארקה: 0.6 מיליאוהם', 0], ['בדיקת בידוד', 1.6], ['סריקת תקלות', 2.3], ['שם, תאריך וחתימה', 3]]; rr(ctx, cx - w / 2, y, w, h, 10); ctx.fillStyle = '#f5f7fb'; ctx.fill(); text(ctx, 'כרטיס עבודה', cx, y + fs * 1.9, fs * 1.2, { w: 700, fill: INK });
    R.forEach(([n, d], i) => { const ry = y + h * 0.27 + i * h * 0.18, k = at(t, c[3] + 0.6 + d); text(ctx, n, cx + w * 0.34, ry + fs * 0.7, fs * 1.05, { w: 600, fill: INK, align: 'right', max: w * 0.72 }); rr(ctx, cx + w * 0.38, ry - fs * 0.25, fs * 1.15, fs * 1.15, 3); ctx.strokeStyle = '#7f8ca0'; ctx.lineWidth = 2; ctx.stroke(); fade(ctx, k, () => line(ctx, [[cx + w * 0.38 + fs * 0.2, ry + fs * 0.35], [cx + w * 0.38 + fs * 0.5, ry + fs * 0.7], [cx + w * 0.38 + fs * 1.05, ry - fs * 0.2]], '#1d8a55', 3)); });
    fade(ctx, at(t, c[3] + 3.6), () => pill(ctx, 'עכשיו מחזירים את המתח הגבוה', cx, top + H * 0.84, fs * 1.1, { bg: GND, fill: INK, max: b.w - 16 })); });
}
const DEF = {
  order: ORDER, cues: CUES, hold: { ask: 0.5, fix: 2.5 }, init: { two: { b: 'good' }, tools: { m: 'mohm' }, kelvin: { w: 'w4' }, points: { p: 'near' } },
  stillAt: { what: 0.9, one: 0.7, two: 0.45, tools: 1, kelvin: 1, points: 0.3, limit: 0.7, fix: 0.15 }, angle: { limit: () => pos(0.6) * TAU },
  act(s, c) {
    if (s.mode === 'two' && c in KIND) { s.goFree(); s.x = { b: c, k: s.still ? 9 : 0 }; return true; }
    if (s.mode === 'tools' && c in TOOLS) { s.goFree(); s.x = { m: c }; return true; }
    if (s.mode === 'kelvin' && (c === 'w2' || c === 'w4')) { s.goFree(); s.x = { w: c }; return true; }
    if (s.mode === 'points' && c in SPOT) { s.goFree(); s.x = { p: c }; return true; } return false;
  },
  scenes: { what, one, ask: askS, two, safe, tools, kelvin, points, limit, fix },
};
export class Battery extends Base { constructor(still) { super(DEF, still); } seek(m, t) { this.start(m); this.t = Math.min(t, this.len()); this.playing = false; } }
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export const sceneLen = (m) => CUES[m].dur + (DEF.hold[m] ?? 1.2);
export { layout };
