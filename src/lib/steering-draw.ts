// ציור מעבדת ההיגוי (SteeringLab): מבט מלמעלה, מבט מהצד (קסטר) ומבט מלפנים (KPI ורדיוס הגלגול).
// מבט מלמעלה: במהירות נמוכה הקווים הניצבים לגלגלים נפגשים במרכז הסיבוב, והוא תמיד בתוך האיור (כשהוא רחוק, הקו מקוצר ומסומן).
// במהירות: מפה בקנה מידה משלה, עם שני המסלולים ושני המרכזים.
// פונקציות טהורות שמחזירות SVG כטקסט: אותו קוד מצייר את מצב ההתחלה בשרת (בלי JavaScript ובהדפסה) ואת התנועה בדפדפן.
import { CAR, wheels, dynamics, steerCamber, kpiLift, trail, returnTorque, type Balance } from './steering.ts';

export type St = { sw: number; ack: number; v: number; bal: Balance; caster: number; kpi: number; scrub: number };
export const START: St = { sw: 320, ack: 1, v: 0, bal: 'under', caster: 7, kpi: 12, scrub: 15 };
const D = Math.PI / 180;
const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const n1 = (n: number) => n.toFixed(1);
const iso = (s: string) => `⁦${s}⁩`; // מספר עם סימן בתוך טקסט עברי: נשאר משמאל לימין
const SL = 3; // הגדלה של זוויות ההחלקה בציור, כדי שיראו אותן

export function readouts(s: St) {
  const w = wheels(s.sw, s.ack), dy = dynamics(s.sw, s.v, s.bal);
  const o = steerCamber(w.outer, s.caster, s.kpi, true), i = steerCamber(w.inner, s.caster, s.kpi, false);
  return { w, dy, o, i, lift: kpiLift(w.mean, s.kpi), trail: trail(s.caster), torque: returnTorque(s.caster, dy.ay) };
}
export function behaviour(s: St, dy = dynamics(s.sw, s.v, s.bal)): { t: string; cls: string } {
  if (s.v < 5 || Math.abs(s.sw) < 5) return { t: 'מהירות נמוכה: הרכב נוסע על מעגל אקרמן', cls: '' };
  if (dy.slide === 'front') return { t: 'הסרן הקדמי מחליק: הרכב "בורח" החוצה (תת־היגוי)', cls: 'bad' };
  if (dy.slide === 'rear' || dy.slide === 'spin') return { t: 'הסרן האחורי מחליק: זריקת זנב (היגוי יתר)', cls: 'bad' };
  if (s.bal === 'under') return { t: 'תת־היגוי (היגוי חסר): המסלול רחב יותר', cls: 'warn' };
  if (s.bal === 'over') return { t: 'היגוי יתר: המסלול צר יותר', cls: 'warn' };
  return { t: 'היגוי ניטרלי: המסלול לא משתנה', cls: 'ok' };
}

// ---- מבט מלמעלה ----
const W = 420, H = 356, PX = 34, YR = 262, YF = YR - CAR.L * PX, HT = (CAR.track / 2) * PX, KP = (CAR.a / 2) * PX;
const EDGE = 30; // המקום של מרכז הסיבוב הרחוק ביותר, בקצה האיור
const wheelRect = (x: number, y: number, rot: number, cls: string) =>
  `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(rot)})"><rect x="-5" y="-11" width="10" height="22" rx="3" class="${cls}"/><line x1="0" x2="0" y1="-9" y2="9" class="st-tread"/></g>`;
const arrow = (x: number, y: number, ang: number, l: number, cls: string) => {
  const hx = -Math.sin(ang), hy = -Math.cos(ang), x2 = x + hx * l, y2 = y + hy * l;
  return `<line x1="${n1(x)}" y1="${n1(y)}" x2="${n1(x2 - hx * 6)}" y2="${n1(y2 - hy * 6)}" class="${cls}"/><path class="${cls} st-head" d="M${n1(x2)} ${n1(y2)} l${n1(-hx * 10 - hy * 5)} ${n1(-hy * 10 + hx * 5)} l${n1(hy * 10)} ${n1(-hx * 10)} z"/>`;
};
// קשת זווית ליד גלגל: מהכיוון קדימה לכיוון הגלגל
const arc = (x: number, y: number, r: number, from: number, to: number, cls: string) => {
  const p = (a: number) => `${n1(x - Math.sin(a) * r)} ${n1(y - Math.cos(a) * r)}`;
  return `<path d="M${p(from)} A${r} ${r} 0 0 ${to > from ? 0 : 1} ${p(to)}" class="${cls}"/>`;
};
const text = (x: number, y: number, s: string, cls: string, anchor = 'middle') => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" class="${cls}">${s}</text>`;
const turning = (s: St) => Math.abs(s.sw) >= 3, moving = (s: St) => s.v >= 5;

