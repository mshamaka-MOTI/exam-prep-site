// הכוחות במנגנון הארכובה (מעבדת crank-forces, 737911 סעיף 2.1.1): חישוב וציור, בבנייה ובדפדפן.
// כל החצים באותו קנה מידה (SC פיקסלים לכל F), ולכן סכום הווקטורים נראה בציור: F = FN + FS, ו־FS = FT + FR.
import { crankWeb } from './crank-draw.ts';

const rad = (d: number) => (d * Math.PI) / 180;
/** הכוחות בזווית phi (מעלות אחרי נמ"ע), באותן יחידות של F. FR חיובי = לכיוון ציר הגל */
export const forces = (phiDeg: number, F: number, lambda: number) => {
  const phi = rad(phiDeg), beta = Math.asin(lambda * Math.sin(phi));
  const FS = F / Math.cos(beta);
  return { beta, FN: F * Math.tan(beta), FS, FT: FS * Math.sin(phi + beta), FR: FS * Math.cos(phi + beta) };
};
/** הזווית (מעלות שלמות) שבה הכוח המשיקי מרבי, בלחץ קבוע */
export const maxAngle = (lambda: number) => {
  let best = 0;
  for (let p = 1; p <= 180; p++) if (forces(p, 1, lambda).FT > forces(best, 1, lambda).FT) best = p;
  return best;
};

export const LAMBDA = 0.353; // יחס הטלטל בציור ההתחלתי (r/ℓ = 60/170)
export type Cf = {
  phi: number;
  lambda: number;
  picked?: string; // החץ שנבחר במשימה "מצא באיור"
  find?: boolean; // החצים ניתנים ללחיצה
  hide?: boolean; // משימת המרבי: בלי ערך FT ובלי הגרף, עד שפותרים
  max?: boolean; // לסמן את המרבי בגרף
  Fr?: number; // F·r ב־N·m: הגרף ביחידות מומנט במקום באחוזים
};

export const W = 320, H = 620;
const CX = 196, TOP = 96, SPAN = 190; // פין הבוכנה בנמ"ע; r + ℓ קבוע, כדי שנמ"ע יישאר במקום בכל λ
const CY = TOP + SPAN, SC = 54, BORE = 84, CROWN = 24, PH = 46;
const f1 = (n: number) => n.toFixed(1);
const LRI = '\u2066', PDI = '\u2069';
const NAMES: Record<string, string> = { f: 'הכוח על הבוכנה F', n: 'הכוח FN', s: 'הכוח FS', t: 'הכוח FT', r: 'הכוח FR' };
const sub = (k: string) => (k === 'f' ? 'F' : `F<tspan dy="4" font-size="12">${k.toUpperCase()}</tspan>`);

/** חץ כוח עם שם. lx, ly: מרכז השם */
function vec(s: Cf, k: string, x1: number, y1: number, dx: number, dy: number, lx: number, ly: number) {
  const len = Math.hypot(dx, dy);
  if (len < 2.5) return '';
  const ux = dx / len, uy = dy / len, x2 = x1 + dx, y2 = y1 + dy, h = Math.min(11, len * 0.7), w = h * 0.55;
  const bx = x2 - ux * h, by = y2 - uy * h;
  const on = s.find ? ` tabindex="0" role="button" aria-label="${NAMES[k]}"` : '';
  return `<g class="cf-vec lab-hot cf-${k}${s.picked === k ? ' picked' : ''}" data-part="${k}"${on}>` +
    (s.find ? `<line class="cf-hit" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}"/><circle class="cf-hit0" cx="${f1(lx)}" cy="${f1(ly)}" r="15"/>` : '') +
    `<line class="cf-halo" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(bx)}" y2="${f1(by)}"/>` +
    `<line class="cf-shaft" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(bx)}" y2="${f1(by)}"/>` +
    `<path class="cf-tip" d="M${f1(x2)} ${f1(y2)}L${f1(bx - uy * w)} ${f1(by + ux * w)}L${f1(bx + uy * w)} ${f1(by - ux * w)}Z"/>` +
    `<text class="cf-lbl" x="${f1(lx)}" y="${f1(ly + 5)}" text-anchor="middle">${sub(k)}</text></g>`;
}

