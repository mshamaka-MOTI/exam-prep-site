// לחיצת היד בטעינה, פרק 2: טעינת DC מהירה בשקע CCS2. תשע סצנות, לפי קטעי ההסבר הקולי (cues.js). ציור מקורי לאתר מוטיטק. הערכים והמקורות: ../../handshake-ac/js/model.js, הציור המשותף: ../../handshake-ac/js/parts.js
import { frame, layout } from '../../resolver/js/core.js';
import { Player, lin } from '../../rlc/js/story.js';
import { cp, DC } from '../../handshake-ac/js/model.js';
import * as P from '../../handshake-ac/js/parts.js';
import { C_P, P_P, on, ltr, F, isWide, title, text, pill, fade, rr, mix, clamp, wire, dots, toggle, arrow, CP, PP, PE, DCC, CUR, SOFT, INK, volts, amps, band, since } from '../../handshake-ac/js/parts.js';
import { CUES } from './cues.js';
export const ORDER = ['combo', 'hello', 'talk', 'iso', 'ask', 'pre', 'flow', 'end', 'estop'];
export const INFO = {
  combo: ['השקע CCS2', 'Type 2 ועוד שני פינים', 'למעלה השקע Type 2, ולמטה שני פינים עבים לזרם ישר. בתקע המהיר אין פאזות ואפס: רק הארקה, CP ו־PP.'],
  hello: ['ההתחלה: פולס של 5%', 'לא זרם, אלא סימן', 'PP מודיע שהתקע מחובר, CP יורד ל־9 וולט, והעמדה שולחת פולסים של 5%. זה הסימן לעבור להודעות דיגיטליות.'],
  talk: ['הודעות על אותו קו', 'קו CP נושא גם נתונים', 'אות מהיר רוכב על הגל של CP. הרכב מוודא שהוא מדבר עם העמדה שלו, וכל צד מודיע את גבולות המתח והזרם שלו.'],
  iso: ['בדיקת בידוד', 'לפני שמחברים את הסוללה', 'התקע ננעל ו־CP יורד ל־6 וולט. המגענים ברכב עדיין פתוחים, והעמדה בודקת במתח גבוה שהכבל לא דולף להארקה.'],
  ask: ['נחשו', 'לסגור את המגענים?', 'הבידוד תקין. הסוללה ב־400 וולט והכבל כמעט באפס. אפשר לסגור עכשיו את המגענים?'],
  pre: ['משווים מתח', 'ההפרש קטן מ־20 וולט', 'העמדה מעלה את המתח עד מתח הסוללה. כשההפרש קטן מ־20 וולט, הרכב סוגר את המגענים כמעט בלי זרם.'],
  flow: ['הרכב מבקש, העמדה נותנת', 'שוב ושוב', 'הרכב מבקש זרם והעמדה נותנת, שוב ושוב. כשהסוללה מתמלאת הרכב מבקש פחות.'],
  end: ['סיום הטעינה', 'קודם הזרם, אחר כך המגענים', 'הזרם יורד לאפס, המגענים נפתחים, המתח יורד, ומתחת ל־60 וולט התקע משתחרר.'],
  estop: ['עצירה מהירה', 'הקו הפשוט שומר', 'אם ההודעות נפסקות, הרכב מחזיר את CP ל־9 וולט או שהעמדה מפסיקה את הפולסים. הזרם יורד והמגענים נפתחים.'],
};
export const UI = {
  ask: { opts: [['כן', false], ['לא', true]], right: 'נכון. קודם צריך להשוות בין מתח הכבל למתח הסוללה. לחצו על המשך כדי לראות למה.', wrong: 'עדיין לא. הכבל כמעט באפס והסוללה ב־400 וולט. קודם צריך להשוות ביניהם. לחצו על המשך כדי לראות למה.' },
  buttons: (s) => ({
    iso: [['ok', 'בידוד תקין', s.free && s.x.f === 'ok'], ['leak', 'יש דליפה', s.free && s.x.f === 'leak']],
    pre: [['again', 'להשוות מתח שוב'], ['skip', 'לסגור בלי להשוות', s.free && s.x.f === 'skip']],
    estop: [['ev', 'הרכב עוצר', s.free && s.x.f === 'ev'], ['st', 'העמדה עוצרת', s.free && s.x.f === 'st']],
  })[s.mode] ?? [],
  slider: (s) => (s.mode === 'flow' ? { label: 'כמה הסוללה מלאה', value: Math.round((s.free ? s.x.q ?? 0.3 : socOf(s, s.t)) * 360), say: `${Math.round((s.x.q ?? 0.3) * 100)} אחוזים` } : null),
  note: (s) => {
    if (!s.free) return '';
    return { ok: 'אין דליפה: הבדיקה עוברת, וממשיכים להשוואת המתח.', leak: 'יש דליפה להארקה: העמדה מורידה את המתח, והטעינה לא מתחילה.', again: 'המתח בכבל עולה עד מתח הסוללה, והמגענים נסגרים כמעט בלי זרם.', skip: 'בלי השוואה: הפרש של 400 וולט, זרם חזק מאוד וניצוץ. הרכב לא מאפשר את זה.', ev: 'הרכב מחזיר את CP ל־9 וולט: הזרם יורד, והמגענים נפתחים.', st: 'העמדה מפסיקה את הפולסים: קו ישר על 6 וולט. הזרם יורד, והמגענים נפתחים.' }[s.x.f] ?? (s.mode === 'flow' ? `הסוללה ב־${Math.round(s.x.q * 100)}%: הרכב מבקש ${Math.round(ampsAt(s.x.q))} אמפר.` : '');
  },
  formula: (s) => (s.mode === 'pre' ? '|U<sub>1</sub> − U<sub>2</sub>| < 20 V' : ''),
  still: ['flow', 99],
};
// הזרם שהרכב מבקש לפי מצב הטעינה: דוגמה. עד 50% מלא, ואחר כך יורד
export const ampsAt = (q) => DC.I * (q < 0.5 ? 1 : mix(1, 0.15, clamp((q - 0.5) / 0.5, 0, 1)));
const socOf = (s, t) => { const c = s.cue('flow').s; return lin([[0, 0.3], [c[1], 0.38], [c[2], 0.5], [s.cue('flow').dur, 0.85]], t); };

