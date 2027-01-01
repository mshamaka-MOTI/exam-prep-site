// ציור גלגלי השיניים של הדיפרנציאל במבט מלמעלה, לפי היטל אמיתי: הראשית היא החיתוך של ציר הגלגלים עם ציר הסטליט.
// x = ימינה, y = למטה (כמו ב־SVG). "קדימה" = למעלה. זוויות ברדיאנים.
// גלגל שמסתובב בזווית a: שן שנמצאת בזווית p מעל הסרן נראית בגובה R·sin(p + a), ורואים אותה רק כשהיא בצד שלנו.
import { Z_SIDE, Z_SPIDER } from './differential.ts';

export const R_SIDE = 67; // רדיוס הפלנטור בקצה הגדול, יחידות ציור
export const R_SPIDER = (R_SIDE * Z_SPIDER) / Z_SIDE; // אותו יחס כמו יחס השיניים
const IN = 2 / 3; // הקצה הקטן של השן הקונית
const f = (n: number) => n.toFixed(1);
const PI2 = Math.PI * 2;

// פסים על גליל שמסתובב סביב ציר הגלגלים: n פסים, רדיוס R, בין x0 ל־x1, רק מחוץ ל־clear
export const bands = (x0: number, x1: number, R: number, n: number, a: number, clear = 0) => {
  let d = '';
  for (let k = 0; k < n; k++) {
    const p = a + (k * PI2) / n, y = -R * Math.sin(p);
    if (Math.cos(p) > 0.12 && Math.abs(y) >= clear) d += `M${f(x0)} ${f(y)}H${f(x1)}`;
  }
  return d;
};

// שיני פלנטור: s = −1 שמאל, 1 ימין. a = זווית הסיבוב. כשa = 0 מול הסטליט עומד מרווח בין שיניים
export const sideTeeth = (s: number, a: number) => {
  let d = '';
  const w = 0.24 * (PI2 / Z_SIDE);
  for (let k = 0; k < Z_SIDE; k++) {
    const p = a + ((k + 0.5) * PI2) / Z_SIDE;
    if (Math.cos(p) < 0.05) continue;
    const Y = (r: number, q: number) => f(-r * Math.sin(Math.max(-Math.PI / 2, Math.min(Math.PI / 2, q))));
    const q = Math.atan2(Math.sin(p), Math.cos(p));
    d += `M${f(s * R_SPIDER)} ${Y(R_SIDE, q + w)}L${f(s * R_SPIDER * IN)} ${Y(R_SIDE * IN, q + w)}V${Y(R_SIDE * IN, q - w)}L${f(s * R_SPIDER)} ${Y(R_SIDE, q - w)}Z`;
  }
  return d;
};

// סטליט על הציר שלו. th = זווית הבית (0: הסטליט מולנו), spin = סיבוב על הציר שלו
export const spider = (th: number, spin: number) => {
  const c = Math.cos(th), s = Math.sin(th);
  const pt = (r: number, b: number, k = 1) => [k * r * Math.cos(b), -k * (R_SIDE * s + r * Math.sin(b) * c)];
  const gear = (k: number) => {
    const P: string[] = [];
    for (let i = 0; i < Z_SPIDER; i++) {
      const b = spin + (i * PI2) / Z_SPIDER, h = PI2 / Z_SPIDER;
      for (const [o, r] of [[-0.3, 0.88], [-0.16, 1.1], [0.16, 1.1], [0.3, 0.88]]) P.push(pt(R_SPIDER * r, b + o * h, k).map(f).join(' '));
    }
    return `M${P.join('L')}Z`;
  };
  const big = gear(1), small = gear(IN);
  // הגוף הקוני בין שני הקצוות
  const y1 = f(-R_SIDE * s), y2 = f(-R_SIDE * s * IN), r = R_SPIDER * 0.97;
  const body = `M${f(-r)} ${y1}L${f(-r * IN)} ${y2}H${f(r * IN)}L${f(r)} ${y1}Z`;
  // קווי שיניים על הדופן הקונית, רק בצד שרואים
  const g = Math.atan2(R_SPIDER, R_SIDE);
  let ribs = '';
  for (let i = 0; i < Z_SPIDER; i++) {
    const b = spin + (i * PI2) / Z_SPIDER;
    if (-Math.cos(g) * Math.sin(b) * s - Math.sin(g) * c > 0.05) ribs += `M${pt(R_SPIDER, b).map(f).join(' ')}L${pt(R_SPIDER, b, IN).map(f).join(' ')}`;
  }
  const mk = (b: number, r0: number) => pt(R_SPIDER * r0, spin + b).map(f).join(' ');
  return { near: c > 0, big, small, body, ribs, mark: `M${mk(Math.PI / 2 - 0.2, 0.84)}L${mk(Math.PI / 2 + 0.2, 0.84)}L${mk(Math.PI / 2 + 0.34, 0.42)}L${mk(Math.PI / 2 - 0.34, 0.42)}Z`, cy: -R_SIDE * s, c, s };
};

// כל הציור הפנימי: שני פלנטורים, ציר ושני סטליטים. th = זווית הבית, aL/aR = זוויות הפלנטורים
export const spinOf = (aL: number, aR: number) => ((aR - aL) / 2) * (Z_SIDE / Z_SPIDER);
export function drawGears(g: Element, th: number, aL: number, aR: number) {
  const spin = spinOf(aL, aR), set = (c: string, d: string) => g.querySelector(c)!.setAttribute('d', d);
  const A = spider(th, spin), B = spider(th + Math.PI, spin);
  const [nr, fr] = A.near ? [A, B] : [B, A];
  for (const [k, p] of [['n', nr], ['f', fr]] as const) {
    set(`.dg-${k}-body`, p.near ? p.small + p.body : p.big + p.body);
    set(`.dg-${k}-ribs`, p.ribs);
    set(`.dg-${k}-face`, p.near ? p.big : p.small);
  }
  set('.dg-mark', nr.mark);
  set('.dg-hub', `M-7 ${f(nr.cy)}a7 ${f(7 * nr.c)} 0 1 0 14 0a7 ${f(7 * nr.c)} 0 1 0 -14 0Z`);
  set('.dg-pin', `M0 ${f(-80 * nr.s)}V${f(80 * nr.s)}`);
  set('.dg-tl', sideTeeth(-1, aL));
  set('.dg-tr', sideTeeth(1, aR));
}
// צללית הפלנטור: קונוס, גב וצוואר
export const sideBody = (s: number) => {
  const x = (n: number) => f(s * n), a = R_SPIDER, b = R_SPIDER * IN;
  return `M${x(b)} ${-R_SIDE * IN}L${x(a)} ${-R_SIDE - 2}L${x(a + 11)} -50V-17H${x(72)}V17H${x(a + 11)}V50L${x(a)} ${R_SIDE + 2}L${x(b)} ${R_SIDE * IN}Z`.replace(/(\d+\.\d{2,})/g, (m) => f(+m));
};
