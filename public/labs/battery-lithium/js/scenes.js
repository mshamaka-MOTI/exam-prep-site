// פרק 3 בסדרת הסוללות: משפחת הליתיום. שש סצנות, לפי קטעי ההסבר הקולי (js/cues.js).
// התא, הסולם, הטבלה וכלי הציור משותפים: ../../battery-volta/js/.
import { clamp, ease, mix, rr, text, pill, fade, arrow, electron, ion, ltr, INK, SOFT, E_COL, I_COL, NIGHT } from '../../battery-volta/js/kit.js';
import { MATS, geom, drawCell, flowArrow } from '../../battery-volta/js/cell.js';
import { tile, cellAt } from '../../battery-volta/js/table.js';
import { cellBox, car } from '../../battery-volta/js/scenes.js';
import { Story, frame, at, FULL, equations, eqRoom, layout } from '../../battery-volta/js/story.js';
import { CUES } from './cues.js';

export const ORDER = ['why', 'inside', 'ask', 'row', 'heat', 'cobalt'];
export const INFO = {
  why: ['למה ליתיום', 'קל ומוסר בקלות', 'ליתיום הוא המתכת הקלה ביותר, והוא מוסר את האלקטרון החיצוני שלו בקלות. לכן תא ליתיום נותן יותר מ־3 וולט.'],
  inside: ['תא ליתיום יון', 'שני מארחים', 'הליתיום נודד בין שכבות הגרפיט לבין תרכובת של מתכת וחמצן. האלקטרונים עוברים בחוץ, דרך הממיר והמנוע.'],
  ask: ['נחשו', 'NMC או LFP', 'בשני רכבים יש סוללת ליתיום. באחד כתוב NMC, ובשני LFP. מה שונה ביניהם?'],
  row: ['המתכות של השורה הרביעית', 'החומר בצד החיובי', 'NMC: ניקל, מנגן וקובלט. NCA: ניקל, קובלט ואלומיניום. LFP: ליתיום, ברזל וזרחן. ליתיום יש בכולן.'],
  heat: ['טווח מול בטיחות ומחיר', 'חום וחמצן', 'ניקל נותן טווח, אבל בחום גבוה החומר משחרר חמצן. ב־LFP החמצן קשור חזק לזרחן, ולכן היא יציבה וזולה יותר.'],
  cobalt: ['בלי קובלט', 'מנגן במקום', 'קובלט יקר, ורובו מגיע מקונגו. ב־LFP אין קובלט, והצעד הבא הוא להוסיף לה מנגן, שמעלה את המתח.'],
};
export const UI = {
  ask: { opts: [['החומר בצד החיובי', true], ['החומר בצד השלילי', false]], right: 'נכון. לחצו על המשך כדי לראות אילו חומרים.', wrong: 'לא. לחצו על המשך כדי לראות מה שונה.' },
  buttons: (s) => (s.mode === 'inside' ? [['discharge', 'נסיעה', s.free && s.dir > 0], ['chargeup', 'טעינה', s.free && s.dir < 0]] : s.mode === 'heat' ? [['hot', s.x.hot ? 'קירור' : 'חימום התאים', s.x.hot]] : []),
  note: (s) => (s.mode === 'inside' && s.free ? (s.dir > 0 ? 'נסיעה: הליתיום עובר לצד החיובי, והמנוע מסתובב.' : 'טעינה: הליתיום חוזר אל בין שכבות הגרפיט.') : s.mode === 'heat' && s.free ? (s.x.hot ? 'חם מאוד: ב־NMC, מימין, החמצן יוצא. ב־LFP, משמאל, הוא נשאר צמוד לזרחן.' : 'התאים קרים. החמצן במקום בשניהם.') : ''),
  formula: (s) => (s.mode === 'inside' ? 'LiₓC₆ + Li₁₋ₓMO₂ ⇄ C₆ + LiMO₂' : s.mode === 'heat' ? 'FePO₄ + Li⁺ + e⁻ → LiFePO₄' : ''),
  still: ['inside', 13],
};
const EL_COL = { 3: '#c9b6ff', 28: '#62c48f', 25: '#d987c8', 27: '#5b8def', 13: '#b9c4d6', 26: '#e0874f', 15: '#ffd34d', 8: '#e2503c' };
const OX = '#ff8b7a', EQ = ['LiₓC₆ → C₆ + xLi⁺ + xe⁻', 'Li₁₋ₓMO₂ + xLi⁺ + xe⁻ → LiMO₂'];
const ball = (ctx, x, y, r, col, s, ink = INK) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.stroke(); if (s) text(ctx, s, x, y + r * 0.36, r * 1.02, { w: 700, fill: ink, dir: 'ltr', max: r * 1.8 }); };

