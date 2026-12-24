// גאומטריית היגוי בפנייה: אקרמן, רדיוס סיבוב, זוויות החלקה, תת־היגוי והיגוי יתר, ושינוי הקמבר מהקסטר ומה־KPI.
// מודל לימודי של רכב נוסעים לדוגמה. אורכים במטרים, זוויות במעלות (חוץ מפונקציות העזר הפנימיות).
export const CAR = {
  L: 2.7, // רוחק סרנים (Wheelbase), מ'
  a: 1.5, // המרחק בין צירי ההיגוי של שני הגלגלים הקדמיים, מ'
  track: 1.55, // רוחב עקבה (Track), מ'
  ratio: 16, // יחס היגוי: 16 מעלות בהגה = מעלה אחת בגלגל
  m: 1400, // מסה, ק"ג
  C: 100000, // קשיחות פנייה של סרן (Cornering stiffness), ניוטון לרדיאן
  mu: 0.8, // מקדם חיכוך בכביש יבש
  rw: 0.31, // רדיוס הגלגל, מ'
};
export const SW_MAX = 540; // סיבוב וחצי של ההגה לכל צד
export type Balance = 'under' | 'neutral' | 'over';
// חלק המשקל על הסרן הקדמי. מרכז כובד קדמי = תת־היגוי (היגוי חסר); אחורי = היגוי יתר
export const FRONT: Record<Balance, number> = { under: 0.6, neutral: 0.5, over: 0.42 };
const D = Math.PI / 180;
const g = 9.81;

// זוויות הגלגלים לפי זווית ההגה (מעלות; חיובי = שמאלה). ack = 1 טרפז אקרמן מלא, 0 = היגוי מקביל
export function wheels(sw: number, ack = 1) {
  const d = Math.abs(sw) / CAR.ratio; // הזווית הממוצעת של הגלגלים
  if (d < 0.01) return { inner: 0, outer: 0, mean: 0, X: Infinity, R: Infinity, Rin: Infinity, diff: 0 };
  const X = CAR.L / Math.tan(d * D); // מרכז הסיבוב על קו הסרן האחורי: המרחק מאמצע הרכב
  const inA = Math.atan(CAR.L / (X - CAR.a / 2)) / D, outA = Math.atan(CAR.L / (X + CAR.a / 2)) / D;
  const inner = d + ack * (inA - d), outer = d + ack * (outA - d);
  // רדיוס הסיבוב: המרחק ממרכז הסיבוב לגלגל הקדמי החיצוני (מדידה לפי קוטר סיבוב)
  const R = Math.hypot(CAR.L, X + CAR.track / 2), Rin = Math.hypot(CAR.L, X - CAR.track / 2);
  return { inner, outer, mean: d, X, R, Rin, diff: inner - outer };
}

// כשאין אקרמן, הקווים הניצבים לגלגלים לא נפגשים: כמה מטרים בין שתי נקודות החיתוך עם קו הסרן האחורי
export function mismatch(sw: number, ack: number) {
  const w = wheels(sw, ack);
  if (!isFinite(w.X)) return 0;
  const xi = CAR.L / Math.tan(w.inner * D) + CAR.a / 2, xo = CAR.L / Math.tan(w.outer * D) - CAR.a / 2;
  return Math.abs(xo - xi);
}

// נסיעה במהירות: זוויות החלקה (Slip angle) ומסלול בפועל. v בקמ"ש
export function dynamics(sw: number, v: number, bal: Balance) {
  const d = (Math.abs(sw) / CAR.ratio) * D, ms = v / 3.6;
  const wf = FRONT[bal], K = (CAR.m * (wf - (1 - wf))) / CAR.C; // מקדם תת־היגוי (רדיאן לכל מ'/ש²)
  const crit = K < 0 ? Math.sqrt(CAR.L / -K) * 3.6 : Infinity; // מהירות קריטית בהיגוי יתר
  if (d < 1e-4) return { R: Infinity, ay: 0, af: 0, ar: 0, K, crit, slide: '' as '' | 'front' | 'rear' | 'spin', Rkin: Infinity };
  const Rkin = CAR.L / d;
  const den = CAR.L + K * ms * ms;
  let R = den / d, slide: '' | 'front' | 'rear' | 'spin' = '';
  if (den <= 0.05) { R = Infinity; slide = 'spin'; }
  const ay = isFinite(R) ? (ms * ms) / R : CAR.mu * g * 1.5;
  const af = ((CAR.m * wf * Math.min(ay, CAR.mu * g)) / CAR.C) / D, ar = ((CAR.m * (1 - wf) * Math.min(ay, CAR.mu * g)) / CAR.C) / D;
  if (!slide && ay > CAR.mu * g) slide = K > 0 ? 'front' : K < 0 ? 'rear' : 'front';
  return { R, ay, af, ar, K, crit, slide, Rkin };
}

// שינוי הקמבר כשמסובבים את הגלגל (מעלות). d = זווית ההיגוי של הגלגל; outer = הגלגל החיצוני בפנייה.
// קסטר: החיצוני מקבל קמבר שלילי והפנימי חיובי. KPI (צידוד): שני הגלגלים מקבלים קמבר חיובי, והרכב מתרומם.
export function steerCamber(d: number, caster: number, kpi: number, outer: boolean, camber0 = -0.5) {
  const s = Math.sin(d * D), c = Math.cos(d * D);
  const fromCaster = (outer ? -1 : 1) * caster * s, fromKpi = kpi * (1 - c);
  return { camber: camber0 + fromCaster + fromKpi, fromCaster, fromKpi };
}
// כמה הרכב מתרומם בגלל ה־KPI (מ"מ). d0 = המרחק ממרכז שטח המגע לציר, על הכביש (בערך רדיוס הגלגול + קצת)
export const kpiLift = (d: number, kpi: number, d0 = 0.06) => 1000 * (CAR.rw * Math.sin(kpi * D) + d0) * Math.sin(kpi * D) * (1 - Math.cos(d * D));
// גרירת הקסטר (Caster trail): המרחק על הכביש מנקודת החיתוך של ציר ההיגוי למרכז שטח המגע (מ"מ)
export const trail = (caster: number) => 1000 * CAR.rw * Math.tan(caster * D);
// מומנט ההחזרה מהקסטר (ניוטון·מטר) לגלגל אחד, לפי הכוח הצידי עליו
export const returnTorque = (caster: number, ay: number, wf = 0.55) => ((CAR.m * wf) / 2) * Math.min(ay, CAR.mu * g) * (trail(caster) / 1000);
// רדיוס הגלגול (Scrub radius): המרחק על הכביש בין נקודת החיתוך של ציר ההיגוי למרכז שטח המגע.
// חיובי = הציר פוגע בכביש בצד הפנימי של מרכז הצמיג. offset = המרחק בגובה הטבור בין הציר למרכז הגלגל (מ"מ)
export const scrub = (kpi: number, offset: number) => Math.round(offset - 1000 * CAR.rw * Math.tan(kpi * D));
// בבלימה עם אחיזה שונה בשני הצדדים: לאיזה צד הגלגלים נמשכים. חיובי = לצד האחיזה הטובה
export const splitPull = (rs: number) => Math.sign(Math.round(rs)) as -1 | 0 | 1;
