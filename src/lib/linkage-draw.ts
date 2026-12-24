// ציור מעבדת סוגי המתלים (SuspTypesLab): מבט מאחור על סרן שלם, גלגל שעולה על מהמורה, ועקומת הקפיץ.
// פונקציות טהורות שמחזירות SVG כטקסט: אותו קוד מצייר את מצב ההתחלה בשרת ואת התנועה בדפדפן.
import { poses, bump, barTwist, springForce, independent, B, ARMS, T, RW, HALF, UNSPRUNG, type Type, type Spring, type Pose, type P } from './linkage.ts';

export type Su = { type: Type; spring: Spring; bar: boolean; both: boolean; t: number };
export const START: Su = { type: 'macpherson', spring: 'coil', bar: false, both: false, t: 0.3 };
export const NAME: Record<Type, string> = {
  macpherson: 'מקפרסון (MacPherson strut)', wishbone: 'משולשים כפולים (Double wishbone)', multilink: 'רב־זרועות (Multi-link)',
  trailing: 'זרוע נגררת (Trailing arm)', twist: 'קורת פיתול (Twist beam)', rigid: 'סרן קשיח (Rigid axle)',
};
export const SNAME: Record<Spring, string> = {
  coil: 'קפיץ סליל (Coil)', leaf: 'קפיץ עלים (Leaf)', torsion: 'מוט פיתול (Torsion bar)',
  air: 'כרית אוויר (Air spring)', rubber: 'גומי (Rubber)', hydro: 'הידרו־פנאומטי (Hydropneumatic)',
};
const S = 225, CX = 210, GY = 262; // פיקסלים למטר, אמצע הרכב, הכביש
const n1 = (n: number) => n.toFixed(1);
const iso = (s: string) => `⁦${s}⁩`; // מספר עם סימן בתוך טקסט עברי
const f1 = (n: number) => (Math.abs(n) < 0.05 ? '0.0' : (n > 0 ? '+' : '−') + Math.abs(n).toFixed(1));

// מה מצויר בכל רגע: מצב המתלה במהמורה
export function state(s: Su) {
  let { zl, zr } = bump(s.t, s.both);
  // מוט מייצב במתלה נפרד: מהמורה בצד אחד מושכת מעט גם את הצד השני (דרך המרכב)
  if (s.bar && independent(s.type) && !s.both) zr += 0.25 * zl;
  const p = poses(s.type, zl, zr);
  return { zl, zr, ...p, twist: barTwist(zl, zr) };
}

const line = (a: [number, number], b: [number, number], cls: string) => `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" class="${cls}"/>`;
function coil(a: [number, number], b: [number, number], w = 9, n = 9, cls = 'su-spring') {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  let d = `M${n1(a[0])} ${n1(a[1])}`;
  for (let i = 1; i < n * 2; i++) { const k = i / (n * 2), s = i % 2 ? w : -w; d += ` L${n1(a[0] + dx * k - uy * s)} ${n1(a[1] + dy * k + ux * s)}`; }
  return `<path d="${d} L${n1(b[0])} ${n1(b[1])}" class="${cls}"/>`;
}
// קפיץ בין a (למטה, זז עם הגלגל) ל־b (למעלה, במרכב). x = מהלך יחסי, חיובי = דחיסה
function springEl(kind: Spring, a: [number, number], b: [number, number], x: number) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (kind === 'coil') return coil(a, b);
  if (kind === 'air') {
    const w = 13 + 6 * Math.max(-0.6, Math.min(1, x));
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    return line(a, [mx, my + L * 0.3], 'su-rod') + `<rect x="${n1(mx - w)}" y="${n1(b[1])}" width="${n1(2 * w)}" height="${n1(Math.max(10, L * 0.62))}" rx="${n1(w * 0.8)}" class="su-air"/><line x1="${n1(mx - w)}" x2="${n1(mx + w)}" y1="${n1(b[1] + L * 0.31)}" y2="${n1(b[1] + L * 0.31)}" class="su-air-ring"/>`;
  }
  if (kind === 'rubber') {
    const mx = (a[0] + b[0]) / 2;
    return line(a, [mx, b[1] + L * 0.55], 'su-rod') + `<path d="M${n1(mx - 8)} ${n1(b[1] + L * 0.55)} L${n1(mx - 15)} ${n1(b[1])} H${n1(mx + 15)} L${n1(mx + 8)} ${n1(b[1] + L * 0.55)} Z" class="su-rubber"/>`;
  }
  if (kind === 'hydro') {
    const mx = (a[0] + b[0]) / 2;
    return line(a, [mx, b[1] + 26], 'su-rod') + `<rect x="${n1(mx - 6)}" y="${n1(b[1] + 14)}" width="12" height="${n1(Math.max(12, L * 0.45))}" rx="2" class="su-cyl"/>` +
      `<circle cx="${n1(mx)}" cy="${n1(b[1] + 2)}" r="14" class="su-sphere"/><path d="M${n1(mx - 14)} ${n1(b[1] + 2 + 4 * x)} Q${n1(mx)} ${n1(b[1] - 6 + 8 * x)} ${n1(mx + 14)} ${n1(b[1] + 2 + 4 * x)}" class="su-membrane"/>`;
  }
  return '';
}
const damper = (a: [number, number], b: [number, number]) => {
  const mx = a[0] + (b[0] - a[0]) * 0.45, my = a[1] + (b[1] - a[1]) * 0.45;
  return line(b, [mx, my], 'su-rod') + line(a, [a[0] + (b[0] - a[0]) * 0.55, a[1] + (b[1] - a[1]) * 0.55], 'su-damper');
};