// הרכב עצמו, עם טרפז ההיגוי: זרועות מציר ההיגוי ומוט שמחבר ביניהן. באקרמן הזרועות מכוונות לאמצע הסרן האחורי
// body = המרכב (מתחת לקווים), wheels = הסרנים, הטרפז והגלגלים
function car(cx: number, s: St, inner: number, outer: number, yl = YR - 20): { body: string; wheels: string } {
  const sg = s.sw >= 0 ? 1 : -1, fl = cx - HT, fr = cx + HT, aL = (sg > 0 ? inner : outer) * sg * D, aR = (sg > 0 ? outer : inner) * sg * D;
  const body = `<rect x="${n1(cx - 30)}" y="${n1(YF - 32)}" width="60" height="${n1(CAR.L * PX + 54)}" rx="14" class="st-car"/>` + text(cx, yl, 'חזית ↑', 'st-sm');
  let o = `<line x1="${n1(fl)}" x2="${n1(fr)}" y1="${n1(YF)}" y2="${n1(YF)}" class="st-axle"/><line x1="${n1(fl)}" x2="${n1(fr)}" y1="${YR}" y2="${YR}" class="st-axle"/>`;
  const q = s.ack ? Math.atan(CAR.a / 2 / CAR.L) : 0, l = 16;
  const end = (x: number, side: 1 | -1, a: number) => { const t = side * q + a; return [x + l * Math.sin(t), YF + l * Math.cos(t)]; };
  const L = end(cx - KP, 1, aL), R = end(cx + KP, -1, aR);
  o += `<path d="M${n1(cx - KP)} ${n1(YF)} L${n1(L[0])} ${n1(L[1])} L${n1(R[0])} ${n1(R[1])} L${n1(cx + KP)} ${n1(YF)}" class="st-trap"/><circle cx="${n1(L[0])}" cy="${n1(L[1])}" r="2.5" class="st-dot"/><circle cx="${n1(R[0])}" cy="${n1(R[1])}" r="2.5" class="st-dot"/>`;
  const c = (left: boolean) => (!turning(s) ? 'st-tyre' : left === sg > 0 ? 'st-tyre st-in' : 'st-tyre st-out');
  o += wheelRect(fl, YF, -aL / D, c(true)) + wheelRect(fr, YF, -aR / D, c(false)) + wheelRect(fl, YR, 0, 'st-tyre') + wheelRect(fr, YR, 0, 'st-tyre');
  return { body, wheels: o };
}

export function topTitle(s: St): string {
  if (!turning(s)) return 'מבט מלמעלה על רכב בנסיעה ישרה: כל הגלגלים מקבילים, ומרכז הסיבוב באינסוף';
  const side = s.sw > 0 ? 'שמאלה' : 'ימינה';
  if (moving(s)) return `מבט מלמעלה על רכב שפונה ${side} במהירות: ליד כל סרן כיוון הגלגל וכיוון התנועה, והזווית ביניהם היא זווית ההחלקה. לצידו מפה של שני מסלולים, במהירות נמוכה ובפועל, ומרכז הסיבוב של כל אחד`;
  return s.ack ? `מבט מלמעלה על רכב שפונה ${side}: קו ניצב יוצא מכל גלגל קדמי, ושני הקווים נפגשים במרכז הסיבוב, על המשך קו הסרן האחורי. הגלגל הפנימי פונה בזווית גדולה יותר`
    : `מבט מלמעלה על רכב שפונה ${side} בהיגוי מקביל: הקווים הניצבים לשני הגלגלים הקדמיים פוגעים בקו הסרן האחורי בשתי נקודות שונות, ולכן אין מרכז סיבוב אחד`;
}

export function top(s: St): string {
  const o = `<rect x="0" y="0" width="${W}" height="${H}" class="st-bg"/>`;
  const whole = () => { const c = car(W / 2, s, 0, 0, YR - 40); return c.body + c.wheels; };
  if (!turning(s)) return o + `<line x1="20" x2="400" y1="${YR}" y2="${YR}" class="st-axline"/>` + whole()
    + text(W / 2, YR + 48, 'נסיעה ישרה: הגלגלים מקבילים,', 'st-lbl') + text(W / 2, YR + 68, 'ומרכז הסיבוב רחוק מאוד (באינסוף)', 'st-lbl');
  return o + (moving(s) ? speedView(s) : slowView(s));
}

