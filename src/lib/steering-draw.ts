// ציור מעבדת ההיגוי (SteeringLab): מבט מלמעלה, מבט מהצד (קסטר) ומבט מלפנים (KPI ורדיוס הגלגול).
// פונקציות טהורות שמחזירות SVG כטקסט: אותו קוד מצייר את מצב ההתחלה בשרת (בלי JavaScript ובהדפסה) ואת התנועה בדפדפן.
import { CAR, wheels, dynamics, steerCamber, kpiLift, trail, returnTorque, type Balance } from './steering.ts';

export type St = { sw: number; ack: number; v: number; bal: Balance; caster: number; kpi: number; scrub: number };
export const START: St = { sw: 200, ack: 1, v: 0, bal: 'under', caster: 7, kpi: 12, scrub: 15 };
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
const PX = 40, CX = 210, YR = 300, YF = YR - CAR.L * PX, HT = (CAR.track / 2) * PX;
const wheelRect = (x: number, y: number, rot: number, cls: string) =>
  `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(rot)})"><rect x="-5" y="-13" width="10" height="26" rx="3" class="${cls}"/><line x1="0" x2="0" y1="-11" y2="11" class="st-tread"/></g>`;
const arrow = (x: number, y: number, ang: number, l: number, cls: string) => {
  const dx = -Math.sin(ang) * l, dy = -Math.cos(ang) * l, x2 = x + dx, y2 = y + dy;
  const hx = -Math.sin(ang), hy = -Math.cos(ang);
  return `<line x1="${n1(x)}" y1="${n1(y)}" x2="${n1(x2)}" y2="${n1(y2)}" class="${cls}"/><path class="${cls} st-head" d="M${n1(x2)} ${n1(y2)} l${n1(-hx * 7 - hy * 4)} ${n1(-hy * 7 + hx * 4)} l${n1(hy * 8)} ${n1(-hx * 8)} z"/>`;
};
// קשת זווית ליד גלגל: מהכיוון קדימה לכיוון הגלגל
const arc = (x: number, y: number, r: number, from: number, to: number, cls: string) => {
  const p = (a: number) => `${n1(x - Math.sin(a) * r)} ${n1(y - Math.cos(a) * r)}`;
  return `<path d="M${p(from)} A${r} ${r} 0 0 ${to > from ? 0 : 1} ${p(to)}" class="${cls}"/>`;
};

