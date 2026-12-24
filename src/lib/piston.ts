// קינמטיקת הבוכנה במנגנון ארכובה־טלטל (מעבדת piston-kin, 737913/engine-calc, מיקוד ש8).
// הנוסחאות כמו בשיעור (קירוב לפי λ = R/L, α מנמ"ע):
//   X = R[(1 − cos α) + λ/4·(1 − cos 2α)]   v = ωR(sin α + λ/2·sin 2α)   a = ω²R(cos α + λ·cos 2α)
// הציור (SVG) נבנה כאן, כדי שיופיע כבר בשרת וגם בלי JavaScript.

export type Pk = {
  S: number; // מהלך, מ"מ
  lam: number; // יחס הטלטל λ = R/L
  n: number; // סל"ד
  a: number; // זווית הארכובה מנמ"ע, מעלות
  harm: boolean; // להראות גם תנועה הרמונית (בלי טלטל, λ = 0) להשוואה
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
export const W = 420, H = 450;
const f1 = (n: number) => n.toFixed(1);
const PX = 0.62; // פיקסלים למ"מ במנגנון
const CX = 72, CY = 380; // מרכז גל הארכובה
const GX0 = 214, GX1 = 410; // ציר הזווית בגרפים
const PANELS = [
  { key: 'x', top: 34, bot: 128, title: 'מיקום X (מ"מ מנמ"ע)', col: '#1d4ed8' },
  { key: 'v', top: 172, bot: 266, title: 'מהירות v (m/s)', col: '#15803d' },
  { key: 'acc', top: 310, bot: 404, title: 'תאוצה a (m/s²)', col: '#6d28d9' },
] as const;
const gx = (a: number) => GX0 + (a / 360) * (GX1 - GX0);
const nice = (m: number) => {
  const p = 10 ** Math.floor(Math.log10(m)), r = m / p;
  const st = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => r <= x + 1e-9) ?? 10;
  return st * p;
};
const num = (n: number) => Math.round(n).toLocaleString('en-US');

