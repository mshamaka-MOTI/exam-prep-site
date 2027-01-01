// קינמטיקת הבוכנה במנגנון ארכובה־טלטל (מעבדת piston-kin, 737913/engine-calc, מיקוד ש8).
// הנוסחאות כמו בשיעור (קירוב לפי λ = R/L, α מנמ"ע):
//   X = R[(1 − cos α) + λ/4·(1 − cos 2α)]   v = ωR(sin α + λ/2·sin 2α)   a = ω²R(cos α + λ·cos 2α)
// הציור (SVG) נבנה כאן, כדי שיופיע כבר בשרת וגם בלי JavaScript.
import { crankWeb } from './crank-draw.ts';

export type Pk = {
  S: number; // מהלך, מ"מ
  lam: number; // יחס הטלטל λ = R/L
  n: number; // סל"ד
  a: number; // זווית הארכובה מנמ"ע, מעלות
  harm: boolean; // להראות גם תנועה הרמונית (בלי טלטל, λ = 0) להשוואה
  focus?: string[]; // הגרפים שמדברים עליהם עכשיו (x, v, acc). בלי focus: כולם
  plain?: boolean; // בלי סימון המרבי, עד שעונים על השאלה
};
export const START: Pk = { S: 90, lam: 0.3, n: 4000, a: 75, harm: false };
const D = Math.PI / 180;

export const omega = (n: number) => (2 * Math.PI * n) / 60;
/** מיקום (מ"מ מנמ"ע), מהירות (m/s) ותאוצה (m/s²) בזווית a */
export function kin(S: number, lam: number, n: number, aDeg: number) {
  const R = S / 2000, w = omega(n), al = aDeg * D; // R במטרים
  return {
    x: (S / 2) * ((1 - Math.cos(al)) + (lam / 4) * (1 - Math.cos(2 * al))),
    v: w * R * (Math.sin(al) + (lam / 2) * Math.sin(2 * al)),
    acc: w * w * R * (Math.cos(al) + lam * Math.cos(2 * al)),
  };
}
/** מהירות ממוצעת: v_m = S·n/30 (S במטרים) = 2·S·n/60 */
export const vMean = (S: number, n: number) => (S / 1000) * n / 30;
/** הזווית שבה המהירות מרבית: cos α + λ·cos 2α = 0 (שם התאוצה אפס) */
export const vMaxAngle = (lam: number) => (lam < 1e-6 ? 90 : Math.acos((-1 + Math.sqrt(1 + 8 * lam * lam)) / (4 * lam)) / D);
/** תאוצה בנמ"ע ובנמ"ת (בגודל) */
export const aTdc = (S: number, lam: number, n: number) => omega(n) ** 2 * (S / 2000) * (1 + lam);
export const aBdc = (S: number, lam: number, n: number) => omega(n) ** 2 * (S / 2000) * (1 - lam);
/** הזווית שבה הבוכנה בדיוק בחצי המהלך (פחות מ־90° בגלל הטלטל) */
export function halfAngle(lam: number) {
  let lo = 0, hi = 90;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (kin(2, lam, 1, m).x < 1) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// ---- ציור ----
// שימו לב: טקסט עברי מקבל direction: rtl, ולכן text-anchor="start" הוא הקצה הימני. טקסט במחלקה pk-ltr או pk-tick הוא ltr.
export const W = 340, H = 500;
const f1 = (n: number) => n.toFixed(1);
const CX = 82, BORE = 74, PT = 24; // ציר הצילינדר, קדח, גובה הבוכנה מעל הפין. 1 פיקסל = 1 מ"מ
const GX0 = 213, GX1 = 330; // ציר הזווית בגרפים
const PANELS = [
  { key: 'x', top: 32, bot: 140, title: 'מיקום X (מ"מ)', col: '#1d4ed8' },
  { key: 'v', top: 184, bot: 292, title: 'מהירות v (m/s)', col: '#15803d' },
  { key: 'acc', top: 336, bot: 444, title: 'תאוצה a (m/s²)', col: '#6d28d9' },
] as const;
const gx = (a: number) => GX0 + (a / 360) * (GX1 - GX0);
const nice = (m: number) => {
  const p = 10 ** Math.floor(Math.log10(m)), r = m / p;
  const st = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => r <= x + 1e-9) ?? 10;
  return st * p;
};
const num = (n: number) => Math.round(n).toLocaleString('en-US');
const inFocus = (s: Pk, key: string) => !s.focus || s.focus.includes(key);