function mechanism(s: Cf) {
  const o: string[] = [], a = rad(s.phi), R = (SPAN * s.lambda) / (1 + s.lambda), L = SPAN - R;
  const sn = Math.sin(a), cs = Math.cos(a), px = CX + R * sn, py = CY - R * cs;
  const wy = py - Math.sqrt(L * L - (px - CX) ** 2), crown = wy - CROWN, skirt = crown + PH;
  const xl = CX - BORE / 2, xr = CX + BORE / 2, wall = TOP - CROWN + 2 * R + PH - 12;
  const f = forces(s.phi, 1, s.lambda);

  // צילינדר וגזים. למעלה קו שבירה: ראש המנוע לא מצויר
  const brk = (x: number, w: number) => `M${x} 12l${w / 4} -5l${w / 2} 9l${w / 4} -4`;
  o.push(`<path class="lab-gas" d="${brk(xl, BORE)}V${f1(crown)}H${xl}Z"/>`);
  o.push(`<path class="lab-metal" d="${brk(xl - 11, 11)}V${f1(wall)}H${xl - 11}Z"/><path class="lab-metal" d="${brk(xr, 11)}V${f1(wall)}H${xr}Z"/>`);
  // ארכובה עם משקל נגדי, מסלול הפין וקו נמ"ע
  o.push(`<circle class="cf-orbit" cx="${CX}" cy="${CY}" r="${f1(R)}"/>`);
  o.push(`<path class="cf-web" d="${crankWeb(R, 13, 17, Math.min(Math.max(46, R), L - R - (PH - CROWN) - 2))}" transform="translate(${CX} ${CY}) rotate(${f1(s.phi)})"/>`);
  o.push(`<line class="cf-axis" x1="${CX}" y1="${f1(skirt + 6)}" x2="${CX}" y2="${CY}"/>`);
  // בוכנה, טלטל, פינים
  o.push(`<rect class="cf-piston" x="${xl + 1}" y="${f1(crown)}" width="${BORE - 2}" height="${PH}" rx="4"/><path class="cf-ring" d="M${xl + 1} ${f1(crown + 6)}h${BORE - 2}m0 6h${2 - BORE}"/>`);
  o.push(`<line class="cf-rod" x1="${CX}" y1="${f1(wy)}" x2="${f1(px)}" y2="${f1(py)}"/>`);
  o.push(`<circle class="cf-pin" cx="${CX}" cy="${f1(wy)}" r="6"/><circle class="cf-pin" cx="${f1(px)}" cy="${f1(py)}" r="7"/><circle class="cf-main" cx="${CX}" cy="${CY}" r="8"/>`);
  // קשת הזווית
  if (s.phi > 4) o.push(`<path class="cf-arc" d="M${CX} ${CY - 24}A24 24 0 0 1 ${f1(CX + 24 * sn)} ${f1(CY - 24 * cs)}"/>`);
  o.push(`<text class="cf-name" x="${CX - 20}" y="${CY - 2}" text-anchor="middle">φ</text>`);
  // שמות החלקים
  const lead = (x1: number, y1: number, x2: number, y2: number) => `<path class="cf-lead" d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}"/>`;
  const name = (x: number, y: number, t: string, anchor: string) => `<text class="cf-name" x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}">${t}</text>`;
  const ry = Math.max(wall + 14, 236), rt = Math.min(0.94, (ry - wy) / (py - wy)); // השם משמאל: מימין עומדים החצים של הפין
  o.push(lead(xr - 14, 30, 262, 30), name(266, 35, 'גזים', 'start'));
  o.push(lead(xr - 10, crown + 30, 262, crown + 30), name(266, crown + 35, 'בוכנה', 'start'));
  o.push(lead(74, ry, CX + (px - CX) * rt, wy + (py - wy) * rt), name(70, ry + 5, 'טלטל', 'end'));
  o.push(lead(74, CY + 66, CX - 6, CY + 5), name(70, CY + 74, 'גל ארכובה', 'end'));

  // הכוחות. FS עבה יותר ומתחת, כי לפעמים FT או FR מתלכדים איתו
  const ux = (px - CX) / L, uy = (py - wy) / L;
  const S = { x: ux * f.FS * SC, y: uy * f.FS * SC }, T = { x: cs * f.FT * SC, y: sn * f.FT * SC }, Rr = { x: -sn * f.FR * SC, y: cs * f.FR * SC };
  o.push(vec(s, 'f', CX, crown - 3 - SC, 0, SC, CX + 14, crown - SC + 8));
  o.push(vec(s, 'n', xl, crown + PH - 16, -f.FN * SC, 0, xl - Math.max(11, f.FN * SC) - 15, crown + PH - 16));
  if (Math.abs(f.FT) > 0.12 && Math.abs(f.FR) > 0.12) {
    o.push(`<path class="cf-par" d="M${f1(px + T.x)} ${f1(py + T.y)}L${f1(px + S.x)} ${f1(py + S.y)}L${f1(px + Rr.x)} ${f1(py + Rr.y)}"/>`);
  }
  // סימן זווית ישרה: FT ניצב לזרוע
  if (f.FT > 0.35) o.push(`<path class="cf-sq" d="M${f1(px - 11 * sn)} ${f1(py + 11 * cs)}l${f1(11 * cs)} ${f1(11 * sn)}l${f1(11 * sn)} ${f1(-11 * cs)}"/>`);
  // השמות אחרי קצה החץ. כש־FS ו־FT כמעט מתלכדים השמות מתרחקים לצדדים
  const near = Math.max(0, 1 - Math.abs(f.FR) / 0.5) * (f.FT > 0.3 ? 13 : 0), sg = f.FR >= 0 ? 1 : -1;
  const end = (v: { x: number; y: number }, d: number, side: number) => {
    const n = Math.hypot(v.x, v.y) || 1;
    return [px + v.x + (v.x / n) * d - (v.y / n) * side, py + v.y + (v.y / n) * d + (v.x / n) * side] as const;
  };
  // ליד נמ"ע ונמ"ת FS ו־FR על קו אחד: FS מצד ימין, FR מצד שמאל
  const ls = f.FT < 0.12 ? [px + S.x / 2 + 21, py + S.y / 2] : end(S, 15, sg * near), lt = end(T, 15, -sg * near);
  const gap = f.FT < 0.12 ? 5 : 0; // שני החצים זה ליד זה, כדי ששניהם ייראו
  o.push(vec(s, 's', px + gap, py, S.x, S.y, ls[0] + gap, ls[1]));
  if (Math.abs(f.FR) > 0.1) o.push(vec(s, 'r', px - gap, py, Rr.x, Rr.y, f.FT < 0.12 ? px - 26 : px + Rr.x / 2 - cs * 21, py + Rr.y / 2 - sn * 21));
  o.push(vec(s, 't', px, py, T.x, T.y, lt[0], lt[1]));

  // טבלת הערכים
  const pc = (v: number) => `${v < -0.005 ? '−' : ''}${Math.abs(Math.round(v * 100))}%`;
  const rows: [string, string, string][] = [
    ['φ', `${Math.round(s.phi)}°`, ''], ['β', `${f1((f.beta * 180) / Math.PI)}°`, ''],
    [sub('f'), '100%', 'f'], [sub('n'), pc(f.FN), 'n'], [sub('s'), pc(f.FS), 's'], [sub('t'), s.hide ? '?' : pc(f.FT), 't'], [sub('r'), pc(f.FR), 'r'],
  ];
  o.push(`<text class="cf-name" direction="rtl" x="104" y="20" text-anchor="start">ביחס ל־${LRI}F${PDI}</text>`);
  rows.forEach(([a1, v, k], i) => {
    const y = 42 + i * 21;
    o.push(`<text class="cf-val${k ? ` cf-${k}` : ''}" x="28" y="${y}">${a1}</text><text class="cf-val${k ? ` cf-${k}` : ''}" x="104" y="${y}" text-anchor="end">${v}</text>`);
  });
  return o.join('');
}