// צד אחד של מתלה עם זרועות. sx = -1 שמאל, +1 ימין. ok = מתלה נפרד
function sideArm(s: Su, pose: Pose, sx: 1 | -1, z: number) {
  const X = (p: P): [number, number] => [CX + sx * p[0] * S, GY - p[1] * S];
  let o = '';
  const b = X(B), p = X(pose.P), q = X(pose.Q!), x = z / 0.07;
  if (s.type === 'macpherson') {
    const t = X(T), ux = (t[0] - p[0]), uy = (t[1] - p[1]), L = Math.hypot(ux, uy);
    const tube: [number, number] = [p[0] + (ux / L) * 70, p[1] + (uy / L) * 70], seat: [number, number] = [p[0] + (ux / L) * 54, p[1] + (uy / L) * 54];
    o += line(b, p, 'su-arm su-half') + line(p, tube, 'su-strut su-un') + line(t, [tube[0] - (ux / L) * 6, tube[1] - (uy / L) * 6], 'su-rod');
    o += springEl(s.spring, seat, [t[0] + (ux / L) * -8, t[1] + (uy / L) * -8], x === 0 ? 0 : x);
    o += `<circle cx="${n1(t[0])}" cy="${n1(t[1])}" r="5" class="su-mount"/>`;
  } else {
    const a = X(ARMS[s.type as 'wishbone' | 'multilink'].A);
    o += line(b, p, 'su-arm su-half') + line(a, q, 'su-arm su-half') + line(p, q, 'su-upright su-un');
    if (s.type === 'multilink') {
      // שתי זרועות נוספות (במבט מאחור הן כמעט מסתתרות): קישור הסטייה וזרוע אורך
      o += line(X([0.34, 0.33]), X([pose.P[0] + (pose.Q![0] - pose.P[0]) * 0.45, pose.P[1] + (pose.Q![1] - pose.P[1]) * 0.45]), 'su-arm su-half su-thin');
      o += line(X([0.36, 0.42]), X([pose.P[0] + (pose.Q![0] - pose.P[0]) * 0.8, pose.P[1] + (pose.Q![1] - pose.P[1]) * 0.8]), 'su-arm su-half su-thin');
    }
    const sa: [number, number] = [b[0] + (p[0] - b[0]) * 0.62, b[1] + (p[1] - b[1]) * 0.62];
    const top: [number, number] = [CX + sx * 0.47 * S, GY - 0.66 * S];
    if (s.spring === 'torsion') {
      const ang = (pose.arm - Math.atan2(0.17 - 0.2, 0.66 - 0.28)) * 3;
      o += `<circle cx="${n1(b[0])}" cy="${n1(b[1])}" r="10" class="su-torsion"/><line x1="${n1(b[0])}" y1="${n1(b[1])}" x2="${n1(b[0] + 10 * Math.sin(ang) * sx)}" y2="${n1(b[1] - 10 * Math.cos(ang))}" class="su-tick"/>`;
      o += damper(sa, top);
    } else {
      o += springEl(s.spring, sa, top, x) + damper([sa[0] - sx * 10, sa[1] + 2], [top[0] - sx * 12, top[1] + 4]);
    }
    o += `<circle cx="${n1(a[0])}" cy="${n1(a[1])}" r="4" class="su-mount"/>`;
  }
  o += `<circle cx="${n1(b[0])}" cy="${n1(b[1])}" r="4" class="su-mount"/>`;
  return o;
}

