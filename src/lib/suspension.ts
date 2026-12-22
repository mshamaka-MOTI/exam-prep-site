// מודל "רבע רכב" למעבדת המתלים: מסה מוקפצת על קפיץ ובולם, מסה לא מוקפצת על צמיג (קפיץ קשיח).
// המרחקים במטרים מגובה המנוחה (חיובי = למעלה), הכוחות בניוטון. מודל לימודי: בלי השהיות של בקר ומפעיל.
export type Kind = 'passive' | 'worn' | 'semi' | 'active';
export type Road = 'waves' | 'bump' | 'rough';
export type Params = { m: number; k: number; c: number };

export const DEF: Params = { m: 350, k: 25000, c: 1775 }; // כמו בדוגמה שבסיכום: 1.35 הרץ, ריסון יחסי 0.3
export const MU = 40, KT = 200000, G = 9.81;
export const F_MAX = 4000; // הכוח המרבי של המפעיל במתלה אקטיבי
const STOP = 0.08, K_STOP = 150000; // מעצורי גומי בקצה המהלך
export const DT = 1 / 2400;

export const natural = (p: Params) => Math.sqrt(p.k / p.m) / (2 * Math.PI);
export const zeta = (p: Params) => p.c / (2 * Math.sqrt(p.k * p.m));
export const staticLoad = (p: Params) => (p.m + MU) * G;

// גובה הכביש מתחת לגלגל בזמן t
export function road(kind: Road, t: number): number {
  if (t <= 0) return 0;
  const start = Math.min(1, t / 0.5); // כניסה חלקה מכביש ישר
  if (kind === 'waves') return 0.02 * start * Math.sin(2 * Math.PI * 1.3 * t);
  if (kind === 'rough') return start * (0.0055 * Math.sin(2 * Math.PI * 11 * t) + 0.002 * Math.sin(2 * Math.PI * 4.3 * t + 1));
  const u = (t % 4) - 1; // פס האטה אחד כל 4 שניות
  return u > 0 && u < 0.5 ? 0.03 * (1 - Math.cos((2 * Math.PI * u) / 0.5)) : 0;
}

export type State = { t: number; zs: number; vs: number; zu: number; vu: number; acc: number; load: number; force: number; damp: number };
export const start = (p: Params): State => ({ t: 0, zs: 0, vs: 0, zu: 0, vu: 0, acc: 0, load: staticLoad(p), force: 0, damp: p.c });

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export function step(s: State, kind: Kind, r: Road, p: Params, dt = DT): void {
  const rel = s.vs - s.vu, x = s.zs - s.zu;
  let c = p.c, f = 0;
  if (kind === 'worn') c = p.c * 0.2;
  // חצי־אקטיבי (Skyhook): רק הריסון משתנה. מתקשה כשהבולם יכול לעצור את המרכב, ומתרכך כשהוא היה דוחף אותו
  if (kind === 'semi') c = s.vs * rel > 0 ? clamp((2.2 * p.c * s.vs) / rel, 0.55 * p.c, 2.5 * p.c) : 0.55 * p.c;
  // אקטיבי: מפעיל דוחף או מושך נגד מהירות המרכב
  if (kind === 'active') { c = 0.7 * p.c; f = clamp(-3.2 * p.c * s.vs, -F_MAX, F_MAX); }
  const stop = Math.abs(x) > STOP ? -K_STOP * (x - Math.sign(x) * STOP) : 0;
  const fs = -p.k * x - c * rel + stop + f; // על המרכב כלפי מעלה, מעבר למשקל
  // הצמיג רק דוחף: כשהעומס מגיע לאפס הגלגל באוויר
  const load = Math.max(0, staticLoad(p) + KT * (road(r, s.t) - s.zu));
  s.acc = fs / p.m;
  s.vs += s.acc * dt;
  s.vu += ((load - staticLoad(p) - fs) / MU) * dt;
  s.zs += s.vs * dt;
  s.zu += s.vu * dt;
  s.t += dt;
  s.load = load; s.force = f; s.damp = c;
}

// הרצה מהירה ומדדים אחרי ההתייצבות (לבדיקות ולתצוגה בלי תנועה)
export function run(kind: Kind, r: Road, p: Params, sec: number, each?: (s: State) => void) {
  const s = start(p);
  let sum = 0, n = 0, min = Infinity, air = 0, peak = 0;
  for (let i = 0; i < sec / DT; i++) {
    step(s, kind, r, p);
    each?.(s);
    if (s.t < 1) continue;
    sum += s.acc * s.acc; n++;
    min = Math.min(min, s.load); peak = Math.max(peak, Math.abs(s.zs));
    if (s.load === 0) air++;
  }
  return { rms: Math.sqrt(sum / n), minLoad: min / staticLoad(p), air: air / n, peak };
}