// ---- גרף המומנט לפי זווית הארכובה, בלחץ קבוע ----
const GX0 = 46, GX1 = 298, GY0 = 572, GY1 = 468;
function graph(s: Cf) {
  const o: string[] = [], gx = (p: number) => GX0 + ((GX1 - GX0) * p) / 180;
  const unit = s.Fr ?? 100, need = unit * 1.18; // FT מגיע לכל היותר לכ־1.15 מ־F
  const step = s.Fr ? ([10, 20, 25, 50, 100, 200, 250, 500, 1000].find((x) => x * 4.2 >= need) ?? 2000) : 50;
  const top = s.Fr ? Math.ceil(need / step) * step : 125;
  const gy = (m: number) => GY0 - ((GY0 - GY1) * m) / top;
  o.push(`<text class="cf-gt" direction="rtl" x="${GX1}" y="441" text-anchor="start">מומנט המנוע ${LRI}M${PDI} לפי ${LRI}φ${PDI}, בלחץ קבוע</text>`);
  o.push(`<text class="cf-tick" x="${GX0 - 4}" y="460" text-anchor="middle">${s.Fr ? 'N·m' : '% F·r'}</text>`);
  for (let m = 0; m <= top; m += step) o.push(`<line class="${m ? 'cf-grid' : 'cf-ax'}" x1="${GX0}" x2="${GX1}" y1="${f1(gy(m))}" y2="${f1(gy(m))}"/><text class="cf-tick" x="${GX0 - 6}" y="${f1(gy(m) + 5)}" text-anchor="end">${m.toLocaleString('en-US')}</text>`);
  for (let p = 0; p <= 180; p += 30) o.push(`<line class="cf-ax" x1="${f1(gx(p))}" x2="${f1(gx(p))}" y1="${GY0}" y2="${GY0 + 4}"/><text class="cf-tick" x="${f1(gx(p))}" y="${GY0 + 19}" text-anchor="middle">${p}°</text>`);
  o.push(`<text class="cf-name" x="${GX0}" y="${GY0 + 38}" text-anchor="middle">נמ"ע</text><text class="cf-name" x="${GX1}" y="${GY0 + 38}" text-anchor="middle">נמ"ת</text>`);
  if (s.hide) return o.join('') + `<text class="cf-name" x="${(GX0 + GX1) / 2}" y="${(GY0 + GY1) / 2}" text-anchor="middle">הגרף יופיע אחרי תשובה נכונה</text>`;
  const M = (p: number) => forces(p, unit, s.lambda).FT;
  let d = '';
  for (let p = 0; p <= 180; p += 3) d += `${p ? 'L' : 'M'}${f1(gx(p))} ${f1(gy(Math.max(0, M(p))))}`;
  if (s.max) {
    const b = maxAngle(s.lambda);
    o.push(`<line class="cf-mx" x1="${f1(gx(b))}" x2="${f1(gx(b))}" y1="${f1(gy(M(b)))}" y2="${GY0}"/><text class="cf-name cf-t" x="${f1(gx(b) + 50)}" y="${f1(gy(M(b)) - 4)}" direction="rtl" text-anchor="end">מרבי: ${LRI}${b}°${PDI}</text>`);
  }
  o.push(`<path class="cf-curve" d="${d}"/>`);
  o.push(`<line class="cf-now" x1="${f1(gx(s.phi))}" x2="${f1(gx(s.phi))}" y1="${GY1}" y2="${GY0}"/><circle class="cf-dot" cx="${f1(gx(s.phi))}" cy="${f1(gy(M(s.phi)))}" r="6"/>`);
  return o.join('');
}

export const draw = (s: Cf) => mechanism(s) + graph(s);
