// מתח וזרם בנגד, בסליל ובקבל: מקור מתח חילופין. שבע סצנות, לפי קטעי ההסבר הקולי (cues.js). ציור מקורי לאתר מוטיטק. החישוב, הרכיבים והבסיס משותפים לאנימציה על מקור מתח ישר: ../../rlc/js/
import { frame, layout, motor } from '../../resolver/js/core.js';
import { CUR, COL, NAME, part, volt, wire, coilPath, dots, current, meterA, plot, legend, span, tag, acSource, GAP, clamp, ease, mix, rr, text, pill, fade, arrow, INK, SOFT } from '../../rlc/js/parts.js';
import { TAU, RAD, wrap, LEAD, REAL_COIL, ac, moved, series, at as volts, rounded, FREQ } from '../../rlc/js/model.js';
import { on, V, ltr, F, isWide, title, split, loopGeo, loopDraw, eq, path, lin, Player } from '../../rlc/js/story.js';
import { CUES } from './cues.js';
const PI = Math.PI, deg = (a) => Math.round(wrap(a) / RAD) % 360;
export const ORDER = ['loop', 'res', 'ask', 'coilac', 'capac', 'all', 'car'];
export const INFO = {
  loop: ['זרם עובר, מתח נמדד', 'מעגל אחד', 'הזרם שווה בכל נקודה במעגל טורי. המתח הוא ההפרש בין שני קצוות של רכיב, והוא לא זורם.'],
  res: ['בנגד: יחד', 'מתח = זרם × התנגדות', 'הנגד לא מאט את הזרם. המתח נופל עליו, והזרם והמתח מגיעים לשיא יחד.'],
  ask: ['נחשו', 'סליל בזרם חילופין', 'בסליל, מי מגיע לשיא קודם: המתח או הזרם?'],
  coilac: ['בסליל: המתח קודם', 'רבע מחזור', 'המתח בשיא כשהזרם משתנה הכי מהר. הזרם מגיע לשיא רבע מחזור אחריו. בסליל אמיתי ההפרש קטן יותר.'],
  capac: ['בקבל: הזרם קודם', 'רבע מחזור', 'המתח עולה כל עוד נכנס זרם, ומגיע לשיא רק כשהזרם מתאפס, רבע מחזור אחריו.'],
  all: ['המעגל השלם', 'זרם אחד, שלושה מתחים', 'המתח על הסליל והמתח על הקבל הפוכים. השיאים לא באותו רגע, ובכל רגע סכום המתחים שווה למתח המקור.'],
  car: ['וברכב?', 'הליפופים במנוע הם סלילים', 'כשהמנוע מסתובב מהר יותר התדר עולה. באותו מתח, תדר כפול נותן בסליל חצי מהזרם.'],
};
const START = { loop: 0, res: 0, ask: -PI / 2, coilac: -PI / 2, capac: -PI / 2, all: 0 }, WIN = 3 * PI, FREE = ['res', 'coilac', 'capac', 'all'];
const real = (s) => s.mode === 'coilac' && (s.free ? !!s.x.real : false), Fq = (s) => FREQ[s.x.f ?? 'high'];
const FN = { low: 'תדר נמוך', mid: 'תדר אמצעי', high: 'תדר גבוה' };
const pickKeys = { 'f-low': 'low', 'f-mid': 'mid', 'f-high': 'high' };
export const UI = {
  ask: { opts: [['המתח', true], ['הזרם', false]], right: 'נכון. המתח מגיע לשיא קודם, והזרם אחריו. לחצו על המשך כדי לראות למה.', wrong: 'בסליל זה הפוך: המתח מגיע לשיא קודם, והזרם אחריו. לחצו על המשך כדי לראות למה.' },
  buttons: (s) => {
    const spin = ['spin', 'תנועה', s.free && s.spin];
    if (s.mode === 'coilac') return [spin, ['real', 'סליל עם התנגדות', real(s)]];
    if (s.mode === 'all') return [...Object.entries(pickKeys).map(([c, f]) => [c, FN[f], (s.x.f ?? 'high') === f]), spin];
    return FREE.includes(s.mode) ? [spin] : [];
  },
  slider: (s) => (FREE.includes(s.mode) ? { label: 'הזיזו את הזמן', value: deg(s.a), say: `${deg(s.a)} מעלות` } : null),
  note: (s) => {
    if (!s.free) return '';
    if (s.mode === 'all') return { low: 'תדר נמוך: המתח על הקבל גדול מהמתח על הסליל, והזרם מקדים את מתח המקור.', mid: 'המתחים על הסליל ועל הקבל מבטלים זה את זה. הזרם הכי חזק, ומגיע לשיא יחד עם המקור.', high: 'תדר גבוה: המתח על הסליל גדול מהמתח על הקבל, והזרם מאחר אחרי מתח המקור.' }[s.x.f ?? 'high'];
    return s.mode === 'res' ? 'בנגד, המתח והזרם עולים ויורדים יחד.' : s.mode === 'capac' ? 'בקבל, המתח מגיע לשיא רבע מחזור אחרי הזרם.' : real(s) ? 'לדוגמה, סליל עם התנגדות: המתח מקדים את הזרם ב־60° במקום ב־90°.' : 'בסליל, הזרם מגיע לשיא רבע מחזור אחרי המתח.';
  },
  formula: (s) => ({ res: 'u = i · R', coilac: 'X<sub>L</sub> = 2π · f · L', capac: 'X<sub>C</sub> = 1 / (2π · f · C)', all: 'u = u<sub>R</sub> + u<sub>L</sub> + u<sub>C</sub>' })[s.mode] ?? '',
  still: ['coilac', 14.9],
};
function loop(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), p = { x: b.x + 8, y: b.y + fs * 2.6, w: b.w - 16, h: b.h - fs * 5.4 }, G = loopGeo(p, fs), v = volts(FREQ.high, s.a), I = series(FREQ.high).I, am = on(t, c[1]) * (1 - on(t, c[2] - 0.3)), vs = on(t, c[2] + 0.4), q = on(t, c[3]);
  loopDraw(ctx, G, fs, { i: v.i / I, mv: moved(s.a), ch: moved(s.a), v: { R: v.R / 14, L: v.L / 14, C: v.C / 14 }, show: vs, source: () => acSource(ctx, G.S.x, G.S.y, G.S.r) });
  text(ctx, NAME.R, G.q.R.x, G.y - G.len * 0.28, fs, { w: 700, fill: COL.R }); text(ctx, NAME.L, G.x + G.w - G.len * (vs > 0.5 ? 0.66 : 0.2), G.q.L.y + fs * 0.35, fs, { w: 700, fill: COL.L, align: 'right' }); text(ctx, NAME.C, G.q.C.x + G.len * 0.34, G.y + G.h + fs * 1.5, fs, { w: 700, fill: COL.C, align: 'left' });
  text(ctx, 'מקור חילופין', G.S.x + G.S.r + 8, G.S.y + fs * 0.35, fs * 0.95, { w: 600, align: 'left', max: G.w * 0.4 });
  fade(ctx, am, () => { const n = ltr(`${Math.abs(v.i).toFixed(2)} A`), r = fs * 1.15; for (const [x, y] of [[G.x + G.w * 0.13, G.y], [G.x + G.w * 0.87, G.y], [G.x + G.w * 0.13, G.y + G.h], [G.x + G.w * 0.87, G.y + G.h]]) meterA(ctx, x, y, r, n, fs * 0.92); });
  const y = b.y + b.h - fs * 1.1; title(ctx, b, fs, 'מעגל טורי');
  fade(ctx, am, () => pill(ctx, 'אותו זרם בכל נקודה, באותו רגע', cx, y, fs, { bg: CUR, fill: INK, max: b.w - 16 })); fade(ctx, vs * (1 - q), () => pill(ctx, 'מתח: בין שני קצוות של רכיב', cx, y, fs, { bg: '#fff', fill: INK, max: b.w - 16 })); fade(ctx, q, () => pill(ctx, 'מי מגיע לשיא קודם, הזרם או המתח?', cx, y, fs, { bg: '#fff', fill: INK, max: b.w - 16 }));
}
/* ---------------- רכיב אחד בזרם חילופין ---------------- */
const IA = 0.62, VA = 0.95;
function branch(ctx, p, kind, fs, { i, v, mv, ch = 0, vs = 1, ends = 0, d = 1 }) {
  const len = Math.min(p.w * 0.36, p.h * 0.56), y = p.y + p.h * (kind === 'L' ? 0.5 : 0.42), x0 = p.x + 10, x1 = p.x + p.w - 10, q = { x: p.x + p.w / 2, y, a: 0, len }, c = len * GAP / 2;
  const o = { gap: 24, r: 4 }, M = mv * 38;
  if (kind === 'C') { wire(ctx, [[x0, y], [q.x - c, y]]); wire(ctx, [[q.x + c, y], [x1, y]]); part(ctx, 'C', q, { charge: ch }); ctx.save(); dots(ctx, [[q.x - c, y], [x0, y]], -M, o); dots(ctx, [[q.x + c, y], [x1, y]], M, o); ctx.restore(); }
  else { wire(ctx, [[x0, y], [q.x - len / 2, y]]); wire(ctx, [[q.x + len / 2, y], [x1, y]]); part(ctx, kind, q, { i }); dots(ctx, kind === 'L' ? [[x0, y], ...coilPath(q), [x1, y]] : [[x0, y], [x1, y]], M, o); }
  const al = (x1 - x0 - len) * 0.36, ay = y - fs * 1.5; for (const e of [x0 + (q.x - len / 2 - x0) / 2, q.x + len / 2 + (x1 - q.x - len / 2) / 2]) { current(ctx, e, ay, 0, i, al); text(ctx, 'זרם', e, ay - fs * 0.8, fs * 0.95, { w: 700, fill: CUR }); }
  const off = kind === 'C' ? len * 0.66 : kind === 'R' ? len * 0.42 : len * 0.3; volt(ctx, q, v, { side: 1, off, col: COL[kind], fs, show: vs }); fade(ctx, vs, () => text(ctx, 'מתח', q.x, y + off + fs * 1.65, fs * 1.05, { w: 700, fill: COL[kind] }));
  return q;
}
// הגרף של רכיב אחד: הזרם והמתח, כל אחד יחסית לשיא שלו
function acPlot(ctx, s, g, kind, fs, ld, vs = 1, peaks = []) {
  const st = START[s.mode], now = clamp((s.free ? wrap(s.a) : s.a) / WIN, 0, 1), f = (A, l) => (u) => A * Math.sin(st + u * WIN + l);
  legend(ctx, g.x, g.y - fs * 0.55, g.w, [['מתח', COL[kind], vs], ['זרם', CUR]], fs);
  const K = plot(ctx, g, [{ f: f(VA, ld), col: COL[kind], lw: 4, show: vs }, { f: f(IA, 0), col: CUR, lw: 3 }], now, { ahead: s.free ? 0.4 : 0, fs, grid: 6 }), U = (ph) => K.X((ph - st) / WIN);
  return { ...K, U };
}
function res(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), { pic, gr } = split(b, fs, 0.46), m = ac('R', s.a), vs = s.free ? 1 : on(t, c[1]), pk = s.free ? 0 : on(t, c[2] + 1.6);
  title(ctx, b, fs, t < c[1] && !s.free ? 'בנגד: כמה שנכנס, כך יוצא' : 'בנגד: המתח והזרם יחד'); branch(ctx, pic, 'R', fs, { i: m.i, v: m.v, mv: moved(s.a), vs });
  const K = acPlot(ctx, s, gr, 'R', fs, 0, vs); fade(ctx, pk, () => { const x = K.U(2.5 * PI); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(x, gr.y + 6); ctx.lineTo(x, K.y0); ctx.stroke(); ctx.setLineDash([]); pill(ctx, 'מגיעים לשיא יחד', K.U(1.5 * PI), K.y0 - K.A * 0.55, fs, { bg: '#fff', fill: INK }); });
}
function ask(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), { pic, gr } = split(b, fs, 0.46), m = ac('L', s.a + START.ask); title(ctx, b, fs, 'סליל בזרם חילופין'); branch(ctx, pic, 'L', fs, { i: m.i, v: 0, mv: moved(s.a + START.ask), vs: 0 }); acPlot(ctx, s, gr, 'L', fs, 0, 0);
  fade(ctx, on(t, c[1]), () => { const r = fs * 1.9, y = pic.y + pic.h * 0.5 + fs * 2.4; text(ctx, 'מתי המתח בשיא?', cx === undefined ? 0 : pic.x + pic.w / 2, y + fs * 1.2, fs * 1.25, { w: 700, fill: COL.L, max: pic.w - 16 }); });
}
function coilac(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), { pic, gr } = split(b, fs, 0.46), a = s.a + START.coilac, rl = s.free ? (real(s) ? 1 : 0) : on(t, c[4] + 0.4, 1.4), ld = mix(LEAD.L, REAL_COIL, rl), m = ac('L', a, ld), fr = s.free ? 0 : 1;
  title(ctx, b, fs, rl > 0.5 ? 'סליל עם התנגדות: פחות מרבע מחזור' : 'בסליל: המתח לפני הזרם'); branch(ctx, pic, 'L', fs, { i: m.i, v: m.v, mv: moved(a) });
  const K = acPlot(ctx, s, gr, 'L', fs, ld), h1 = fr * on(t, c[1] + 1.2) * (1 - on(t, c[2] - 0.1)), h2 = fr * on(t, c[2] + 1.1) * (1 - on(t, c[3] - 0.1)), br = s.free ? 1 : on(t, c[3] + 0.4), yl = pic.y + pic.h - fs * 0.5, xm = pic.x + pic.w / 2;
  fade(ctx, h1, () => { const x = K.U(0), y = K.y0; arrow(ctx, x - 20, y + 20 * 1.1, x + 20, y - 20 * 1.1, '#fff', 3, 10); tag(ctx, gr, 'הזרם משתנה הכי מהר', K.U(1.5 * PI), K.y0 + fs * 2, fs, { bg: CUR, fill: INK }); });
  fade(ctx, h2, () => { const x = K.U(PI / 2), y = K.Y(IA); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 24, y); ctx.lineTo(x + 24, y); ctx.stroke(); tag(ctx, gr, 'הזרם לא משתנה: המתח אפס', K.U(1.9 * PI), K.y0 + fs * 2, fs, { bg: COL.L, fill: INK }); });
  const v0 = PI / 2 - ld; span(ctx, K.U(v0), K.U(PI / 2), K.y0 + gr.h * 0.36, rl > 0.5 ? 'לדוגמה: 60°' : 'רבע מחזור, 90°', fs * 0.95, br); fade(ctx, br, () => marks(ctx, K, [[v0, VA], [PI / 2, IA]], K.y0 + gr.h * 0.36));
}
const marks = (ctx, K, M, y) => { ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); for (const [p, v] of M) { ctx.beginPath(); ctx.moveTo(K.U(p), K.Y(v)); ctx.lineTo(K.U(p), y - 6); ctx.stroke(); } ctx.setLineDash([]); };
function capac(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), { pic, gr } = split(b, fs, 0.46), a = s.a + START.capac, m = ac('C', a); title(ctx, b, fs, 'בקבל: הזרם לפני המתח'); branch(ctx, pic, 'C', fs, { i: m.i, v: m.v, mv: moved(a), ch: moved(a) });
  const K = acPlot(ctx, s, gr, 'C', fs, LEAD.C), fr = s.free ? 0 : 1, h1 = fr * on(t, c[1] + 0.5) * (1 - on(t, c[2] - 0.1)), h2 = fr * on(t, c[2] + 1) * (1 - on(t, c[3] - 0.1)), br = s.free ? 1 : on(t, c[3] + 0.2);
  fade(ctx, h1, () => tag(ctx, gr, 'עוד נכנס זרם: המתח עולה', K.U(2 * PI), K.y0 + fs * 2, fs, { bg: COL.C, fill: INK })); fade(ctx, h2, () => tag(ctx, gr, 'הזרם אפס: המתח בשיא', K.U(2 * PI), K.y0 + fs * 2, fs, { bg: COL.C, fill: INK }));
  span(ctx, K.U(PI / 2), K.U(PI), K.y0 + gr.h * 0.36, 'רבע מחזור, 90°', fs * 0.95, br); fade(ctx, br, () => marks(ctx, K, [[PI / 2, IA], [PI, VA]], K.y0 + gr.h * 0.36));
}
/* ---------------- זרם אחד, שלושה מתחים ---------------- */
function all(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = F(b), wide = isWide(b), f = Fq(s), Z = series(f), a = s.free ? wrap(s.a) : s.a, v = volts(f, a), r = rounded(v), fr = s.free, M = 24 > Z.VL && Z.VL > 14 || Z.VC > 14 ? 22 : 14, oR = fr ? 1 : on(t, c[1]), oX = fr ? 1 : on(t, c[2]), pk = fr ? 0 : on(t, c[3] + 0.8) * (1 - on(t, c[4] - 0.2)), sm = fr ? 1 : on(t, c[4]);
  const top = b.y + fs * 2.4, H = b.h - fs * 2.4, pic = wide ? { x: b.x + b.w * 0.56, y: top, w: b.w * 0.42, h: H * 0.72 } : { x: b.x + 8, y: top, w: b.w - 16, h: H * 0.4 }, gr = wide ? { x: b.x + 12, y: top + fs * 1.6, w: b.w * 0.54, h: H - fs * 3 } : { x: b.x + 10, y: top + H * 0.4 + fs * 1.6, w: b.w - 20, h: H * 0.6 - fs * 6.2 };
  title(ctx, b, fs, fr ? FN[s.x.f ?? 'high'] : 'זרם אחד, שלושה מתחים'); const G = loopGeo({ ...pic, h: pic.h }, fs); loopDraw(ctx, G, fs * 0.9, { i: v.i / 1.2 * 1.4, mv: moved(a) * Z.I / 0.9, ch: -Math.cos(a) * Z.VC / M * 1.4, v: { R: v.R / M * oR, L: v.L / M * oX, C: v.C / M * oX }, show: 1, source: () => acSource(ctx, G.S.x, G.S.y, G.S.r) });
  text(ctx, NAME.R, G.q.R.x, G.y - G.len * 0.3, fs * 0.9, { w: 700, fill: COL.R }); text(ctx, NAME.L, G.x + G.w + 7, G.q.L.y - G.len * 0.74, fs * 0.9, { w: 700, fill: COL.L, align: 'left' }); text(ctx, NAME.C, G.q.C.x + G.len * 0.34, G.y + G.h + fs * 1.5, fs * 0.9, { w: 700, fill: COL.C, align: 'left' });
  legend(ctx, gr.x, gr.y - fs * 0.55, gr.w, [['זרם', CUR, oX > 0.5 && !fr ? 0.6 : 1], ['נגד', COL.R, oR], ['סליל', COL.L, oX], ['קבל', COL.C, oX], ['מקור', '#fff', sm, [5, 4]]], fs * 0.92);
  const w = (k) => (u) => volts(f, u * WIN)[k] / M, K = plot(ctx, gr, [{ f: (u) => volts(f, u * WIN).i / 1.2 * 0.5, col: CUR, lw: 2.5, show: mix(1, 0.55, oX) }, { f: w('R'), col: COL.R, lw: 3.5, show: oR }, { f: w('L'), col: COL.L, lw: 3.5, show: oX }, { f: w('C'), col: COL.C, lw: 3.5, show: oX }, { f: w('S'), col: '#fff', lw: 3, dash: [7, 5], show: sm }], clamp(a / WIN, 0, 1), { ahead: fr ? 0.4 : 0, fs, grid: 6 });
  fade(ctx, pk, () => { for (const [ph, val, col] of [[PI / 2, Z.VR, COL.R], [0, Z.VL, COL.L], [PI, Z.VC, COL.C]]) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(K.X(ph / WIN), K.Y(val / M), 8, 0, TAU); ctx.stroke(); } });
  // שורת החיבור
  const B = wide ? { x: pic.x, y: top + H * 0.76, w: pic.w } : { x: b.x + 8, y: gr.y + gr.h + fs * 0.4, w: b.w - 16 }, plus = (items, y, fz) => eq(ctx, B, items, y, fz);
  const sg = (x) => (x < 0 ? '−' : '+'), ab = (x) => Math.abs(x).toFixed(1);
  fade(ctx, pk, () => { text(ctx, 'השיאים:', cx && B.x + B.w / 2, B.y + fs * 1.5, fs, { w: 700, fill: SOFT }); plus([[V(Z.VR), COL.R], ['+', '#fff'], [V(Z.VL), COL.L], ['+', '#fff'], [V(Z.VC), COL.C], ['=', '#fff'], [`${V(Math.round(Z.VR * 10) / 10 + Math.round(Z.VL * 10) / 10 + Math.round(Z.VC * 10) / 10)} V`, '#fff']], B.y + fs * 3.3, fs * 1.4); });
  fade(ctx, sm, () => { text(ctx, 'עכשיו: נגד, סליל וקבל, ביחד כמו המקור', B.x + B.w / 2, B.y + fs * 1.5, fs, { w: 700, fill: SOFT, max: B.w }); plus([[(r.R < 0 ? '−' : '') + ab(r.R), COL.R], [sg(r.L), '#fff'], [ab(r.L), COL.L], [sg(r.C), '#fff'], [ab(r.C), COL.C], ['=', '#fff'], [`${V(r.S)} V`, '#fff']], B.y + fs * 3.3, fs * 1.4); });
}
/* ---------------- ברכב ---------------- */
// הליפופים במנוע, ואותו סליל בשני תדרים: אותו מתח, ובתדר כפול חצי מהזרם
function windings(ctx, b, fs, s, t, c) {
  const wide = isWide(b), top = b.y + fs * 2.6, H = b.h - fs * 2.6 - 8, k2 = on(t, c[1], 1.2), pic = wide ? { x: b.x + b.w * 0.6, y: top, w: b.w * 0.38, h: H } : { x: b.x + 8, y: top, w: b.w - 16, h: H * 0.42 }, R = Math.min(pic.w * 0.42, pic.h * 0.43), z = Math.max(0, t - c[1]), turn = 0.55 * t + 0.55 * (z < 1.2 ? z * z / 2.4 : z - 0.6);
  title(ctx, b, fs, t < c[1] ? 'הליפופים במנוע הם סלילים' : 'מהר יותר: תדר גבוה יותר'); motor(ctx, pic.x + pic.w / 2, pic.y + pic.h / 2, R, { a: turn, arrows: 0 });
  const G = wide ? [0, 1].map((j) => ({ x: b.x + 12, y: top + fs * 1.9 + j * (H / 2), w: b.w * 0.55, h: H / 2 - fs * 2.3 })) : [0, 1].map((j) => ({ x: b.x + 10 + (1 - j) * (b.w - 12) / 2, y: top + H * 0.42 + fs * 3.3, w: (b.w - 28) / 2, h: H * 0.58 - fs * 3.6 })), W = 4 * PI, a = Math.min(W, Math.max(0, (t - c[0] - 1.5)) * 1.5), sh = on(t, c[0] + 2);
  if (!wide) fade(ctx, sh, () => legend(ctx, b.x + 10, G[0].y - fs * 1.9, b.w - 20, [['מתח על הסליל', COL.L], ['זרם', CUR]], fs));
  G.forEach((g, j) => { const f = j + 1; fade(ctx, j ? k2 : sh, () => { const say = j ? 'תדר כפול: חצי מהזרם' : 'תדר נמוך'; if (wide) { text(ctx, say, g.x + g.w - 4, g.y - fs * 0.5, fs * 0.95, { w: 700, align: 'right' }); legend(ctx, g.x, g.y - fs * 0.5, g.w * 0.46, [['מתח', COL.L], ['זרם', CUR]], fs * 0.95); } else text(ctx, say, g.x + g.w / 2, g.y - fs * 0.5, fs * 0.95, { w: 700, max: g.w }); plot(ctx, g, [{ f: (u) => 0.95 * Math.sin(f * u * W + PI / 2), col: COL.L, lw: 3.5 }, { f: (u) => 0.72 / f * Math.sin(f * u * W), col: CUR, lw: 3 }], clamp(a / W, 0, 1), { ahead: 0.35, fs }); }); });
}
function trio(ctx, b, fs, s, t) {
  const wide = isWide(b), top = b.y + fs * 2.6, H = b.h - fs * 2.6 - 8, n = 3, a = 0.9 + (t - s.cue().s[2]) * 1.15; title(ctx, b, fs, 'הזרם בצהוב, ולכל רכיב קצב משלו');
  ['R', 'L', 'C'].forEach((k, j) => {
    const B = wide ? { x: b.x + 10 + (2 - j) * (b.w - 20) / n, y: top, w: (b.w - 20) / n - 8, h: H } : { x: b.x + 8, y: top + j * H / n, w: b.w - 16, h: H / n - 8 }, pw = wide ? B.w : B.w * 0.34, ph = wide ? B.h * 0.4 : B.h, pcx = wide ? B.x + B.w / 2 : B.x + B.w - pw / 2, len = Math.min(pw * 0.55, ph * 0.5), q = { x: pcx, y: B.y + ph * (k === 'L' ? 0.58 : 0.46), a: 0, len }, m = ac(k, a), c = len * GAP / 2;
    rr(ctx, B.x, B.y, B.w, B.h, 10); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fill(); const x0 = pcx - pw / 2 + 6, x1 = pcx + pw / 2 - 6; wire(ctx, [[x0, q.y], [q.x - (k === 'C' ? c : len / 2), q.y]]); wire(ctx, [[q.x + (k === 'C' ? c : len / 2), q.y], [x1, q.y]]); part(ctx, k, q, { i: m.i, charge: moved(a) }); text(ctx, NAME[k], pcx, B.y + ph - fs * 0.5, fs * 1.05, { w: 700, fill: COL[k] });
    const g = wide ? { x: B.x + 8, y: B.y + ph + 8, w: B.w - 16, h: B.h - ph - fs * 2.6 } : { x: B.x + 6, y: B.y + 6, w: B.w - pw - 10, h: B.h - 12 - fs * 1.7 }; plot(ctx, g, [{ f: (u) => VA * Math.sin(u * 2.5 * PI + LEAD[k]), col: COL[k], lw: 3.5 }, { f: (u) => IA * Math.sin(u * 2.5 * PI), col: CUR, lw: 2.5 }], wrap(a) / (2.5 * PI), { ahead: 0.55, fs: fs * 0.85, axis: '' }); text(ctx, { R: 'יחד', L: 'המתח קודם', C: 'הזרם קודם' }[k], g.x + g.w / 2, g.y + g.h + fs * 1.35, fs, { w: 700, fill: COL[k] });
  });
}
function car(ctx, b, s) { const { s: c } = s.cue(), t = s.t, fs = F(b), x = on(t, c[2] - 0.3, 0.6); fade(ctx, 1 - x * 2, () => windings(ctx, b, fs, s, t, c)); fade(ctx, x * 2 - 1, () => trio(ctx, b, fs, s, t)); }

