// סימולטור איתור תקלות: מעגל משאבת דלק חשמלית עם ממסר שה־ECU מפעיל.
// המתחים מחושבים בניתוח צמתים (Nodal analysis) של רשת נגדים עם מצבר (מקור מתח עם התנגדות פנימית).
// כל הערכים להמחשה: משאבה כ־1.5 Ω (כ־7 A ב־12 V), סליל ממסר 80 Ω, נתיך 15 A למשאבה ו־10 A להצתה.

export type Mode = 'off' | 'on' | 'crank' | 'run';
export type FaultId = 'f15' | 'f3' | 'coil' | 'contact' | 'c2' | 'g2' | 'pumpOpen' | 'pumpSeized' | 'wire85';
export type RepairId = 'fuse15' | 'fuse3' | 'relay' | 'c2' | 'g2' | 'pump' | 'wire85' | 'ecu';

export const NODES = ['BP', 'BN', 'BODY', 'F15I', 'F15O', 'K30', 'K87', 'C2A', 'C2B', 'MP', 'MN', 'G2', 'IGN', 'F3O', 'K86', 'K85', 'E41', 'EG'] as const;
export type Node = (typeof NODES)[number];

/** מצב המעגל: התקלה, מצב המפתח, האם המצבר מנותק (למדידת התנגדות) והאם הנתיך F15 נשרף בזמן התרגיל */
export type State = { fault: FaultId | null; mode: Mode; disconnected: boolean; blown: boolean };

export const OPEN = Infinity;
const EMF: Record<Mode, number> = { off: 12.6, on: 12.5, crank: 10.6, run: 14.2 };
const R_INT = 0.01;
const LEAK = 1e-7; // כל צומת "דולף" לגוף הרכב דרך 10 MΩ, כמו כניסה של מודד: צומת מנותק נמדד כ־0 ולא כמספר אקראי
export const PULL_IN = 7; // מתח שבו הממסר נסגר
export const FUSE15_BLOW = 21; // זרם (A) שבו הנתיך של 15 A נשרף מיד בתרגיל

type El = { id: string; a: Node; b: Node; r: (s: State, closed: boolean) => number };
const f = (s: State, id: FaultId) => s.fault === id;
const keyOn = (s: State) => !s.disconnected && s.mode !== 'off';
// ב־ON ה־ECU מפעיל את המשאבה כמה שניות (מילוי לחץ). בסימולטור הזמן נעצר כדי שאפשר יהיה למדוד.
const ecuOn = (s: State) => !s.disconnected && s.mode !== 'off';

export const ELEMENTS: El[] = [
  { id: 'wBP', a: 'BP', b: 'F15I', r: () => 0.004 },
  { id: 'F15', a: 'F15I', b: 'F15O', r: (s) => (f(s, 'f15') || s.blown ? OPEN : 0.006) },
  { id: 'wF', a: 'F15O', b: 'K30', r: () => 0.008 },
  { id: 'K1c', a: 'K30', b: 'K87', r: (s, closed) => (!closed ? OPEN : f(s, 'contact') ? 0.5 : 0.008) },
  { id: 'w87', a: 'K87', b: 'C2A', r: () => 0.02 },
  { id: 'C2', a: 'C2A', b: 'C2B', r: (s) => (f(s, 'c2') ? 0.45 : 0.004) },
  { id: 'wP', a: 'C2B', b: 'MP', r: () => 0.01 },
  { id: 'PUMP', a: 'MP', b: 'MN', r: (s) => (f(s, 'pumpOpen') ? OPEN : f(s, 'pumpSeized') ? 0.35 : 1.5) },
  { id: 'wG', a: 'MN', b: 'G2', r: () => 0.015 },
  { id: 'G2', a: 'G2', b: 'BODY', r: (s) => (f(s, 'g2') ? 0.4 : 0.002) },
  { id: 'strap', a: 'BN', b: 'BODY', r: (s) => (s.disconnected ? OPEN : 0.002) },
  { id: 'IGN', a: 'BP', b: 'IGN', r: (s) => (keyOn(s) ? 0.01 : OPEN) },
  { id: 'F3', a: 'IGN', b: 'F3O', r: (s) => (f(s, 'f3') ? OPEN : 0.01) },
  { id: 'w86', a: 'F3O', b: 'K86', r: () => 0.03 },
  { id: 'COIL', a: 'K86', b: 'K85', r: (s) => (f(s, 'coil') ? OPEN : 80) },
  { id: 'w85', a: 'K85', b: 'E41', r: (s) => (f(s, 'wire85') ? OPEN : 0.03) },
  { id: 'DRV', a: 'E41', b: 'EG', r: (s) => (ecuOn(s) ? 0.25 : OPEN) },
  { id: 'G1', a: 'EG', b: 'BODY', r: () => 0.003 },
];