function wheel(pose: Pose, sx: 1 | -1, z: number, k: number) {
  const c: [number, number] = [CX + sx * pose.C[0] * S, GY - pose.C[1] * S];
  const rot = -sx * (pose.tilt * 180) / Math.PI * k; // במתלה נפרד ההטיה מוגדלת פי 2.5; בסרן היא נוטה יחד עם הסרן
  const g = GY - z * S;
  return `<rect x="${n1(c[0] - 46)}" y="${n1(g)}" width="92" height="${n1(GY - g + 0.01)}" class="su-bump"/>` +
    `<line x1="${n1(c[0])}" x2="${n1(c[0])}" y1="${n1(c[1] - RW * S - 16)}" y2="${n1(g)}" class="su-ref"/>` +
    `<g transform="rotate(${n1(rot)} ${n1(c[0])} ${n1(c[1])})"><rect x="${n1(c[0] - 22)}" y="${n1(c[1] - RW * S)}" width="44" height="${n1(2 * RW * S)}" rx="9" class="su-tyre su-un"/>` +
    `<rect x="${n1(c[0] - 13)}" y="${n1(c[1] - 34)}" width="26" height="68" rx="3" class="su-rim"/><line x1="${n1(c[0])}" x2="${n1(c[0])}" y1="${n1(c[1] - RW * S - 14)}" y2="${n1(c[1] - RW * S + 4)}" class="su-camb"/></g>` +
    `<circle cx="${n1(c[0])}" cy="${n1(c[1])}" r="4" class="su-hubc"/>`;
}

