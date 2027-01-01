// ציור מעבדת סוגי המתלים (SuspTypesLab): מבט מאחור על סרן שלם, גלגל שעולה על מהמורה, ועקומת הקפיץ.
// פונקציות טהורות שמחזירות SVG כטקסט: אותו קוד מצייר את מצב ההתחלה בשרת ואת התנועה בדפדפן.
import { poses, bump, barTwist, springForce, independent, B, ARMS, T, RW, HALF, UNSPRUNG, type Type, type Spring, type Pose, type P } from './linkage.ts';

export type Su = { type: Type; spring: Spring; bar: boolean; both: boolean; t: number; names?: boolean }; // names=false: שאלת זיהוי, בלי שמות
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
  const road = zr; // הכביש מתחת לגלגל הימני: המוט המייצב מרים את הגלגל, לא את הכביש
  // מוט מייצב במתלה נפרד: מהמורה בצד אחד מושכת מעט גם את הצד השני (דרך המרכב)
  if (s.bar && independent(s.type) && !s.both) zr += 0.25 * zl;
  const p = poses(s.type, zl, zr);
  return { zl, zr, road, ...p, twist: barTwist(zl, zr) };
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

// קפיץ ובולם על אותו ציר (coil-over): הבולם למטה, והקפיץ יושב על צלחת שעל גוף הבולם
function coilover(kind: Spring, a: [number, number], t: [number, number], x: number) {
  const at = (k: number): [number, number] => [a[0] + (t[0] - a[0]) * k, a[1] + (t[1] - a[1]) * k], seat = at(0.36);
  if (kind === 'hydro') return springEl(kind, a, t, x); // בהידרו־פנאומטי השיכוך בתוך הכדור, ואין בולם נפרד
  return line(at(0.3), t, 'su-rod') + line(a, at(0.42), 'su-damper') + (kind !== 'coil' ? '' : line([seat[0] - 11, seat[1]], [seat[0] + 11, seat[1]], 'su-seat')) + springEl(kind, seat, t, x);
}
const mount = (p: [number, number], r = 4.5) => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${r}" class="su-mount"/>`;

// צד אחד של מתלה עם זרועות. sx = -1 שמאל, +1 ימין. ok = מתלה נפרד
function sideArm(s: Su, pose: Pose, sx: 1 | -1, z: number) {
  const X = (p: P): [number, number] => [CX + sx * p[0] * S, GY - p[1] * S];
  const b = X(B), p = X(pose.P), q = X(pose.Q!), x = z / 0.07;
  let o = '';
  if (s.type === 'macpherson') {
    const t = X(T), ux = t[0] - p[0], uy = t[1] - p[1], L = Math.hypot(ux, uy);
    const at = (d: number): [number, number] => [p[0] + (ux / L) * d, p[1] + (uy / L) * d];
    // התומכן: הבולם מחובר קשיח לתושבת הגלגל, והקפיץ יושב עליו
    o += line(b, p, 'su-arm su-half') + line(at(30), at(84), 'su-damper su-strutb') + line(at(84), t, 'su-rod') + line(p, at(44), 'su-upright su-un');
    const seat = at(70);
    o += line([seat[0] - 12, seat[1] + 1], [seat[0] + 12, seat[1] - 1], 'su-seat') + springEl(s.spring, seat, at(L - 6), x) + mount(t, 5);
  } else {
    const a = X(ARMS[s.type as 'wishbone' | 'multilink'].A), up = (k: number) => X([pose.P[0] + (pose.Q![0] - pose.P[0]) * k, pose.P[1] + (pose.Q![1] - pose.P[1]) * k]);
    o += line(b, p, 'su-arm su-half') + line(a, q, 'su-arm su-half');
    if (s.type === 'multilink') // שתי זרועות נוספות: קישור הסטייה וזרוע אורך
      for (const [m, k] of [[[0.34, 0.31], 0.4], [[0.35, 0.41], 0.75]] as [P, number][]) o += line(X(m), up(k), 'su-arm su-half su-thin') + mount(X(m), 3.5);
    o += line(p, q, 'su-upright su-un') + mount(q, 3.5);
    const sa: [number, number] = [b[0] + (p[0] - b[0]) * 0.62, b[1] + (p[1] - b[1]) * 0.62], top: [number, number] = [CX + sx * 0.49 * S, GY - 0.68 * S];
    if (s.spring === 'torsion') {
      const ang = (pose.arm - Math.atan2(0.17 - 0.2, 0.66 - 0.28)) * 3;
      o += line([sa[0] + (top[0] - sa[0]) * 0.5, sa[1] + (top[1] - sa[1]) * 0.5], top, 'su-rod') + line(sa, [sa[0] + (top[0] - sa[0]) * 0.55, sa[1] + (top[1] - sa[1]) * 0.55], 'su-damper');
      o += `<circle cx="${n1(b[0])}" cy="${n1(b[1])}" r="10" class="su-torsion"/><line x1="${n1(b[0])}" y1="${n1(b[1])}" x2="${n1(b[0] + 10 * Math.sin(ang) * sx)}" y2="${n1(b[1] - 10 * Math.cos(ang))}" class="su-tick"/>`;
    } else o += coilover(s.spring, sa, top, x);
    o += mount(a) + mount(top);
  }
  return o + mount(p, 3.5) + (s.spring === 'torsion' ? '' : mount(b));
}