// מהירות נמוכה: אקרמן
function slowView(s: St): string {
  const w = wheels(s.sw, s.ack), sg = s.sw >= 0 ? 1 : -1;
  const cx = W / 2 + 100 * Math.max(-1, Math.min(1, s.sw / 100)); // הרכב זז לצד הנגדי לפנייה, כדי לפנות מקום למרכז
  // u = המרחק מאמצע הרכב לצד הפנייה, ביחידות ציור. מעבר ל־cut הקו מקוצר, כך שהנקודה הרחוקה ביותר נופלת בקצה האיור
  const room = sg > 0 ? cx - EDGE : W - EDGE - cx;
  const far = Math.max(w.X, CAR.L / Math.tan(w.inner * D) + CAR.a / 2) * PX, cut = room * 0.56, broken = far > room;
  const sq = (u: number) => (!broken || u <= cut ? u : cut + ((u - cut) * (room - cut)) / (far - cut));
  const X = (u: number) => cx - sg * sq(u);
  const fl = cx - HT, fr = cx + HT, xi = sg > 0 ? fl : fr, xo = sg > 0 ? fr : fl;
  const C = car(cx, s, w.inner, w.outer);
  let o = '<defs><clipPath id="st-near"><rect ';
  const xc = X(cut);
  o += `x="${n1(!broken ? 0 : sg > 0 ? xc : 0)}" y="22" width="${n1(!broken ? W : sg > 0 ? W - xc : xc)}" height="${YR + 20}"/></clipPath></defs>`;
  // המעגלים שהגלגלים הקדמיים עוברים עליהם (כשהמרכז רחוק: רק החלק שליד הרכב)
  if (s.ack) {
    const Ot = cx - sg * w.X * PX, rad = (x: number) => Math.hypot(x - Ot, YF - YR);
    o += `<g class="st-paths" clip-path="url(#st-near)"><circle cx="${n1(Ot)}" cy="${YR}" r="${n1(rad(xo))}" class="st-p-out"/><circle cx="${n1(Ot)}" cy="${YR}" r="${n1(rad(xi))}" class="st-p-in"/></g>`;
  }
  // המשך קו הסרן האחורי, והקווים הניצבים לגלגלים הקדמיים. k = המרחק של ציר ההיגוי מאמצע הרכב, לצד הפנייה
  o += `<line x1="${n1(sg > 0 ? X(far) - 16 : fl - 18)}" x2="${n1(sg > 0 ? fr + 18 : X(far) + 16)}" y1="${YR}" y2="${YR}" class="st-axline"/>`;
  o += C.body;
  const line = (k: number, a: number, cls: string) => {
    const u = k + (CAR.L * PX) / Math.tan(a * D), yc = YF + ((cut - k) / (u - k)) * (YR - YF);
    return { u, s: `<path d="M${n1(cx - sg * k)} ${n1(YF)}${broken ? ` L${n1(xc)} ${n1(yc)}` : ''} L${n1(X(u))} ${YR}" class="st-perp ${cls}"/>` };
  };
  const I = line(KP, w.inner, 'st-c-in'), O = line(-KP, w.outer, 'st-c-out');
  o += I.s + O.s;
  // סימן קיצור: שני קווים גליים
  if (broken) {
    const wave = (x: number) => `M${n1(x)} ${n1(YF - 6)} ${Array.from({ length: 7 }, (_, i) => `q${i % 2 ? -5 : 5} 8 0 16`).join(' ')}`;
    o += `<path d="${wave(xc - 4)}" class="st-gap"/><path d="${wave(xc - 8)}" class="st-break"/><path d="${wave(xc)}" class="st-break"/>`;
    o += text(Math.max(104, Math.min(W - 104, xc)), YR + 42, 'הקו מקוצר: המרכז רחוק', 'st-sm');
  }
  if (Math.abs(I.u - O.u) > 2) {
    const a = X(I.u), b0 = X(O.u), b = Math.abs(a - b0) < 14 ? a + sg * 14 : b0;
    o += `<line x1="${n1(a)}" x2="${n1(b)}" y1="${YR}" y2="${YR}" class="st-miss"/><circle cx="${n1(a)}" cy="${YR}" r="5" class="st-c-in-f"/><circle cx="${n1(b)}" cy="${YR}" r="5" class="st-c-out-f"/>`;
    o += text(W / 2, YR + 64, 'אין מרכז אחד: שתי נקודות שונות,', 'st-lbl st-bad') + text(W / 2, YR + 84, 'והצמיגים נגררים הצידה', 'st-lbl st-bad');
  } else {
    const x = X(I.u);
    o += `<circle cx="${n1(x)}" cy="${YR}" r="6.5" class="st-centre"/>` + text(Math.max(52, Math.min(W - 52, x)), YR + 22, 'מרכז הסיבוב', 'st-lbl st-centre-t');
    o += text(W / 2, YR + 68, `מאמצע הרכב למרכז: ${iso(f1(w.X))} מ׳`, 'st-lbl');
  }
  o += C.wheels;
  // סימן זווית ישרה בין הגלגל לקו שלו
  const sqr = (k: number, a: number, cls: string) => { const t = a * D, x = cx - sg * k, dx = -sg * Math.cos(t), dy = Math.sin(t), ex = -sg * Math.sin(t), ey = -Math.cos(t), m = 9; return `<path d="M${n1(x + dx * m)} ${n1(YF + dy * m)} l${n1(ex * m)} ${n1(ey * m)} l${n1(-dx * m)} ${n1(-dy * m)}" class="st-sqr ${cls}"/>`; };
  o += sqr(KP + 6, w.inner, 'st-c-in') + sqr(-KP, w.outer, 'st-c-out');
  // זוויות הגלגלים
  o += `<line x1="${n1(xi)}" x2="${n1(xi)}" y1="${n1(YF - 12)}" y2="${n1(YF - 48)}" class="st-ref"/><line x1="${n1(xo)}" x2="${n1(xo)}" y1="${n1(YF - 12)}" y2="${n1(YF - 48)}" class="st-ref"/>`;
  const ray = (x: number, a: number, cls: string) => `<line x1="${n1(x - sg * Math.sin(a * D) * 12)}" y1="${n1(YF - Math.cos(a * D) * 12)}" x2="${n1(x - sg * Math.sin(a * D) * 46)}" y2="${n1(YF - Math.cos(a * D) * 46)}" class="st-ray ${cls}"/>`;
  o += ray(xi, w.inner, 'st-c-in') + ray(xo, w.outer, 'st-c-out') + arc(xi, YF, 40, 0, sg * w.inner * D, 'st-arc st-c-in') + arc(xo, YF, 40, 0, sg * w.outer * D, 'st-arc st-c-out');
  const ang = (x: number, name: string, a: number, cls: string) => text(x + (x < cx ? -6 : 6), YF - 54, `${name} ${f1(a)}°`, `st-val st-ltr ${cls}`, x < cx ? 'end' : 'start');
  o += ang(xi, 'α', w.inner, 'st-c-in-t') + ang(xo, 'β', w.outer, 'st-c-out-t');
  return o + `<text x="412" y="18" text-anchor="start" class="st-sm"><tspan class="st-c-in-t">α גלגל פנימי</tspan> · <tspan class="st-c-out-t">β גלגל חיצוני</tspan></text>`;
}