export function scene(s: Su): string {
  const st = state(s);
  let o = `<rect x="0" y="0" width="420" height="300" class="su-bg"/><rect x="0" y="${GY}" width="420" height="${300 - GY}" class="su-road"/>`;
  // המרכב (מסה מוקפצת)
  o += `<path d="M${CX - 0.5 * S} ${GY - 0.42 * S} V${GY - 0.98 * S} H${CX + 0.5 * S} V${GY - 0.42 * S} Z" class="su-body"/><text x="${CX}" y="${GY - 0.88 * S}" text-anchor="middle" class="su-lbl su-b">מרכב (מסה מוקפצת)</text>`;
  const ind = independent(s.type);
  if (s.type === 'macpherson' || s.type === 'wishbone' || s.type === 'multilink') {
    o += `<rect x="${CX - 0.3 * S}" y="${GY - 0.26 * S}" width="${0.6 * S}" height="${0.12 * S}" rx="4" class="su-sub"/>`;
    o += sideArm(s, st.l, -1, st.zl) + sideArm(s, st.r, 1, st.zr);
  } else {
    const L: [number, number] = [CX - HALF * S, GY - st.l.C[1] * S], R: [number, number] = [CX + HALF * S, GY - st.r.C[1] * S];
    const sp = (sx: 1 | -1, y: number, z: number) => {
      const xs = CX + sx * 0.52 * S, a: [number, number] = [xs, y], top: [number, number] = [xs, GY - 0.66 * S];
      if (s.spring === 'leaf') {
        // קפיץ עלים במבט מקדימה: חבילת עלים מתחת לסרן (המבט מהצד: במעבדת התלת־ממד)
        return [0, 1, 2, 3].map((i) => `<rect x="${n1(xs - 16 + i * 2)}" y="${n1(y + 7 + i * 5)}" width="${n1(32 - i * 4)}" height="4" rx="1" class="su-leaf"/>`).join('') + line([xs, y + 26], [xs, GY - 0.42 * S], 'su-rod su-shackle');
      }
      if (s.spring === 'torsion') return `<circle cx="${n1(xs + sx * 20)}" cy="${n1(GY - 0.36 * S)}" r="10" class="su-torsion"/>` + damper(a, top);
      return springEl(s.spring, a, top, z / 0.07) + damper([a[0] - sx * 22, a[1]], [top[0] - sx * 22, top[1]]);
    };
    if (s.type === 'rigid') {
      o += line(L, R, 'su-axle su-un') + `<circle cx="${n1((L[0] + R[0]) / 2)}" cy="${n1((L[1] + R[1]) / 2)}" r="20" class="su-diff su-un"/>`;
      if (s.spring !== 'leaf') o += line([L[0] + 30, L[1] + (R[1] - L[1]) * 0.08], [CX + 0.42 * S, GY - 0.46 * S], 'su-arm su-half su-thin'); // מוט פנהרד
    } else {
      // זרועות נגררות במבט מאחור: הזרוע הולכת קדימה, ולכן רואים רק את קצה הזרוע ליד הגלגל
      const lo = (p: [number, number], sx: number): [number, number] => [p[0] - sx * 26, p[1] + 6];
      o += line(lo(L, -1), L, 'su-arm su-half') + line(lo(R, 1), R, 'su-arm su-half');
      o += `<circle cx="${n1(lo(L, -1)[0])}" cy="${n1(lo(L, -1)[1])}" r="6" class="su-mount"/><circle cx="${n1(lo(R, 1)[0])}" cy="${n1(lo(R, 1)[1])}" r="6" class="su-mount"/>`;
      if (s.type === 'twist') o += line(lo(L, -1), lo(R, 1), `su-beam${Math.abs(st.twist) > 1 ? ' su-twisted' : ''}`);
    }
    o += sp(-1, GY - (0.25 + st.zl) * S, st.zl) + sp(1, GY - (0.25 + st.zr) * S, st.zr);
  }
  // מוט מייצב: מחבר את שני הצדדים, ומתפתל כשהם זזים בצורה שונה
  if (s.bar) {
    const y = GY - 0.34 * S, tw = Math.abs(st.twist);
    const lx = CX - 0.56 * S, rx = CX + 0.56 * S;
    o += `<path d="M${n1(lx)} ${n1(y - st.zl * S * 0.5)} L${CX - 0.36 * S} ${y} H${CX + 0.36 * S} L${n1(rx)} ${n1(y - st.zr * S * 0.5)}" class="su-bar${tw > 1 ? ' su-bar-on' : ''}"/>`;
  }
  const k = ind ? 2.5 : 1;
  o += wheel(st.l, -1, st.zl, k) + wheel(st.r, 1, st.zr, k);
  // ערכים ליד הגלגלים
  const lab = (sx: 1 | -1, pose: Pose) => `<text x="${CX + sx * 0.73 * S}" y="18" text-anchor="middle" class="su-val">קמבר ${iso(f1(pose.camber) + "°")}</text>`;
  o += lab(-1, st.l) + lab(1, st.r);
  o += `<text x="${CX}" y="18" text-anchor="middle" class="su-lbl">מבט מאחור</text>`;
  o += `<text x="${CX}" y="${GY + 22}" text-anchor="middle" class="su-lbl">${ind ? 'מתלה נפרד (בלתי תלוי)' : s.type === 'twist' ? 'מתלה חצי תלוי' : 'מתלה תלוי'} · ${UNSPRUNG[s.type]} ק"ג לא מוקפצים לגלגל</text>`;
  return o;
}

// עקומת הקפיץ: כוח לפי מהלך, והנקודה הנוכחית
export function curve(s: Su): string {
  const st = state(s), x = Math.max(-1, Math.min(1, st.zl / 0.07));
  const X = (u: number) => 30 + (u + 1) * 70, Y = (f: number) => 100 - f * 34;
  let d = '';
  for (let i = 0; i <= 40; i++) { const u = -1 + i / 20; d += `${i ? 'L' : 'M'}${n1(X(u))} ${n1(Y(Math.min(2.6, springForce(s.spring, u))))}`; }
  let lin = '';
  for (const u of [-1, 1]) lin += `${u < 0 ? 'M' : 'L'}${n1(X(u))} ${n1(Y(springForce('coil', u)))}`;
  return `<rect x="0" y="0" width="180" height="120" class="su-bg"/><line x1="30" x2="170" y1="100" y2="100" class="su-axisl"/><line x1="100" x2="100" y1="8" y2="104" class="su-ref"/>` +
    `<path d="${lin}" class="su-lin"/><path d="${d}" class="su-curve"/><circle cx="${n1(X(x))}" cy="${n1(Y(springForce(s.spring, x)))}" r="5" class="su-pt"/>` +
    `<text x="176" y="114" text-anchor="start" class="su-tiny">דחיסה →</text><text x="30" y="114" text-anchor="end" class="su-tiny">← מתיחה</text><text x="34" y="14" text-anchor="end" class="su-tiny">כוח</text>`;
}
