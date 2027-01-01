// לחיצת היד בטעינה, פרק 1: טעינת AC בשקע Type 2. תשע סצנות, לפי קטעי ההסבר הקולי (cues.js). ציור מקורי לאתר מוטיטק. החישוב והמקורות: model.js, הציור: parts.js
import { frame, layout } from '../../resolver/js/core.js';
import { Player } from '../../rlc/js/story.js';
import { cp, cpHigh, dutyAmps, CABLE } from './model.js';
import * as P from './parts.js';
import { C_P, P_P, on, ltr, F, isWide, title, text, pill, fade, rr, mix, clamp, wire, arrow, CP, PP, PE, PH, NU, CUR, SOFT, INK, NIGHT, volts, amps, band, since } from './parts.js';
import { CUES } from './cues.js';
export const ORDER = ['start', 'pins', 'pp', 'cp', 'ask', 'pwm', 'close', 'stop', 'fault'];
export const INFO = {
  start: ['קודם בודקים', 'חמישה צעדים לפני הזרם', 'העמדה והרכב בודקים זה את זה בחמישה צעדים. עד שהבדיקה מסתיימת, אין מתח בתקע.'],
  pins: ['השקע Type 2', 'שבעה פינים', 'חמישה פינים גדולים: L1, L2, L3, אפס (N) והארקה (PE). שני פינים קטנים לשיחה: CP ו־PP.'],
  pp: ['קו PP: התקע והכבל', 'נגד בתוך התקע', 'נגד בתקע, בין PP להארקה, מגלה לרכב שהתקע מחובר ואיזה זרם הכבל יכול לשאת.'],
  cp: ['קו CP: מחובר רכב', 'מ־12 ל־9 וולט', 'העמדה שמה על CP מתח של 12 וולט דרך נגד של אלף אוהם. הנגד שברכב מוריד אותו ל־9, וכך העמדה יודעת שמחובר רכב.'],
  ask: ['נחשו', 'יש מתח בתקע?', 'התקע מחובר וקו CP על 9 וולט. האם כבר יש בתקע מתח מהרשת?'],
  pwm: ['כמה זרם מותר', 'רוחב הפולס', 'רוחב הפולס אומר כמה זרם מותר: אחוז הזמן כפול 0.6. הרכב לוקח לפי הנמוך מבין העמדה, הכבל והמטען שלו.'],
  close: ['הרכב מבקש, העמדה סוגרת', 'מ־9 ל־6 וולט', 'הרכב נועל את התקע וסוגר מתג. CP יורד ל־6 וולט, והעמדה סוגרת את המגענים. רק עכשיו יש מתח בתקע.'],
  stop: ['סיום הטעינה', 'הסדר ההפוך', 'קודם נעצר הזרם, אחר כך CP חוזר ל־9 וולט, המגענים נפתחים, והתקע משתחרר.'],
  fault: ['תקלות', 'מה רואים על CP', 'קצר: 0 וולט. דיודה תקולה: החצי התחתון לא מגיע למינוס 12. חוט קרוע: 12 וולט. בכולן אין מתח בתקע.'],
};
const OBC = [16, 32], D0 = 50, NOTE = { short: 'קצר להארקה: המתח 0, והעמדה לא סוגרת את המגענים.', diode: 'דיודה תקולה: החצי התחתון לא מגיע למינוס 12, ולכן העמדה לא סוגרת.', open: 'חוט CP קרוע: המתח קופץ ל־12, והעמדה מנתקת בתוך עשירית שנייה.' };
const d2a = (d) => (d - 10) / 75 * 360;
export const UI = {
  ask: { opts: [['כן', false], ['לא', true]], right: 'נכון. 9 וולט על CP אומרים רק שמחובר רכב. המגענים של העמדה עדיין פתוחים. לחצו על המשך כדי לראות מה חסר.', wrong: 'עדיין לא. 9 וולט על CP אומרים רק שמחובר רכב, והמגענים של העמדה פתוחים. לחצו על המשך כדי לראות מה חסר.' },
  buttons: (s) => ({
    pp: CABLE.map(([r, a], k) => [`r${k}`, r >= 1000 ? 'נגד 1.5 קילו־אוהם' : `נגד ${r} אוהם`, s.free && s.x.r === k]),
    pwm: [['obc', s.x.obc ? 'מטען של 32 אמפר' : 'מטען של 16 אמפר', undefined]],
    close: [['plug', s.free && !s.x.plug ? 'לחבר את התקע' : 'לנתק את התקע'], ['req', s.free && s.x.req ? 'לעצור את הטעינה' : 'לבקש טעינה']],
    fault: [['short', 'קצר להארקה', s.free && s.x.f === 'short'], ['diode', 'דיודה תקולה', s.free && s.x.f === 'diode'], ['open', 'חוט CP קרוע', s.free && s.x.f === 'open']],
  })[s.mode] ?? [],
  slider: (s) => (s.mode === 'pwm' ? { label: 'רוחב הפולס', value: Math.round(d2a(s.free ? s.x.d ?? D0 : D0)), say: `${s.x.d ?? D0} אחוזים` } : null),
  note: (s) => {
    if (!s.free) return '';
    if (s.mode === 'pp') return `נגד של ${CABLE[s.x.r][0].toLocaleString('en-US')} אוהם: כבל של ${CABLE[s.x.r][1]} אמפר.`;
    if (s.mode === 'pwm') { const q = limits(s); return `${s.x.d ?? D0}% מהזמן: העמדה מאשרת ${Math.round(q.a[0])} אמפר. הרכב לוקח עד ${Math.round(q.min)}, לפי ${q.who}.`; }
    if (s.mode === 'close') return s.x.warn ? 'התקע נעול בזמן הטעינה. קודם עוצרים את הטעינה.' : !s.x.plug ? 'מנותק: CP על 12 וולט.' : s.x.req ? 'הרכב ביקש: CP על 6 וולט, המגענים סגורים, ויש מתח בתקע.' : 'מחובר: CP על 9 וולט, והמגענים פתוחים.';
    return s.mode === 'fault' ? NOTE[s.x.f] : '';
  },
  formula: (s) => (s.mode === 'pwm' ? 'I<sub>max</sub> = D · 0.6' : ''),
  still: ['close', 99],
};
const limits = (s) => { const a = [dutyAmps(s.free ? s.x.d ?? D0 : D0), 32, OBC[s.x.obc ? 1 : 0]], min = Math.min(...a); return { a, min, who: ['העמדה', 'הכבל', 'המטען'][a.indexOf(min)] }; };