// גלגל בחתך: צמיג למעלה ולמטה, חישוק, ודיסק שמחובר לטבור. הטבור (כתום) יוצא מתושבת הגלגל או מהסרן
function wheel(pose: Pose, sx: 1 | -1, z: number, k: number) {
  const c: [number, number] = [CX + sx * pose.C[0] * S, GY - pose.C[1] * S], [x, y] = c, R = RW * S;
  const rot = -sx * (pose.tilt * 180) / Math.PI * k; // במתלה נפרד ההטיה מוגדלת פי 2.5; בסרן היא נוטה יחד עם הסרן
  const g = GY - z * S, r = (X: number, Y: number, w: number, h: number, rx: number, cls: string) => `<rect x="${n1(X)}" y="${n1(Y)}" width="${w}" height="${n1(h)}" rx="${rx}" class="${cls}"/>`;
  return r(x - 46, g, 92, GY - g + 0.01, 0, 'su-bump') +
    `<line x1="${n1(x)}" x2="${n1(x)}" y1="${n1(y - R - 16)}" y2="${n1(g)}" class="su-ref"/>` +
    `<g transform="rotate(${n1(rot)} ${n1(x)} ${n1(y)})">` +
    r(x - 19, y - R + 22, 38, 2 * R - 44, 2, 'su-rimbg') + r(x + sx * 9 - 2.5, y - R + 23, 5, 2 * R - 46, 1, 'su-rim') +
    r(x - 19, y - R + 20, 38, 5, 1, 'su-rim') + r(x - 19, y + R - 25, 38, 5, 1, 'su-rim') +
    r(x - 22, y - R, 44, 23, 8, 'su-tyre su-un') + r(x - 22, y + R - 23, 44, 23, 8, 'su-tyre su-un') +
    r(sx > 0 ? x - 27 : x - 5, y - 6, 32, 12, 2, 'su-hub') + r(x + sx * 4 - 2.5, y - 14, 5, 28, 1, 'su-hub') +
    `<line x1="${n1(x)}" x2="${n1(x)}" y1="${n1(y - R - 14)}" y2="${n1(y - R + 4)}" class="su-camb"/></g>`;
}

// שם של חלק וקו אל החלק. הטקסט מיושר לימין ב־x, והקו יוצא מקצהו
const tag = (x: number, y: number, t: string, ...to: [number, number][]) =>
  to.map((p) => `<path d="M${x + 3} ${y - 5}L${n1(p[0])} ${n1(p[1])}" class="su-ldh"/><path d="M${x + 3} ${y - 5}L${n1(p[0])} ${n1(p[1])}" class="su-ld"/>`).join('') + `<text x="${x}" y="${y}" text-anchor="start" class="su-lbl">${t}</text>`;
const SHORT: Record<Spring, string> = { coil: 'קפיץ סליל', leaf: 'קפיץ עלים', torsion: 'מוט פיתול', air: 'כרית אוויר', rubber: 'קפיץ גומי', hydro: 'כדור גז ושמן' };