/* ---------------- 14 ---------------- */
function sceneWhy(ctx, b, s, L) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.055, 14, 22), cx = b.x + b.w / 2, k3 = at(t, c[3] - 0.15), k4 = at(t, c[4] - 0.15);
  fade(ctx, 1 - k3, () => {                                 // אטום ליתיום: שתי קליפות, והאלקטרון החיצוני יוצא
    const R = Math.min(b.w * 0.3, b.h * 0.33), x = cx - b.w * 0.16, y = b.y + b.h * 0.52, out = at(t, s.sub(2, 0.55), 1.1);
    fade(ctx, at(t, 0.5), () => { const sz = Math.min(b.w * 0.27, b.h * 0.3); tile(ctx, 3, b.x + b.w - sz - 12, b.y + 12, sz); });
    fade(ctx, at(t, s.sub(1, 0.35)), () => text(ctx, 'המתכת הקלה ביותר', b.x + 12, b.y + fs * 1.7, fs * 1.15, { w: 700, fill: E_COL, align: 'left', max: b.w * 0.6 }));
    fade(ctx, at(t, c[1]), () => {
      for (const r of [0.42, 1]) { ctx.beginPath(); ctx.arc(x, y, R * r, 0, 7); ctx.strokeStyle = 'rgba(201,214,234,.55)'; ctx.lineWidth = 2; ctx.stroke(); }
      ball(ctx, x, y, R * 0.24, EL_COL[3], 'Li'); for (const i of [0, 1]) electron(ctx, x + Math.cos(s.time * 1.6 + i * Math.PI) * R * 0.42, y + Math.sin(s.time * 1.6 + i * Math.PI) * R * 0.42, 6);
      const a = -0.6 + s.time * 0.0; electron(ctx, x + Math.cos(a) * R + out * b.w * 0.3, y + Math.sin(a) * R + out * b.h * 0.2, 9);
      fade(ctx, at(t, c[2]), () => { text(ctx, 'אלקטרון אחד בחוץ', x, y + R + fs * 1.6, fs, { w: 700, fill: E_COL }); });
      fade(ctx, out, () => arrow(ctx, x + Math.cos(a) * R + 14, y + Math.sin(a) * R + 9, x + Math.cos(a) * R + b.w * 0.26, y + Math.sin(a) * R + b.h * 0.17, E_COL, 3, 11, [6, 5]));
    });
  });
  fade(ctx, k3 * (1 - k4), () => {                          // מתח תא: שלוש סוללות
    text(ctx, 'מתח של תא אחד', cx, b.y + fs * 1.7, fs * 1.15, { w: 700 }); const base = b.y + b.h * 0.84, hh = b.h * 0.56, w = b.w * 0.2;
    [[0.82, 1.2, 'ניקל מטאל', '#62c48f', '1.2'], [0.5, 2, 'עופרת', '#9fb0c9', '2'], [0.18, 3.7, 'ליתיום', EL_COL[3], '3.2–3.7']].forEach(([u, v, nm, col, lb], i) => { const g = at(t, c[3] + i * 0.35, 0.7), h = hh * v / 3.7 * g, x = b.x + b.w * u; rr(ctx, x - w / 2, base - h, w, h, 6); ctx.fillStyle = col; ctx.fill(); fade(ctx, g, () => { text(ctx, ltr(lb + ' V'), x, base - h - fs * 0.45, fs * (i === 2 ? 1.35 : 1.05), { w: 700, fill: col, dir: 'ltr', max: b.w * 0.32 }); text(ctx, nm, x, base + fs * 1.35, fs, { w: 700, max: b.w * 0.3 }); }); });
  });
  fade(ctx, k4, () => {                                     // ליתיום ומים
    const x = cx + b.w * 0.24, y = b.y + b.h * 0.42, r = Math.min(b.w * 0.13, b.h * 0.13), p = clamp((t - c[4]) / 1.6, 0, 1), hit = p >= 1; ball(ctx, x, y, r, EL_COL[3], 'Li'); ball(ctx, mix(cx - b.w * 0.36, x - r * 1.9, ease(p)), y, r * 0.86, '#7cc4ff', 'H₂O');
    if (hit) { const g = 0.6 + 0.4 * Math.sin(s.time * 14); ctx.strokeStyle = '#ffb24d'; ctx.lineWidth = 4; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25); ctx.lineTo(x + Math.cos(a) * r * (1.5 + 0.35 * g), y + Math.sin(a) * r * (1.5 + 0.35 * g)); ctx.stroke(); } }
    text(ctx, 'ליתיום ומים: תגובה חזקה', cx, b.y + fs * 1.8, fs * 1.15, { w: 700, fill: '#ffb24d', max: b.w - 16 }); fade(ctx, at(t, s.sub(4, 0.55)), () => { pill(ctx, 'לכן הנוזל בתא בלי מים', cx, b.y + b.h * 0.86, fs * 1.25, { bg: E_COL, fill: INK, max: b.w - 16 }); });
  });
}

