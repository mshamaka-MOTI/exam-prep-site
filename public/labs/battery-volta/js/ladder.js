// סולם המתחים: למעלה מי שמוסר אלקטרונים בקלות, למטה מי שמקבל. הערכים: פוטנציאלי חיזור תקניים במים, 25 מעלות.
// בפרקים הבאים מוסיפים שורה ל־RUNGS (למשל עופרת) או מעבירים רשימה אחרת.
import { clamp, ease, mix, rr, text, arrow, fade, pill, ltr, E_COL, SOFT, NIGHT } from './kit.js';
export const RUNGS = [
  { z: 3, name: 'ליתיום', v: -3.04 }, { z: 11, name: 'נתרן', v: -2.71 }, { z: 30, name: 'אבץ', v: -0.76 }, { z: 1, name: 'מימן', v: 0 }, { z: 29, name: 'נחושת', v: 0.34 },
];
export const volts = (v) => ltr((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + ' V');
export function ladderGeom(b) {
  const top = b.y + clamp(b.h * 0.13, 28, 46), bot = b.y + b.h - clamp(b.h * 0.13, 30, 46), a = RUNGS[0].v, z = RUNGS[RUNGS.length - 1].v;
  return { b, top, bot, y: (v) => mix(top, bot, (v - a) / (z - a)), rh: clamp((bot - top) * 0.088, 21, 30) };
}
export function hitRung(g, x, y) {
  if (x < g.b.x || x > g.b.x + g.b.w) return -1;
  let best = -1, d = 26; RUNGS.forEach((r, i) => { const k = Math.abs(rungY(g, i) - y); if (k < d) { d = k; best = i; } }); return best;
}
// המקום של השלט: על הערך עצמו, ונדחק מעט אם הוא נוגע בשכן
const rungY = (g, i) => { const y = g.y(RUNGS[i].v); return i === 1 ? Math.max(y, g.y(RUNGS[0].v) + g.rh + 2) : i === 4 ? Math.max(y, g.y(RUNGS[3].v) + g.rh + 2) : y; };
// vis: עוצמה לכל שלב. pair: [מוסר, מקבל]. pk: עוצמת החץ
export function drawLadder(ctx, g, vis, pair, pk, time, glow = -1) {
  const { b } = g, rail = b.x + b.w * 0.36, rw = b.w - (rail - b.x) - 4, fs = clamp(g.rh * 0.6, 13, 18), lab = clamp(b.h * 0.045, 12, 16);
  const all = Math.max(...vis);
  fade(ctx, all, () => {
    text(ctx, 'מוסר בקלות ↑', b.x + b.w - 4, b.y + lab * 1.05, lab, { w: 600, fill: E_COL, align: 'right' });
    text(ctx, 'מקבל בקלות ↓', b.x + b.w - 4, b.y + b.h - lab * 0.35, lab, { w: 600, fill: SOFT, align: 'right' });
    ctx.strokeStyle = 'rgba(201,214,234,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(rail, g.top - g.rh * 0.6); ctx.lineTo(rail, g.bot + g.rh); ctx.stroke();
  });
  RUNGS.forEach((r, i) => fade(ctx, vis[i], () => {
    const y = rungY(g, i), on = pair.includes(i), G = i === glow ? 0.5 + 0.5 * Math.sin(time * 4) : 0;
    ctx.strokeStyle = 'rgba(201,214,234,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(rail - 5, g.y(r.v)); ctx.lineTo(rail + 4, g.y(r.v)); ctx.lineTo(rail + 9, y); ctx.stroke();
    if (G) { ctx.shadowColor = E_COL; ctx.shadowBlur = 8 + 14 * G; }
    rr(ctx, rail + 9, y - g.rh / 2, rw - 9, g.rh, 7); ctx.fillStyle = i === glow ? E_COL : on ? '#fff' : '#d5dfee'; ctx.fill(); ctx.shadowBlur = 0;
    text(ctx, r.name, rail + rw - 8, y + fs * 0.35, fs, { w: 700, fill: NIGHT, align: 'right' });
    text(ctx, volts(r.v), rail + 16, y + fs * 0.35, fs * 0.84, { w: 600, fill: NIGHT, align: 'left', dir: 'ltr' });
  }));
  if (pair.length === 2 && pk > 0) {
    const [i, j] = pair[0] < pair[1] ? pair : [pair[1], pair[0]], y0 = g.y(RUNGS[i].v), y1 = g.y(RUNGS[j].v), x = rail - 14, d = RUNGS[j].v - RUNGS[i].v;
    fade(ctx, pk, () => {
      arrow(ctx, x, y0, x, mix(y0, y1, ease(pk)), E_COL, 4, Math.min(11, (y1 - y0) * 0.5));
      const my = clamp((y0 + y1) / 2, g.top + 16, g.bot - 6), big = clamp(b.w * 0.085, 15, 26);
      text(ctx, ltr(d.toFixed(2)), x - 12, my, big, { w: 700, fill: E_COL, align: 'right', dir: 'ltr' });
      text(ctx, 'וולט', x - 12, my + big * 0.85, big * 0.66, { w: 600, fill: E_COL, align: 'right' });
    });
  }
}