/* ---------------- המצב בכל רגע ---------------- */
// kc: מגעני הרכב. ks: המגענים ביציאת העמדה. Vc: המתח על הכבל. I: הזרם. rip: הודעות על הקו. q: כמה הסוללה מלאה
const BASE = { plug: 1, lock: 0, s2: 0, ready: true, kc: 0, ks: 0, Vc: 0, I: 0, rip: 1, q: 0.3, leak: 0, spark: 0 };
const ISO = (t, leak) => ({ ...BASE, lock: 1, s2: 1, ks: on(t, 0.3, 0.2), Vc: leak ? lin([[0.6, 0], [2.2, 430], [2.9, 430], [3.3, 20], [4, 0]], t) : lin([[0.6, 0], [2.4, DC.Vtest], [4.4, DC.Vtest], [5.4, 10]], t), leak: leak ? on(t, 1.7, 0.4) : 0, res: leak ? (t > 2.9 ? 'bad' : t > 0.5 ? 'run' : '') : (t > 4.2 ? 'ok' : 'run') });
const PRE = (t) => { const Vc = lin([[0.4, 10], [3.4, DC.Vb - 6]], t); return { ...BASE, lock: 1, s2: 1, ks: 1, Vc: t > 4 ? DC.Vb : Vc, kc: t > 4 ? 1 : 0 }; };
const SKIP = (t) => ({ ...BASE, lock: 1, s2: 1, ks: 1, kc: t > 0.9 ? 1 : 0, Vc: t > 0.9 ? DC.Vb : 10, spark: t > 0.9 ? Math.exp(-(t - 0.9) * 0.9) : 0 });
const STOP = (t, st) => ({ ...BASE, lock: 1, rip: 0, q: 0.5, s2: st ? 1 : 1 - on(t, 0.6, 0.25), ready: st ? t < 0.7 : t < 2.4, I: DC.I * (1 - on(t, 1, 0.5)), kc: t > 1.9 ? 0 : 1, ks: t > 2.3 ? 0 : 1, Vc: lin([[2.3, DC.Vb], [3.4, 0]], t) });
export function stateAt(s, t) {
  const c = s.cue().s, m = s.mode, d = s.cue().dur;
  if (s.free) return m === 'iso' ? ISO(t, s.x.f === 'leak') : m === 'pre' ? (s.x.f === 'skip' ? SKIP(t) : PRE(t)) : m === 'estop' ? STOP(t, s.x.f === 'st') : { ...BASE, lock: 1, s2: 1, kc: 1, ks: 1, Vc: DC.Vb, q: s.x.q ?? 0.3, I: ampsAt(s.x.q ?? 0.3) };
  if (m === 'combo' || m === 'hello') return { ...BASE, plug: m === 'hello' ? on(t, c[0] + 0.5, 0.8) : 0, ready: t > c[1] + 0.9, rip: 0 };
  if (m === 'talk') return { ...BASE, rip: on(t, c[0] + 0.6, 0.6) };
  if (m === 'iso') { const z = t - c[2], up = lin([[0.5, 0], [2.4, DC.Vtest]], z); return { ...BASE, lock: on(t, c[0] + 0.7, 0.3), s2: on(t, c[0] + 2, 0.3), ks: on(z, 0.2, 0.2), Vc: t < c[3] + 1.6 ? up : lin([[c[3] + 1.6, DC.Vtest], [c[3] + 2.6, 10]], t), res: z < 0.5 ? '' : t < c[3] + 1.2 ? 'run' : 'ok' }; }
  if (m === 'ask') return { ...BASE, lock: 1, s2: 1, ks: 1, Vc: 10 };
  if (m === 'pre') { const V = lin([[c[1] + 0.6, 10], [c[2] + 0.6, DC.Vb - 8]], t), k = t > c[2] + 2 ? 1 : 0; return { ...BASE, lock: 1, s2: 1, ks: 1, kc: k, Vc: k ? DC.Vb : V }; }
  if (m === 'flow') { const q = socOf(s, t); return { ...BASE, lock: 1, s2: 1, ks: 1, kc: 1, Vc: DC.Vb, q, I: ampsAt(q) * on(t, c[0] + 0.8, 1) }; }
  if (m === 'end') return { ...BASE, lock: 1 - on(t, c[1] + 4.2, 0.3), s2: t > c[1] + 1 ? 0 : 1, ks: t > c[1] + 0.8 ? 0 : 1, kc: t > c[0] + 4.2 ? 0 : 1, I: 60 * (1 - on(t, c[0] + 1.2, 1.6)), q: 0.9, Vc: lin([[c[1] + 0.9, DC.Vb], [c[1] + 3.9, 20], [d, 0]], t) };
  if (m === 'estop') return t < c[1] ? { ...BASE, lock: 1, s2: 1, ks: 1, kc: 1, Vc: DC.Vb, q: 0.5, I: DC.I, rip: 1 - on(t, c[0] + 0.8, 0.3) } : STOP(t - c[1] - 0.3, false);
  return BASE;
}
const clock = (s) => (s.free ? since(s) : s.t);
const full = (s, t) => { const st = stateAt(s, t), n = { plug: st.plug > 0.97, s2: st.s2 > 0.9, ready: st.ready, duty: DC.duty }; return { ...st, cp: cp(n) }; };

