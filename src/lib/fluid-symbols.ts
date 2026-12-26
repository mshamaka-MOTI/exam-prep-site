// מודל המעבדה "סימנים מוסכמים בהידראוליקה ופנאומטיקה" (FluidSymbolsLab). בלי DOM.
// שסתום כיווני: לאן כל חיבור מוביל בכל מצב, ומה עושים הצילינדר ושסתום הביטחון.
// הכללים לפי השיעור 737001/fluid-power-symbols: ריבוע = מצב, חץ = כיוון זרימה, T = חיבור סגור,
// במצב האמצעי של 4/3 הצילינדר נעצר, ושסתום הביטחון נפתח למיכל כשהלחץ עולה (למשל בסוף המהלך).

export type Kind = '4/3' | '4/2' | '3/2';
/** הריבוע האמצעי של 4/3: כל החיבורים חסומים, או P מחובר ל־T (A ו־B חסומים) */
export type Center = 'closed' | 'tandem';
/** a = הריבוע השמאלי (סולנואיד שמאל או לחצן), n = מצב רגיל (אמצע ב־4/3, צד הקפיץ ב־4/2 וב־3/2), b = הריבוע הימני ב־4/3 */
export type Pos = 'a' | 'n' | 'b';
export type Port = 'P' | 'A' | 'B' | 'T';
export type Line = 'press' | 'ret' | 'held' | 'idle';
export type Motion = 'extend' | 'retract' | 'stop';

/** סדר הריבועים משמאל לימין */
export const squares = (kind: Kind): Pos[] => (kind === '4/3' ? ['a', 'n', 'b'] : ['a', 'n']);

/** זרימה בכל מצב: זוגות [מאיפה, לאן]. ב־3/2: P = חיבור 1, A = חיבור 2, T = חיבור 3 */
export function links(kind: Kind, center: Center, pos: Pos): [Port, Port][] {
  if (kind === '3/2') return pos === 'a' ? [['P', 'A']] : [['A', 'T']];
  if (pos === 'a') return [['P', 'A'], ['B', 'T']];
  if (kind === '4/2' || pos === 'b') return [['P', 'B'], ['A', 'T']];
  return center === 'tandem' ? [['P', 'T']] : [];
}

/** חיבורים חסומים (T) בריבוע */
export function blocked(kind: Kind, center: Center, pos: Pos): Port[] {
  const all: Port[] = kind === '3/2' ? ['P', 'A', 'T'] : ['P', 'A', 'B', 'T'];
  const used = new Set(links(kind, center, pos).flat());
  return all.filter((p) => !used.has(p));
}

/** "5/3" → 5 חיבורים, 3 מצבים (ריבועים) */
export function parseName(name: string) {
  const [ports, positions] = name.split('/').map(Number);
  return { ports, positions };
}

export type State = {
  motion: Motion;
  /** שסתום הביטחון פתוח: כל השמן מהמשאבה חוזר דרכו למיכל */
  relief: boolean;
  /** לחץ יחסי בקו המשאבה, 0–1 (להמחשה בלבד) */
  pressure: number;
  lineP: Line; lineA: Line; lineB: Line; lineT: Line;
};

/**
 * מצב המעגל. x = מקום הבוכנה, 0 = בפנים עד הסוף, 1 = בחוץ עד הסוף.
 * צילינדר דו־פעולה (4/3, 4/2): לחץ ב־A דוחף החוצה, לחץ ב־B מושך פנימה.
 * צילינדר חד־פעולה עם קפיץ (3/2): לחץ ב־A (חיבור 2) דוחף החוצה, הקפיץ מחזיר כשהאוויר יוצא ל־3.
 */
export function solve(kind: Kind, center: Center, pos: Pos, x: number): State {
  const L = links(kind, center, pos);
  const has = (a: Port, b: Port) => L.some(([p, q]) => p === a && q === b);
  const atOut = x >= 1 - 1e-9, atIn = x <= 1e-9;
  if (kind === '3/2') {
    if (has('P', 'A')) {
      return atOut
        ? { motion: 'stop', relief: false, pressure: 1, lineP: 'press', lineA: 'press', lineB: 'idle', lineT: 'idle' }
        : { motion: 'extend', relief: false, pressure: 0.6, lineP: 'press', lineA: 'press', lineB: 'idle', lineT: 'idle' };
    }
    return atIn
      ? { motion: 'stop', relief: false, pressure: 1, lineP: 'press', lineA: 'idle', lineB: 'idle', lineT: 'idle' }
      : { motion: 'retract', relief: false, pressure: 1, lineP: 'press', lineA: 'ret', lineB: 'idle', lineT: 'ret' };
  }
  if (has('P', 'A')) {
    if (atOut) return { motion: 'stop', relief: true, pressure: 1, lineP: 'press', lineA: 'press', lineB: 'idle', lineT: 'idle' };
    return { motion: 'extend', relief: false, pressure: 0.55, lineP: 'press', lineA: 'press', lineB: 'ret', lineT: 'ret' };
  }
  if (has('P', 'B')) {
    if (atIn) return { motion: 'stop', relief: true, pressure: 1, lineP: 'press', lineA: 'idle', lineB: 'press', lineT: 'idle' };
    return { motion: 'retract', relief: false, pressure: 0.45, lineP: 'press', lineA: 'ret', lineB: 'press', lineT: 'ret' };
  }
  if (has('P', 'T')) return { motion: 'stop', relief: false, pressure: 0.1, lineP: 'ret', lineA: 'held', lineB: 'held', lineT: 'ret' };
  return { motion: 'stop', relief: true, pressure: 1, lineP: 'press', lineA: 'held', lineB: 'held', lineT: 'idle' };
}

/**
 * מהירות הבוכנה (חלק מהמהלך בשנייה, להמחשה). החנק עם האל־חוזר בקו B:
 * ביציאה השמן יוצא מצד המוט דרך החנק (האל־חוזר חוסם), ולכן המהירות תלויה בפתיחת החנק (0.1–1).
 * בכניסה השמן נכנס דרך האל־חוזר בחופשיות. ב־3/2 אין חנק.
 */
export function speed(kind: Kind, motion: Motion, throttle: number) {
  if (motion === 'stop') return 0;
  const base = 0.32;
  if (kind !== '3/2' && motion === 'extend') return base * Math.max(0.1, Math.min(1, throttle));
  return base;
}

/** צעד זמן: מקום חדש לבוכנה, בגבולות 0–1 */
export function step(kind: Kind, center: Center, pos: Pos, x: number, throttle: number, dt: number) {
  const s = solve(kind, center, pos, x);
  const v = speed(kind, s.motion, throttle);
  const nx = s.motion === 'extend' ? x + v * dt : s.motion === 'retract' ? x - v * dt : x;
  return Math.max(0, Math.min(1, nx));
}