const DEF = {
  order: ORDER, cues: CUES, hold: { ask: 0.5, car: 2.5, all: 2 }, stillAt: { loop: 0.62, res: 0.97, coilac: 0.8, capac: 1, all: 1, car: 1 },
  angle: {
    loop: (t) => 0.35 + 1.15 * t, res: (t, s) => { const c = s.cue().s; return lin([[0, 0], [c[2], 1.8 * PI], [c[2] + 1.6, 2.5 * PI]], t); },
    ask: (t) => Math.min(WIN, 0.85 * t), coilac: (t, s) => { const c = s.cue().s; return path([[0, 0], [c[1], 0.3 * PI], [c[1] + 1.2, PI / 2], [c[2], PI / 2], [c[2] + 1.1, PI], [c[3] + 0.6, PI], [c[4], 2.4 * PI], [s.cue().dur, WIN]], t); },
    capac: (t, s) => { const c = s.cue().s; return path([[0, 0], [c[1], 0.5 * PI], [c[2] - 0.2, 1.36 * PI], [c[2] + 1, 1.5 * PI], [c[3] + 0.3, 1.5 * PI], [s.cue().dur, WIN]], t); },
    all: (t, s) => { const c = s.cue().s, e = TAU + PI / 2 - series().phi; return lin([[0, 0], [c[4] + 1, e]], t); }, car: () => 0,
  },
  act: (s, c) => {
    const go = () => { const sp = s.spin; s.goFree(); s.spin = sp && !s.still; };
    if (c === 'real') { if (s.mode !== 'coilac') return false; const r = !real(s); go(); s.x.real = r; return true; }
    if (pickKeys[c]) { if (s.mode !== 'all') s.start('all'); go(); s.x.f = pickKeys[c]; return true; }
    return false;
  },
  scenes: { loop, res, ask, coilac, capac, all, car },
};
export class Battery extends Player {
  constructor(still) { super(DEF, still); }
  command(c) { if (c.startsWith('a:') && !FREE.includes(this.mode)) return; super.command(c); }
  update(dt) { super.update(dt); if (this.free) this.a = wrap(this.a); }
}
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export const sceneLen = (m) => CUES[m].dur + (DEF.hold[m] ?? 1.2);
export { layout };