/* ---------------- המצב בכל רגע ---------------- */
// t: שניות מתחילת הסצנה, ובמצב חופשי שניות מהלחיצה האחרונה
const IDLE = { plug: 1, lock: 0, s2: 0, k: 0, i: 0, ready: false, duty: D0, fault: null, short: 0, cut: 0 };
const FAULT = {
  short: (t) => ({ ...IDLE, lock: 1, s2: 1, ready: true, fault: t > 0.8 ? 'short' : null, short: on(t, 0.5, 0.3), k: t > 1.1 ? 0 : 1, i: 1 - on(t, 0.8, 0.25) }),
  diode: () => ({ ...IDLE, lock: 1, s2: 1, ready: true, fault: 'diode', badDiode: true }),
  open: (t) => ({ ...IDLE, lock: 1, s2: 1, ready: true, fault: t > 1 ? 'open' : null, cut: on(t, 0.8, 0.3), k: t > 1.35 ? 0 : 1, i: 1 - on(t, 1.1, 0.25) }),
};
export function stateAt(s, t) {
  const c = s.cue().s, m = s.mode;
  if (s.free) {
    if (m === 'fault') return FAULT[s.x.f](t);
    const { plug, req, pp } = s.x;
    if (!plug) return { ...IDLE, plug: 1 - on(t, 0, 0.5) * (pp ? 1 : 0) - (pp ? 0 : 1) };
    if (req) return { ...IDLE, ready: true, lock: on(t, 0, 0.3), s2: on(t, 0.6, 0.3), k: on(t, 1.5, 0.15), i: on(t, 2, 0.5) };
    if (s.x.was) return { ...IDLE, ready: true, i: 1 - on(t, 0, 0.5), s2: 1 - on(t, 0.9, 0.3), k: 1 - on(t, 1.6, 0.15), lock: 1 - on(t, 2.2, 0.3) };
    return { ...IDLE, ready: t > 1.3, plug: pp ? 1 : on(t, 0, 0.5) };
  }
  if (m === 'start') return { ...IDLE, plug: on(t, c[0] + 0.6, 0.9) };
  if (m === 'cp') return { ...IDLE, plug: on(t, c[2] + 0.3, 0.8) };
  if (m === 'close') return { ...IDLE, ready: true, lock: on(t, c[0] + 1.4, 0.3), s2: on(t, c[0] + 2.6, 0.3), k: on(t, c[2] + 0.8, 0.15), i: on(t, c[3] + 0.3, 0.6) };
  if (m === 'stop') return { ...IDLE, ready: true, i: 1 - on(t, c[1] + 0.9, 0.7), s2: 1 - on(t, c[1] + 3.5, 0.3), k: 1 - on(t, c[2] + 0.9, 0.15), lock: 1 - on(t, s.cue().dur - 1, 0.3) };
  if (m === 'fault') { const a = c[1] - 0.2, z = c[1] + (c[2] - c[1]) * 0.42, w = c[2] - 0.4; return t < a ? { ...IDLE, lock: 1, s2: 1, ready: true, k: 1, i: 1 } : t < z ? FAULT.short(t - a) : t < w ? FAULT.diode() : FAULT.open(t - w - 0.9); }
  return IDLE;
}
const clock = (s) => (s.free ? since(s) : s.t);
const cpOf = (st) => cp({ plug: st.plug > 0.97, s2: st.s2 > 0.9, ready: st.ready, duty: st.duty, fault: st.fault });
const full = (s, t) => { const st = stateAt(s, t); return { ...st, cp: { ...cpOf(st), say: { open: 'הקו נותק', diode: 'חסר מינוס 12' }[st.fault] } }; };