export function top(s: St): string {
  const w = wheels(s.sw, s.ack), dy = dynamics(s.sw, s.v, s.bal);
  const sg = s.sw >= 0 ? 1 : -1, turning = Math.abs(s.sw) >= 3;
  let o = `<rect x="0" y="0" width="420" height="380" class="st-bg"/>`;
  const fl = CX - HT, fr = CX + HT, pl = CX - (CAR.a / 2) * PX, pr = CX + (CAR.a / 2) * PX;
  // הגלגל הפנימי הוא בצד הפנייה
  const innerX = sg > 0 ? pl : pr, outerX = sg > 0 ? pr : pl;
  if (turning) {
    const Ox = CX - sg * w.X * PX;
    // המעגלים שכל גלגל עובר עליהם (מהירות נמוכה)
    const rad = (x: number, y: number) => Math.hypot(x - Ox, y - YR);
    o += `<g class="st-paths">${[[outerX, YF, 'st-p-out'], [innerX, YF, 'st-p-in'], [sg > 0 ? fl : fr, YR, 'st-p-rear']].map(([x, y, c]) => `<circle cx="${n1(Ox)}" cy="${YR}" r="${n1(rad(x as number, y as number))}" class="${c}"/>`).join('')}</g>`;
    // קו הסרן האחורי, והקווים הניצבים לגלגלים הקדמיים
    o += `<line x1="${n1(Math.min(Ox, fl) - 30)}" x2="${n1(Math.max(Ox, fr) + 30)}" y1="${YR}" y2="${YR}" class="st-axline"/>`;
    const hit = (x: number, a: number) => x - sg * (CAR.L * PX) / Math.tan(Math.max(a, 0.05) * D);
    const hi = hit(innerX, w.inner), ho = hit(outerX, w.outer);
    o += `<line x1="${n1(innerX)}" y1="${n1(YF)}" x2="${n1(hi)}" y2="${YR}" class="st-perp st-c-in"/><line x1="${n1(outerX)}" y1="${n1(YF)}" x2="${n1(ho)}" y2="${YR}" class="st-perp st-c-out"/>`;
    if (Math.abs(hi - ho) > 2) {
      o += `<line x1="${n1(hi)}" x2="${n1(ho)}" y1="${YR}" y2="${YR}" class="st-miss"/><circle cx="${n1(hi)}" cy="${YR}" r="4" class="st-c-in-f"/><circle cx="${n1(ho)}" cy="${YR}" r="4" class="st-c-out-f"/>`;
      o += `<text x="${n1((hi + ho) / 2)}" y="${YR + 34}" text-anchor="middle" class="st-lbl st-bad">אין מרכז אחד: הצמיגים נגררים</text>`;
    } else {
      o += `<circle cx="${n1(Ox)}" cy="${YR}" r="6" class="st-centre"/><text x="${n1(Math.max(40, Math.min(380, Ox)))}" y="${YR + 22}" text-anchor="middle" class="st-lbl st-centre-t">מרכז הסיבוב</text>`;
    }
    // המסלול בפועל במהירות (תת־היגוי: רחב יותר, היגוי יתר: צר יותר)
    if (s.v >= 5 && isFinite(dy.R)) {
      const Od = CX - sg * dy.R * PX;
      o += `<circle cx="${n1(Od)}" cy="${YR}" r="${n1(dy.R * PX)}" class="st-real"/>`;
    }
  } else {
    o += `<line x1="20" x2="400" y1="${YR}" y2="${YR}" class="st-axline"/><text x="210" y="${YR + 46}" text-anchor="middle" class="st-lbl">נסיעה ישרה: מרכז הסיבוב רחוק מאוד (באינסוף)</text>`;
  }
  // המרכב
  o += `<rect x="${CX - 36}" y="${n1(YF - 34)}" width="72" height="${n1(CAR.L * PX + 66)}" rx="16" class="st-car"/>`;
  o += `<line x1="${n1(fl)}" x2="${n1(fr)}" y1="${n1(YF)}" y2="${n1(YF)}" class="st-axle"/><line x1="${n1(fl)}" x2="${n1(fr)}" y1="${YR}" y2="${YR}" class="st-axle"/>`;
  o += `<text x="${CX}" y="${n1(YF - 16)}" text-anchor="middle" class="st-sm">חזית ↑</text>`;
  // גלגלים
  const rot = (a: number) => -sg * a;
  o += wheelRect(sg > 0 ? fl : fr, YF, rot(w.inner), 'st-tyre st-in');
  o += wheelRect(sg > 0 ? fr : fl, YF, rot(w.outer), 'st-tyre st-out');
  o += wheelRect(fl, YR, 0, 'st-tyre') + wheelRect(fr, YR, 0, 'st-tyre');
  // זוויות הגלגלים
  if (turning) {
    const xi = sg > 0 ? fl : fr, xo = sg > 0 ? fr : fl;
    o += `<line x1="${n1(xi)}" x2="${n1(xi)}" y1="${n1(YF)}" y2="${n1(YF - 44)}" class="st-ref"/><line x1="${n1(xo)}" x2="${n1(xo)}" y1="${n1(YF)}" y2="${n1(YF - 44)}" class="st-ref"/>`;
    o += arc(xi, YF, 34, 0, sg * w.inner * D, 'st-arc st-c-in') + arc(xo, YF, 40, 0, sg * w.outer * D, 'st-arc st-c-out');
    const tx = (x: number) => n1(x + (x < CX ? -10 : 10));
    o += `<text x="${tx(xi)}" y="${n1(YF - 50)}" text-anchor="${xi < CX ? 'end' : 'start'}" class="st-val st-ltr st-c-in-t">α ${f1(w.inner)}°</text>`;
    o += `<text x="${tx(xo)}" y="${n1(YF - 50)}" text-anchor="${xo < CX ? 'end' : 'start'}" class="st-val st-ltr st-c-out-t">β ${f1(w.outer)}°</text>`;
  }
  // זוויות החלקה: כיוון הגלגל מול כיוון התנועה בפועל
  if (s.v >= 5 && turning) {
    const af = Math.min(dy.af, 8), ar = Math.min(dy.ar, 8);
    o += arrow(CX, YF, sg * w.mean * D, 46, 'st-head-dir') + arrow(CX, YF, sg * (w.mean - SL * af) * D, 46, 'st-vel');
    o += arrow(CX, YR, 0, 40, 'st-head-dir') + arrow(CX, YR, -sg * SL * ar * D, 40, 'st-vel');
    o += `<text x="${CX}" y="${n1(YF + 22)}" text-anchor="middle" class="st-sm">החלקה קדמית ${iso(f1(dy.af) + "°")}</text><text x="${CX}" y="${YR + 18}" text-anchor="middle" class="st-sm">אחורית ${iso(f1(dy.ar) + "°")}</text>`;
  }
  // מקרא
  o += `<g class="st-legend"><text x="412" y="18" text-anchor="start" class="st-sm"><tspan class="st-c-in-t">α גלגל פנימי</tspan> · <tspan class="st-c-out-t">β גלגל חיצוני</tspan></text>`;
  if (s.v >= 5) o += `<text x="412" y="34" text-anchor="start" class="st-sm"><tspan class="st-real-t">- - המסלול בפועל</tspan> · <tspan class="st-vel-t">→ כיוון התנועה (הזווית מוגדלת ×${SL})</tspan></text>`;
  return o + '</g>';
}

