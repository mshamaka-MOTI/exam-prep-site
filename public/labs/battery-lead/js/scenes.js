// פרק 2 בסדרת הסוללות: מהמצבר לרכב ההיברידי. שש סצנות, לפי קטעי ההסבר הקולי (js/cues.js).
// התא, הטבלה וכלי הציור משותפים: ../../battery-volta/js/. הנתונים של GM EV1 ושל פריוס: ויקיפדיה וטויוטה, רשומים במסמך התסריט.
import { clamp, ease, mix, rr, text, pill, fade, arrow, ltr, INK, SOFT, E_COL, NIGHT } from '../../battery-volta/js/kit.js';
import { MATS, geom, drawCell, flowArrow, SITES } from '../../battery-volta/js/cell.js';
import { tile } from '../../battery-volta/js/table.js';
import { cellBox, socBar, car, lead } from '../../battery-volta/js/scenes.js';
import { Story, frame, at, FULL, equations, eqRoom, layout } from '../../battery-volta/js/story.js';
import { CUES } from './cues.js';

export const ORDER = ['lead', 'six', 'ask', 'ev1', 'nimh', 'hybrid'];
export const INFO = {
  lead: ['המצבר מבפנים', 'עופרת וחומצה', 'בפריקה שני הלוחות מתכסים בעופרת גופרתית, והחומצה נעשית מימית. בטעינה הכול חוזר.'],
  six: ['למה הוא עדיין כאן', 'שישה תאים', 'כל תא נותן בערך 2 וולט, ולכן יש שישה בטור. המצבר זול ונותן זרם חזק, אבל עופרת היא מתכת כבדה.'],
  ask: ['נחשו', 'רכב על מצברים', 'ברכב החשמלי של ג׳נרל מוטורס, בשנות התשעים, המצברים שקלו יותר מחצי טון. כמה הוא נסע בטעינה אחת?'],
  ev1: ['אותו רכב, סוללה אחרת', 'GM EV1', 'סוללת ניקל מטאל שקלה פחות, אגרה יותר אנרגיה, והרכב נסע רחוק יותר.'],
  nimh: ['ניקל מטאל הידריד', 'ספוג של מימן', 'הסגסוגת סופגת מימן כמו ספוג. בפריקה המימן יוצא ממנה ומשאיר בה אלקטרון. הנוזל הוא בסיס, והוא לא נגמר.'],
  hybrid: ['למה דווקא בהיברידי', 'קדימה ואחורה', 'הסוללה עמידה ומתאימה לזרם חזק בהאצה ובבלימה. אבל כל תא נותן רק 1.2 וולט, והיא מתרוקנת לאט גם בחניה.'],
};
const DEV = { discharge: 'פריקה: שני הלוחות מתכסים בחומר לבן, והחומצה נחלשת.', chargeup: 'טעינה: החומר הלבן נעלם, והחומצה חוזרת.' };
const DEVN = { discharge: 'פריקה: המימן יוצא מהסגסוגת, והאלקטרונים הולכים בחוץ.', chargeup: 'טעינה: המימן חוזר אל תוך הסגסוגת.' };
export const UI = {
  ask: { opts: [['בערך 100 עד 160 ק״מ', true], ['בערך 400 ק״מ', false]], right: 'נכון. לחצו על המשך כדי לראות מה שיפר את זה.', wrong: 'לא. לחצו על המשך כדי לראות כמה.' },
  buttons: (s) => (s.mode === 'lead' || s.mode === 'nimh' ? [['discharge', 'פריקה', s.free && s.dir > 0], ['chargeup', 'טעינה', s.free && s.dir < 0]] : []),
  note: (s) => (s.free ? (s.mode === 'lead' ? DEV : DEVN)[s.dir > 0 ? 'discharge' : 'chargeup'] : ''),
  formula: (s) => (s.mode === 'lead' ? 'Pb + PbO₂ + 2H₂SO₄ ⇄ 2PbSO₄ + 2H₂O' : s.mode === 'nimh' ? 'MH + NiOOH ⇄ M + Ni(OH)₂' : ''),
  still: ['nimh', 13],
};
const C_LEAD = '#9fb0c9', C_NI = '#62c48f', WHITE = '#f1f4f9';
const EQ = { lead: ['Pb + HSO₄⁻ → PbSO₄ + H⁺ + 2e⁻', 'PbO₂ + HSO₄⁻ + 3H⁺ + 2e⁻ → PbSO₄ + 2H₂O'], nimh: ['MH + OH⁻ → M + H₂O + e⁻', 'NiOOH + H₂O + e⁻ → Ni(OH)₂ + OH⁻'] };