/* ---------------- 15 ---------------- */
function sceneInside(ctx, b, s, L) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.048, 12.5, 18), q = s.q(), chg = s.free ? s.dir < 0 : t > c[6], G = geom(cellBox(b, eqRoom(L, fs))), a = s.free ? 1 : at(t, c[4] - 0.2), intro = s.free ? 0 : 1 - at(t, c[1] - 0.1);
  fade(ctx, intro, () => { const cx = b.x + b.w / 2, y = b.y + b.h * 0.46, w = b.w * 0.42, h = b.h * 0.3; rr(ctx, cx - w / 2, y - h / 2, w, h, 10); ctx.fillStyle = '#b9b3cf'; ctx.fill(); text(ctx, 'גוש ליתיום', cx, y + fs * 0.5, fs * 1.5, { w: 700, fill: INK }); fade(ctx, at(t, s.sub(0, 0.45)), () => { ctx.strokeStyle = '#ff6d5a'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(cx - w * 0.62, y - h * 0.72); ctx.lineTo(cx + w * 0.62, y + h * 0.72); ctx.moveTo(cx + w * 0.62, y - h * 0.72); ctx.lineTo(cx - w * 0.62, y + h * 0.72); ctx.stroke(); }); });
  fade(ctx, 1 - intro, () => {
    drawCell(ctx, G, MATS.liion, { q, time: s.time, wire: 1, showWire: a, dev: a > 0.05 ? (chg ? 'charger' : 'motor') : 'none', spin: s.spin, names: s.free ? 1 : at(t, c[2]), hideR: s.free ? 0 : 0.75 * (1 - at(t, c[3])), hideL: s.free ? 0 : 0.75 * (1 - at(t, c[2])), hl: s.free ? null : t > c[4] && t < c[5] ? 'in' : t > c[5] && t < c[6] ? 'out' : null });
    if (s.free ? (chg ? q > 0 : q < FULL) : t > c[5] && (chg ? q > 0 : true)) flowArrow(ctx, G, chg ? -1 : 1, 1, chg ? 'טעינה' : 'נסיעה');
    if (!s.free) { fade(ctx, at(t, c[1]) * (1 - at(t, c[2] - 0.1)), () => pill(ctx, 'שני מארחים', G.v.x + G.v.w / 2, G.v.y + G.v.h * 0.5, fs * 1.4, { bg: E_COL, fill: INK })); fade(ctx, at(t, c[4] + 0.2) * (1 - at(t, c[5])), () => pill(ctx, 'יוני ליתיום', G.v.x + G.v.w / 2, G.v.y + G.v.h - fs * 1.2, fs * 1.1, { fill: I_COL })); }
    equations(ctx, b, L, fs, EQ, ['#cfd6e2', OX], s.free ? [1, 1] : [at(t, s.sub(4, 0.3)), at(t, s.sub(4, 0.65))], s.free ? (chg ? 1 : 0) : at(t, c[6]));
  });
}
function qIn(s) { const { s: c, dur } = s.cue(), t = s.t, top = 19; if (t < c[4]) return 0; if (t < c[6]) return top * clamp((t - c[4] - 0.2) / (c[6] - c[4] - 0.4), 0, 1); return top * (1 - clamp((t - c[6] - 0.2) / (dur - c[6] + 1.2), 0, 1)); }