// שמות החלקים, בצד ימין של האיור
function names(s: Su, pose: Pose, axleY: (x: number) => number, yb: number): string {
  const X = (p: P): [number, number] => [CX + p[0] * S, GY - p[1] * S], C = X(pose.C), K = 290; // K: קצה הכיתוב
  const ax = ['macpherson', 'wishbone', 'multilink'].includes(s.type);
  const over = (x: number, y: number, t: string, to: [number, number]) => `<path d="M${x} ${y + 4}L${n1(to[0])} ${n1(to[1])}" class="su-ldh"/><path d="M${x} ${y + 4}L${n1(to[0])} ${n1(to[1])}" class="su-ld"/><text x="${x}" y="${y}" text-anchor="middle" class="su-lbl">${t}</text>`;
  let o = over(398, 84, 'טבור', [C[0] + 2, C[1] - 3]);
  const low = X([(B[0] + pose.P[0]) / 2 - 0.03, (B[1] + pose.P[1]) / 2 + 0.01]);
  if (ax) o += over(370, 38, 'תושבת הגלגל', s.type === 'macpherson' ? [X(pose.P)[0] - 1, X(pose.P)[1] - 30] : [X(pose.Q!)[0], X(pose.Q!)[1] + 8]);
  const both = s.spring === 'torsion' ? 'בולם זעזועים' : s.spring === 'hydro' ? SHORT.hydro : `${SHORT[s.spring]} ובולם`;
  if (s.type === 'macpherson') o += tag(K, 104, `תומכן: ${s.spring === 'air' ? 'כרית' : 'קפיץ'} ובולם`, [331, 104]);
  if (s.type === 'wishbone') o += tag(K, 104, both, s.spring === 'torsion' ? [319, 140] : [311, 124]) + tag(278, 154, 'זרוע עליונה', [295, 149]);
  if (s.type === 'multilink') o += tag(K, 104, both, [311, 124]) + tag(260, 150, 'זרועות', [279, 145], [284, 168], [282, 190]);
  if (ax && !s.bar) o += tag(s.type === 'multilink' ? 262 : K, s.type === 'multilink' ? 200 : 196, 'זרוע תחתונה', low);
  if (ax && s.spring === 'torsion') o += `<path d="M262 236L268 226" class="su-ld"/><text x="262" y="250" text-anchor="middle" class="su-lbl">מוט פיתול</text>`;
  if (!ax) {
    if (s.spring === 'coil' || s.spring === 'air' || s.spring === 'rubber' || s.spring === 'hydro') o += tag(K, 94, SHORT[s.spring], [318, 124]);
    o += tag(K, 116, 'בולם זעזועים', [305, 138]);
    if (s.type === 'rigid') {
      const spr = s.spring === 'leaf';
      o += tag(K, 224, 'סרן קשיח', [292, axleY(292) + 4]) + `<path d="M168 212L196 200" class="su-ld"/><text x="166" y="224" text-anchor="middle" class="su-lbl">דיפרנציאל</text>`;
      if (spr) o += tag(K, 246, SHORT.leaf, [318, axleY(327) + 24]);
      else if (!s.bar) o += `<path d="M158 142L152 ${n1(axleY(68) - 4 + (154 - axleY(68) + 4) * 0.365)}" class="su-ld"/><text x="160" y="138" text-anchor="middle" class="su-lbl">מוט פנהרד</text>`;
    } else {
      o += tag(K, 242, 'זרוע נגררת', [318, yb + 3]);
      if (s.type === 'twist' && s.bar) o += `<path d="M128 222V${n1(axleY(128) + 5)}" class="su-ld"/><text x="128" y="236" text-anchor="middle" class="su-lbl">קורת פיתול</text>`;
      else if (s.type === 'twist') o += `<path d="M196 182V${n1(axleY(196) - 4)}" class="su-ld"/><text x="196" y="178" text-anchor="middle" class="su-lbl">${Math.abs(axleY(0) - axleY(420)) > 6 ? 'קורת פיתול (מתפתלת)' : 'קורת פיתול'}</text>`;
      if (s.spring === 'torsion') o += `<path d="M196 192V200" class="su-ld"/><text x="196" y="188" text-anchor="middle" class="su-lbl">מוט פיתול (לרוחב)</text>`;
    }
  }
  return o;
}