/* ---------------- 08 ---------------- */
function sceneLead(ctx, b, s, L) {
  const { s: c, dur } = s.cue(), t = s.t, fs = clamp(b.h * 0.046, 12, 18), intro = s.free ? 0 : 1 - at(t, c[1] - 0.35), q = s.q(), chg = s.free ? s.dir < 0 : t > c[5];
  fade(ctx, intro, () => { const w = Math.min(b.w * 0.56, b.h * 0.66) * (1 + 0.05 * Math.sin(s.time * 3)); lead(ctx, b.x + (b.w - w) / 2, b.y + b.h * 0.44 - w * 0.31, w, true); text(ctx, 'המצבר', b.x + b.w / 2, b.y + b.h * 0.9, fs * 2, { w: 700, fill: E_COL }); });
  fade(ctx, 1 - intro, () => {
    const G = geom(cellBox(b, eqRoom(L, fs))), a = s.free ? 1 : at(t, c[3] - 0.1);
    drawCell(ctx, G, MATS.lead, { q, time: s.time, wire: 1, showWire: a, dev: a > 0.05 ? (chg ? 'charger' : 'lamp') : 'none', light: chg ? 0 : (s.free || t > c[3] ? 1 - ease((q - SITES) / 5) : 0), names: 1, hideR: s.free ? 0 : 1 - at(t, s.sub(1, 0.42)), liquidName: s.free ? 0 : at(t, c[2] + 0.2) * (1 - at(t, c[3])) });
    const run = s.free ? (chg ? q > 0 : q < FULL) : t > c[3] && q > 0 && q < FULL; if (run) flowArrow(ctx, G, chg ? -1 : 1, 1, chg ? 'טעינה' : 'פריקה');
    const mx = G.v.x + G.v.w / 2, wmax = G.R.x - G.L.x - G.L.w - 8, my = G.v.y + G.v.h - fs * 2.7, z = fs * 1.02;
    fade(ctx, s.free ? (q > SITES * 0.6 ? 1 : 0) : at(t, s.sub(3, 0.62)) * (1 - at(t, c[5])), () => { pill(ctx, 'לבן: עופרת גופרתית', mx, my, z, { bg: WHITE, fill: INK, max: wmax }); });
    fade(ctx, s.free ? (q > SITES * 0.6 ? 1 : 0) : at(t, c[4]) * (1 - at(t, c[5])), () => pill(ctx, 'החומצה מימית', mx, my + z * 2, z, { max: wmax }));
    fade(ctx, s.free ? (q < 2 ? 1 : 0) : at(t, dur - 0.2), () => pill(ctx, 'הכול חזר', mx, my, z * 1.1, { bg: E_COL, fill: INK, max: wmax }));
    equations(ctx, b, L, fs, EQ.lead, [C_LEAD, '#e39a72'], s.free ? [1, 1] : [at(t, s.sub(3, 0.2)), at(t, s.sub(3, 0.45))], s.free ? (chg ? 1 : 0) : at(t, c[5]));
  });
}
function qLead(s) { const { s: c, dur } = s.cue(), t = s.t; if (t < c[3]) return 0; if (t < c[5]) return FULL * clamp((t - c[3] - 0.2) / (c[5] - c[3] - 0.5), 0, 1); return FULL * (1 - clamp((t - c[5] - 0.2) / (dur - c[5] + 0.6), 0, 1)); }