/* ---------------- 16 ---------------- */
function pack(ctx, x, y, w, h, label, sub, col = '#d6deea') { rr(ctx, x + w * 0.3, y - h * 0.07, w * 0.4, h * 0.09, 3); ctx.fillStyle = '#8d9bb5'; ctx.fill(); rr(ctx, x, y, w, h, 9); ctx.fillStyle = col; ctx.fill(); text(ctx, label, x + w / 2, y + h * 0.42, w * 0.27, { w: 700, fill: INK, dir: 'ltr', max: w * 0.9 }); if (sub) text(ctx, sub, x + w / 2, y + h * 0.64, w * 0.12, { w: 600, fill: INK, max: w * 0.9 }); }
function sceneAsk(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.055, 14, 22), cx = b.x + b.w / 2, w = Math.min(b.w * 0.36, b.h * 0.42), cw = Math.min(b.w * 0.4, b.h * 0.5), y = b.y + b.h * 0.4, h = w * 0.95;
  [[0.74, 'NMC', 0.12], [0.26, 'LFP', 0.6]].forEach(([u, n, f], i) => { const x = b.x + b.w * u, k = at(t, c[1] + i * 0.3); fade(ctx, k, () => { car(ctx, x - cw / 2, b.y + b.h * 0.07, cw, true); }); fade(ctx, at(t, s.sub(2, f * 0.9)), () => pack(ctx, x - w / 2, y, w, h, n, 'סוללת ליתיום')); });
  fade(ctx, 1 - at(t, c[1]), () => text(ctx, 'במה הן שונות?', cx, b.y + b.h * 0.5, fs * 1.8, { w: 700, fill: E_COL, max: b.w - 20 }));
  fade(ctx, at(t, c[3]), () => { const g = 1 + 0.06 * Math.sin(s.time * 5); ctx.beginPath(); ctx.arc(cx, y + h * 0.5, fs * 1.25 * g, 0, 7); ctx.fillStyle = E_COL; ctx.fill(); text(ctx, '?', cx, y + h * 0.5 + fs * 0.62, fs * 1.8, { w: 700, fill: INK }); text(ctx, 'מה שונה ביניהם?', cx, b.y + b.h * 0.93, fs * 1.2, { w: 700 }); });
}

/* ---------------- 17 ---------------- */
const CARDS = [['NMC', [28, 25, 27], 2], ['NCA', [28, 27, 13], 3], ['LFP', [3, 26, 15], 4]];
function sceneRow(ctx, b, s, L) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.055, 14, 22), cx = b.x + b.w / 2, rowH = b.h / 3, sz = Math.min(rowH * 0.74, b.w * 0.19);
  fade(ctx, 1 - at(t, c[2] - 0.2), () => { text(ctx, 'החומר בצד החיובי', cx, b.y + b.h * 0.42, fs * 1.8, { w: 700, fill: E_COL, max: b.w - 16 }); fade(ctx, at(t, c[1]), () => { text(ctx, 'השורה הרביעית בטבלה', cx, b.y + b.h * 0.42 + fs * 2.4, fs * 1.25, { w: 700 }); arrow(ctx, cx, b.y + b.h * 0.42 + fs * 3.4, cx, b.y + b.h - 8, '#fff', 3.5, 12, [7, 6]); }); });
  CARDS.forEach(([nm, els, ci], i) => { const a = c[ci], n = c[ci + 1] ?? s.cue().dur, y = b.y + rowH * i + (rowH - sz) / 2, x1 = b.x + b.w - 10 - sz;
    els.forEach((z, j) => { const st = nm === 'LFP' ? (z === 3 ? c[5] : a + (j - 1) * 0.5) : a + j * (n - a) * 0.24, u = ease((t - st) / 0.7); if (u <= 0) return; const [tx, ty] = cellAt(L, z), X = mix(tx - L.cw / 2, x1 - j * (sz + 6), u), Y = mix(ty - L.ch / 2, y, u), Z = mix(L.cw, sz, u); ctx.save(); if (z === 3 && nm === 'LFP') { ctx.shadowColor = E_COL; ctx.shadowBlur = 14; } tile(ctx, z, X, Y, Z); ctx.restore(); });
    fade(ctx, at(t, nm === 'LFP' ? a + 0.9 : a + (n - a) * 0.72), () => text(ctx, nm, b.x + 10, y + sz * 0.66, fs * 2, { w: 700, fill: E_COL, align: 'left', dir: 'ltr' })); });
  fade(ctx, at(t, c[6]), () => pill(ctx, 'ועוד ליתיום, בכולן', cx, b.y + rowH * 2 + 1, fs * 1.0, { bg: EL_COL[3], fill: INK, max: b.w - 12 }));
}