/* ---------------- הסצנות ---------------- */
function car(ctx, x, y, w, open) { const h = w * 0.3; ctx.fillStyle = '#5b7bb0'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h * 0.5); ctx.quadraticCurveTo(x + w * 0.02, y - h * 0.62, x + w * 0.16, y - h * 0.64); ctx.lineTo(x + w * 0.3, y - h * 1.06); ctx.quadraticCurveTo(x + w * 0.33, y - h * 1.14, x + w * 0.42, y - h * 1.14); ctx.lineTo(x + w * 0.62, y - h * 1.14); ctx.quadraticCurveTo(x + w * 0.7, y - h * 1.12, x + w * 0.78, y - h * 0.68); ctx.lineTo(x + w * 0.96, y - h * 0.56); ctx.quadraticCurveTo(x + w, y - h * 0.5, x + w, y - h * 0.3); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#bcd3f2'; ctx.beginPath(); ctx.moveTo(x + w * 0.335, y - h * 1.02); ctx.lineTo(x + w * 0.25, y - h * 0.68); ctx.lineTo(x + w * 0.47, y - h * 0.68); ctx.lineTo(x + w * 0.47, y - h * 1.02); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + w * 0.5, y - h * 1.02); ctx.lineTo(x + w * 0.5, y - h * 0.68); ctx.lineTo(x + w * 0.73, y - h * 0.68); ctx.lineTo(x + w * 0.64, y - h * 1.02); ctx.fill(); for (const u of [0.2, 0.8]) { ctx.fillStyle = '#0b1424'; ctx.beginPath(); ctx.arc(x + w * u, y, w * 0.085, 0, 7); ctx.fill(); ctx.fillStyle = '#c3cedd'; ctx.beginPath(); ctx.arc(x + w * u, y, w * 0.045, 0, 7); ctx.fill(); } }
const STEPS = [['התקע מחובר, והכבל מזוהה', PP], ['העמדה מזהה רכב', CP], ['העמדה אומרת כמה זרם מותר', CP], ['הרכב מבקש לטעון', CP], ['המגענים נסגרים', CUR]];
function start(ctx, b, s, L, cx) {
  const c = s.cue().s, t = s.t, fs = F(b), wide = isWide(b), st = stateAt(s, t); title(ctx, b, fs, 'לפני הזרם: לחיצת יד');
  const A = wide ? { x: b.x + 14, y: b.y + b.h * 0.16, w: b.w * 0.5, h: b.h * 0.74 } : { x: b.x + 10, y: b.y + fs * 3, w: b.w - 20, h: b.h * 0.42 }, gy = A.y + A.h * 0.9, sw = A.w * 0.15, sh = A.h * 0.66, cw = A.w * 0.56, X = A.x + A.w - cw, pxE = X + cw * 0.01, py = gy - cw * 0.12, px = mix(A.x + A.w * 0.27, pxE, st.plug);
  ctx.strokeStyle = '#4a5f86'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(A.x, gy + cw * 0.085); ctx.lineTo(A.x + A.w, gy + cw * 0.085); ctx.stroke(); car(ctx, X, gy, cw);
  rr(ctx, A.x + 6, gy + cw * 0.085 - sh, sw, sh, 8); ctx.fillStyle = '#e8eef8'; ctx.fill(); rr(ctx, A.x + 6 + sw * 0.18, gy + cw * 0.085 - sh * 0.9, sw * 0.64, sh * 0.2, 4); ctx.fillStyle = '#31435f'; ctx.fill();
  ctx.strokeStyle = '#c3cedd'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(A.x + 6 + sw, gy - sh * 0.42); ctx.bezierCurveTo(A.x + A.w * 0.3, gy + cw * 0.1, px - A.w * 0.1, gy + cw * 0.1, px - 8, py); ctx.stroke(); rr(ctx, px - 13, py - 8, 18, 16, 4); ctx.fillStyle = '#fff'; ctx.fill();
  P.lamp(ctx, A.x + A.w * 0.34, A.y + fs * 1.1, fs, 0, A.w * 0.6);
  const B = wide ? { x: b.x + b.w * 0.55, y: b.y + b.h * 0.2, w: b.w * 0.43, h: b.h * 0.68 } : { x: b.x + 12, y: A.y + A.h + fs * 1.6, w: b.w - 24, h: b.y + b.h - A.y - A.h - fs * 2.2 }, rh = B.h / 5;
  STEPS.forEach(([str, col], k) => { const z = on(t, c[1] + 0.5 + k * 0.8, 0.4), y = B.y + rh * k, r = Math.min(rh * 0.36, fs); rr(ctx, B.x, y + 2, B.w, rh - 5, 9); ctx.fillStyle = `rgba(255,255,255,${0.05 + 0.07 * z})`; ctx.fill(); fade(ctx, mix(0.35, 1, z), () => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(B.x + B.w - r - 9, y + rh / 2 - 1, r, 0, 7); ctx.fill(); text(ctx, String(k + 1), B.x + B.w - r - 9, y + rh / 2 + r * 0.32, r * 1.15, { w: 700, fill: INK }); text(ctx, str, B.x + B.w - r * 2 - 18, y + rh / 2 + fs * 0.32, fs * 1.02, { w: 700, align: 'right', max: B.w - r * 2 - 28 }); }); });
}
// שורות עם שם הפין ומה הוא עושה
function rows(ctx, B, fs, list) { const rh = B.h / list.length; list.forEach(([k, str, col, z], j) => fade(ctx, mix(0.3, 1, z), () => { const y = B.y + rh * (j + 0.5), w = fs * 3.9; rr(ctx, B.x + B.w - w, y - fs * 0.85, w, fs * 1.7, fs * 0.5); ctx.fillStyle = col; ctx.fill(); text(ctx, k, B.x + B.w - w / 2, y + fs * 0.34, fs * 0.95, { w: 700, fill: INK, dir: 'ltr', max: w - 8 }); text(ctx, str, B.x + B.w - w - 9, y + fs * 0.34, fs, { w: 600, align: 'right', max: B.w - w - 12 }); })); }
function pins(ctx, b, s) {
  const c = s.cue().s, t = s.t, fs = F(b), wide = isWide(b); title(ctx, b, fs, 'השקע שברכב: Type 2');
  const a = s.still ? 1 : on(t, c[1] + 0.9, 0.4), n = s.still ? 1 : on(t, c[1] + 2.2, 0.3), e = s.still ? 1 : on(t, c[1] + 3.1, 0.3), q = s.still ? 1 : on(t, c[2] + 2.4, 0.3), q2 = s.still ? 1 : on(t, c[2] + 3.3, 0.3), one = s.still ? 0 : on(t, c[3] + 0.6, 0.5), g = on(t, c[1] + 0.2, 0.3) * (1 - a);
  const R = wide ? Math.min(b.h * 0.36, b.w * 0.2) : Math.min(b.w * 0.3, b.h * 0.215), x = wide ? b.x + b.w * 0.27 : b.x + b.w / 2, y = b.y + fs * 3.2 + R * 0.78;
  P.face(ctx, x, wide ? b.y + b.h * 0.54 : y, R, { fs: fs * 1.05, hi: { L1: Math.max(a, 0.35), L2: mix(Math.max(a, 0.35), 0, one), L3: mix(Math.max(a, 0.35), 0, one), N: Math.max(n, 0.35), PE: Math.max(e, 0.35), CP: Math.max(q, 0.35), PP: Math.max(q2, 0.35) }, base: one > 0.01 ? 0 : 0.35 });
  const B = wide ? { x: b.x + b.w * 0.52, y: b.y + b.h * 0.2, w: b.w * 0.45, h: b.h * 0.7 } : { x: b.x + 12, y: y + R + fs * 1.2, w: b.w - 24, h: b.y + b.h - y - R - fs * 2 };
  rows(ctx, B, fs, [['L1 L2 L3', one > 0.5 ? 'בחד־פאזי: רק L1' : 'שלוש פאזות', PH, a], ['N', 'אפס', NU, n], ['PE', 'הארקה', PE, e], ['CP', 'השיחה בין העמדה לרכב', CP, q], ['PP', 'זיהוי התקע והכבל', PP, q2]]);
}
function pp(ctx, b, s) {
  const c = s.cue().s, t = s.t, fs = F(b), wide = isWide(b), fr = s.free, [ohm, A] = CABLE[fr ? s.x.r : 2], z1 = fr ? 1 : on(t, c[0] + 2.2), z2 = fr ? 1 : on(t, c[1] + 0.5), z3 = fr ? 1 : on(t, c[2] + 0.3), z4 = fr ? 0 : on(t, c[3] + 0.3); title(ctx, b, fs, `קו ${P_P}: נגד בתוך התקע`);
  const w = Math.min(b.w - 16, 720), x = b.x + b.w / 2 - w / 2, y = b.y + fs * 4, h = b.h * (wide ? 0.44 : 0.43), pw = w * 0.34, px = x + w * 0.2, Cx = x + w * 0.6, Cw = w * 0.4, y1 = y + h * 0.3, y2 = y + h * 0.8, f = fs * 0.95;
  // הכבל: העובי לפי הזרם
  const th = [13, 20, 32, 63].indexOf(A) * 5 + 9, r = h * 0.3; ctx.strokeStyle = '#0b1424'; ctx.lineCap = 'butt'; ctx.lineWidth = th + 6; ctx.beginPath(); ctx.moveTo(x - 4, y + h * 0.55); ctx.lineTo(px, y + h * 0.55); ctx.stroke(); ctx.strokeStyle = '#5d7197'; ctx.lineWidth = th; ctx.beginPath(); ctx.moveTo(x - 4, y + h * 0.55); ctx.lineTo(px, y + h * 0.55); ctx.stroke(); text(ctx, 'כבל', x + w * 0.09, y + h * 0.55 - th / 2 - fs * 0.7, f, { w: 700 });
  rr(ctx, px, y, pw, h, 12); ctx.fillStyle = '#31435f'; ctx.fill(); ctx.strokeStyle = '#a9b8cf'; ctx.lineWidth = 2; ctx.stroke(); text(ctx, 'תקע', px + pw / 2, y - fs * 0.5, fs, { w: 700 }); P.panel(ctx, Cx, y, Cw, h, 'רכב', fs);
  const rx = px + pw * 0.42; fade(ctx, mix(0.35, 1, z1), () => { wire(ctx, [[rx, y1], [Cx + Cw * 0.24, y1]], PP, 4); wire(ctx, [[px + 6, y2], [Cx + Cw * 0.24, y2]], PE, 4); wire(ctx, [[rx, y1], [rx, y2]], PP, 4); P.vres(ctx, rx, (y1 + y2) / 2, (y2 - y1) * 0.56); for (const [yy, col] of [[y1, PP], [y2, PE]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px + pw, yy, 6, 0, 7); ctx.fill(); } text(ctx, 'PP', px + pw * 0.8, y1 - fs * 0.55, f, { w: 700, fill: PP, dir: 'ltr' }); text(ctx, 'הארקה', px + pw * 0.66, y2 + fs * 1.2, f, { w: 700, fill: PE, max: pw * 0.6 }); });
  fade(ctx, z3, () => text(ctx, ltr(ohm >= 1000 ? '1.5 kΩ' : `${ohm} Ω`), rx + (y2 - y1) * 0.14 + 7, (y1 + y2) / 2 + f * 0.35, f, { w: 700, fill: '#ffb3a6', align: 'left', dir: 'ltr', max: pw * 0.44 }));
  // המד שברכב
  const mx = Cx + Cw * 0.24, mw = Cw * 0.66, my = y + h * 0.18, mh = h * 0.72; rr(ctx, mx, my, mw, mh, 8); ctx.fillStyle = '#081226'; ctx.fill(); ctx.strokeStyle = PP; ctx.lineWidth = 2; ctx.stroke();
  fade(ctx, z2, () => { text(ctx, 'תקע מחובר', mx + mw / 2, my + mh * 0.27, f, { w: 700, fill: PP, max: mw - 8 }); }); fade(ctx, z3, () => { text(ctx, 'הכבל: עד', mx + mw / 2, my + mh * 0.56, f, { w: 600, max: mw - 8 }); text(ctx, ltr(`${A} A`), mx + mw / 2, my + mh * 0.86, fs * 1.35, { w: 700, fill: CUR, dir: 'ltr' }); });
  // הטבלה
  const ty = y + h + fs * 2.6, n = 4, cw = w / n; text(ctx, 'הנגד שבתקע, והזרם שהכבל יכול לשאת', b.x + b.w / 2, ty, fs, { w: 700, fill: SOFT, max: b.w - 20 });
  CABLE.forEach(([o, a], k) => { const X = x + w - cw * (k + 1), me = a === A && z3 > 0.5; rr(ctx, X + 3, ty + fs * 0.8, cw - 6, fs * 3.5, 9); ctx.fillStyle = me ? CUR : P.NIGHT; ctx.fill(); ctx.strokeStyle = me ? CUR : '#4a5f86'; ctx.lineWidth = 1.5; ctx.stroke(); text(ctx, ltr(o >= 1000 ? '1.5 kΩ' : `${o} Ω`), X + cw / 2, ty + fs * 2.2, fs * 0.95, { w: 600, fill: me ? INK : '#ffb3a6', dir: 'ltr', max: cw - 12 }); text(ctx, ltr(`${a} A`), X + cw / 2, ty + fs * 3.7, fs * 1.1, { w: 700, fill: me ? INK : '#fff', dir: 'ltr' }); });
  fade(ctx, z4, () => pill(ctx, 'התקע מחובר: הרכב לא ייתן לנסוע', b.x + b.w / 2, b.y + b.h - fs * 0.9, fs, { bg: PP, fill: INK, max: b.w - 16 }));
}
// העמדה, התקע והרכב, ומתחתיהם הסקופ
function bridge(ctx, b, s, ttl, { dim, notes = [], q } = {}) {
  const fs = F(b), t = clock(s), L = P.acLayout(b, fs), st = full(s, t), tm = s.still ? t : t; title(ctx, b, fs, ttl);
  const G = P.acBridge(ctx, L.p, fs, { ...st, dim }, s.still ? 0.5 : s.time), c = st.cp;
  if (q) pill(ctx, 'מתח בתקע?', clamp(G.mid, b.x + fs * 4, b.x + b.w - fs * 4), L.lampY, fs, { bg: '#fff', fill: INK, w: 700 }); else P.lamp(ctx, clamp(G.mid, b.x + fs * 4.5, b.x + b.w - fs * 4.5), L.lampY, fs, st.k);
  P.scope(ctx, L.g, fs * 0.92, (u) => full(s, u).cp, tm); P.stateChip(ctx, L.g.x + L.g.w * 0.79, L.g.y - fs * 0.45, fs, c, L.g.w * 0.42);
  for (const [z, str, x, y, col = '#fff'] of notes) fade(ctx, z, () => pill(ctx, str, clamp(L.p.x + L.p.w * x, b.x + 90, b.x + b.w - 90), L.g.y + L.g.h * y, fs * 0.95, { bg: col, fill: INK, max: b.w - 20 }));
  return { L, G, st };
}
const t4 = (s, a, z) => (s.free ? 0 : s.still ? 0 : band(s.t, a, z));
function cpS(ctx, b, s) { const c = s.cue().s; bridge(ctx, b, s, s.t > c[2] + 1 ? `על קו ${C_P}, 12 וולט יורדים ל־9` : `על קו ${C_P} יש 12 וולט`, { dim: { power: 0.35, cp: 1 }, notes: [[t4(s, c[3] + 0.4, 99), 'העמדה יודעת: מחובר רכב', 0.55, 0.62, CP]] }); }
function ask(ctx, b, s) { bridge(ctx, b, s, 'מחובר. יש כבר מתח בתקע?', { q: true }); }
function pwm(ctx, b, s) {
  const c = s.cue().s, t = s.t, fs = F(b), wide = isWide(b), fr = s.free, D = fr ? s.x.d ?? D0 : D0, run = fr || t > c[0] + 1.9, zw = fr ? 1 : on(t, c[1] + 0.3), za = fr ? 1 : on(t, c[1] + 4.6), zd = fr ? 0 : t4(s, c[2] + 0.3, c[3] - 0.3), zb = fr ? 1 : on(t, c[3] + 0.3), q = limits(s);
  title(ctx, b, fs, !run ? 'העמדה מוכנה' : zb > 0.5 ? `הרכב לוקח עד ${Math.round(q.min)} אמפר` : 'רוחב הפולס: כמה זרם מותר');
  const g = wide ? { x: b.x + 12, y: b.y + fs * 4, w: b.w * 0.54, h: b.h - fs * 5 } : { x: b.x + 8, y: b.y + fs * 4, w: b.w - 16, h: b.h * 0.42 }, hi = cpHigh(true, false), at = () => ({ hi, lo: run ? -12 : hi, pwm: run, duty: D, name: 'B' }), K = P.scope(ctx, g, fs, at, 3.2, { win: 2.4, marks: [12, 9, 0, -12], mute: true });
  text(ctx, run ? `קו ${C_P}: אלף פעמים בשנייה` : `קו ${C_P}: תשעה וולט, קבוע`, g.x + g.w / 2, g.y - fs * 0.6, fs, { w: 700, fill: CP });
  const T = K.W / 3, x0 = K.x0 + T, yb = K.Y(4.3); if (run) fade(ctx, zw, () => { ctx.fillStyle = 'rgba(255,211,77,.22)'; ctx.fillRect(x0, K.Y(hi), T * D / 100, K.Y(0) - K.Y(hi)); arrow(ctx, x0 + T * D / 200, yb, x0 + T * D / 100, yb, CUR, 2.5, 8); arrow(ctx, x0 + T * D / 200, yb, x0, yb, CUR, 2.5, 8); const bx = clamp(x0 + T * D / 200, g.x + 80, g.x + g.w - 80); pill(ctx, za > 0.5 ? `${ltr(`${D}%`)} מהזמן: ${Math.round(dutyAmps(D))} אמפר` : `${ltr(`${D}%`)} מהזמן`, bx, K.Y(-4.2), fs, { bg: CUR, fill: INK, w: 700 }); });
  fade(ctx, zd, () => { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; rr(ctx, x0 + T * D / 100 - 3, K.Y(-12) - 9, T * (1 - D / 100) + 6, 18, 8); ctx.stroke(); });
  const B = wide ? { x: b.x + b.w * 0.6, y: b.y + b.h * 0.24, w: b.w * 0.37, h: b.h * 0.6 } : { x: b.x + 12, y: g.y + g.h + fs * 1.4, w: b.w - 24, h: b.y + b.h - g.y - g.h - fs * 2 }, n = 3, rh = B.h / n;
  if (zd > 0.01) fade(ctx, zd, () => { const y = B.y + B.h / 2; P.diode(ctx, B.x + B.w / 2, y - fs * 1.6, 13); wire(ctx, [[B.x + B.w / 2 - 60, y - fs * 1.6], [B.x + B.w / 2 - 14, y - fs * 1.6]], CP, 3); wire(ctx, [[B.x + B.w / 2 + 12, y - fs * 1.6], [B.x + B.w / 2 + 60, y - fs * 1.6]], CP, 3); text(ctx, 'דיודה ברכב', B.x + B.w / 2, y + fs * 0.6, fs * 1.05, { w: 700 }); text(ctx, 'למטה נשאר מינוס 12: זה רכב', B.x + B.w / 2, y + fs * 2.2, fs, { w: 600, fill: CP, max: B.w }); });
  fade(ctx, zb, () => [['עמדה', CP], ['כבל', PP], ['מטען הרכב', NU]].forEach(([nm, col], k) => { const y = B.y + rh * (k + 0.5), a = q.a[k], me = a === q.min, lw = fs * 5.2, W = B.w - lw - fs * 3.2; text(ctx, nm, B.x + B.w, y + fs * 0.35, fs, { w: 700, fill: me ? '#fff' : SOFT, align: 'right', max: lw - 6 }); rr(ctx, B.x + fs * 3.2, y - fs * 0.6, W, fs * 1.2, fs * 0.6); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); const w = Math.max(fs, W * a / 52); rr(ctx, B.x + fs * 3.2 + W - w, y - fs * 0.6, w, fs * 1.2, fs * 0.6); ctx.fillStyle = me ? CUR : col; ctx.globalAlpha *= me ? 1 : 0.55; ctx.fill(); ctx.globalAlpha /= me ? 1 : 0.55; text(ctx, amps(a), B.x + fs * 1.5, y + fs * 0.35, fs * 1.05, { w: 700, fill: me ? CUR : '#fff', dir: 'ltr' }); }));
}
function close(ctx, b, s) { const c = s.cue().s, t = clock(s), st = stateAt(s, t); bridge(ctx, b, s, st.i > 0.5 ? 'הסוללה נטענת' : st.k > 0.5 ? 'המגענים נסגרו: יש מתח בתקע' : st.s2 > 0.5 ? 'הרכב מבקש: 6 וולט' : st.plug < 0.5 ? 'מנותק' : 'מחובר, ועדיין אין מתח', { notes: [[t4(s, c[1] + 0.3, c[2] - 0.2), 'שישה וולט: "אני רוצה לטעון"', 0.55, 0.62, CP]] }); }
function stop(ctx, b, s) { const c = s.cue().s, st = stateAt(s, s.t); bridge(ctx, b, s, st.lock < 0.5 ? 'התקע משוחרר' : st.k < 0.5 ? 'המגענים נפתחו: אין מתח בתקע' : st.s2 < 0.5 ? `קו ${C_P} חזר ל־9 וולט` : st.i < 0.5 ? 'הזרם נעצר' : 'סיום, בסדר הפוך', { notes: [[t4(s, c[2] + 1.4, c[2] + 4.4), 'נפתחו בלי זרם, ולכן בלי ניצוץ', 0.55, 0.62]] }); }
function fault(ctx, b, s) { const st = full(s, clock(s)), n = st.fault; bridge(ctx, b, s, n === 'short' ? 'קצר להארקה: 0 וולט' : n === 'diode' ? 'דיודה תקולה: חסר מינוס 12' : n === 'open' ? `חוט ${C_P} קרוע: שנים עשר וולט` : 'טעינה רגילה', { notes: [] }); }