const idx = new Map(NODES.map((n, i) => [n, i]));

/** פותר את הרשת. inject: זרם בדיקה של מד התנגדות (נכנס ב־from, יוצא ב־to). מחזיר מתח לכל צומת (גוף הרכב = 0). */
function solveNet(s: State, closed: boolean, emf: number, inject?: { from: Node; to: Node; amps: number }) {
  const n = NODES.length, ref = idx.get('BODY')!;
  const G = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const I = new Array<number>(n).fill(0);
  const add = (a: number, b: number, g: number) => { G[a][a] += g; G[b][b] += g; G[a][b] -= g; G[b][a] -= g; };
  for (let i = 0; i < n; i++) if (i !== ref) add(i, ref, LEAK);
  for (const e of ELEMENTS) { const r = e.r(s, closed); if (Number.isFinite(r)) add(idx.get(e.a)!, idx.get(e.b)!, 1 / r); }
  // מצבר: מקור נורטון בין המינוס לפלוס
  const bp = idx.get('BP')!, bn = idx.get('BN')!;
  add(bp, bn, 1 / R_INT); I[bp] += emf / R_INT; I[bn] -= emf / R_INT;
  if (inject) { I[idx.get(inject.from)!] += inject.amps; I[idx.get(inject.to)!] -= inject.amps; }
  // מבטלים את צומת הייחוס ופותרים בגאוס
  const keep = [...Array(n).keys()].filter((i) => i !== ref);
  const A = keep.map((i) => [...keep.map((j) => G[i][j]), I[i]]);
  const m = keep.length;
  for (let c = 0; c < m; c++) {
    let p = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < m; r++) if (r !== c) { const k = A[r][c] / A[c][c]; if (k) for (let j = c; j <= m; j++) A[r][j] -= k * A[c][j]; }
  }
  const V = {} as Record<Node, number>;
  NODES.forEach((nd, i) => { V[nd] = i === ref ? 0 : A[keep.indexOf(i)][m] / A[keep.indexOf(i)][keep.indexOf(i)]; });
  return V;
}

export type Result = { V: Record<Node, number>; closed: boolean; current: (id: string) => number; blewNow: boolean };

/** מצב חשמלי מלא: קודם בלי מגע הממסר, ואם על הסליל יש מספיק מתח, שוב עם מגע סגור. כאן גם נשרף נתיך בזרם גבוה. */
export function solve(s: State): Result {
  const emf = s.disconnected ? 0 : EMF[s.mode];
  let V = solveNet(s, false, emf), closed = false;
  // הממסר נסגר לפי הזרם בסליל (סליל קרוע: יש מתח בהדק 86 אבל אין זרם)
  const coilR = ELEMENTS.find((e) => e.id === 'COIL')!.r(s, false);
  if (Number.isFinite(coilR) && V.K86 - V.K85 >= PULL_IN) { closed = true; V = solveNet(s, true, emf); }
  const cur = (Vx: Record<Node, number>, cl: boolean) => (id: string) => {
    const e = ELEMENTS.find((x) => x.id === id)!; const r = e.r(s, cl);
    return Number.isFinite(r) ? (Vx[e.a] - Vx[e.b]) / r : 0;
  };
  let blewNow = false;
  if (!s.blown && Math.abs(cur(V, closed)('F15')) > FUSE15_BLOW) {
    s.blown = true; blewNow = true;
    V = solveNet(s, closed, emf);
  }
  return { V, closed, current: cur(V, closed), blewNow };
}

/** מד התנגדות בין שתי נקודות (המצבר חייב להיות מנותק). מוסיף 0.1 Ω של כבלי המודד, כמו במודד אמיתי. */
export function ohms(s: State, a: Node, b: Node): number {
  if (a === b) return 0.1;
  const t: State = { ...s, disconnected: true, mode: 'off' };
  const amps = 1e-3, V = solveNet(t, false, 0, { from: a, to: b, amps });
  const r = (V[a] - V[b]) / amps;
  return r > 1e6 ? OPEN : r + 0.1;
}

/** מתח ההפעלה של המשאבה, הזרם, האם היא מסתובבת, ולחץ הדלק (להמחשה) */
export function pumpInfo(s: State, res: Result) {
  const v = res.V.MP - res.V.MN, i = res.current('PUMP');
  const turns = i > 1 && v > 4 && s.fault !== 'pumpSeized';
  const bar = turns ? Math.max(0, Math.min(4, 0.33 * (v - 3))) : 0;
  return { v, i, turns, bar };
}