/* ---------------- 18 ---------------- */
const LAT = Array.from({ length: 9 }, (_, i) => [i % 3, Math.floor(i / 3)]);
function lattice(ctx, x, y, w, metals, O, hot, time, tight) {    // מתכות במרכז, חמצן מסביב. בחום החמצן יוצא, או נשאר צמוד
  const g = w / 3, r = g * 0.25, ro = g * 0.17, j = (k) => (hot > 0 ? Math.sin(time * 21 + k * 2.1) * g * 0.045 * hot : 0);
  LAT.forEach(([u, v], i) => { const px = x + (u + 0.5) * g, py = y + (v + 0.5) * g, z = metals[i % metals.length];
    for (let k = 0; k < 2; k++) { const a = i * 1.9 + k * Math.PI + 0.6, esc = !tight && hot > 0 && (i + k) % 2 === 0, u2 = esc ? ((time * 0.33 + i * 0.13) % 1) * hot : 0, ox = px + Math.cos(a) * g * 0.36 + Math.sin(time + i) * 7 * u2, oy = py + Math.sin(a) * g * 0.36 - u2 * w * (0.42 + v / 3); if (tight) { ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ox + j(i), oy); ctx.stroke(); } fade(ctx, 1 - ease((u2 - 0.75) / 0.25), () => ball(ctx, ox + j(i), oy + j(i + k), ro, EL_COL[8], 'O', '#fff')); }
    ball(ctx, px + j(i + 3), py + j(i), r, EL_COL[z], { 28: 'Ni', 25: 'Mn', 27: 'Co', 26: 'Fe', 15: 'P' }[z]); });
}
function sceneHeat(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.05, 13, 20), w = Math.min(b.w * 0.4, b.h * 0.5), y = b.y + b.h * 0.2, xs = [b.x + b.w * 0.74 - w / 2, b.x + b.w * 0.26 - w / 2], hot = s.free ? (s.x.hot ? 1 : 0) : at(t, c[1] + 0.2, 1) * (1 - at(t, c[3], 0.8)), k2 = s.free ? 1 : at(t, c[2] - 0.1), end = s.free ? 0 : at(t, c[5]);
  fade(ctx, 1 - end, () => {
    [['NMC', [28, 25, 27], false], ['LFP', [26, 15], true]].forEach(([nm, m, tight], i) => fade(ctx, i ? 0.18 + 0.82 * k2 : 1, () => { const x = xs[i]; rr(ctx, x - 5, y - 5, w + 10, w + 10, 9); const h = hot * (i ? k2 : 1); ctx.fillStyle = `rgba(${mix(40, 190, h)},${mix(58, 60, h)},${mix(92, 40, h)},.75)`; ctx.fill(); ctx.strokeStyle = h > 0.5 ? '#ff8b5a' : '#5d7195'; ctx.lineWidth = 2; ctx.stroke(); text(ctx, nm, x + w / 2, y - fs * 0.8, fs * 1.4, { w: 700, fill: i ? '#e0874f' : '#62c48f', dir: 'ltr' }); lattice(ctx, x, y, w, m, 0, h, s.time, tight); }));
    const rows = [['אנרגיה לכל קילו', 1, 0.72, [0.2, c[4]]], ['יציבות בחום', 0.45, 1, [c[3], c[3]]], ['מחיר נמוך', 0.5, 1, [s.sub(3, 0.5), s.sub(3, 0.5)]]], y0 = y + w + fs * 1.4, dh = Math.min(fs * 2.05, (b.y + b.h - y0 - 2) / 3);
    rows.forEach(([nm, p, q, a], i) => { const yy = y0 + i * dh, bw = w * 0.86, bh = Math.min(9, dh * 0.32); [p, q].forEach((v, j) => { const k = s.free ? 1 : at(t, a[j], 0.7); fade(ctx, k, () => { const x = xs[j] + w / 2 - bw / 2; text(ctx, nm, x + bw, yy + fs * 0.4, fs * 0.82, { w: 600, align: 'right', max: bw }); rr(ctx, x, yy + fs * 0.62, bw, bh, bh / 2); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill(); rr(ctx, x + bw * (1 - v * k), yy + fs * 0.62, bw * v * k, bh, bh / 2); ctx.fillStyle = j ? '#e0874f' : '#62c48f'; ctx.fill(); }); }); });
  });
  fade(ctx, end, () => { const cw = Math.min(b.w * 0.78, b.h * 1.0), cx = b.x + b.w / 2; car(ctx, cx - cw / 2, b.y + b.h * 0.22, cw, true); text(ctx, 'BYD Atto 3', cx, b.y + b.h * 0.14, fs * 1.7, { w: 700, dir: 'ltr' }); pill(ctx, 'סוללת LFP', cx, b.y + b.h * 0.22 + cw * 0.4 + fs * 2.2, fs * 1.5, { bg: '#e0874f', fill: INK }); text(ctx, 'FePO₄ + Li⁺ + e⁻ → LiFePO₄', cx, b.y + b.h - fs * 1.1, fs, { w: 600, fill: SOFT, dir: 'ltr', max: b.w - 12 }); });
}