// במהירות: זוויות החלקה ליד הרכב, ומפה של המסלול במהירות נמוכה מול המסלול בפועל
function speedView(s: St): string {
  const w = wheels(s.sw, s.ack), dy = dynamics(s.sw, s.v, s.bal), sg = s.sw >= 0 ? 1 : -1, cx = sg > 0 ? 342 : 78;
  const spin = dy.slide === 'rear' || dy.slide === 'spin';
  // כשהסרן הקדמי מחליק, הרדיוס נקבע לפי מה שהצמיגים יכולים להחזיק: v²/(μ·g)
  const Rk = dy.Rkin, Rreal = dy.slide === 'front' ? Math.max(dy.R, (s.v / 3.6) ** 2 / (CAR.mu * 9.81)) : dy.R;
  const Y = 272, x0 = sg > 0 ? 238 : 182, big = Math.max(Rk, spin ? 0 : Rreal), k = 205 / big;
  const quarter = (R: number, cls: string, deg = 90) => {
    const r = R * k, t = deg * D, x = x0 - sg * r * (1 - Math.cos(t)), y = Y - r * Math.sin(t);
    return `<path d="M${x0} ${Y} A${n1(r)} ${n1(r)} 0 0 ${sg > 0 ? 0 : 1} ${n1(x)} ${n1(y)}" class="${cls}"/><path d="M0 -8L5 4H-5Z" transform="translate(${n1(x)} ${n1(y)}) rotate(${-sg * deg})" class="${cls}-h"/>`;
  };
  let o = `<line x1="${n1(x0 + sg * 8)}" x2="${n1(x0 - sg * 215)}" y1="${Y}" y2="${Y}" class="st-axline"/>` + quarter(Rk, 'st-slow', 84);
  const dot = (R: number, cls: string) => `<circle cx="${n1(x0 - sg * R * k)}" cy="${Y}" r="6" class="${cls}"/>`;
  o += spin ? quarter(Rk * 0.45, 'st-real', 120) : quarter(Rreal, 'st-real', 84) + dot(Rreal, 'st-real-c');
  o += dot(Rk, 'st-centre') + `<rect x="${x0 - 6}" y="${Y - 4}" width="12" height="24" rx="3" class="st-car"/>`;
  const m = (r: number) => `${iso(r < 100 ? f1(r) : String(Math.round(r)))} מ׳`;
  const row = (y: number, cls: string, t: string) => `<circle cx="402" cy="${y - 5}" r="6" class="${cls}"/>` + text(390, y, t, 'st-sm', 'start');
  o += row(322, 'st-centre', `במהירות נמוכה: רדיוס ${m(Rk)}`) + row(344, 'st-real-c', spin ? 'בפועל: הזנב מחליק, הרכב מסתובב' : `בפועל, ב־${iso(String(s.v))} קמ"ש: רדיוס ${m(Rreal)}`);
  // הרכב מקרוב
  const C = car(cx, s, w.inner, w.outer, YF + 38);
  o += C.body + C.wheels;
  const af = Math.min(dy.af, 8), ar = Math.min(dy.ar, 8);
  o += arrow(cx, YF, sg * w.mean * D, 46, 'st-head-dir') + arrow(cx, YF, sg * (w.mean - SL * af) * D, 46, 'st-vel');
  o += arrow(cx, YR, 0, 44, 'st-head-dir') + arrow(cx, YR, -sg * SL * ar * D, 44, 'st-vel');
  o += text(cx, YF - 74, 'החלקה קדמית', 'st-sm') + text(cx, YF - 56, `${f1(dy.af)}°`, 'st-val st-ltr') + text(cx, YR + 24 + 14, `אחורית ${iso(`${f1(dy.ar)}°`)}`, 'st-sm');
  o += `<text x="412" y="18" text-anchor="start" class="st-sm"><tspan class="st-aux-t">אפור: כיוון הגלגל</tspan> · <tspan class="st-vel-t">ירוק: כיוון התנועה</tspan></text>`;
  return o + text(412, 38, `(הזווית ביניהם מוגדלת פי ${SL})`, 'st-sm', 'start');
}