const DEF = {
  order: ORDER, cues: CUES, hold: { ask: 0.5, start: 1.2, close: 2, stop: 1.5, fault: 2 }, stillAt: { start: 1, pins: 0.8, pp: 1, cp: 1, ask: 1, pwm: 1, close: 1, stop: 0.72, fault: 0.45 },
  act: (s, c) => {
    const go = (x) => { const was = s.free ? { ...s.x } : { plug: 1, req: 1, r: 2 }; s.goFree(); s.playing = !s.still; s.x = { ...was, warn: 0, t0: s.time, ...x(was) }; return true; }, m = s.mode;
    if (m === 'pp' && /^r\d$/.test(c)) return go(() => ({ r: +c[1] }));
    if (m === 'pwm' && c === 'obc') return go((w) => ({ obc: w.obc ? 0 : 1, d: w.d ?? D0 }));
    if (m === 'fault' && FAULT[c]) return go(() => ({ f: c }));
    if (m === 'close' && c === 'plug') return go((w) => (w.req && w.plug ? { warn: 1, t0: s.x.t0 } : { plug: w.plug ? 0 : 1, pp: w.plug ? 1 : 0, req: 0, was: 0 }));
    if (m === 'close' && c === 'req') return go((w) => ({ plug: 1, pp: w.plug, req: w.req ? 0 : 1, was: w.req ? 1 : 0 }));
    return ['r0', 'r1', 'r2', 'r3', 'obc', 'short', 'diode', 'open', 'plug', 'req'].includes(c);
  },
  scenes: { start, pins, pp, cp: cpS, ask, pwm, close, stop, fault },
};
export class Battery extends Player {
  constructor(still) { super(DEF, still); }
  seek(m, t) { this.start(m); this.t = Math.min(t, this.len()); this.playing = false; }
  // המחוון: רוחב הפולס, 10 עד 85 אחוזים
  command(c) { if (!c.startsWith('a:')) return super.command(c); if (this.mode !== 'pwm') return; const x = this.x; this.goFree(); this.x = { ...x, d: Math.round(10 + clamp(+c.slice(2) / 360, 0, 1) * 75), t0: this.time }; }
}
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export const sceneLen = (m) => CUES[m].dur + (DEF.hold[m] ?? 1.2);
export { layout };