function mechanism(s: Pk) {
  const o: string[] = [];
  const R = s.S / 2, L = R / s.lam, al = s.a * D;
  const Rw = Math.max(30, R * 0.95), PH = PT + Math.min(32, L - R - Rw - 3); // החצאית מתקצרת עם טלטל קצר, כדי שלא תיגע במשקל הנגדי
  const CY = Math.min(Math.round(276 + (L + 44) / 2), H - R - 17); // המנגנון במרכז הגובה, בכל מהלך ויחס טלטל
  const px = CX + R * Math.sin(al), py = CY - R * Math.cos(al); // פין הארכובה
  const pinY = py - Math.sqrt(L * L - (R * Math.sin(al)) ** 2); // פין הבוכנה (מדויק)
  const yT = CY - R - L - PT, yB = CY + R - L - PT, head = yT - 10, x0 = CX - BORE / 2, x1 = CX + BORE / 2;
  const wall = yB + PH - 10;
  // צילינדר וראש
  o.push(`<path d="M${x0 - 9} ${f1(head - 12)}H${x1 + 9}V${f1(wall)}H${x1 + 1}V${f1(head)}H${x0 - 1}V${f1(wall)}H${x0 - 9}Z" class="pk-wall"/>`);
  // ארכובה עם משקל נגדי
  o.push(`<circle cx="${CX}" cy="${CY}" r="${f1(R)}" class="pk-orbit"/>`);
  o.push(`<path d="${crankWeb(R, 13, 17, Rw)}" transform="translate(${CX} ${CY}) rotate(${f1(s.a)})" class="pk-web"/>`);
  // בוכנה, טלטל ופינים
  const top = pinY - PT;
  o.push(`<rect x="${x0 + 1}" y="${f1(top)}" width="${BORE - 2}" height="${PH}" rx="4" class="pk-piston"/>`);
  o.push(`<path d="M${x0 + 1} ${f1(top + 6)}h${BORE - 2}m0 6h${2 - BORE}" class="pk-ring"/>`);
  o.push(`<line x1="${f1(px)}" y1="${f1(py)}" x2="${CX}" y2="${f1(pinY)}" class="pk-rod"/>`);
  o.push(`<circle cx="${CX}" cy="${f1(pinY)}" r="6.5" class="pk-pin"/><circle cx="${f1(px)}" cy="${f1(py)}" r="7" class="pk-pin"/><circle cx="${CX}" cy="${CY}" r="8" class="pk-main"/>`);
  // נמ"ע ונמ"ת (ראש הבוכנה) והמהלך
  const dc = (y: number, t: string) => `<line x1="${x0}" y1="${f1(y)}" x2="${x1 + 14}" y2="${f1(y)}" class="pk-dc"/><text x="${x1 + 16}" y="${f1(y + 5)}" class="pk-lbl" text-anchor="end">${t}</text>`;
  o.push(dc(yT, 'נמ"ע') + dc(yB, 'נמ"ת'));
  o.push(`<text x="${x1 + 16}" y="${f1((yT + yB) / 2 + 5)}" class="pk-sm pk-ltr" text-anchor="start">S ${s.S}</text>`);
  // חיצים: מהירות (ירוק) ותאוצה (סגול) של הבוכנה. למטה = חיובי (מתרחקת מנמ"ע)
  const k = kin(s.S, s.lam, s.n, s.a), vm = Math.abs(kin(s.S, s.lam, s.n, vMaxAngle(s.lam)).v) || 1, am = aTdc(s.S, s.lam, s.n) || 1;
  const arrow = (x: number, y0: number, len: number, cls: string) => {
    const nm = `<text x="${x}" y="${f1(Math.min(y0, y0 + len) - 9)}" class="pk-lbl pk-${cls[3]}-t" text-anchor="middle">${cls[3]}</text>`; // השם צמוד לחץ
    if (Math.abs(len) < 3) return nm + `<circle cx="${x}" cy="${f1(y0)}" r="4" class="${cls}-f"/>`;
    const y1 = y0 + len, h = Math.sign(len) * -Math.min(11, Math.abs(len));
    return nm + `<line x1="${x}" y1="${f1(y0)}" x2="${x}" y2="${f1(y1 + h * 0.8)}" class="${cls}"/><path d="M${x - 7} ${f1(y1 + h)}L${x} ${f1(y1)}L${x + 7} ${f1(y1 + h)}Z" class="${cls}-f"/>`;
  };
  const cy0 = top + PH / 2, hy = yT - 42;
  o.push(arrow(10, cy0, (k.v / vm) * 52, 'pk-va') + arrow(28, cy0, (k.acc / am) * 52, 'pk-aa'));
  // זווית
  o.push(`<text x="${CX}" y="${f1(hy)}" class="pk-big pk-ltr" text-anchor="middle">α = ${Math.round(s.a)}°</text>`);
  return o.join('');
}