// ---- מבט מהצד: קסטר (קדם אופן) והחזרת ההגה ----
export function side(s: St): string {
  const cv = s.caster * 2.2 * D, x = 130, yc = 126, R = 52, G = yc + R, t = Math.tan(cv), gx = x - R * t, tx = x + 92 * t;
  const r = readouts(s);
  let o = `<rect x="0" y="0" width="260" height="222" class="st-bg"/><line x1="6" x2="254" y1="${G}" y2="${G}" class="st-ground"/>`;
  o += `<circle cx="${x}" cy="${yc}" r="${R}" class="st-wheel"/><circle cx="${x}" cy="${yc}" r="33" class="st-rim"/><circle cx="${x}" cy="${yc}" r="5" class="st-dot"/>`;
  o += `<line x1="${x}" x2="${x}" y1="36" y2="${G}" class="st-ref st-ref-b"/><line x1="${n1(gx)}" y1="${G}" x2="${n1(tx)}" y2="34" class="st-axis st-c2"/>`;
  if (s.caster > 0.5) o += `<path d="M${x} ${yc - 74} A74 74 0 0 1 ${n1(x + 74 * Math.sin(cv))} ${n1(yc - 74 * Math.cos(cv))}" class="st-arc st-c2"/>`;
  o += `<path d="M${n1(gx)} ${G}V${G + 15}M${x} ${G}V${G + 15}M${n1(gx)} ${G + 12}H${x}" class="st-dim2 st-c2"/><circle cx="${n1(gx)}" cy="${G}" r="4" class="st-c2-f"/><circle cx="${x}" cy="${G}" r="4" class="st-dot"/>`;
  o += text(tx + 10, 48, `קסטר ${iso(f1(s.caster) + '°')}`, 'st-sm st-b st-c2-t', 'end');
  o += text(8, 20, '← חזית', 'st-sm', 'end');
  o += text(x + 10, G + 19, `גרירה ${iso(String(Math.round(r.trail)))} מ"מ`, 'st-sm st-b', 'end');
  o += text(130, G + 37, s.caster > 0.5 ? 'הציר פוגע בכביש לפני מרכז הצמיג' : 'בלי קסטר: הגלגל לא חוזר לישר לבד', 'st-sm');
  if (r.torque > 1) o += text(8, 48, 'מומנט מחזיר', 'st-sm', 'end') + text(8, 66, `${Math.round(r.torque)} N·m`, 'st-sm st-b st-ltr', 'start');
  return o;
}