/** לחץ שבו המנוע מניע (בקושי מתחת ל־2.0 bar), להמחשה */
export const START_BAR = 1.3, GOOD_START_BAR = 2.0;

export const FAULTS: Record<FaultId, { fix: RepairId; complaint: string; name: string }> = {
  f15: { fix: 'fuse15', name: 'נתיך המשאבה F15 שרוף', complaint: 'הרכב הגיע בגרירה. המנוע מסתובב במתנע, אבל לא מניע. הלקוח אומר שאתמול בבוקר הכול עבד.' },
  f3: { fix: 'fuse3', name: 'נתיך ההצתה F3 שרוף', complaint: 'המנוע מסתובב במתנע ולא מניע. כשמסובבים את המפתח ל־ON לא שומעים את המשאבה מזמזמת מאחור.' },
  coil: { fix: 'relay', name: 'סליל הממסר K1 קרוע', complaint: 'מתניע ולא מניע. הלקוח מספר שבימים האחרונים לפעמים היה צריך כמה ניסיונות עד שהמנוע הניע.' },
  contact: { fix: 'relay', name: 'מגעי הממסר K1 שרופים (התנגדות גבוהה)', complaint: 'קשה להניע בבוקר. בנסיעה, בעלייה או בהאצה חזקה, המנוע מגמגם ומאבד כוח. בסרק נראה תקין.' },
  c2: { fix: 'c2', name: 'מחבר C2 של המשאבה חלוד', complaint: 'המנוע מגמגם בהאצה ובעלייה, ולפעמים קשה להניע. הרכב עבר חורף עם הרבה גשם והמחבר נמצא מתחת לרכב.' },
  g2: { fix: 'g2', name: 'הארקת המשאבה G2 חלודה', complaint: 'קשה להניע, ובעלייה המנוע מאבד כוח. במוסך אחר כבר החליפו מסנן דלק, ולא עזר.' },
  pumpOpen: { fix: 'pump', name: 'משאבת הדלק M1 לא עובדת (מגע פנימי קרוע)', complaint: 'הרכב הגיע בגרירה: נכבה בנסיעה ומאז מתניע ולא מניע.' },
  pumpSeized: { fix: 'pump', name: 'משאבת הדלק M1 תפוסה (זרם גבוה)', complaint: 'מתניע ולא מניע. הלקוח כבר החליף נתיך פעם אחת בעצמו, והרכב שוב לא מניע.' },
  wire85: { fix: 'wire85', name: 'חוט קרוע בין הממסר (הדק 85) ל־ECU', complaint: 'מתניע ולא מניע. לפני שבוע החליפו מצבר והזיזו את הרתמה ליד תיבת הממסרים.' },
};

export const REPAIRS: Record<RepairId, { name: string; cost: number; min: number }> = {
  fuse15: { name: 'להחליף נתיך F15 (משאבה)', cost: 5, min: 5 },
  fuse3: { name: 'להחליף נתיך F3 (הצתה)', cost: 5, min: 5 },
  relay: { name: 'להחליף ממסר K1', cost: 60, min: 10 },
  c2: { name: 'לנקות ולתקן את המחבר C2', cost: 80, min: 30 },
  g2: { name: 'לנקות ולהדק את נקודת ההארקה G2', cost: 60, min: 25 },
  pump: { name: 'להחליף משאבת דלק M1', cost: 900, min: 90 },
  wire85: { name: 'לתקן את החוט בין הדק 85 ל־ECU', cost: 150, min: 45 },
  ecu: { name: 'להחליף מחשב מנוע (ECU)', cost: 2500, min: 120 },
};

/** קוד תקלה בקישור של המורה, כדי שהשם לא יופיע בכתובת */
export const FAULT_IDS = Object.keys(FAULTS) as FaultId[];
export const encodeFault = (id: FaultId) => (FAULT_IDS.indexOf(id) * 37 + 11).toString(36);
export const decodeFault = (code: string): FaultId | null => {
  const n = parseInt(code, 36), i = (n - 11) / 37;
  return Number.isInteger(i) && FAULT_IDS[i] ? FAULT_IDS[i] : null;
};

/** ניקוד: 100, פחות מדידות מעבר ל־10, רמזים ותיקונים מיותרים */
export function score(m: { measures: number; hints: number; wrong: number }) {
  return Math.max(0, 100 - 2 * Math.max(0, m.measures - 10) - 5 * m.hints - 20 * m.wrong);
}