/* ---------------- 09 ---------------- */
function cellIcon(ctx, x, y, w, h, on) {
  rr(ctx, x, y, w, h, 4); ctx.fillStyle = on ? '#6b531c' : '#26364f'; ctx.fill(); ctx.strokeStyle = on ? '#e9d9a8' : '#4a5a78'; ctx.lineWidth = 1.5; ctx.stroke();
  for (const [u, f] of [[0.2, C_LEAD], [0.58, '#a4552f']]) { rr(ctx, x + w * u, y - h * 0.08, w * 0.22, h * 0.9, 2); ctx.fillStyle = on ? f : '#3b4b68'; ctx.fill(); }
}
function sceneSix(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.055, 14, 22), cx = b.x + b.w / 2, p1 = 1 - at(t, c[2] - 0.2), p2 = at(t, c[2]) * (1 - at(t, c[4] - 0.15)), p3 = at(t, c[4] - 0.05);
  const n = t < c[1] ? 1 : clamp(1 + Math.floor((t - c[1] - 0.3) / 0.3) + 1, 1, 6);
  fade(ctx, p1, () => {
    const g = 6, w = Math.min((b.w - 40) / 6 - g, b.h * 0.2), h = w * 1.7, x0 = cx - 3 * (w + g) + g / 2, y = b.y + b.h * 0.3;
    for (let i = 0; i < 6; i++) { const on = i < n, u = i ? at(t, c[1] + 0.3 + (i - 1) * 0.3, 0.25) : at(t, 0.05); fade(ctx, i === 0 ? u : at(t, c[1]) * (0.25 + 0.75 * u), () => { cellIcon(ctx, x0 + i * (w + g), y, w, h, on); if (on) text(ctx, '2 V', x0 + i * (w + g) + w / 2, y + h + fs, fs * 0.86, { w: 700, dir: 'ltr' }); if (i) { ctx.strokeStyle = '#c9d6ea'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0 + i * (w + g) - g - w * 0.3, y - h * 0.14); ctx.lineTo(x0 + i * (w + g) + w * 0.32, y - h * 0.14); ctx.stroke(); } }); }
    text(ctx, ltr(`${n * 2} V`), cx, b.y + b.h * 0.9, fs * 3, { w: 700, fill: E_COL, dir: 'ltr' }); text(ctx, n > 1 ? 'שישה תאים בטור' : 'תא אחד', cx, b.y + fs * 1.7, fs * 1.15, { w: 700 });
  });
  fade(ctx, p2, () => {
    text(ctx, '1859', cx, b.y + b.h * 0.25, fs * 3.2, { w: 700, fill: E_COL, dir: 'ltr' }); text(ctx, 'גסטון פלנטה בנה את המצבר הראשון', cx, b.y + b.h * 0.25 + fs * 1.8, fs, { w: 600, fill: SOFT, max: b.w - 20 });
    const k = at(t, s.sub(2, 0.55)), w = Math.min(b.w * 0.6, b.h * 0.72), sh = k * (1 - at(t, c[3] - 0.1)) * Math.sin(s.time * 40) * 1.2; fade(ctx, k, () => car(ctx, cx - w / 2 + sh, b.y + b.h * 0.5, w, true));
    fade(ctx, at(t, c[3]), () => pill(ctx, 'זול', cx + b.w * 0.22, b.y + b.h * 0.93, fs * 1.2, { bg: '#fff', fill: INK })); fade(ctx, at(t, s.sub(3, 0.45)), () => pill(ctx, 'זרם חזק', cx - b.w * 0.2, b.y + b.h * 0.93, fs * 1.2, { bg: E_COL, fill: INK }));
  });
  fade(ctx, p3, () => {                                     // מסת אטום: עופרת מול ליתיום
    const base = b.y + b.h * 0.84, hh = b.h * 0.56, bw = b.w * 0.26, k = at(t, c[4] + 0.1, 0.9);
    text(ctx, 'כמה שוקל אטום אחד?', cx, b.y + fs * 1.8, fs * 1.15, { w: 700 });
    [[0.72, 207, 'עופרת', C_LEAD], [0.28, 7, 'ליתיום', '#c9b6ff']].forEach(([u, m, nm, col], i) => { const h = Math.max(3, hh * m / 207 * (i ? at(t, c[5]) : k)), x = b.x + b.w * u; rr(ctx, x - bw / 2, base - h, bw, h, 5); ctx.fillStyle = col; ctx.fill(); fade(ctx, i ? at(t, c[5]) : k, () => { text(ctx, String(m), x, base - h - fs * 0.5, fs * 1.7, { w: 700, fill: col, dir: 'ltr' }); text(ctx, nm, x, base + fs * 1.4, fs * 1.1, { w: 700 }); }); });
  });
}

