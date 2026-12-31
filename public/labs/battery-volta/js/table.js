// הטבלה המחזורית כרקע לסדרת הסוללות: היסודות של הסצנה מודגשים, והשאר חיוורים. הנתונים מהמעבדה של הטבלה המחזורית.
import { EL } from '../../periodic-table/js/elements.js';
import { clamp, ease, rr, text, INK, BLUE } from './kit.js';
export { EL };
export const USED = [30, 29, 82, 16, 28, 1, 57, 3, 6, 8, 25, 27, 13, 26, 15, 11];     // לפי הסדר שבו נפגוש אותם בסדרה
export const ROLE = {
  1: 'בצד המקבל של וולטה הוא עולה כבועות. בסוללת ניקל־מימן הוא נאגר בסגסוגת', 3: 'היון שנודד בסוללת ליתיום־יון', 6: 'גרפיט: הצד השלילי ברוב סוללות הליתיום',
  8: 'בתחמוצות של הצד החיובי, ובמים של הנוזל', 11: 'היון שנודד בסוללת נתרן־יון', 13: 'רדיד שאוסף זרם, וגם בחומר מסוג NCA', 15: 'בחומר מסוג LFP', 16: 'בחומצה של המצבר', 19: 'בנוזל של סוללת ניקל־מימן',
  25: 'בחומר מסוג NMC', 26: 'בחומר מסוג LFP, בלי קובלט', 27: 'בחומרים מסוג NMC ו־NCA', 28: 'בסוללת ניקל־מימן, וגם ב־NMC וב־NCA', 29: 'הצד החיובי של וולטה, ורדיד שאוסף זרם',
  30: 'הצד השלילי של וולטה', 57: 'בסגסוגת של סוללת ניקל־מימן', 82: 'בלוחות של המצבר',
};
export function layout(W, H, small = 1) {
  const pad = W < 560 ? 8 : 16, wide = W >= 640, cw = (W - 2 * pad) / 18;
  const ch = clamp(H * (wide ? 0.32 : 0.33) * small / 9.4, 11, Math.min(cw * 1.1, 34));
  const ty = H - pad - ch * 9.4 + 2;
  return { W, H, pad, wide, cw, ch, tx: pad, ty, stage: { x: pad, y: pad, w: W - 2 * pad, h: ty - 2 * pad - 2 } };
}
const rowY = (L, row) => L.ty + (row <= 7 ? row - 1 : row - 1 + 0.4) * L.ch;
export const cellAt = (L, z) => { const e = EL[z]; return [L.tx + (e.col - 0.5) * L.cw, rowY(L, e.row) + L.ch / 2]; };
export function hit(L, x, y) {
  for (let z = 1; z <= 118; z++) { const e = EL[z], cx = L.tx + (e.col - 1) * L.cw, cy = rowY(L, e.row); if (x >= cx && x < cx + L.cw && y >= cy && y < cy + L.ch) return z; }
  return 0;
}
// on: Map של מספר אטומי -> עוצמה 0..1. pick: יסוד שנלחץ
export function drawTable(ctx, L, on, time, pick = 0) {
  const { cw, ch } = L, top = [];
  const cell = (z, k, big) => {
    const e = EL[z], s = 1 + (big ? 0.1 * k : 0), w = (cw - 1) * s, h = (ch - 1) * s, cx = L.tx + (e.col - 0.5) * cw, cy = rowY(L, e.row) + ch / 2;
    rr(ctx, cx - w / 2, cy - h / 2, w, h, Math.min(4, cw * 0.16) * s); ctx.fillStyle = '#eef2f8'; ctx.fill();
    if (k > 0) { ctx.globalAlpha = Math.min(1, k); ctx.fillStyle = BLUE; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = z === pick ? '#e08a00' : INK; if (z === pick) ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1; }
    const fs = Math.min(cw * 0.52, ch * 0.66) * s;
    text(ctx, e.sym, cx, cy + fs * 0.35, fs, { w: k > 0.4 ? 700 : 400, fill: k > 0.4 ? '#fff' : '#8a96aa', dir: 'ltr' });
  };
  for (let z = 1; z <= 118; z++) { const k = on.get(z) ?? 0; if (k > 0.01 || z === pick) top.push([z, Math.max(k, z === pick ? 1 : 0)]); else cell(z, 0); }
  top.sort((a, b) => a[1] - b[1]);
  for (const [z, k] of top) cell(z, ease(k) * (0.94 + 0.06 * Math.sin(time * 3)), true);
}
export function tile(ctx, z, x, y, s, a = 1) {                 // משבצת גדולה על הבמה
  const e = EL[z]; if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; rr(ctx, x, y, s, s, s * 0.12); ctx.fillStyle = '#fff'; ctx.fill();
  text(ctx, String(z), x + s * 0.1, y + s * 0.27, s * 0.2, { w: 600, fill: BLUE, align: 'left', dir: 'ltr' });
  text(ctx, e.sym, x + s / 2, y + s * 0.64, s * 0.44, { w: 700, fill: INK, dir: 'ltr' });
  text(ctx, e.name, x + s / 2, y + s * 0.89, s * 0.21, { w: 600, fill: INK, max: s * 0.94 }); ctx.restore();
}
// כרטיס של יסוד שנלחץ: איפה הוא בסוללות
export function pickCard(ctx, b, z) {
  const e = EL[z], r = ROLE[z], sz = clamp(b.h * 0.24, 62, 100), h = sz + 16, y = b.y + b.h - h - 6, fs = clamp(sz * 0.19, 13.5, 17);
  rr(ctx, b.x + 6, y, b.w - 12, h, 10); ctx.fillStyle = '#fff'; ctx.fill(); tile(ctx, z, b.x + b.w - 14 - sz, y + 8, sz);
  text(ctx, e.name, b.x + b.w - sz - 26, y + 14 + fs, fs * 1.2, { w: 700, fill: INK, align: 'right' });
  const words = (r ?? 'לא מופיע בסדרת הסוללות').split(' '), lines = ['']; ctx.font = `400 ${fs}px "IBM Plex Sans Hebrew", system-ui, Arial, sans-serif`;
  for (const w of words) { const n = `${lines[lines.length - 1]} ${w}`.trim(); if (ctx.measureText(n).width > b.w - sz - 48) lines.push(w); else lines[lines.length - 1] = n; }
  lines.forEach((l, i) => text(ctx, l, b.x + b.w - sz - 26, y + 18 + fs * (2.45 + i * 1.3), fs, { fill: INK, align: 'right' }));
}
