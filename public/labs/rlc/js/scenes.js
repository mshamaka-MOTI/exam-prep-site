// מתח וזרם בנגד, בסליל ובקבל: מקור מתח ישר (סוללה ומתג). שבע סצנות, לפי קטעי ההסבר הקולי (cues.js). ציור מקורי לאתר מוטיטק. החישוב והמקורות: model.js.
// הזמן (s.a) נמדד ביחידות של קבוע הזמן של הרכיב: L/R בסליל, R·C בקבל. המתג נסגר ב־T0.
import { frame, layout } from '../../resolver/js/core.js';
import { CUR, COL, NAME, P, part, volt, wire, coilPath, dots, current, meterA, plot, legend, tag, battery, toggle, GAP, clamp, ease, mix, rr, text, pill, fade, INK, SOFT } from './parts.js';
import { TAU, dc, step, rounded, V0, MS, IMAX } from './model.js';
import { on, V, ltr, F, isWide, title, split, loopGeo, loopDraw, eq, path, lin, Player } from './story.js';
import { CUES } from './cues.js';
const PI = Math.PI, volts = (x) => ltr(`${V(x * V0)} V`), amps = (x) => ltr(`${(x * IMAX).toFixed(2)} A`);
export const ORDER = ['loop', 'res', 'ask', 'coil', 'cap', 'all', 'car'];
export const INFO = {
  loop: ['לפני שסוגרים את המתג', 'מתח יש, זרם אין', 'מתח הוא הפרש בין שתי נקודות, והוא לא זורם. כשהמתג פתוח אין זרם, וכל מתח הסוללה נמצא בין שני הקצוות של המתג.'],
  res: ['בנגד: יחד', 'מתח = זרם × התנגדות', 'המתח והזרם מופיעים יחד, מיד. הנגד לא מאט את הזרם: כל מה שנכנס, יוצא. האנרגיה הופכת לחום.'],
  ask: ['נחשו', 'סליל וסוללה', 'סוגרים את המתג. מי מופיע קודם בסליל: המתח או הזרם?'],
  coil: ['בסליל: המתח קודם', 'הזרם עולה בהדרגה', 'הסליל מתנגד לשינוי בזרם. ברגע הסגירה כל המתח עליו והזרם אפס. בסוף הזרם קבוע, והמתח עליו אפס.'],
  cap: ['בקבל: הזרם קודם', 'המתח עולה בהדרגה', 'ברגע הסגירה הקבל ריק: הזרם חזק והמתח עליו אפס. הקבל מתמלא, הזרם דועך, והוא נשאר טעון גם כשהמתג נפתח.'],
  all: ['שלושתם יחד', 'נגד, סליל וקבל בטור', 'קודם מופיע המתח על הסליל, אחר כך עולים הזרם והמתח על הנגד, ובסוף כל המתח על הקבל. בכל רגע הסכום שווה למתח הסוללה.'],
  car: ['וברכב?', 'סליל הצתה וקבל במהפך', 'בסליל ההצתה הזרם צריך זמן לעלות. את הקבל הריק שבמהפך טוענים קודם דרך נגד.'],
};
// T0: סגירת המתג. TW: אורך הציר. בסליל עד 60 אלפיות שנייה, בקבל עד 300, ובמעגל השלם עד 250
const KIND = { res: 'R', ask: 'L', coil: 'L', cap: 'C' }, T0 = 0.5, TW = { res: 4, ask: T0 + 6, coil: T0 + 6, cap: T0 + 300 / MS.C, all: T0 + 25 }, TIMED = ['coil', 'cap', 'all'], END = (s) => TW[s.mode];
const ms = (s) => Math.max(0, Math.round((s.a - T0) * (s.mode === 'cap' ? MS.C : MS.L)));
// רכיב אחד ברגע T. נגד גדול פי k: הזרם קטן פי k. open: הרגע שבו פתחו את המתג (רק בקבל)
function now(kind, T, k = 1, open = Infinity) {
  if (kind === 'R') { const z = T >= 0 ? 1 : 0; return { i: z / k, v: z, moved: Math.max(0, T) / k }; }
  const o = T > open, d = dc(kind, Math.min(T, open), k); return o ? { ...d, i: 0 } : d;
}
export const UI = {
  ask: { opts: [['המתח', true], ['הזרם', false]], right: 'נכון. המתח מופיע מיד, והזרם עולה אחריו בהדרגה. לחצו על המשך כדי לראות למה.', wrong: 'בסליל זה הפוך: המתח מופיע מיד, והזרם עולה אחריו בהדרגה. לחצו על המשך כדי לראות למה.' },
  buttons: (s) => {
    const again = ['again', 'לסגור שוב את המתג'], big = (n) => ['big', `${n} גדול פי 2`, s.x.k === 2];
    return { res: [again, big('נגד')], coil: [again, big('סליל')], cap: [again, big('קבל'), ['open', s.x.open === undefined ? 'לפתוח את המתג' : 'המתג פתוח', s.x.open !== undefined]], all: [again] }[s.mode] ?? [];
  },
  slider: (s) => (TIMED.includes(s.mode) ? { label: 'הזיזו את הזמן', value: Math.round(s.a / END(s) * 360), say: `${ms(s)} אלפיות שנייה` } : null),
  note: (s) => {
    if (!s.free) return ''; const two = s.x.k === 2;
    if (s.mode === 'res') return two ? 'נגד גדול פי 2: אותו מתח, וחצי מהזרם.' : 'בנגד, המתח והזרם מופיעים יחד, מיד.';
    if (s.mode === 'coil') return two ? 'סליל גדול פי 2: הזרם עולה לאט פי 2, אל אותו ערך.' : 'המתח על הסליל יורד, והזרם עולה עד שהוא קבוע.';
    if (s.mode === 'cap') return s.x.open !== undefined ? 'המתג נפתח: אין זרם, והקבל נשאר טעון במתח שהגיע אליו.' : two ? 'קבל גדול פי 2: הטעינה אורכת פי 2, אל אותו מתח.' : 'המתח על הקבל עולה, והזרם דועך לאפס.';
    return s.mode === 'all' ? 'הזיזו את הזמן ועקבו אחרי הסכום: הוא תמיד שווה למתח הסוללה.' : '';
  },
  formula: (s) => ({ res: 'U = I · R', coil: 'τ = L / R', cap: 'τ = R · C', all: 'U = u<sub>R</sub> + u<sub>L</sub> + u<sub>C</sub>' })[s.mode] ?? '',
  still: ['coil', 99],
};
// שם הרכיב, והמתח עליו לידו באותה שורה
function nameV(ctx, name, val, x, y, fs, col, show = 1) { const d = show * fs * 1.5; text(ctx, name, x + d, y, fs * 0.95, { w: 700, fill: col }); fade(ctx, show, () => text(ctx, val, x + d - fs * 1.15, y, fs * 0.95, { w: 700, fill: col, align: 'right', dir: 'ltr' })); }
/* ---------------- לפני שסוגרים ---------------- */
function loop(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), p = { x: b.x + 8 + fs, y: b.y + fs * 4, w: b.w - 16 - fs, h: b.h - fs * 6.4 }, G = loopGeo(p, fs, true), bw = Math.min(G.w * 0.12, 34), up = Math.min(G.sw.w * 0.8, 46), vs = on(t, c[1] + 2.4), q = on(t, c[3]), w1 = on(t, c[1]) * (1 - on(t, c[2])), w2 = on(t, c[2]) * (1 - on(t, c[2] + 3.2)), w3 = on(t, c[2] + 3.4) * (1 - q), y = b.y + b.h - fs * 1.1;
  loopDraw(ctx, G, fs, { i: 0, mv: 0, ch: 0, show: 0, source: () => battery(ctx, G.x, G.y + G.h / 2, bw, G.h * 0.5) }); toggle(ctx, G.sw.x, G.y, G.sw.w, 0);
  // כל רכיב נדלק כשאומרים את שמו
  const nm = (k, x, yy, str, col, al = 'center') => { const z = s.still ? 0 : Math.max(0, 1 - Math.abs(t - c[0] - 1.5 - k * 0.6) / 0.5); text(ctx, str, x, yy, fs * (1.05 + 0.25 * z), { w: 700, fill: col, align: al }); };
  nm(0, G.x + bw / 2 + 8, G.y + G.h / 2 + fs * 0.35, 'סוללה', '#fff', 'left'); nm(1, G.sw.x, G.y + fs * 1.9, 'מתג', '#fff'); nm(2, G.q.R.x, G.y + fs * 2.1, NAME.R, COL.R); nm(3, G.x + G.w - G.len * 0.2, G.q.L.y + fs * 0.35, NAME.L, COL.L, 'right'); nm(4, G.q.C.x, G.y + G.h - G.len * 0.62, NAME.C, COL.C);
  text(ctx, ltr('12 V'), G.x - bw / 2 - 7, G.y + G.h / 2 + fs * 0.35, fs * 0.95, { w: 700, align: 'right', dir: 'ltr' });
  fade(ctx, vs, () => { const Q = { x: G.sw.x, y: G.y, a: 0, len: G.sw.w }; volt(ctx, Q, 1, { side: -1, off: up, col: '#fff', fs }); text(ctx, ltr('12 V'), G.sw.x - G.sw.w / 2 - 8, G.y - up + fs * 0.35, fs, { w: 700, dir: 'ltr', align: 'right' }); });
  title(ctx, b, fs, 'המתג פתוח'); const say = (z, str, bg) => fade(ctx, z, () => pill(ctx, str, cx, y, fs, { bg, fill: INK, max: b.w - 16 }));
  say(w1, 'אין זרם. מתח יש, על המתג הפתוח', '#fff'); say(w2, 'מתח: הפרש בין שתי נקודות', '#fff'); say(w3, 'זרם: מטען שזורם במעגל סגור', CUR); say(q, 'מי מופיע קודם: המתח או הזרם?', '#fff');
}
/* ---------------- סוללה, מתג ורכיב אחד. לסליל ולקבל יש גם נגד בטור ---------------- */
function dcScene(ctx, b, s) {
  const kind = KIND[s.mode], ask = s.mode === 'ask', { s: c } = s.cue(), t = s.t, fs = F(b), { pic, gr } = split(b, fs, 0.5), k = s.x.k ?? 1, T = s.a - T0, TT = TW[s.mode], open = s.free ? s.x.open : kind === 'C' && t > c[4] + 0.9 ? TT - T0 : undefined, op = open !== undefined && T >= open, d = now(kind, T, k, open), sh = ask ? 0 : 1, free = s.free, live = T >= 0 && !op;
  const w = Math.min(pic.w * 0.64, pic.h * 1.35), h = Math.min(pic.h * 0.7, w * 0.72), x = pic.x + pic.w / 2 - w / 2 + (kind === 'L' ? -w * 0.02 : 0), y = pic.y + pic.h * 0.53 - h / 2, len = h * 0.52, q = { x: x + w, y: y + h / 2, a: PI / 2, len }, qr = { x: x + w * 0.68, y, a: 0, len: Math.min(w * 0.2, h * 0.34) }, g = len * GAP / 2, sx = x + w * 0.26, sw = w * 0.17, bw = Math.min(w * 0.13, 34), two = kind !== 'R';
  const P0 = [[x, y + h / 2], [x, y], [x + w, y]], P1 = [[x + w, y + h], [x, y + h], [x, y + h / 2]], body = kind === 'L' ? coilPath(q) : [[x + w, q.y]], track = kind === 'C' ? [[x + w, q.y + g], [x + w, y + h], [x, y + h], [x, y], [x + w, y], [x + w, q.y - g]] : [...P0, ...body, ...P1];
  if (kind === 'C') wire(ctx, track); else { const e = len / 2; wire(ctx, [...P0, P(q, -e, 0)]); wire(ctx, [P(q, e, 0), ...P1]); }
  if (two) part(ctx, 'R', qr, { i: d.i * 0.8 }); part(ctx, kind, q, { i: d.i, charge: d.v });
  dots(ctx, track, d.moved * 46, { closed: kind !== 'C', gap: 22, r: 4, show: live || T < 0 ? 1 : 0.55 }); toggle(ctx, sx, y, sw, live ? 1 : 0); battery(ctx, x, y + h / 2, bw, h * 0.5);
  text(ctx, ltr('12 V'), x - bw * 0.5 - 8, y + h / 2 + fs * 0.35, fs, { w: 700, align: 'right', dir: 'ltr' }); text(ctx, 'מתג', sx, y + fs * 1.5, fs * 0.95, { w: 600, fill: SOFT });
  // הרכיב: פס מתח ומספר
  const off = kind === 'L' ? len * 0.3 : kind === 'R' ? len * 0.42 : len * 0.68, vx = x + w - off - fs * 0.9; volt(ctx, q, d.v, { side: 1, off, col: COL[kind], fs, show: sh });
  text(ctx, NAME[kind], x + w + (kind === 'L' ? len * 0.24 : 9), kind === 'L' ? y - fs * 0.5 : kind === 'R' ? q.y - len / 2 - fs * 0.4 : q.y - g - fs * 1.1, fs * 1.05, { w: 700, fill: COL[kind], align: kind === 'L' ? 'center' : 'left' });
  if (ask) fade(ctx, on(t, c[1] + 2), () => { text(ctx, 'מתח?', vx, q.y - fs * 0.5, fs * 1.15, { w: 700, fill: COL.L, align: 'right' }); text(ctx, 'זרם?', vx, q.y + fs * 1.2, fs * 1.15, { w: 700, fill: CUR, align: 'right' }); });
  else text(ctx, volts(d.v), vx, q.y + fs * 0.35, fs * 1.1, { w: 700, fill: COL[kind], align: 'right', dir: 'ltr' });
  // הנגד שבטור: המתח עליו הוא כל מה שנשאר
  if (two) { const r = free ? 1 : ask ? 0 : on(t, kind === 'L' ? c[2] + 1 : c[1] + 2.4), ro = qr.len * 0.42, vr = live ? 1 - d.v : 0; nameV(ctx, NAME.R, r ? volts(vr) : '', qr.x, y - qr.len * 0.17 - fs * 0.6, fs, COL.R, r); volt(ctx, qr, vr, { side: 1, off: ro, col: COL.R, fs: fs * 0.8, show: r }); }
  if (!ask) { const ib = kind === 'R' && !free ? on(t, c[1]) * (1 - on(t, c[2])) : 0; current(ctx, x + w * 0.5, y + h + fs * 1.2, PI, d.i, w * 0.42); fade(ctx, 1 - ib, () => { text(ctx, 'זרם', x + w * 0.5 + 3, y + h - fs * 0.6, fs, { w: 700, fill: CUR, align: 'left' }); text(ctx, amps(d.i), x + w * 0.5 - 3, y + h - fs * 0.6, fs, { w: 700, fill: CUR, align: 'right', dir: 'ltr' }); });
    fade(ctx, ib, () => { const r = fs * 1.05; meterA(ctx, x + w * 0.7, y, r, amps(d.i), fs * 0.92); meterA(ctx, x + w * 0.7, y + h, r, amps(d.i), fs * 0.92); text(ctx, 'נכנס', x + w * 0.7, y - fs * 1.3, fs, { w: 700, fill: CUR }); text(ctx, 'יוצא', x + w * 0.7, y + h - fs * 1.2, fs, { w: 700, fill: CUR }); }); }
  if (kind === 'R') fade(ctx, d.i * (free ? 1 : on(t, c[2] + 2.4)), () => { const hx = x + w + len * 0.3, z = s.still ? 0 : s.time * 3; ctx.strokeStyle = '#ff9d6b'; ctx.lineWidth = 2.5; for (let j = 0; j < 3; j++) { ctx.beginPath(); for (let m = 0; m <= 16; m++) { const X = hx + j * 9 + 3 * Math.sin(m * 0.8 + z), Y = q.y + len * 0.3 - m * len * 0.6 / 16; m ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke(); } text(ctx, 'חום', hx + 9, q.y + len * 0.3 + fs * 1.5, fs, { w: 700, fill: '#ff9d6b' }); });
  title(ctx, b, fs, ask ? 'סליל ונגד בטור' : op ? 'המתג נפתח: הקבל נשאר טעון' : free && k === 2 ? { R: 'נגד גדול פי 2: חצי מהזרם', L: 'סליל גדול פי 2: לאט יותר', C: 'קבל גדול פי 2: לאט יותר' }[kind] : { R: 'בנגד: המתח והזרם יחד', L: 'בסליל: המתח קודם', C: 'בקבל: הזרם קודם' }[kind]);
  const f = (key, kk, o) => (u) => now(kind, u * TT - T0, kk, o)[key], A = { V: 1, I: 0.82 };
  legend(ctx, gr.x, gr.y - fs * 0.55, gr.w, [[`מתח על ה${NAME[kind]}`, COL[kind]], ['זרם', CUR]], fs);
  const K = plot(ctx, gr, [{ f: (u) => A.V * f('v', k, open)(u), col: COL[kind], lw: 4, show: sh }, { f: (u) => A.I * f('i', k, open)(u), col: CUR, lw: 3, show: sh }], clamp(s.a / TT, 0, 1), { base: 'zero', fs, axis: { R: 'זמן', L: 'זמן, עד 60 אלפיות שנייה', C: 'זמן, עד 300 אלפיות שנייה' }[kind] });
  if (k === 2) for (const [key, col, a] of [['v', COL[kind], A.V], ['i', CUR, A.I]]) { ctx.save(); ctx.globalAlpha *= 0.5; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); for (let j = 0; j <= 300; j++) { const u = j / 300, Y = K.Y(a * f(key, 1)(u)); j ? ctx.lineTo(K.X(u), Y) : ctx.moveTo(K.X(u), Y); } ctx.stroke(); ctx.restore(); }
  const x0 = K.X(T0 / TT); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x0, gr.y + 6); ctx.lineTo(x0, K.y0); ctx.stroke(); ctx.setLineDash([]); text(ctx, 'סגירה', x0 - 4, K.y0 + fs * 1.25, fs * 0.9, { fill: '#fff', align: 'left', w: 700 });
  const N = (a, z, str, col, u = 0.66, v = 0.46) => fade(ctx, free ? 0 : on(t, a) * (1 - on(t, z)), () => tag(ctx, gr, str, gr.x + gr.w * u, gr.y + gr.h * v, fs, { bg: col, fill: INK }));
  if (ask) N(c[1], 99, 'מי מופיע קודם: המתח או הזרם?', '#fff', 0.55);
  if (kind === 'R') { N(c[0] + 3, c[1] - 0.1, 'מופיעים יחד, מיד', '#fff', 0.6, 0.5); N(c[1] + 0.3, c[2] - 0.1, 'הזרם לא נחלש ולא מאט', CUR, 0.6, 0.5); N(c[2] + 0.4, 99, 'המתח נופל על הנגד', COL.R, 0.6, 0.5); }
  if (kind === 'L' && !ask) { N(c[0] + 1.6, c[1] - 0.1, 'כל המתח על הסליל, והזרם אפס', COL.L); N(c[1] + 0.3, c[2] - 0.1, 'הזרם עולה בהדרגה', CUR, 0.66, 0.6); N(c[3] + 0.4, 99, 'הזרם קבוע, המתח אפס', CUR, 0.6, 0.55); }
  if (kind === 'C') { N(c[1] + 2, c[2] - 0.1, 'זרם חזק, מתח אפס', CUR); N(c[2] + 2.6, c[3] - 0.1, 'המטען לא חוצה את הרווח', COL.C); N(c[3] + 2.6, c[4], 'הקבל מלא, הזרם אפס', COL.C, 0.6, 0.55); N(c[4] + 1.2, 99, 'אין זרם, אבל המתח נשאר', '#ffb4a8', 0.6, 0.55); }
}
/* ---------------- שלושתם יחד ---------------- */
function all(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), wide = isWide(b), fr = s.free, T = s.a - T0, v = step(T), M = T >= 0 ? 1 : 0, r = rounded({ R: v.R * V0, L: v.L * V0, C: v.C * V0, S: V0 * M }), sm = fr ? 1 : on(t, c[5]), WU = clamp(s.a / 0.9, 6, TW.all), oR = fr ? 1 : on(t, c[2]), oC = fr ? 1 : on(t, c[3]);
  const top = b.y + fs * 2.4, H = b.h - fs * 2.4, pic = wide ? { x: b.x + b.w * 0.56 + fs * 1.6, y: top, w: b.w * 0.43 - fs * 1.6, h: H * 0.74 } : { x: b.x + 8 + fs, y: top, w: b.w - 16 - fs, h: H * 0.45 }, gr = wide ? { x: b.x + 12, y: top + fs * 1.6, w: b.w * 0.54, h: H - fs * 3 } : { x: b.x + 10, y: top + H * 0.45 + fs * 1.6, w: b.w - 20, h: H * 0.55 - fs * 6.2 };
  title(ctx, b, fs, T < 0 ? 'שלושתם באותו מעגל' : T < 0.03 ? 'קודם: המתח על הסליל' : T < 2.1 ? 'הזרם עולה, ואיתו המתח על הנגד' : T < 9 ? 'הזרם יורד: המתח על הסליל מתהפך' : 'בסוף: כל המתח על הקבל');
  const G = loopGeo(pic, fs, true), bw = Math.min(G.w * 0.12, 30), vl = (x, y, a, col, al = 'center') => text(ctx, ltr(`${V(a)} V`), x, y, fs * 0.95, { w: 700, fill: col, align: al, dir: 'ltr' });
  loopDraw(ctx, G, fs * 0.9, { i: v.i, mv: v.moved * 1.6, ch: v.C, v, show: M, source: () => battery(ctx, G.x, G.y + G.h / 2, bw, G.h * 0.5) }); toggle(ctx, G.sw.x, G.y, G.sw.w, M);
  text(ctx, ltr('12 V'), G.x - bw / 2 - 6, G.y + G.h / 2 + fs * 0.35, fs * 0.9, { w: 700, align: 'right', dir: 'ltr' }); nameV(ctx, NAME.R, ltr(`${V(r.R)} V`), G.q.R.x, G.y - G.len * 0.3, fs, COL.R, M); text(ctx, NAME.L, G.x + G.w + 7, G.q.L.y - G.len * 0.74, fs * 0.9, { w: 700, fill: COL.L, align: 'left' }); text(ctx, NAME.C, G.q.C.x + G.len * 0.34, G.y + G.h + fs * 1.5, fs * 0.9, { w: 700, fill: COL.C, align: 'left' });
  if (M) { vl(G.x + G.w - G.len * 0.34 - fs * 0.9, G.q.L.y + fs * 0.35, r.L, COL.L, 'right'); vl(G.q.C.x + G.len * 0.34 + fs * 2.3, G.y + G.h + fs * 1.5, r.C, COL.C, 'left'); }
  text(ctx, 'זרם', G.x + G.w * 0.27 + 2, G.y + G.h + fs * 1.5, fs * 0.95, { w: 700, fill: CUR, align: 'left' }); text(ctx, amps(v.i), G.x + G.w * 0.27 - 2, G.y + G.h + fs * 1.5, fs * 0.95, { w: 700, fill: CUR, align: 'right', dir: 'ltr' });
  legend(ctx, gr.x, gr.y - fs * 0.55, gr.w, [['סליל', COL.L], ['נגד', COL.R, oR], ['קבל', COL.C, oC], ['זרם', CUR, 1, [5, 4]]], fs * 0.92);
  const f = (k) => (u) => step(u * WU - T0)[k], K = plot(ctx, gr, [{ f: (u) => 0.62 * f('i')(u), col: CUR, lw: 2.5, dash: [6, 4] }, { f: f('R'), col: COL.R, lw: 3.5, show: oR }, { f: f('L'), col: COL.L, lw: 3.5 }, { f: f('C'), col: COL.C, lw: 3.5, show: oC }], clamp(s.a / WU, 0, 1), { base: 'zero', neg: 0.17, fs, axis: `זמן, עד ${Math.round((WU - T0) * MS.L / 5) * 5} אלפיות שנייה` });
  const B = wide ? { x: pic.x, y: top + H * 0.77, w: pic.w } : { x: b.x + 8, y: gr.y + gr.h + fs * 0.4, w: b.w - 16 }, sg = (z) => (z < 0 ? '−' : '+'), ab = (z) => Math.abs(z).toFixed(1);
  fade(ctx, M * mix(0.75, 1, sm), () => { text(ctx, 'נגד, סליל וקבל, ביחד כמו הסוללה', B.x + B.w / 2, B.y + fs * 1.5, fs, { w: 700, fill: mix(0, 1, sm) > 0.5 ? '#fff' : SOFT, max: B.w }); eq(ctx, B, [[ab(r.R), COL.R], [sg(r.L), '#fff'], [ab(r.L), COL.L], ['+', '#fff'], [ab(r.C), COL.C], ['=', '#fff'], [`${V(r.S)} V`, '#fff']], B.y + fs * 3.3, fs * 1.4); });
}
/* ---------------- ברכב ---------------- */
function plug(ctx, x, y, h, spark) { const w = h * 0.3; rr(ctx, x - w * 0.28, y - h * 0.5, w * 0.56, h * 0.42, 4); ctx.fillStyle = '#eef3fb'; ctx.fill(); rr(ctx, x - w * 0.55, y - h * 0.1, w * 1.1, h * 0.16, 2); ctx.fillStyle = '#c3cedd'; ctx.fill(); rr(ctx, x - w * 0.38, y + h * 0.06, w * 0.76, h * 0.22, 2); ctx.fillStyle = '#8fa0b8'; ctx.fill(); ctx.strokeStyle = '#c3cedd'; ctx.lineWidth = Math.max(2.5, h * 0.035); ctx.beginPath(); ctx.moveTo(x, y + h * 0.28); ctx.lineTo(x, y + h * 0.35); ctx.moveTo(x + w * 0.34, y + h * 0.28); ctx.lineTo(x + w * 0.34, y + h * 0.47); ctx.lineTo(x - w * 0.1, y + h * 0.47); ctx.stroke(); fade(ctx, spark * 2.5, () => { ctx.fillStyle = '#bfe3ff'; ctx.beginPath(); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, r = h * (k % 2 ? 0.05 : 0.17); ctx.lineTo(x + r * Math.cos(a), y + h * 0.41 + r * Math.sin(a)); } ctx.fill(); }); }
function ignition(ctx, b, fs, t, c) {
  const { pic, gr } = split(b, fs, 0.46), t0 = c[0] + 2.2, tc = 6.2, z = Math.max(0, t - t0), ph = z % tc, n = t < t0 ? -1 : ph, ON = 0.8, OFF = 3.7, cur = (u) => (u < ON || u > OFF ? 0 : 1 - Math.exp(-(u - ON) / 1.5)), i = n < 0 ? 0 : cur(n), sp = n > OFF ? Math.exp(-(n - OFF) * 0.9) : 0, closed = n >= ON && n <= OFF;
  title(ctx, b, fs, 'סליל הצתה'); const len = Math.min(pic.w * 0.27, pic.h * 0.42), y = pic.y + pic.h * 0.52, x = pic.x + pic.w * 0.44, q = { x, y, a: 0, len }, bx = pic.x + pic.w * 0.12, px = pic.x + pic.w * 0.86, yb = pic.y + pic.h * 0.88, hp = Math.min(pic.h * 0.52, 170);
  wire(ctx, [[bx, y], [x - len / 2, y]]); wire(ctx, [[x + len / 2, y], [x + len * 0.72, y], [x + len * 0.72, yb], [bx, yb], [bx, y]]); part(ctx, 'L', q, { i: i * 0.9 }); dots(ctx, [[bx, y], ...coilPath(q), [x + len * 0.72, y], [x + len * 0.72, yb], [bx, yb], [bx, y]], n < 0 ? 0 : 60 * (Math.min(n, OFF) > ON ? (Math.min(n, OFF) - ON) - 1.5 * (1 - Math.exp(-(Math.min(n, OFF) - ON) / 1.5)) : 0), { closed: true, show: i > 0.01 ? 1 : 0.5 });
  battery(ctx, bx, (y + yb) / 2, 28, (yb - y) * 0.8); toggle(ctx, (bx + x + len * 0.72) / 2, yb, pic.w * 0.11, closed ? 1 : 0, CUR); text(ctx, 'המחשב מחבר ומנתק', (bx + x + len * 0.72) / 2, yb - fs * 1.5, fs * 0.92, { w: 600, fill: CUR, max: len * 1.55 }); plug(ctx, px, y + hp * 0.115, hp, sp); ctx.strokeStyle = sp > 0.1 ? '#bfe3ff' : '#4a5f86'; ctx.lineWidth = 3; ctx.beginPath(); const yt = Math.min(y - len * 0.62, y - hp * 0.385 - 12); ctx.moveTo(x + len * 0.3, y - len * 0.5); ctx.lineTo(x + len * 0.3, yt); ctx.lineTo(px, yt); ctx.lineTo(px, y + hp * 0.115 - hp * 0.5); ctx.stroke();
  legend(ctx, gr.x, gr.y - fs * 0.55, gr.w, [['הזרם בליפוף הראשי', CUR]], fs); const K = plot(ctx, gr, [{ f: (u) => 0.95 * cur(u * tc), col: CUR, lw: 4 }], clamp(Math.max(0, n) / tc, 0, 1), { base: 'zero', fs, axis: 'אלפיות שנייה' });
  fade(ctx, n > ON ? 1 : 0, () => text(ctx, 'חיבור', K.X(ON / tc), K.y0 + fs * 1.25, fs * 0.95, { w: 700, fill: '#fff' })); fade(ctx, clamp((n - OFF) * 4, 0, 1), () => tag(ctx, gr, 'ניתוק, ואז ניצוץ', K.X(0.84), gr.y + gr.h * 0.3, fs, { bg: '#bfe3ff', fill: INK }));
}
function inverter(ctx, b, fs, t, c) {
  const { pic, gr } = split(b, fs, 0.48), p0 = c[1] + 4.2, T = (t - p0) * 1.5, d = dc('C', T), full = T > 4, main = full ? 1 : 0; title(ctx, b, fs, 'קבל במהפך של רכב חשמלי');
  const w = Math.min(pic.w * 0.66, pic.h * 1.4), h = Math.min(pic.h * 0.6, w * 0.66), x = pic.x + pic.w / 2 - w / 2, y = pic.y + pic.h * 0.65 - h / 2, len = h * 0.5, q = { x: x + w, y: y + h / 2, a: PI / 2, len }, g = len * GAP / 2, xa = x + w * 0.2, xb = x + w * 0.74, yu = y - h * 0.3, pre = T >= 0 && !full ? 1 : 0, qr = { x: xa + (xb - xa) * 0.72, y: yu, a: 0, len: w * 0.15 };
  wire(ctx, [[x + w, q.y + g], [x + w, y + h], [x, y + h], [x, y], [x + w, y], [x + w, q.y - g]]); wire(ctx, [[xa, y], [xa, yu], [xb, yu], [xb, y]]); part(ctx, 'R', qr, { i: d.i * 0.9 }); part(ctx, 'C', q, { charge: d.v });
  dots(ctx, [[x + w, q.y + g], [x + w, y + h], [x, y + h], [x, y], [xa, y], [xa, yu], [xb, yu], [xb, y], [x + w, y], [x + w, q.y - g]], d.moved * 50, { gap: 20, r: 3.8, show: full ? 0.35 : 1 }); toggle(ctx, xa + (xb - xa) * 0.27, yu, w * 0.12, pre, CUR); toggle(ctx, (xa + xb) / 2, y, w * 0.14, main); battery(ctx, x, y + h / 2, 32, h * 0.52);
  text(ctx, 'דרך נגד', (xa + xb) / 2, yu - qr.len * 0.17 - fs * 0.9, fs * 0.95, { w: 700, fill: COL.R }); text(ctx, 'הממסר הראשי', (xa + xb) / 2, y + fs * 1.6, fs * 0.92, { w: 600, fill: main ? '#fff' : SOFT, max: xb - xa }); text(ctx, 'קבל', x + w + 9, q.y - g - fs * 1.1, fs, { w: 700, fill: COL.C, align: 'left' }); text(ctx, 'סוללת מתח גבוה', x + 24, y + h - fs * 0.9, fs * 0.92, { w: 600, fill: SOFT, align: 'left', max: w * 0.66 });
  legend(ctx, gr.x, gr.y - fs * 0.55, gr.w, [['מתח על הקבל', COL.C], ['זרם', CUR]], fs); const s0 = -0.6, W2 = 6, K = plot(ctx, gr, [{ f: (u) => dc('C', s0 + u * W2).v, col: COL.C, lw: 4 }, { f: (u) => 0.82 * dc('C', s0 + u * W2).i, col: CUR, lw: 3 }], clamp((T - s0) / W2, 0, 1), { base: 'zero', fs });
  fade(ctx, on(t, c[1] + 2.6) * (1 - on(t, p0 + 0.2)), () => pill(ctx, 'קבל ריק: בלי נגד, זרם חזק מאוד', gr.x + gr.w / 2, gr.y + gr.h * 0.46, fs, { bg: CUR, fill: INK, max: gr.w - 20 })); fade(ctx, full ? on(T, 4, 0.4) : 0, () => pill(ctx, 'טעון: עכשיו סוגרים את הראשי', gr.x + gr.w * 0.54, gr.y + gr.h * 0.5, fs, { bg: COL.C, fill: INK, max: gr.w * 0.8 }));
}
function trio(ctx, b, fs, s, t) {
  const c = s.cue().s[2], wide = isWide(b), top = b.y + fs * 2.6, H = b.h - fs * 2.6 - 8, n = 3, T = (t - c - 1) * 1.15, W = 5.5; title(ctx, b, fs, 'מי מופיע קודם? הזרם בצהוב');
  ['R', 'L', 'C'].forEach((k, j) => {
    const B = wide ? { x: b.x + 10 + (2 - j) * (b.w - 20) / n, y: top, w: (b.w - 20) / n - 8, h: H } : { x: b.x + 8, y: top + j * H / n, w: b.w - 16, h: H / n - 8 }, pw = wide ? B.w : B.w * 0.34, ph = wide ? B.h * 0.4 : B.h, pcx = wide ? B.x + B.w / 2 : B.x + B.w - pw / 2, len = Math.min(pw * 0.55, ph * 0.5), q = { x: pcx, y: B.y + ph * (k === 'L' ? 0.58 : 0.46), a: 0, len }, m = now(k, T), cg = len * GAP / 2, e = k === 'C' ? cg : len / 2;
    rr(ctx, B.x, B.y, B.w, B.h, 10); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fill(); const x0 = pcx - pw / 2 + 6, x1 = pcx + pw / 2 - 6; wire(ctx, [[x0, q.y], [q.x - e, q.y]]); wire(ctx, [[q.x + e, q.y], [x1, q.y]]); part(ctx, k, q, { i: m.i, charge: m.v }); text(ctx, NAME[k], pcx, B.y + ph - fs * 0.5, fs * 1.05, { w: 700, fill: COL[k] });
    const g = wide ? { x: B.x + 8, y: B.y + ph + 8, w: B.w - 16, h: B.h - ph - fs * 2.6 } : { x: B.x + 6, y: B.y + 6, w: B.w - pw - 10, h: B.h - 12 - fs * 1.7 }; plot(ctx, g, [{ f: (u) => now(k, u * W - T0).v, col: COL[k], lw: 3.5 }, { f: (u) => 0.82 * now(k, u * W - T0).i, col: CUR, lw: 2.5 }], clamp((T + T0) / W, 0, 1), { base: 'zero', ahead: 0.3, fs: fs * 0.5, axis: '' }); text(ctx, { R: 'יחד', L: 'המתח קודם', C: 'הזרם קודם' }[k], g.x + g.w / 2, g.y + g.h + fs * 1.35, fs, { w: 700, fill: COL[k] });
  });
}
function car(ctx, b, s) { const { s: c } = s.cue(), t = s.t, fs = F(b), x1 = on(t, c[1] - 0.3, 0.6), x2 = on(t, c[2] - 0.3, 0.6); fade(ctx, 1 - x1 * 2, () => ignition(ctx, b, fs, t, c)); fade(ctx, Math.min(x1 * 2 - 1, 1 - x2 * 2), () => inverter(ctx, b, fs, t, c)); fade(ctx, x2 * 2 - 1, () => trio(ctx, b, fs, s, t)); }