function mechanism(s: Pk) {
  const o: string[] = [];
  const R = (s.S / 2) * PX, L = R / s.lam, al = s.a * D;
  const px = CX + R * Math.sin(al), py = CY - R * Math.cos(al); // פין הארכובה
  const pinY = CY - R * Math.cos(al) - Math.sqrt(L * L - (R * Math.sin(al)) ** 2); // פין הבוכנה (מדויק)
  const tdcPin = CY - R - L, bdcPin = CY + R - L;
  const PT = 16, PH = 40, PW = 54; // גובה מעל הפין, גובה הבוכנה, רוחב
  const head = tdcPin - PT - 12;
  // צילינדר
  o.push(`<rect x="${CX - PW / 2 - 6}" y="${f1(head - 8)}" width="${PW + 12}" height="8" class="pk-head"/>`);
  o.push(`<path d="M${CX - PW / 2 - 2} ${f1(head)}V${f1(bdcPin - PT + PH + 10)}M${CX + PW / 2 + 2} ${f1(head)}V${f1(bdcPin - PT + PH + 10)}" class="pk-wall"/>`);
  // נמ"ע ונמ"ת (ראש הבוכנה)
  const yT = tdcPin - PT, yB = bdcPin - PT;
  o.push(`<line x1="${CX - PW / 2 - 8}" y1="${f1(yT)}" x2="${CX + PW / 2 + 12}" y2="${f1(yT)}" class="pk-dc"/>`);
  o.push(`<line x1="${CX - PW / 2 - 8}" y1="${f1(yB)}" x2="${CX + PW / 2 + 12}" y2="${f1(yB)}" class="pk-dc"/>`);
  o.push(`<text x="${CX + PW / 2 + 14}" y="${f1(yT + 5)}" class="pk-lbl" text-anchor="end">נמ"ע</text>`);
  o.push(`<text x="${CX + PW / 2 + 14}" y="${f1(yB + 5)}" class="pk-lbl" text-anchor="end">נמ"ת</text>`);
  o.push(`<text x="${CX + PW / 2 + 14}" y="${f1((yT + yB) / 2 + 5)}" class="pk-sm pk-ltr" text-anchor="start">S=${s.S}</text>`);
  // גל הארכובה
  o.push(`<circle cx="${CX}" cy="${CY}" r="${f1(R + 11)}" class="pk-web"/>`);
  o.push(`<line x1="${CX}" y1="${CY}" x2="${f1(px)}" y2="${f1(py)}" class="pk-arm"/>`);
  // סימן סיבוב (כמו בשאר המעבדות): פס אדום בצד הנגדי של הדיסק
  const mx = CX - (R + 4) * Math.sin(al), my = CY + (R + 4) * Math.cos(al);
  o.push(`<rect x="${f1(mx - 3.5)}" y="${f1(my - 9)}" width="7" height="18" rx="2" class="rot-mark" transform="rotate(${f1(s.a)} ${f1(mx)} ${f1(my)})"/>`);
  o.push(`<circle cx="${CX}" cy="${CY}" r="6" class="pk-main"/>`);
  // טלטל
  o.push(`<line x1="${f1(px)}" y1="${f1(py)}" x2="${CX}" y2="${f1(pinY)}" class="pk-rod"/>`);
  o.push(`<circle cx="${f1(px)}" cy="${f1(py)}" r="5.5" class="pk-pin"/>`);
  // בוכנה
  o.push(`<rect x="${CX - PW / 2}" y="${f1(pinY - PT)}" width="${PW}" height="${PH}" rx="4" class="pk-piston"/>`);
  o.push(`<path d="M${CX - PW / 2} ${f1(pinY - PT + 7)}h${PW}M${CX - PW / 2} ${f1(pinY - PT + 12)}h${PW}" class="pk-ring"/>`);
  o.push(`<circle cx="${CX}" cy="${f1(pinY)}" r="5.5" class="pk-pin"/>`);
  // חיצים: מהירות (ירוק) ותאוצה (סגול) של הבוכנה. למטה = חיובי (מתרחקת מנמ"ע)
  const k = kin(s.S, s.lam, s.n, s.a), vm = Math.abs(kin(s.S, s.lam, s.n, vMaxAngle(s.lam)).v) || 1, am = aTdc(s.S, s.lam, s.n) || 1;
  const arrow = (x: number, y0: number, len: number, cls: string) => {
    if (Math.abs(len) < 3) return `<circle cx="${x}" cy="${f1(y0)}" r="2.5" class="${cls}-f"/>`;
    const y1 = y0 + len, h = len > 0 ? -7 : 7;
    return `<line x1="${x}" y1="${f1(y0)}" x2="${x}" y2="${f1(y1)}" class="${cls}"/><path d="M${x - 5} ${f1(y1 + h)}L${x} ${f1(y1)}L${x + 5} ${f1(y1 + h)}Z" class="${cls}-f"/>`;
  };
  const cy0 = pinY - PT + PH / 2;
  o.push(arrow(16, cy0, (k.v / vm) * 34, 'pk-va'));
  o.push(arrow(32, cy0, (k.acc / am) * 34, 'pk-aa'));
  o.push(`<text x="16" y="${f1(head - 14)}" class="pk-sm pk-v-t" text-anchor="middle">v</text>`);
  o.push(`<text x="32" y="${f1(head - 14)}" class="pk-sm pk-a-t" text-anchor="middle">a</text>`);
  // זווית
  o.push(`<text x="${CX}" y="${f1(Math.min(CY + R + 30, H - 6))}" class="pk-lbl pk-ltr" text-anchor="middle">α = ${Math.round(s.a)}°</text>`);
  return o.join('');
}