/* ---------------- 10, 11 ---------------- */
function ev1(ctx, x, y, w, col, count = 26) {                // רכב נמוך עם גב שיורד לאט, והסוללה לאורכו
  const h = w * 0.34, X = (u) => x + u * w, Y = (v) => y + v * h;
  ctx.fillStyle = '#e9f0fb'; ctx.beginPath(); ctx.moveTo(X(0.01), Y(0.72)); ctx.quadraticCurveTo(X(0.0), Y(0.5), X(0.14), Y(0.42)); ctx.quadraticCurveTo(X(0.36), Y(0.02), X(0.56), Y(0.04)); ctx.quadraticCurveTo(X(0.82), Y(0.1), X(0.99), Y(0.42)); ctx.quadraticCurveTo(X(1.01), Y(0.6), X(0.98), Y(0.74)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = NIGHT; ctx.beginPath(); ctx.moveTo(X(0.27), Y(0.38)); ctx.quadraticCurveTo(X(0.4), Y(0.13), X(0.55), Y(0.14)); ctx.quadraticCurveTo(X(0.7), Y(0.18), X(0.8), Y(0.38)); ctx.closePath(); ctx.fill();
  const n = 13, bw = w * 0.5 / n, x0 = X(0.26); for (let i = 0; i < count; i++) { rr(ctx, x0 + (i % n) * bw + 0.7, Y(0.47 + 0.15 * Math.floor(i / n)), bw - 1.4, h * 0.125, 1.5); ctx.fillStyle = col; ctx.fill(); }
  for (const u of [0.17, 0.83]) { ctx.beginPath(); ctx.arc(X(u), Y(0.78), h * 0.19, 0, 7); ctx.fillStyle = '#26364f'; ctx.fill(); ctx.lineWidth = h * 0.05; ctx.strokeStyle = '#c5d1e4'; ctx.stroke(); }
}
function sceneAsk(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.055, 14, 22), cx = b.x + b.w / 2, w = Math.min(b.w * 0.82, b.h * 1.25), go = at(t, c[2]), n = Math.round(26 * clamp((t - s.sub(1, 0.42)) / 1.6, 0, 1));
  fade(ctx, at(t, c[0] + 0.1), () => { ev1(ctx, cx - w / 2 - (1 - at(t, 0.1, 0.9)) * b.w * 0.6, b.y + b.h * 0.2, w, C_LEAD, n); });
  fade(ctx, at(t, c[1]), () => text(ctx, 'GM EV1, שנות התשעים', cx, b.y + fs * 1.6, fs, { w: 700, fill: SOFT }));
  fade(ctx, at(t, s.sub(1, 0.7)), () => text(ctx, '533 ק״ג של מצברים', cx, b.y + b.h * 0.2 + w * 0.34 + fs * 1.5, fs * 1.2, { w: 700, fill: C_LEAD }));
  fade(ctx, go, () => {
    const y = b.y + b.h * 0.86, x1 = b.x + b.w - 20, x0 = b.x + 20; arrow(ctx, x1, y, x0, y, E_COL, 4, 13, [9, 7]); ctx.beginPath(); ctx.arc(cx, y, fs * 1.35, 0, 7); ctx.fillStyle = E_COL; ctx.fill(); text(ctx, '?', cx, y + fs * 0.62, fs * 1.9, { w: 700, fill: INK }); text(ctx, 'כמה קילומטרים בטעינה אחת?', cx, y - fs * 2, fs, { w: 700, max: b.w - 20 });
  });
}
const ROWS = [['טווח, ק״מ', [97, 161], [121, 241], 260], ['משקל הסוללה, ק״ג', 533, 480, 600], ['אנרגיה, קוט״ש', 16.5, 26.4, 30]];
function sceneEv1(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.05, 13, 20), w = Math.min(b.w * 0.34, 150), k2 = at(t, c[1] + 0.3), when = [0.1, c[1] + 1.2, c[2] + 0.5];
  ev1(ctx, b.x + b.w / 2 - w / 2, b.y + 6, w, k2 > 0.5 ? C_NI : C_LEAD);
  const top = b.y + w * 0.34 + 14, lg = top + fs * 1.1; fade(ctx, 1, () => { ctx.fillStyle = C_LEAD; ctx.fillRect(b.x + b.w * 0.94 - fs * 0.8, lg - fs * 0.7, fs * 0.8, fs * 0.8); text(ctx, 'עופרת', b.x + b.w * 0.94 - fs * 1.2, lg, fs, { w: 700, fill: C_LEAD, align: 'right' }); });
  fade(ctx, k2, () => { ctx.fillStyle = C_NI; ctx.fillRect(b.x + b.w * 0.56 - fs * 0.8, lg - fs * 0.7, fs * 0.8, fs * 0.8); text(ctx, 'ניקל מטאל', b.x + b.w * 0.56 - fs * 1.2, lg, fs, { w: 700, fill: C_NI, align: 'right' }); });
  const h = (b.y + b.h - lg - fs * 0.7) / 3, bw = b.w - 24, xr = b.x + b.w - 12;
  ROWS.forEach(([nm, a, z, mx], i) => fade(ctx, at(t, when[i]), () => {
    const y = lg + fs * 0.6 + i * h, bh = clamp((h - fs * 1.7) / 2.3, 9, 24), hot = i === 0 ? t > c[2] : i === 1 ? t > c[2] && t < c[3] : false;
    text(ctx, nm, xr, y + fs * 1.05, fs, { w: 700, align: 'right', fill: hot ? E_COL : '#fff' });
    [[a, C_LEAD, 1], [z, C_NI, k2 * at(t, Math.max(when[i], c[1] + 0.5) + 0.3)]].forEach(([v, col, k], j) => { const yy = y + fs * 1.45 + j * (bh + 3), g = ease((t - when[i]) / 0.9) * (j ? k : 1), lo = (Array.isArray(v) ? v[0] : 0) / mx * bw * 0.72, hi = (Array.isArray(v) ? v[1] : v) / mx * bw * 0.72 * g; fade(ctx, k, () => { if (lo) { rr(ctx, xr - lo, yy, lo, bh, 3); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill(); } if (hi > lo) { rr(ctx, xr - hi, yy, hi - lo, bh, 3); ctx.fillStyle = col; ctx.fill(); } text(ctx, ltr(Array.isArray(v) ? `${v[0]}–${v[1]}` : String(v)), xr - Math.max(hi, lo) - 8, yy + bh * 0.5 + fs * 0.36, fs, { w: 700, fill: col, align: 'right', dir: 'ltr' }); }); });
  }));
}