/* ---------------- השקע והתקע ---------------- */
function combo(ctx, b, s) {
  const c = s.cue().s, t = s.t, fs = F(b), wide = isWide(b), st = s.still, z1 = st ? 1 : on(t, c[1] + 3.2, 0.8), z2 = st ? 1 : on(t, c[2] + 1.4, 0.6), z3 = st ? 1 : on(t, c[2] + 6.2, 0.4);
  title(ctx, b, fs, z2 > 0.5 ? 'השקע ברכב, והתקע של העמדה' : 'השקע CCS2');
  const R0 = wide ? b.h * 0.15 : Math.min(b.w * 0.235, b.h * 0.17), cy = b.y + fs * 4.6 + R0 * 0.8, x1 = mix(b.x + b.w / 2, b.x + b.w * 0.74, z2), x2 = b.x + b.w * 0.26;
  P.face(ctx, x1, cy, R0, { combo: Math.max(z1, 0), fs: fs * 0.95, base: 0.4, hi: { 'DC+': z1, 'DC−': z1, PE: Math.max(0.4, z3), CP: Math.max(0.4, z3), PP: Math.max(0.4, z3) } }); text(ctx, 'שקע ברכב', x1, cy - R0 * 0.78 - fs * 0.5, fs, { w: 700 });
  fade(ctx, z2, () => { P.face(ctx, x2, cy, R0, { combo: 1, mirror: true, fs: fs * 0.95, gone: ['L1', 'L2', 'L3', 'N'], base: 0.4, hi: { 'DC+': 1, 'DC−': 1, PE: 1, CP: 1, PP: 1 } }); text(ctx, 'תקע של עמדה מהירה', x2, cy - R0 * 0.78 - fs * 0.5, fs, { w: 700, max: b.w * 0.46 }); });
  const y = cy + R0 * 2.3 + fs * 1.6, H = b.y + b.h - y - fs * 0.6, L = [[1, 'למעלה: Type 2, גם לטעינה רגילה', '#fff'], [z1, `למטה: פלוס ומינוס של זרם ישר`, DCC], [z2, 'בתקע המהיר אין פאזות ואין אפס', '#fff']], rh = Math.min(H / 3, fs * 2.4);
  L.forEach(([z, str, col], k) => fade(ctx, mix(0.15, 1, z), () => { const W = Math.min(b.w - 24, 480), X = b.x + b.w / 2 - W / 2, yy = y + rh * k; rr(ctx, X, yy, W, rh - 6, 9); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill(); ctx.fillStyle = col; ctx.fillRect(X + W - 5, yy, 5, rh - 6); text(ctx, str, X + W - 16, yy + rh / 2 + fs * 0.08, fs, { w: 700, align: 'right', max: W - 28 }); }));
}