function charts(s: Pk) {
  const o: string[] = [];
  const am = aTdc(s.S, s.lam, s.n);
  const vmx = Math.abs(kin(s.S, s.lam, s.n, vMaxAngle(s.lam)).v);
  const scale: Record<string, number> = { x: nice(s.S), v: nice(vmx * 1.05), acc: nice(am * 1.02) };
  for (const p of PANELS) {
    const on = inFocus(s, p.key), lit = on && !!s.focus, col = on ? p.col : '#7c8799';
    const m = scale[p.key], twoSided = p.key !== 'x';
    const mid = twoSided ? (p.top + p.bot) / 2 : p.bot;
    const yy = (val: number) => (twoSided ? mid - (val / m) * ((p.bot - p.top) / 2) : p.bot - (val / m) * (p.bot - p.top));
    const tick = (y: number, t: string) => o.push(`<text x="${GX0 - 8}" y="${f1(y)}" class="pk-tick" text-anchor="end">${t}</text>`);
    o.push(`<text x="${GX1}" y="${p.top - 9}" class="pk-title" text-anchor="start" fill="${on ? p.col : '#475569'}">${p.title}</text>`);
    o.push(`<rect x="${GX0}" y="${p.top}" width="${GX1 - GX0}" height="${p.bot - p.top}" class="pk-plot"/>`);
    for (const a of [90, 180, 270]) o.push(`<line x1="${f1(gx(a))}" y1="${p.top}" x2="${f1(gx(a))}" y2="${p.bot}" class="pk-grid"/>`);
    if (lit) o.push(`<rect x="${GX0}" y="${p.top}" width="${GX1 - GX0}" height="${p.bot - p.top}" class="pk-lit" stroke="${p.col}"/>`);
    if (twoSided) o.push(`<line x1="${GX0}" y1="${f1(mid)}" x2="${GX1}" y2="${f1(mid)}" class="pk-zero"/>`);
    tick(p.top + 11, num(m));
    tick(p.bot, twoSided ? '−' + num(m) : '0');
    if (twoSided) tick(mid + 5, '0');
    const path = (lam: number) => {
      let d = '';
      for (let a = 0; a <= 360; a += 3) {
        const k = kin(s.S, lam, s.n, a) as Record<string, number>;
        d += `${a ? 'L' : 'M'}${f1(gx(a))} ${f1(yy(k[p.key]))}`;
      }
      return d;
    };
    if (s.harm) o.push(`<path d="${path(0)}" class="pk-harm"/>`);
    // הסמן: הזווית עכשיו
    o.push(`<line x1="${f1(gx(s.a))}" y1="${p.top}" x2="${f1(gx(s.a))}" y2="${p.bot}" class="pk-cur"/>`);
    o.push(`<path d="${path(s.lam)}" class="pk-curve" stroke="${col}"${on ? '' : ' stroke-width="2"'}/>`);
    // סימונים, רק בגרף שמדברים עליו
    if (on && !s.plain) {
      if (p.key === 'x') {
        const ha = halfAngle(s.lam);
        tick(yy(s.S / 2) + 5, 'S/2');
        o.push(`<line x1="${GX0}" y1="${f1(yy(s.S / 2))}" x2="${f1(gx(ha))}" y2="${f1(yy(s.S / 2))}" class="pk-ref"/><circle cx="${f1(gx(ha))}" cy="${f1(yy(s.S / 2))}" r="4.5" class="pk-mark-x"/>`);
        o.push(`<text x="${f1(gx(ha) + 9)}" y="${f1(yy(s.S / 2) + 10)}" class="pk-sm pk-ltr" text-anchor="start">${Math.round(ha)}°</text>`);
      }
      if (p.key === 'v') {
        const va = vMaxAngle(s.lam);
        o.push(`<circle cx="${f1(gx(va))}" cy="${f1(yy(vmx))}" r="4.5" class="pk-mark-v"/>`);
        o.push(`<text x="${GX1 - 4}" y="${f1(p.top + 15)}" class="pk-sm pk-v-t" text-anchor="start">מרבית ב־\u2066${Math.round(va)}°\u2069</text>`);
      }
      if (p.key === 'acc') {
        const ab = aBdc(s.S, s.lam, s.n);
        o.push(`<circle cx="${f1(gx(0))}" cy="${f1(yy(am))}" r="5" class="pk-mark-a"/><circle cx="${f1(gx(360))}" cy="${f1(yy(am))}" r="5" class="pk-mark-a"/>`);
        o.push(`<text x="${f1(gx(180))}" y="${f1(p.top + 15)}" class="pk-sm pk-a-t" text-anchor="middle">מרבית בנמ"ע</text>`);
        o.push(`<circle cx="${f1(gx(180))}" cy="${f1(yy(-ab))}" r="4.5" class="pk-mark-b"/>`);
      }
    }
    const k = kin(s.S, s.lam, s.n, s.a) as Record<string, number>;
    o.push(`<circle cx="${f1(gx(s.a))}" cy="${f1(yy(k[p.key]))}" r="6" class="pk-dot" fill="${col}"/>`);
  }
  const yb = PANELS[2].bot;
  o.push(`<text x="${GX0}" y="${yb + 18}" class="pk-tick" text-anchor="middle">0°</text><text x="${f1(gx(180))}" y="${yb + 18}" class="pk-tick" text-anchor="middle">180°</text><text x="${W - 2}" y="${yb + 18}" class="pk-tick" text-anchor="end">360°</text>`);
  o.push(`<text x="${GX0}" y="${yb + 37}" class="pk-sm" text-anchor="middle">נמ"ע</text><text x="${f1(gx(180))}" y="${yb + 37}" class="pk-sm" text-anchor="middle">נמ"ת</text><text x="${W - 2}" y="${yb + 37}" class="pk-sm" text-anchor="start">נמ"ע</text>`);
  return o.join('');
}

export function draw(s: Pk) {
  return `<rect x="0" y="0" width="${W}" height="${H}" class="pk-bg"/>` + mechanism(s) + charts(s);
}