/* ---------------- 19 ---------------- */
function sceneCobalt(ctx, b, s) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.055, 14, 22), cx = b.x + b.w / 2, sz = Math.min(b.w * 0.28, b.h * 0.32), k3 = at(t, c[3] - 0.15);
  fade(ctx, 1 - at(t, c[3] - 0.45, 0.3), () => { const off = at(t, c[2], 0.6); fade(ctx, 1 - 0.6 * off, () => tile(ctx, 27, cx - sz / 2, b.y + b.h * 0.08, sz)); if (off > 0) { ctx.strokeStyle = '#ff6d5a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx - sz * 0.62, b.y + b.h * 0.08 + sz * 1.06); ctx.lineTo(cx - sz * 0.62 + sz * 1.24 * off, b.y + b.h * 0.08 + sz * (1.06 - 1.12 * off)); ctx.stroke(); }
    fade(ctx, at(t, c[1]), () => { text(ctx, 'כמעט שלושה רבעים מהכרייה: קונגו', cx, b.y + b.h * 0.08 + sz + fs * 2, fs, { w: 700, max: b.w - 16 }); const w = b.w * 0.8, h = fs * 1.6, x = cx - w / 2, y = b.y + b.h * 0.08 + sz + fs * 2.9, k = 0.73 * at(t, s.sub(1, 0.35), 0.9); rr(ctx, x, y, w, h, 6); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill(); rr(ctx, x + w * (1 - k), y, w * k, h, 6); ctx.fillStyle = EL_COL[27]; ctx.fill(); if (k > 0.5) text(ctx, ltr('73%'), x + w * (1 - k / 2), y + h * 0.72, fs * 1.1, { w: 700, dir: 'ltr' }); text(ctx, 'USGS, 2026', cx, y + h + fs * 1.3, fs * 0.8, { fill: SOFT, dir: 'ltr' }); });
    fade(ctx, off, () => text(ctx, 'בלי קובלט!', cx, b.y + b.h - fs * 0.9, fs * 1.4, { w: 700, fill: E_COL })); });
  fade(ctx, k3, () => {
    const mn = at(t, s.sub(4, 0.45), 0.7), g = 8, z4 = Math.min((b.w - 24 - g * 3) / 4, b.h * 0.3), list = [3, 26, ...(mn > 0 ? [25] : []), 15], y = b.y + b.h * 0.2, tot = (3 + mn) * z4 + (2 + mn) * g; let x = cx + tot / 2; text(ctx, mn > 0.5 ? 'LMFP' : 'LFP', cx, b.y + b.h * 0.14, fs * 2, { w: 700, fill: mn > 0.5 ? EL_COL[25] : '#e0874f', dir: 'ltr' });
    list.forEach((e) => { const k = e === 25 ? mn : 1, w = z4 * k; x -= w; fade(ctx, k, () => tile(ctx, e, x, y - (1 - k) * 40, z4)); x -= g * k; });
    fade(ctx, at(t, c[5]), () => { const base = b.y + b.h * 0.9, hh = b.h * 0.24, w = b.w * 0.2; [[0.7, 3.2, 'LFP', '#e0874f', 0], [0.3, 3.8, 'עם מנגן', EL_COL[25], 0.5]].forEach(([u, v, nm, col, d]) => { const k = at(t, c[5] + d, 0.7), h = hh * (v - 2) / 2.1 * k, X = b.x + b.w * u; rr(ctx, X - w / 2, base - h, w, h, 5); ctx.fillStyle = col; ctx.fill(); text(ctx, nm, X, base + fs * 1.15, fs * 0.95, { w: 700 }); }); text(ctx, 'המתח עולה', cx, base - hh * 0.55, fs, { w: 700, fill: E_COL, max: b.w * 0.2 }); arrow(ctx, cx + b.w * 0.07, base - hh * 0.25, cx - b.w * 0.07, base - hh * 0.42, E_COL, 4, 12); });
  });
}
const DEF = {
  order: ORDER, cues: CUES, hold: { why: 1.2, inside: 1.8, ask: 0, row: 1.6, heat: 1.8, cobalt: 1.8 }, stillAt: { why: 0.62, inside: 0.72, heat: 0.6 }, init: () => ({ hot: false }),
  act: (s, c) => { if (c !== 'hot' || s.mode !== 'heat') return false; s.goFree(); s.x.hot = !s.x.hot; return true; },
  q: (s) => (s.mode === 'inside' ? qIn(s) : 0),
  scenes: { why: sceneWhy, inside: sceneInside, ask: sceneAsk, row: sceneRow, heat: sceneHeat, cobalt: sceneCobalt },
  lit: {
    why: (s, put) => put(3, 0.3), inside: (s, put) => { const c = s.cue().s; put(3); put(6, c[2]); put(8, c[3]); }, ask: (s, put) => { put(3); put(6); },
    row: (s, put, set) => { const c = s.cue().s, t = s.t, on = (i) => at(t, c[i]) * (1 - at(t, c[i + 1])); put(3); const four = at(t, c[1]) * (1 - at(t, c[2])); for (const z of [21, 22, 23, 24, 25, 26, 27, 28, 29, 30]) set(z, 0.6 * four); set(28, Math.max(0.6 * four, on(2), on(3))); set(27, Math.max(0.6 * four, on(2), on(3))); set(25, Math.max(0.6 * four, on(2))); set(13, on(3)); set(26, Math.max(0.6 * four, at(t, c[4]))); set(15, at(t, c[4])); },
    heat: (s, put, set) => { const c = s.cue().s, k = s.free ? 1 : at(s.t, c[2]); set(28, s.free ? 1 : 1 - at(s.t, c[2])); put(8, c[1]); set(26, k); set(15, k); put(3); },
    cobalt: (s, put, set) => { const c = s.cue().s; set(27, 1 - at(s.t, c[2])); put(26, c[3]); put(15, c[3]); put(25, s.sub(4, 0.45)); put(3, c[3]); },
  },
};
export class Battery extends Story { constructor(still) { super(DEF, still); } }
export const sceneLen = (m) => new Battery().len(m);
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export { layout };