const DEF = {
  order: ORDER, cues: CUES, hold: { ask: 0.5, car: 2, res: 1.2, coil: 1.5, cap: 2, all: 2.5 }, stillAt: { loop: 1, res: 1, ask: 1, coil: 0.72, cap: 0.62, all: 1, car: 1 },
  angle: {
    loop: () => 0, ask: () => 0, car: () => 0,
    res: (t, s) => { const c = s.cue().s; return lin([[0, 0], [c[0] + 1.3, 0.1], [c[0] + 2.1, T0 + 0.02], [s.cue().dur, TW.res]], t); },
    coil: (t, s) => { const c = s.cue().s; return path([[0, 0.1], [c[0] + 0.9, 0.3], [c[0] + 1.3, T0 + 0.003], [c[1], T0 + 0.007], [c[2], T0 + 1.1], [c[3] + 0.2, T0 + 3.6], [c[3] + 1.8, TW.coil]], t); },
    cap: (t, s) => { const c = s.cue().s; return path([[0, 0.1], [c[1] + 1.2, 0.3], [c[1] + 1.9, T0 + 0.003], [c[2], T0 + 0.007], [c[3], T0 + 1.2], [c[4], TW.cap]], t); },
    all: (t, s) => { const c = s.cue().s; return path([[0, 0.1], [c[1] - 1.1, 0.3], [c[1] - 0.6, T0 + 0.003], [c[2], T0 + 0.007], [c[3], T0 + 2], [c[4], T0 + 5], [c[5], TW.all]], t); },
  },
  act: (s, c) => {
    if (c !== 'again' && c !== 'big' && c !== 'open') return false; if (!TW[s.mode] || s.mode === 'ask' || (c === 'open' && s.mode !== 'cap') || (c === 'big' && s.mode === 'all')) return true;
    if (c === 'open') { const was = s.free && s.x.open !== undefined, at = s.free && s.a < END(s) ? s.a : T0 + 1; s.goFree(); if (was) delete s.x.open; else { s.a = Math.max(at, T0 + 0.05); s.x.open = s.a - T0; if (s.still) s.a = END(s); } return true; }
    if (c === 'big') s.x.k = s.x.k === 2 ? 1 : 2; delete s.x.open; s.goFree(); s.a = s.still ? END(s) * (s.mode === 'all' ? 0.15 : 0.4) : 0.15; return true;
  },
  scenes: { loop, res: dcScene, ask: dcScene, coil: dcScene, cap: dcScene, all, car },
};
export class Battery extends Player {
  constructor(still) { super(DEF, still); }
  // הזמן ביד: 0 עד 360 על פני כל הציר
  command(c) { if (!c.startsWith('a:')) return super.command(c); if (!TIMED.includes(this.mode)) return; this.goFree(); this.a = clamp(+c.slice(2) / 360, 0, 1) * END(this); this.playing = false; if (this.x.open !== undefined && this.a - T0 < this.x.open) delete this.x.open; }
  update(dt) { if (!this.free) return super.update(dt); this.time += dt; if (!this.playing) return; const e = END(this); this.a = Math.min(e, this.a + dt * (this.mode === 'all' ? 0.7 + this.a * 0.25 : 1.2)); if (this.a >= e) this.playing = false; }
}
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export const sceneLen = (m) => CUES[m].dur + (DEF.hold[m] ?? 1.2);
export { layout };