/* ---------------- העמדה, הכבל והרכב ---------------- */
function lay(b, fs, k) { const top = b.y + fs * 2.3, H = b.h - fs * 2.3 - 8, w = Math.min(b.w - 16, 760), x = b.x + b.w / 2 - w / 2, hs = H * k; return { p: { x, y: top + fs * 2.9, w, h: H - hs - fs * 5 }, g: { x, y: top + H - hs, w, h: hs }, lampY: top + fs * 0.95 }; }
function net(ctx, p, fs, st, time, { dim = {} } = {}) {
  const S = { x: p.x, w: p.w * 0.3 }, C = { x: p.x + p.w * 0.56, w: p.w * 0.44 }, y1 = p.y + p.h * 0.2, y2 = p.y + p.h * 0.45, yC = p.y + p.h * 0.7, yE = p.y + p.h * 0.92, pw = p.w * 0.1, gap = (1 - st.plug) * p.w * 0.07, px = C.x - pw - gap, f = fs * 0.9, hot = st.Vc > 30 ? 1 : 0, vol = clamp(st.Vc / DC.Vb, 0, 1);
  P.panel(ctx, S.x, p.y, S.w, p.h, 'עמדה מהירה', fs); P.panel(ctx, C.x, p.y, C.w, p.h, 'רכב', fs);
  const seg = (y, col, w) => { wire(ctx, [[S.x + 8, y], [px + pw / 2, y]], col, w); wire(ctx, [[C.x, y], [C.x + C.w - 8, y]], col, w); if (gap < 2) wire(ctx, [[px, y], [C.x + 2, y]], col, w); };
  seg(yE, PE, 3); text(ctx, 'הארקה', S.x + S.w - 6, yE - fs * 0.45, f, { w: 600, fill: PE, align: 'right' });
  fade(ctx, dim.cp ?? 1, () => { seg(yC, CP, 3); text(ctx, 'CP', S.x + S.w - 8, yC - fs * 0.5, f, { w: 700, fill: CP, dir: 'ltr', align: 'right' }); if (st.rip > 0.05 && st.plug > 0.97) for (let k = 0; k < 3; k++) { const u = (time * 0.35 + k / 3) % 1, dir = k % 2, X = mix(S.x + S.w * 0.5, C.x + C.w * 0.6, dir ? 1 - u : u); fade(ctx, st.rip * Math.min(1, 6 * u * (1 - u)), () => { rr(ctx, X - 9, yC - 7, 18, 14, 4); ctx.fillStyle = dir ? '#fff' : CP; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(X - 8, yC - 6); ctx.lineTo(X, yC + 1); ctx.lineTo(X + 8, yC - 6); ctx.stroke(); }); } });
  const bx = C.x + C.w * 0.82, kx = C.x + C.w * 0.36, kw = Math.min(C.w * 0.24, p.h * 0.27), qx = S.x + S.w * 0.74, qw = Math.min(S.w * 0.26, p.h * 0.27), rw = S.w * 0.42, col = hot ? CUR : P.PANEL, L = hot ? CUR : '#8fa0b8';
  fade(ctx, dim.power ?? 1, () => {
    for (const y of [y1, y2]) { wire(ctx, [[S.x + 8 + rw, y], [qx - qw / 2, y]], L, 5); wire(ctx, [[qx + qw / 2, y], [px + pw / 2, y]], L, 5); if (gap < 2) wire(ctx, [[px, y], [C.x + 2, y]], L, 5); wire(ctx, [[C.x, y], [kx - kw / 2, y]], gap < 2 ? L : '#8fa0b8', 5); wire(ctx, [[kx + kw / 2, y], [bx, y]], CUR, 5); toggle(ctx, kx, y, kw, st.kc); toggle(ctx, qx, y, qw, st.ks); }
    rr(ctx, S.x + 7, y1 - p.h * 0.07, rw, y2 - y1 + p.h * 0.14, 7); ctx.fillStyle = '#31435f'; ctx.fill(); ctx.strokeStyle = hot ? CUR : '#a9b8cf'; ctx.lineWidth = 2; ctx.stroke(); text(ctx, 'מטען', S.x + 7 + rw / 2, (y1 + y2) / 2 + f * 0.35, f, { w: 700, max: rw - 6 });
    // הסוללה: המילוי הוא כמה היא מלאה
    const bw = C.w * 0.24, bh = y2 - y1 + p.h * 0.16, by = y1 - p.h * 0.08; rr(ctx, bx - bw / 2, by, bw, bh, 6); ctx.fillStyle = '#22324f'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#2f9a68'; ctx.fillRect(bx - bw / 2, by + bh * (1 - st.q), bw, bh); ctx.restore(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; rr(ctx, bx - bw / 2, by, bw, bh, 6); ctx.stroke(); text(ctx, 'סוללה', bx, (y1 + y2) / 2 + f * 0.35, f, { w: 700, max: bw - 5 });
    if (st.spark < 0.02) text(ctx, 'מגענים', kx, y2 + fs * 1.25, f, { w: 600, fill: st.kc ? '#fff' : SOFT, max: C.w * 0.45 });
    for (const [y, str] of [[y1, '+'], [y2, '−']]) text(ctx, str, C.x + 9, y - fs * 0.35, fs * 1.15, { w: 700, fill: DCC, dir: 'ltr' });
    if (st.I > 1) { const mv = time * (14 + st.I * 0.22); dots(ctx, [[S.x + 8 + rw, y1], [bx - bw / 2, y1]], mv, { gap: 20, r: 3.8 }); dots(ctx, [[bx - bw / 2, y2], [S.x + 8 + rw, y2]], mv, { gap: 20, r: 3.8 }); }
    if (st.spark > 0.02) for (const y of [y1, y2]) fade(ctx, st.spark * 2, () => { ctx.fillStyle = '#fff3c4'; ctx.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = (k % 2 ? 0.35 : 1) * fs * 1.5; ctx.lineTo(kx + r * Math.cos(a), y + r * Math.sin(a)); } ctx.fill(); });
  });
  P.plugBox(ctx, px, p.y + p.h * 0.06, pw, p.h * 0.94, fs, { k: st.plug, lk: st.lock, live: hot, lockY: 0.53 });
  for (const [y, c, w] of [[y1, L, 5], [y2, L, 5], [yC, CP, 3], [yE, PE, 3]]) { wire(ctx, [[px + 3, y], [px + pw - 3, y]], c, w); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(px + pw - 2, y, w === 5 ? 6 : 4, 0, 7); ctx.fill(); }
  if (st.leak > 0.05) fade(ctx, st.leak, () => { const X = (S.x + S.w + px) / 2; ctx.strokeStyle = '#ff7d6b'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(X, y2); const n = 8; for (let k = 1; k < n; k++) ctx.lineTo(X + (k % 2 ? 7 : -7), mix(y2, yE, k / n)); ctx.lineTo(X, yE); ctx.stroke(); });
  return { S, C, px, pw, mid: px + pw / 2 };
}
// שני פסים: המתח על הכבל והמתח של הסוללה
function bars(ctx, g, fs, st, { near = 0, safe = 0, test = '' } = {}) {
  rr(ctx, g.x, g.y, g.w, g.h, 9); ctx.fillStyle = '#081226'; ctx.fill(); ctx.strokeStyle = '#33476b'; ctx.lineWidth = 1; ctx.stroke();
  const M = 560, lw = fs * 4.1, vw = fs * 4.1, W = g.w - lw - vw - 20, x0 = g.x + vw + 10, rh = Math.min(g.h * 0.24, fs * 2.4), ya = g.y + g.h * 0.2, yb = g.y + g.h * 0.8, xr = x0 + W, X = (v) => xr - W * v / M;
  for (const [y, nm, v, col] of [[ya, 'כבל', st.Vc, CUR], [yb, 'סוללה', DC.Vb, '#5fd39a']]) { text(ctx, nm, g.x + g.w - 10, y + fs * 0.35, fs * 1.05, { w: 700, align: 'right' }); rr(ctx, x0, y - rh / 2, W, rh, 7); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill(); const w = W * v / M; if (w > 1) { rr(ctx, xr - w, y - rh / 2, w, rh, Math.min(7, w / 2)); ctx.fillStyle = col; ctx.fill(); } text(ctx, volts(v), g.x + vw + 2, y + fs * 0.38, fs * 1.15, { w: 700, fill: col, align: 'right', dir: 'ltr' }); }
  const mark = (v, str, col, z, full) => fade(ctx, z, () => { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(X(v), g.y + 6); ctx.lineTo(X(v), full ? g.y + g.h - 6 : ya + rh); ctx.stroke(); ctx.setLineDash([]); });
  mark(DC.Vb, '', '#5fd39a', near, true); mark(DC.safe, '', '#fff', safe, false); fade(ctx, safe, () => text(ctx, 'גבול של 60 וולט', X(DC.safe) - 8, (ya + yb) / 2 + fs * 0.3, fs * 0.95, { w: 700, align: 'right', max: W * 0.7 }));
  return { X, ya, yb, rh };
}
const lampAt = (ctx, b, fs, G, L, st, q) => (q ? pill(ctx, 'לסגור את המגענים?', clamp(G.mid, b.x + fs * 5, b.x + b.w - fs * 5), L.lampY, fs, { bg: '#fff', fill: INK, w: 700 }) : P.lamp(ctx, clamp(G.mid, b.x + fs * 4.5, b.x + b.w - fs * 4.5), L.lampY, fs, st.Vc > 30 ? 1 : 0));
const t4 = (s, a, z) => (s.free || s.still ? 0 : band(s.t, a, z));
function cpChip(ctx, g, fs, st) { P.stateChip(ctx, g.x + g.w * 0.8, g.y - fs * 0.45, fs, st.cp, g.w * 0.4); }
function withScope(ctx, b, s, ttl, o = {}) {
  const fs = F(b), t = clock(s), L = lay(b, fs, 0.34), st = full(s, t); title(ctx, b, fs, ttl); const G = net(ctx, L.p, fs, st, s.time, o); lampAt(ctx, b, fs, G, L, st);
  P.scope(ctx, L.g, fs * 0.92, (u) => full(s, u).cp, t, { per: 1, ripple: (u) => full(s, u).rip }); cpChip(ctx, L.g, fs, st);
  return { fs, L, G, st, t };
}
function hello(ctx, b, s) { const c = s.cue().s, { fs, L } = withScope(ctx, b, s, s.t > c[1] + 1 ? 'פולס צר: 5% מהזמן' : 'ההתחלה זהה', { dim: { power: 0.35 } }); const z = t4(s, c[1] + 2.5, c[2] - 0.2), z2 = s.still ? 1 : on(s.t, c[2] + 0.3); fade(ctx, z, () => pill(ctx, 'חמישה אחוזים, ולא כמות זרם', b.x + b.w / 2, L.g.y + L.g.h * 0.62, fs, { bg: CP, fill: INK, max: b.w - 30 })); fade(ctx, z2, () => pill(ctx, '5%: מכאן מדברים בהודעות', b.x + b.w / 2, L.g.y + L.g.h * 0.62, fs, { bg: '#fff', fill: INK, max: b.w - 30 })); }
// בועות הודעה: מהרכב (לבן) ומהעמדה (סגול)
function say(ctx, x, y, w, fs, str, car, z) { fade(ctx, z, () => { const h = fs * 1.95; rr(ctx, x, y, w, h, 10); ctx.fillStyle = car ? '#fff' : CP; ctx.fill(); ctx.beginPath(); const X = car ? x + w - 18 : x + 18; ctx.moveTo(X - 7, y + h - 1); ctx.lineTo(X + 7, y + h - 1); ctx.lineTo(X + (car ? 9 : -9), y + h + 8); ctx.fill(); text(ctx, str, x + w / 2, y + h / 2 + fs * 0.35, fs, { w: 700, fill: INK, max: w - 14 }); }); }
function talk(ctx, b, s) {
  const c = s.cue().s, t = s.t, fs = F(b), L = lay(b, fs, 0.5), st = full(s, t), G = (title(ctx, b, fs, 'הודעות על קו ' + C_P), net(ctx, L.p, fs, st, s.time, { dim: { power: 0.25 } })); lampAt(ctx, b, fs, G, L, st);
  const g = { ...L.g, h: L.g.h * 0.42 }; P.scope(ctx, g, fs * 0.9, (u) => full(s, u).cp, t, { per: 1, ripple: (u) => full(s, u).rip, marks: [9, 0, -12] }); pill(ctx, 'אות מהיר על הגל', g.x + g.w * 0.8, g.y - fs * 0.45, fs, { bg: CP, fill: INK, w: 700, max: g.w * 0.42 });
  const y = g.y + g.h + fs * 0.6, H = L.g.y + L.g.h - y, h = (H - 4) / 3, w = L.g.w * 0.72, S = s.still, a = S ? 1 : on(t, c[1] + 0.5, 0.3), d = S ? 1 : on(t, c[2] + 0.8, 0.3), e = S ? 1 : on(t, c[2] + 2.4, 0.3);
  say(ctx, L.g.x + L.g.w - w, y, w, fs, 'את העמדה שאני מחובר אליה?', true, a); say(ctx, L.g.x + L.g.w - w, y + h, w, fs, `עד ${ltr('450 V')}, עד ${ltr('250 A')}`, true, d); say(ctx, L.g.x, y + h * 2, w, fs, `עד ${ltr('1000 V')}, עד ${ltr('500 A')}`, false, e);
}
function withBars(ctx, b, s, ttl, o = {}) { const fs = F(b), t = clock(s), L = lay(b, fs, o.k ?? 0.32), st = full(s, t); title(ctx, b, fs, ttl(st)); const G = net(ctx, L.p, fs, st, s.time, o); lampAt(ctx, b, fs, G, L, st, o.q); const B = bars(ctx, L.g, fs, st, o.b?.(st) ?? {}); text(ctx, 'מתח', L.g.x + 2, L.g.y - fs * 0.5, fs * 0.95, { w: 600, fill: SOFT, align: 'left' }); cpChip(ctx, L.g, fs, st); return { fs, L, G, B, st, t }; }
function iso(ctx, b, s) {
  const c = s.cue().s, { fs, L, st } = withBars(ctx, b, s, (st) => (st.res === 'bad' ? 'דליפה: עוצרים' : st.res === 'ok' ? 'הבידוד תקין' : st.res === 'run' ? 'בודקים בידוד' : st.s2 > 0.5 ? 'הרכב מוכן, המגענים פתוחים' : 'קודם נועלים את התקע'));
  fade(ctx, st.res ? 1 : 0, () => pill(ctx, { run: 'בדיקה: יש דליפה להארקה?', ok: 'אין דליפה, ממשיכים', bad: 'יש דליפה. הטעינה לא מתחילה' }[st.res] ?? '', b.x + b.w / 2, L.g.y + L.g.h * 0.53, fs, { bg: { run: '#fff', ok: '#5fd39a', bad: '#ff7d6b' }[st.res], fill: INK, w: 700, max: b.w - 30 }));
}
function ask(ctx, b, s) { const { fs, L } = withBars(ctx, b, s, () => 'הבידוד תקין. מה עכשיו?', { q: true, b: () => ({ near: 1 }) }); pill(ctx, 'הפרש: 390 וולט', b.x + b.w / 2, L.g.y + L.g.h * 0.53, fs, { bg: '#ff7d6b', fill: INK, w: 700 }); }
function pre(ctx, b, s) {
  const { fs, L, st } = withBars(ctx, b, s, (st) => (st.spark ? 'בלי השוואה: זרם חזק וניצוץ' : st.kc ? 'המגענים נסגרו, כמעט בלי זרם' : 'משווים את המתח'), { b: () => ({ near: 1 }) }), d = Math.abs(DC.Vb - st.Vc);
  pill(ctx, st.spark ? 'הפרש של 390 וולט ברגע הסגירה' : st.kc ? 'מחובר' : d < DC.near ? 'הפרש קטן מ־20 וולט' : `הפרש: ${Math.round(d / 10) * 10} וולט`, b.x + b.w / 2, L.g.y + L.g.h * 0.53, fs, { bg: !st.spark && d < DC.near ? '#5fd39a' : '#ff7d6b', fill: INK, w: 700, max: b.w - 30 });
}
function flow(ctx, b, s) {
  const fs = F(b), t = clock(s), L = lay(b, fs, 0.42), st = full(s, t); title(ctx, b, fs, 'הרכב מבקש, העמדה נותנת'); const G = net(ctx, L.p, fs, st, s.time); lampAt(ctx, b, fs, G, L, st); const g = L.g, w = g.w * 0.49, A = Math.round(ampsAt(st.q) / 10) * 10, beat = s.still ? 1 : (s.time * 0.55) % 1;
  say(ctx, g.x + g.w - w, g.y, w, fs, `אני צריך ${A} אמפר`, true, s.still ? 1 : Math.min(1, 8 * beat, 1)); say(ctx, g.x, g.y, w, fs, `הנה ${Math.round(st.I / 10) * 10} אמפר`, false, s.still ? 1 : clamp((beat - 0.45) * 8, 0, 1));
  // הזרם לפי כמה הסוללה מלאה
  const y = g.y + fs * 3.2, h = g.y + g.h - y, x0 = g.x + fs * 3.4, W = g.w - fs * 3.4 - 14, Y = (a) => y + h - fs * 1.9 - (h - fs * 3.4) * a / DC.I; rr(ctx, g.x, y, g.w, h, 9); ctx.fillStyle = '#081226'; ctx.fill(); ctx.strokeStyle = '#33476b'; ctx.lineWidth = 1; ctx.stroke();
  for (const a of [0, 100, 200]) { ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.moveTo(x0, Y(a)); ctx.lineTo(x0 + W, Y(a)); ctx.stroke(); text(ctx, ltr(`${a} A`), x0 - 6, Y(a) + fs * 0.33, fs * 0.85, { fill: SOFT, align: 'right', dir: 'ltr' }); }
  const X = (q) => x0 + W * q; ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,211,77,.4)'; ctx.setLineDash([5, 5]); ctx.beginPath(); for (let k = 0; k <= 60; k++) { const q = k / 60; k ? ctx.lineTo(X(q), Y(ampsAt(q))) : ctx.moveTo(X(q), Y(ampsAt(q))); } ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = CUR; ctx.beginPath(); ctx.arc(X(st.q), Y(st.I), 7, 0, 7); ctx.fill();
  text(ctx, `הסוללה מלאה ב־${Math.round(st.q * 100)}%`, x0 + W, y + h - fs * 0.5, fs * 0.95, { w: 700, fill: '#5fd39a', align: 'right' }); text(ctx, 'הזרם', x0 + W, y + fs * 1.2, fs * 0.95, { w: 700, fill: CUR, align: 'right' });
}
function end(ctx, b, s) { const c = s.cue().s; const { fs, L, st } = withBars(ctx, b, s, (st) => (st.lock < 0.5 ? 'התקע משוחרר' : st.ks < 0.5 ? 'המתח בכבל יורד' : st.kc < 0.5 ? 'המגענים נפתחו, בלי זרם' : st.I < 2 ? 'הזרם נעצר' : 'הרכב מבקש אפס'), { b: () => ({ safe: 1 }) }); }
function estop(ctx, b, s) { withScope(ctx, b, s, stTitle(s)); }
const stTitle = (s) => { const st = stateAt(s, clock(s)); return st.kc < 0.5 ? 'נעצר: המגענים נפתחו' : st.rip > 0.5 ? 'טעינה רגילה' : st.s2 < 0.5 ? `קו ${C_P} חזר ל־9 וולט` : !st.ready ? 'העמדה הפסיקה את הפולסים' : 'ההודעות נפסקו'; };