// ---- מבט מלפנים: KPI (צידוד), רדיוס הגלגול (Scrub radius), קמבר בפנייה והרמת הרכב ----
// מלפנים, צד שמאל של הרכב נמצא בצד ימין של האיור. לכן בפנייה שמאלה הגלגל הפנימי מצויר מימין
export function front(s: St): string {
  const r = readouts(s), lift = r.lift, straight = !turning(s), innerRight = s.sw >= 0;
  const kv = s.kpi * 1.4 * D, sc = s.scrub * 0.4, G = 170, by = 34 - lift * 1.2, top = by + 12;
  let o = `<rect x="0" y="0" width="260" height="222" class="st-bg"/><line x1="6" x2="254" y1="${G}" y2="${G}" class="st-ground"/>`;
  o += `<rect x="52" y="${n1(by)}" width="156" height="12" rx="5" class="st-body"/>`;
  if (lift > 0.3) o += text(130, 18, `החזית מתרוממת ${iso(f1(lift))} מ"מ`, 'st-sm');
  const sgn = (c: number) => iso(`${c >= 0 ? '+' : '−'}${f1(Math.abs(c))}°`);
  const one = (x: number, inSide: 1 | -1, inner: boolean) => {
    const camber = (inner ? r.i : r.o).camber, rot = inSide * -camber * 3, gx = x + inSide * sc, h = G - top, tx = gx + inSide * h * Math.tan(kv);
    const a = 62, label = straight ? 'קמבר' : inner ? 'פנימי: קמבר' : 'חיצוני: קמבר';
    return `<g transform="rotate(${n1(rot)} ${x} ${G})"><rect x="${x - 13}" y="92" width="26" height="78" rx="6" class="st-wheel ${straight ? '' : inner ? 'st-in' : 'st-out'}"/></g>` +
      `<line x1="${n1(gx)}" x2="${n1(gx)}" y1="${G}" y2="74" class="st-ref st-ref-b"/><line x1="${n1(gx)}" y1="${G}" x2="${n1(tx)}" y2="${n1(top)}" class="st-axis st-c4"/>` +
      `<path d="M${n1(gx)} ${G - 84} A84 84 0 0 ${inSide > 0 ? 1 : 0} ${n1(gx + inSide * 84 * Math.sin(kv))} ${n1(G - 84 * Math.cos(kv))}" class="st-arc st-c4"/>` +
      `<path d="M${n1(gx)} ${G}V${G + 10}M${x} ${G}V${G + 10}M${n1(gx)} ${G + 8}H${x}" class="st-dim2 st-c4"/><circle cx="${n1(gx)}" cy="${G}" r="3.5" class="st-c4-f"/><circle cx="${x}" cy="${G}" r="3.5" class="st-dot"/>` +
      text(x < 130 ? 46 : 214, G + 28, label, 'st-sm') + text(x < 130 ? 46 : 214, G + 45, sgn(camber), 'st-val') +
      text(x < 130 ? 34 : 226, 68, x < 130 ? 'צד ימין' : 'צד שמאל', 'st-sm');
  };
  o += one(66, 1, !innerRight) + one(194, -1, innerRight);
  o += text(130, 122, 'KPI', 'st-sm st-b st-c4-t') + text(130, 138, iso(f1(s.kpi) + '°'), 'st-sm st-b st-c4-t');
  return o + text(130, G + 28, 'רדיוס גלגול', 'st-sm st-c4-t') + text(130, G + 45, `${iso(`${s.scrub > 0 ? '+' : s.scrub < 0 ? '−' : ''}${Math.abs(s.scrub)}`)} מ"מ`, 'st-sm st-b st-c4-t');
}