/* ---------------- 12 ---------------- */
function sceneNimh(ctx, b, s, L) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.048, 12.5, 18), q = s.q(), chg = s.free && s.dir < 0, G = geom(cellBox(b, eqRoom(L, fs))), a = s.free ? 1 : at(t, c[3] - 0.2);
  drawCell(ctx, G, MATS.nimh, { q, time: s.time, wire: 1, showWire: a, dev: a > 0.05 ? (chg ? 'charger' : 'lamp') : 'none', light: chg ? 0 : (s.free ? (q < FULL ? 1 : 0) : at(t, c[3] + 0.6)), names: 1, hideR: s.free ? 0 : 1 - at(t, c[1]), hideL: s.free ? 0 : 1 - at(t, c[2]), liquidName: s.free ? 0.0 : at(t, c[4]), liquidText: 'בסיס, לא חומצה' });
  if (s.free ? (chg ? q > 0 : q < FULL) : t > c[3] + 0.3) flowArrow(ctx, G, chg ? -1 : 1, 1, chg ? 'טעינה' : 'אלקטרונים');
  fade(ctx, s.free ? 0 : 1 - at(t, c[1] - 0.2), () => { text(ctx, 'ניקל מטאל הידריד', b.x + b.w / 2, G.v.y + G.v.h * 0.5, fs * 1.8, { w: 700, fill: E_COL, max: b.w - 30 }); text(ctx, ltr('Ni-MH'), b.x + b.w / 2, G.v.y + G.v.h * 0.5 + fs * 1.9, fs * 1.3, { w: 600, dir: 'ltr' }); });
  fade(ctx, s.free ? 0 : at(t, s.sub(2, 0.6)) * (1 - at(t, c[3])), () => pill(ctx, 'כמו ספוג', G.v.x + G.v.w / 2, G.v.y + G.v.h * 0.5, fs * 1.3, { bg: E_COL, fill: INK }));
  equations(ctx, b, L, fs, EQ.nimh, ['#cfe0f7', C_NI], s.free ? [1, 1] : [at(t, s.sub(3, 0.3)), at(t, s.sub(3, 0.6))], chg ? 1 : 0);
}
const qNimh = (s) => clamp((s.t - s.cue().s[3] - 0.4) * 1.5, 0, FULL - 4);