function charts(s: Pk) {
  const o: string[] = [];
  const am = aTdc(s.S, s.lam, s.n);
  const vmx = Math.abs(kin(s.S, s.lam, s.n, vMaxAngle(s.lam)).v);
  const scale: Record<string, number> = { x: nice(s.S), v: nice(vmx * 1.05), acc: nice(am * 1.02) };
  const lamH = 0;
  for (const p of PANELS) {
    const m = scale[p.key], twoSided = p.key !== 'x';
    const mid = twoSided ? (p.top + p.bot) / 2 : p.bot;
    const yy = (val: number) => (twoSided ? mid - (val / m) * ((p.bot - p.top) / 2) : p.bot - (val / m) * (p.bot - p.top));
    o.push(`<text x="${GX1}" y="${p.top - 10}" class="pk-title" text-anchor="start" fill="${p.col}">${p.title}</text>`);
    o.push(`<rect x="${GX0}" y="${p.top}" width="${GX1 - GX0}" height="${p.bot - p.top}" class="pk-plot"/>`);
    for (const a of [90, 180, 270]) o.push(`<line x1="${f1(gx(a))}" y1="${p.top}" x2="${f1(gx(a))}" y2="${p.bot}" class="pk-grid"/>`);
    if (twoSided) o.push(`<line x1="${GX0}" y1="${f1(mid)}" x2="${GX1}" y2="${f1(mid)}" class="pk-zero"/>`);
    o.push(`<text x="${GX0 - 4}" y="${f1(p.top + 11)}" class="pk-tick" text-anchor="end">${num(m)}</text>`);
    o.push(`<text x="${GX0 - 4}" y="${f1(twoSided ? p.bot : p.bot)}" class="pk-tick" text-anchor="end">${twoSided ? '−' + num(m) : '0'}</text>`);
    if (twoSided) o.push(`<text x="${GX0 - 4}" y="${f1(mid + 5)}" class="pk-tick" text-anchor="end">0</text>`);
    const path = (lam: number) => {
      let d = '';
      for (let a = 0; a <= 360; a += 3) {
        const k = kin(s.S, lam, s.n, a) as Record<string, number>;
        d += `${a ? 'L' : 'M'}${f1(gx(a))} ${f1(yy(k[p.key]))}`;
      }
      return d;
    };
    if (s.harm) o.push(`<path d="${path(lamH)}" class="pk-harm"/>`);
    o.push(`<path d="${path(s.lam)}" class="pk-curve" stroke="${p.col}"/>`);
    // סימונים קבועים
    if (p.key === 'x') {
      const ha = halfAngle(s.lam);
      o.push(`<line x1="${GX0}" y1="${f1(yy(s.S / 2))}" x2="${GX1}" y2="${f1(yy(s.S / 2))}" class="pk-ref"/>`);
      o.push(`<circle cx="${f1(gx(ha))}" cy="${f1(yy(s.S / 2))}" r="4" class="pk-mark-x"/>`);
      o.push(`<text x="${f1(gx(ha) + 6)}" y="${f1(yy(s.S / 2) - 6)}" class="pk-sm pk-ltr" text-anchor="start">S/2 @ ${Math.round(ha)}°</text>`);
    }
    if (p.key === 'v') {
      const va = vMaxAngle(s.lam);
      o.push(`<circle cx="${f1(gx(va))}" cy="${f1(yy(vmx))}" r="4.5" class="pk-mark-v"/>`);
      o.push(`<text x="${f1(gx(va) + 16)}" y="${f1(yy(vmx) + 5)}" class="pk-sm pk-v-t pk-ltr" text-anchor="start">v max @ ${Math.round(va)}°</text>`);
    }
    if (p.key === 'acc') {
      o.push(`<circle cx="${f1(gx(0))}" cy="${f1(yy(am))}" r="5" class="pk-mark-a"/><circle cx="${f1(gx(360))}" cy="${f1(yy(am))}" r="5" class="pk-mark-a"/>`);
      o.push(`<text x="${f1(gx(360) - 10)}" y="${f1(yy(am) + 5)}" class="pk-sm pk-a-t" text-anchor="start">מרבית בנמ"ע</text>`);
      const ab = aBdc(s.S, s.lam, s.n);
      o.push(`<circle cx="${f1(gx(180))}" cy="${f1(yy(-ab))}" r="4" class="pk-mark-b"/>`);
      o.push(`<text x="${f1(gx(180))}" y="${f1(yy(-ab) - 9)}" class="pk-sm" text-anchor="middle">נמ"ת</text>`);
    }
    // הסמן: הזווית עכשיו
    const k = kin(s.S, s.lam, s.n, s.a) as Record<string, number>;
    o.push(`<line x1="${f1(gx(s.a))}" y1="${p.top}" x2="${f1(gx(s.a))}" y2="${p.bot}" class="pk-cur"/>`);
    o.push(`<circle cx="${f1(gx(s.a))}" cy="${f1(yy(k[p.key]))}" r="5.5" class="pk-dot" fill="${p.col}"/>`);
  }
  for (const a of [0, 90, 180, 270, 360]) o.push(`<text x="${f1(gx(a))}" y="${PANELS[2].bot + 18}" class="pk-tick" text-anchor="middle">${a}°</text>`);
  o.push(`<text x="${f1(gx(0))}" y="${PANELS[2].bot + 36}" class="pk-sm" text-anchor="middle">נמ"ע</text><text x="${f1(gx(180))}" y="${PANELS[2].bot + 36}" class="pk-sm" text-anchor="middle">נמ"ת</text><text x="${GX1 + 8}" y="${PANELS[2].bot + 36}" class="pk-sm" text-anchor="start">נמ"ע</text>`);
  return o.join('');
}

export function draw(s: Pk) {
  return `<rect x="0" y="0" width="${W}" height="${H}" class="pk-bg"/>` + mechanism(s) + charts(s);
}