// ---- מבט מהצד: קסטר (קדם אופן) והחזרת ההגה ----
export function side(s: St): string {
  const cv = s.caster * 2.2 * D, gx = 100 - 40 * Math.tan(cv), tx = gx + 125 * Math.tan(cv);
  const r = readouts(s);
  let o = `<rect x="0" y="0" width="200" height="170" class="st-bg"/><line x1="4" x2="196" y1="150" y2="150" class="st-ground"/>`;
  o += `<circle cx="100" cy="110" r="40" class="st-wheel"/><circle cx="100" cy="110" r="5" class="st-hub"/>`;
  o += `<line x1="100" x2="100" y1="20" y2="150" class="st-ref"/><line x1="${n1(gx)}" y1="150" x2="${n1(tx)}" y2="25" class="st-axis st-c2"/>`;
  o += `<line x1="${n1(gx)}" x2="100" y1="158" y2="158" class="st-dim st-c2"/><circle cx="${n1(gx)}" cy="150" r="3" class="st-c2-f"/><circle cx="100" cy="150" r="3" class="st-dot"/>`;
  o += `<text x="196" y="16" text-anchor="start" class="st-sm st-b">קסטר (קדם אופן) ${iso(f1(s.caster) + "°")}</text>`;
  o += `<text x="196" y="32" text-anchor="start" class="st-sm">גרירה ${Math.round(r.trail)} מ"מ</text>`;
  o += `<text x="4" y="16" text-anchor="end" class="st-sm">← חזית</text>`;
  o += `<text x="100" y="166" text-anchor="middle" class="st-tiny">הציר פוגע בכביש לפני הצמיג</text>`;
  if (r.torque > 1) o += `<text x="4" y="40" text-anchor="end" class="st-sm st-c2-t">מומנט מחזיר ${iso(Math.round(r.torque) + " N·m")}</text>`;
  return o;
}

// ---- מבט מלפנים: KPI (צידוד), רדיוס הגלגול (Scrub radius), קמבר בפנייה והרמת הרכב ----
export function front(s: St): string {
  const r = readouts(s), lift = r.lift;
  const kv = s.kpi * 1.4 * D, sc = s.scrub * 0.3;
  let o = `<rect x="0" y="0" width="200" height="170" class="st-bg"/><line x1="4" x2="196" y1="140" y2="140" class="st-ground"/>`;
  o += `<rect x="40" y="${n1(26 - lift * 1.6)}" width="120" height="10" rx="4" class="st-body"/>`;
  if (lift > 0.3) o += `<text x="100" y="${n1(20 - lift * 1.6)}" text-anchor="middle" class="st-tiny">הרכב מתרומם ${iso(f1(lift))} מ"מ</text>`;
  const one = (x: number, inSide: 1 | -1, camber: number, label: string, cls: string) => {
    const rot = inSide * -camber * 3;
    const gx = x + inSide * sc, txp = gx + inSide * 92 * Math.tan(kv);
    return `<g transform="rotate(${n1(rot)} ${x} 140)"><rect x="${x - 11}" y="78" width="22" height="62" rx="5" class="st-wheel ${cls}"/></g>` +
      `<line x1="${n1(gx)}" y1="140" x2="${n1(txp)}" y2="48" class="st-axis st-c4"/>` +
      `<line x1="${n1(Math.min(x, gx))}" x2="${n1(Math.max(x, gx))}" y1="148" y2="148" class="st-dim st-c4"/>` +
      `<text x="${x}" y="164" text-anchor="middle" class="st-tiny">${label} ${iso(`${camber >= 0 ? '+' : '−'}${f1(Math.abs(camber))}°`)}</text>`;
  };
  // הגלגל הפנימי משמאל באיור, החיצוני מימין
  o += one(52, 1, r.i.camber, 'פנימי', 'st-in') + one(148, -1, r.o.camber, 'חיצוני', 'st-out');
  o += `<text x="100" y="45" text-anchor="middle" class="st-tiny st-c4-t">${iso(`KPI ${f1(s.kpi)}°`)}</text>`;
  o += `<text x="100" y="112" text-anchor="middle" class="st-tiny st-c4-t">רדיוס גלגול</text><text x="100" y="125" text-anchor="middle" class="st-tiny st-c4-t">${iso(`${s.scrub > 0 ? '+' : s.scrub < 0 ? '−' : ''}${Math.abs(s.scrub)}`)} מ"מ</text>`;
  o += `<text x="100" y="164" text-anchor="middle" class="st-tiny">קמבר</text>`;
  return o;
}