export function scene(s: Su): string {
  const st = state(s), ind = independent(s.type), ax = s.type === 'macpherson' || s.type === 'wishbone' || s.type === 'multilink';
  let o = `<rect x="0" y="0" width="420" height="300" class="su-bg"/><rect x="0" y="${GY}" width="420" height="${300 - GY}" class="su-road"/>`;
  // המרכב (מסה מוקפצת), עם בתי הגלגלים שאליהם מחוברים הקפיצים והבולמים מלמעלה
  const w = (k: number) => n1(k * S), shY = s.type === 'macpherson' ? 0.87 : 0.67, shX = s.type === 'macpherson' ? 0.63 : 0.61, bot = 0.46;
  o += `<path d="M${CX} ${n1(GY - bot * S)}h${w(0.42)}V${n1(GY - shY * S)}h${w(shX - 0.42)}V${n1(GY - 0.95 * S)}H${n1(CX - shX * S)}V${n1(GY - shY * S)}h${w(shX - 0.42)}V${n1(GY - bot * S)}Z" class="su-body"/>` +
    `<text x="${CX}" y="${n1(GY - 0.85 * S)}" text-anchor="middle" class="su-lbl su-b">מרכב (מסה מוקפצת)</text>`;
  const Lc: [number, number] = [CX - HALF * S, GY - st.l.C[1] * S], Rc: [number, number] = [CX + HALF * S, GY - st.r.C[1] * S];
  const axleY = (x: number) => { const k = (x - Lc[0]) / (Rc[0] - Lc[0]), d = s.type === 'rigid' ? 0 : 0.06 * S; return Lc[1] + (Rc[1] - Lc[1]) * k + d; };
  if (ax) {
    // תת־שלדה (Subframe): הזרועות מחוברות אליה, והיא מחוברת למרכב
    const h = s.type === 'multilink' ? 0.3 : 0.12, hw = s.type === 'multilink' ? 0.345 : 0.3;
    o += [-1, 1].map((k) => `<rect x="${n1(CX + k * 0.25 * S - 6)}" y="${n1(GY - bot * S)}" width="12" height="${w(bot - 0.14 - h)}" class="su-sub"/>`).join('');
    o += `<rect x="${n1(CX - hw * S)}" y="${n1(GY - (0.14 + h) * S)}" width="${w(2 * hw)}" height="${w(h)}" rx="4" class="su-sub"/>`;
    o += sideArm(s, st.l, -1, st.zl) + sideArm(s, st.r, 1, st.zr);
  } else {
    const top = GY - 0.67 * S;
    const sp = (sx: 1 | -1, z: number) => {
      const xs = CX + sx * 0.52 * S, y = axleY(xs) - 5, dx = xs - sx * 21, yd = axleY(dx) - 4, seat = line([xs - 11, y], [xs + 11, y], 'su-seat');
      const dmp = damper([dx, yd], [dx, top]) + mount([dx, top], 3.5) + mount([dx, yd], 3.5);
      // קפיץ עלים: חבילת העלים נמתחת קדימה ואחורה, ולכן במבט מאחור רואים רק את החתך שלה, מהודק לסרן
      if (s.spring === 'leaf') return [0, 1, 2, 3].map((i) => `<rect x="${n1(xs - 16 + i * 2)}" y="${n1(y + 11 + i * 5)}" width="${n1(32 - i * 4)}" height="4.5" rx="1" class="su-leaf"/>`).join('') + `<path d="M${n1(xs - 19)} ${n1(y + 30)}V${n1(y - 3)}H${n1(xs + 19)}V${n1(y + 30)}" class="su-ubolt"/>` + dmp;
      if (s.spring === 'torsion') return dmp;
      return seat + springEl(s.spring, [xs, y], [xs, top], z / 0.07) + dmp;
    };
    if (s.type === 'rigid') {
      if (s.spring !== 'leaf') o += line([Lc[0] + 34, axleY(Lc[0] + 34) - 4], [CX + 0.39 * S, GY - 0.48 * S], 'su-arm su-half su-thin') + mount([CX + 0.39 * S, GY - 0.48 * S], 4); // מוט פנהרד: מהסרן אל המרכב
      o += line(Lc, Rc, 'su-axle su-un') + `<circle cx="${n1((Lc[0] + Rc[0]) / 2)}" cy="${n1((Lc[1] + Rc[1]) / 2)}" r="19" class="su-diff su-un"/>`;
    } else {
      // זרועות נגררות: הזרוע נמשכת קדימה אל הציר שבמרכב. במבט מאחור רואים את קצה הזרוע, שנושא את הגלגל, הקפיץ והבולם
      const inner = (sx: number): [number, number] => { const x = CX + sx * 0.4 * S; return [x, sx < 0 ? Lc[1] + 0.06 * S : Rc[1] + 0.06 * S]; };
      const l = inner(-1), r = inner(1);
      if (s.type === 'twist') o += line(l, r, `su-beam${Math.abs(st.twist) > 1 ? ' su-twisted' : ''}`);
      else if (s.spring === 'torsion') o += line([l[0], GY - 0.25 * S], [CX - 14, GY - 0.25 * S], 'su-torb') + line([r[0], GY - 0.25 * S], [CX + 14, GY - 0.25 * S], 'su-torb') + `<rect x="${CX - 15}" y="${n1(GY - 0.25 * S - 9)}" width="30" height="18" rx="2" class="su-sub"/>`;
      for (const [sx, c, i] of [[-1, Lc, l], [1, Rc, r]] as [number, [number, number], [number, number]][])
        o += `<path d="M${n1(i[0])} ${n1(i[1])}H${n1(c[0] - sx * 34)}L${n1(c[0] - sx * 24)} ${n1(c[1])}" class="su-trail"/>`;
    }
    // מעל הקורה: הקפיצים והבולמים יושבים על קצה הזרוע שלהם
    const own = s.type === 'rigid' ? null : axleY;
    if (own) {
      const k = (sx: 1 | -1, z: number, c: [number, number]) => { const y = c[1] + 0.06 * S - 5, xs = CX + sx * 0.52 * S, dx = xs - sx * 21; return (s.spring === 'torsion' ? '' : line([xs - 11, y], [xs + 11, y], 'su-seat') + springEl(s.spring, [xs, y], [xs, top], z / 0.07)) + damper([dx, y], [dx, top]) + mount([dx, top], 3.5) + mount([dx, y], 3.5); };
      o += k(-1, st.zl, Lc) + k(1, st.zr, Rc);
    } else o += sp(-1, st.zl) + sp(1, st.zr);
  }
  // מוט מייצב: מחובר למרכב באמצע ולשני הצדדים דרך מוטות קישור, ומתפתל כשהם זזים בצורה שונה
  if (s.bar) {
    const y = GY - (ax ? 0.33 : 0.4) * S, tw = Math.abs(st.twist), ends = [[-1, st.zl, Lc], [1, st.zr, Rc]] as [number, number, [number, number]][];
    const e = ends.map(([sx, z]) => [CX + sx * 0.455 * S, y - z * S * 0.6] as [number, number]);
    o += ends.map(([sx, z, c], i) => line(e[i], [e[i][0], ax ? GY - (0.19 + z * 0.55) * S : (s.type === 'rigid' ? axleY(e[i][0]) : c[1] + 0.06 * S)], 'su-link')).join('');
    o += `<path d="M${n1(e[0][0])} ${n1(e[0][1])}L${n1(CX - 0.34 * S)} ${n1(y)}H${n1(CX + 0.34 * S)}L${n1(e[1][0])} ${n1(e[1][1])}" class="su-bar${tw > 1 ? ' su-bar-on' : ''}"/>`;
    if (s.names !== false) o += (ax ? '' : `<path d="M192 144V${n1(y - 3)}" class="su-ld"/>`) + `<text x="${ax ? CX : 192}" y="${n1(ax ? y + 17 : 140)}" text-anchor="middle" class="su-lbl">${tw > 1 ? 'מוט מייצב (מתפתל)' : 'מוט מייצב'}</text>`;
  }
  const k = ind ? 2.5 : 1;
  o += wheel(st.l, -1, st.zl, k) + wheel(st.r, 1, st.road, k);
  if (s.names !== false) o += names(s, st.r, axleY, Rc[1] + 0.06 * S);
  const lift = st.zr - st.road > 0.01; // המוט מעביר חלק מהתנועה גם לגלגל השני
  // ערכים ליד הגלגלים
  const lab = (sx: 1 | -1, pose: Pose) => `<text x="${CX + sx * 0.72 * S}" y="18" text-anchor="middle" class="su-val">קמבר ${iso(f1(pose.camber) + "°")}</text>`;
  o += lab(-1, st.l) + lab(1, st.r);
  o += `<text x="${CX}" y="18" text-anchor="middle" class="su-lbl">מבט מאחור</text>`;
  o += `<text x="${CX}" y="${GY + 24}" text-anchor="middle" class="su-lbl">${s.names === false ? 'איזה מתלה זה?' : lift ? 'המוט מרים מעט גם את הגלגל הימני, ומוריד ממנו עומס' : `${ind ? 'מתלה נפרד (בלתי תלוי)' : s.type === 'twist' ? 'מתלה חצי תלוי' : 'מתלה תלוי'} · כ־${UNSPRUNG[s.type]} ק"ג לא מוקפצים לגלגל`}</text>`;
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