const ACTS = { iso: ['ok', 'leak'], pre: ['again', 'skip'], estop: ['ev', 'st'] };
const DEF = {
  order: ORDER, cues: CUES, hold: { ask: 0.5, iso: 2.6, pre: 1.6, flow: 1.5, end: 2, estop: 2 }, stillAt: { iso: 0.97, pre: 1, flow: 1, end: 0.45, estop: 0.9 },
  act: (s, c) => { if (!Object.values(ACTS).flat().includes(c)) return false; if (!ACTS[s.mode]?.includes(c)) return true; s.goFree(); s.playing = !s.still; s.x = { f: c, t0: s.time }; return true; },
  scenes: { combo, hello, talk, iso, ask, pre, flow, end, estop },
};
export class Battery extends Player {
  constructor(still) { super(DEF, still); }
  seek(m, t) { this.start(m); this.t = Math.min(t, this.len()); this.playing = false; }
  // המחוון: כמה הסוללה מלאה
  command(c) { if (!c.startsWith('a:')) return super.command(c); if (this.mode !== 'flow') return; this.goFree(); this.x = { q: clamp(+c.slice(2) / 360, 0.05, 1), t0: this.time }; }
}
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export const sceneLen = (m) => CUES[m].dur + (DEF.hold[m] ?? 1.2);
export { layout };