/* ---------------- 13 ---------------- */
function sceneHybrid(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.055, 14, 22), cx = b.x + b.w / 2, p1 = 1 - at(t, c[2] - 0.15), p2 = at(t, c[2]) * (1 - at(t, c[3] - 0.15)), p3 = at(t, c[3]) * (1 - at(t, c[4] - 0.15)), p4 = at(t, c[4]);
  fade(ctx, p1, () => {
    const w = Math.min(b.w * 0.74, b.h * 0.95), y = b.y + b.h * 0.16, k = at(t, c[1]), ph = ((s.time * 0.8) % 2) < 1, acc = ph ? 1 : -1; car(ctx, cx - w / 2 + (k ? Math.sin(s.time * 0.8 * Math.PI) * b.w * 0.03 : 0), y, w, true); text(ctx, 'רכב היברידי', cx, b.y + fs * 1.5, fs, { w: 700, fill: SOFT });
    fade(ctx, k, () => { const yy = b.y + b.h * 0.74, xb = cx + b.w * 0.3, xm = cx - b.w * 0.3, r = Math.min(b.w * 0.11, b.h * 0.11); rr(ctx, xb - r * 1.2, yy - r * 0.75, r * 2.4, r * 1.5, 6); ctx.fillStyle = C_NI; ctx.fill(); text(ctx, 'סוללה', xb, yy + fs * 0.35, fs, { w: 700, fill: INK, max: r * 2.2 }); ctx.beginPath(); ctx.arc(xm, yy, r, 0, 7); ctx.fillStyle = '#e6eefb'; ctx.fill(); text(ctx, 'מנוע', xm, yy + fs * 0.35, fs, { w: 700, fill: INK, max: r * 1.8 });
      arrow(ctx, acc > 0 ? xb - r * 1.4 : xm + r * 1.2, yy, acc > 0 ? xm + r * 1.2 : xb - r * 1.4, yy, acc > 0 ? E_COL : '#8fe3b4', 6, 16); text(ctx, acc > 0 ? 'האצה' : 'בלימה', cx, yy - fs * 0.9, fs * 1.2, { w: 700, fill: acc > 0 ? E_COL : '#8fe3b4' }); });
  });
  fade(ctx, p2, () => {
    text(ctx, 'פריוס הראשונה, 1997', cx, b.y + fs * 1.7, fs * 1.2, { w: 700, fill: E_COL }); const cols = 24, w = (b.w - 40) / cols, h = Math.min(b.h * 0.05, w * 1.5), n = Math.round(240 * clamp((t - c[2] - 0.2) / 1.5, 0, 1)), y0 = b.y + b.h * 0.22;
    for (let i = 0; i < 240; i++) { rr(ctx, b.x + 20 + (i % cols) * w + 1, y0 + Math.floor(i / cols) * h + 1, w - 2, h - 2, 1.5); ctx.fillStyle = i < n ? C_NI : '#26364f'; ctx.fill(); }
    text(ctx, ltr('240 × 1.2 V = 288 V'), cx, Math.min(y0 + 10 * h + fs * 2.2, b.y + b.h - fs * 0.6), fs * 1.35, { w: 700, dir: 'ltr', max: b.w - 20 });
  });
  fade(ctx, p3, () => {
    text(ctx, ltr('1.2 V'), cx, b.y + b.h * 0.3, fs * 3, { w: 700, fill: C_NI, dir: 'ltr' }); text(ctx, 'רק זה, מכל תא', cx, b.y + b.h * 0.3 + fs * 1.7, fs * 1.05, { w: 600 });
    fade(ctx, at(t, s.sub(3, 0.55)), () => { const k = 1 - 0.55 * clamp((t - s.sub(3, 0.6)) / 2, 0, 1), w = Math.min(b.w * 0.5, 230), h = fs * 2, x = cx - w / 2, y = b.y + b.h * 0.62; rr(ctx, x, y, w, h, 6); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); rr(ctx, x + w * (1 - k) + 4, y + 4, w * k - 8, h - 8, 3); ctx.fillStyle = k > 0.6 ? C_NI : '#ffb24d'; ctx.fill(); text(ctx, 'מתרוקנת לאט, גם בחניה', cx, y + h + fs * 1.7, fs * 1.05, { w: 700, fill: '#ffb24d', max: b.w - 16 }); });
  });
  fade(ctx, p4, () => {
    text(ctx, 'קל וחזק יותר', cx, b.y + b.h * 0.18, fs * 1.6, { w: 700 }); const sz = Math.min(b.w, b.h) * 0.42, x = cx - sz / 2, y = b.y + b.h * 0.28, g = 0.5 + 0.5 * Math.sin(s.time * 4); ctx.save(); ctx.shadowColor = E_COL; ctx.shadowBlur = 12 + 18 * g; rr(ctx, x, y, sz, sz, sz * 0.12); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); const li = at(t, c[5] - 0.1, 0.4); fade(ctx, 1 - li, () => text(ctx, '?', cx, y + sz * 0.72, sz * 0.62, { w: 700, fill: INK })); tile(ctx, 3, x, y, sz, li);
    fade(ctx, at(t, c[5]), () => text(ctx, 'המתכת הקלה ביותר', cx, y + sz + fs * 2, fs * 1.05, { w: 700, fill: E_COL, max: b.w - 16 }));
  });
}
const DEF = {
  order: ORDER, cues: CUES, hold: { lead: 1.6, six: 1.2, ask: 0, ev1: 1.6, nimh: 1.8, hybrid: 1.8 }, stillAt: { lead: 0.62, six: 1, ev1: 1, nimh: 0.95 },
  q: (s) => (s.mode === 'lead' ? qLead(s) : s.mode === 'nimh' ? qNimh(s) : 0),
  scenes: { lead: sceneLead, six: sceneSix, ask: sceneAsk, ev1: sceneEv1, nimh: sceneNimh, hybrid: sceneHybrid },
  lit: {
    lead: (s, put) => { const c = s.cue().s; put(82, 0.1); put(8, s.sub(1, 0.5)); put(16, c[2] + 0.2); put(1, c[2] + 0.6); },
    six: (s, put) => { put(82); put(3, s.cue().s[5]); },
    ask: (s, put) => put(82),
    ev1: (s, put, set) => { const c = s.cue().s; set(82, 1 - at(s.t, c[1])); put(28, c[1]); },
    nimh: (s, put) => { const c = s.cue().s; put(28, c[1]); put(8, c[1] + 0.5); put(57, c[2]); put(1, s.sub(2, 0.4)); put(19, c[4]); },
    hybrid: (s, put, set) => { const c = s.cue().s, k = at(s.t, c[4]); set(28, 1 - k); const e = at(s.t, c[5]); set(1, 1 - k); set(57, 1 - k); for (const z of [3, 11, 19, 37, 55, 87]) set(z, z === 3 ? Math.max(0.62 * k, e) : 0.62 * k * (1 - e)); },
  },
};
export class Battery extends Story { constructor(still) { super(DEF, still); } }
export const sceneLen = (m) => new Battery().len(m);
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export { layout };
