// סימולטור איתור תקלות: כמה מעגלים, ובכל אחד תקלה נסתרת אחת.
// המתחים מחושבים בניתוח צמתים (Nodal analysis) של רשת נגדים עם מצבר (מקור מתח עם התנגדות פנימית).
// מעגל 1, משאבת דלק: ממסר K1 שה־ECU מאריק, משאבה כ־1.5 Ω (כ־7 A ב־12 V), נתיך 15 A למשאבה ו־10 A להצתה.
// מעגל 2, אורות נמוכים: מתג אורות, ממסר K2, נתיך לכל פנס, נורות H7 של 55 W (כ־2.6 Ω חמות). כל הערכים להמחשה.

export type Mode = 'off' | 'on' | 'crank' | 'run';
export type CircuitId = 'fuel' | 'lights';
export type FaultId =
  | 'f15' | 'f3' | 'coil' | 'contact' | 'c2' | 'g2' | 'pumpOpen' | 'pumpSeized' | 'wire85'
  | 'hF20' | 'hF21' | 'hLampR' | 'hG3' | 'hC3' | 'hCoil' | 'hG5' | 'hContact';
export type RepairId =
  | 'fuse15' | 'fuse3' | 'relay' | 'c2' | 'g2' | 'pump' | 'wire85' | 'ecu'
  | 'hFuse20' | 'hFuse21' | 'hFuse22' | 'hLampL' | 'hLampR' | 'hG3' | 'hG4' | 'hC3' | 'hRelay' | 'hG5' | 'hSwitch' | 'hUnit';
export type Node = string;

/** מצב המעגל: איזה מעגל, התקלה, מצב המפתח/המתג, האם המצבר מנותק (למדידת התנגדות) והאם הנתיך הראשי נשרף בזמן התרגיל */
export type State = { circuit?: CircuitId; fault: FaultId | null; mode: Mode; disconnected: boolean; blown: boolean };

export const OPEN = Infinity;
const R_INT = 0.01;
const LEAK = 1e-7; // כל צומת "דולף" לגוף הרכב דרך 10 MΩ, כמו כניסה של מודד: צומת מנותק נמדד כ־0 ולא כמספר אקראי
export const PULL_IN = 7; // מתח שבו ממסר נסגר
export const FUSE15_BLOW = 21; // זרם (A) שבו הנתיך של 15 A נשרף מיד בתרגיל

type El = { id: string; a: Node; b: Node; r: (s: State, closed: boolean) => number };
type Circuit = { nodes: Node[]; elements: El[]; emf: Record<Mode, number>; coil: string; blow?: { id: string; amps: number } };
const f = (s: State, id: FaultId) => s.fault === id;
const keyOn = (s: State) => !s.disconnected && s.mode !== 'off';

const FUEL: Circuit = {
  nodes: ['BP', 'BN', 'BODY', 'F15I', 'F15O', 'K30', 'K87', 'C2A', 'C2B', 'MP', 'MN', 'G2', 'IGN', 'F3O', 'K86', 'K85', 'E41', 'EG'],
  emf: { off: 12.6, on: 12.5, crank: 10.6, run: 14.2 },
  coil: 'COIL',
  blow: { id: 'F15', amps: FUSE15_BLOW },
  elements: [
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
    // ב־ON ה־ECU מפעיל את המשאבה כמה שניות (מילוי לחץ). בסימולטור הזמן נעצר כדי שאפשר יהיה למדוד.
    { id: 'DRV', a: 'E41', b: 'EG', r: (s) => (keyOn(s) ? 0.25 : OPEN) },
    { id: 'G1', a: 'EG', b: 'BODY', r: () => 0.003 },
  ],
};

const LAMP = 2.6; // נורת H7 של 55 W, חמה
const LIGHTS: Circuit = {
  nodes: ['BP', 'BN', 'BODY', 'F20I', 'F20O', 'K30', 'K87', 'SPL', 'F21O', 'ELP', 'ELN', 'G3', 'F22O', 'C3A', 'C3B', 'ERP', 'ERN', 'G4', 'SWI', 'SWO', 'K86', 'K85', 'G5'],
  emf: { off: 12.6, on: 12.3, crank: 10.6, run: 14.2 },
  coil: 'COIL',
  elements: [
    { id: 'wBP', a: 'BP', b: 'F20I', r: () => 0.004 },
    { id: 'F20', a: 'F20I', b: 'F20O', r: (s) => (f(s, 'hF20') ? OPEN : 0.006) },
    { id: 'wF', a: 'F20O', b: 'K30', r: () => 0.008 },
    { id: 'K2c', a: 'K30', b: 'K87', r: (s, closed) => (!closed ? OPEN : f(s, 'hContact') ? 0.35 : 0.008) },
    { id: 'w87', a: 'K87', b: 'SPL', r: () => 0.015 },
    { id: 'F21', a: 'SPL', b: 'F21O', r: (s) => (f(s, 'hF21') ? OPEN : 0.01) },
    { id: 'wL', a: 'F21O', b: 'ELP', r: () => 0.03 },
    { id: 'LAMPL', a: 'ELP', b: 'ELN', r: () => LAMP },
    { id: 'wLG', a: 'ELN', b: 'G3', r: () => 0.02 },
    { id: 'G3', a: 'G3', b: 'BODY', r: (s) => (f(s, 'hG3') ? 0.8 : 0.002) },
    { id: 'F22', a: 'SPL', b: 'F22O', r: () => 0.01 },
    { id: 'wR', a: 'F22O', b: 'C3A', r: () => 0.03 },
    { id: 'C3', a: 'C3A', b: 'C3B', r: (s) => (f(s, 'hC3') ? 0.8 : 0.004) },
    { id: 'wR2', a: 'C3B', b: 'ERP', r: () => 0.005 },
    { id: 'LAMPR', a: 'ERP', b: 'ERN', r: (s) => (f(s, 'hLampR') ? OPEN : LAMP) },
    { id: 'wRG', a: 'ERN', b: 'G4', r: () => 0.02 },
    { id: 'G4', a: 'G4', b: 'BODY', r: () => 0.002 },
    { id: 'strap', a: 'BN', b: 'BODY', r: (s) => (s.disconnected ? OPEN : 0.002) },
    { id: 'F5', a: 'BP', b: 'SWI', r: () => 0.01 },
    { id: 'SW', a: 'SWI', b: 'SWO', r: (s) => (keyOn(s) ? 0.02 : OPEN) },
    { id: 'w86', a: 'SWO', b: 'K86', r: () => 0.03 },
    { id: 'COIL', a: 'K86', b: 'K85', r: (s) => (f(s, 'hCoil') ? OPEN : 80) },
    { id: 'w85', a: 'K85', b: 'G5', r: () => 0.02 },
    { id: 'G5', a: 'G5', b: 'BODY', r: (s) => (f(s, 'hG5') ? OPEN : 0.003) },
  ],
};

export const CIRCUITS: Record<CircuitId, Circuit> = { fuel: FUEL, lights: LIGHTS };
const C = (s: State) => CIRCUITS[s.circuit ?? 'fuel'];
/** תאימות: רכיבי מעגל המשאבה */
export const ELEMENTS = FUEL.elements;
export const NODES = FUEL.nodes;

/** פותר את הרשת. inject: זרם בדיקה של מד התנגדות (נכנס ב־from, יוצא ב־to). מחזיר מתח לכל צומת (גוף הרכב = 0). */
function solveNet(s: State, closed: boolean, emf: number, inject?: { from: Node; to: Node; amps: number }) {
  const ckt = C(s), nodes = ckt.nodes, idx = new Map(nodes.map((n, i) => [n, i]));
  const n = nodes.length, ref = idx.get('BODY')!;
  const G = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const I = new Array<number>(n).fill(0);
  const add = (a: number, b: number, g: number) => { G[a][a] += g; G[b][b] += g; G[a][b] -= g; G[b][a] -= g; };
  for (let i = 0; i < n; i++) if (i !== ref) add(i, ref, LEAK);
  for (const e of ckt.elements) { const r = e.r(s, closed); if (Number.isFinite(r)) add(idx.get(e.a)!, idx.get(e.b)!, 1 / r); }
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
  const V: Record<Node, number> = {};
  nodes.forEach((nd, i) => { V[nd] = i === ref ? 0 : A[keep.indexOf(i)][m] / A[keep.indexOf(i)][keep.indexOf(i)]; });
  return V;
}

export type Result = { V: Record<Node, number>; closed: boolean; current: (id: string) => number; blewNow: boolean };

/** מצב חשמלי מלא: קודם בלי מגע הממסר, ואם בסליל יש זרם, שוב עם מגע סגור. כאן גם נשרף נתיך בזרם גבוה. */
export function solve(s: State): Result {
  const ckt = C(s), emf = s.disconnected ? 0 : ckt.emf[s.mode];
  let V = solveNet(s, false, emf), closed = false;
  // הממסר נסגר לפי הזרם בסליל (סליל קרוע: יש מתח בהדק 86 אבל אין זרם)
  const coil = ckt.elements.find((e) => e.id === ckt.coil)!;
  const coilR = coil.r(s, false);
  if (Number.isFinite(coilR) && (V[coil.a] - V[coil.b]) >= PULL_IN) { closed = true; V = solveNet(s, true, emf); }
  const cur = (Vx: Record<Node, number>, cl: boolean) => (id: string) => {
    const e = ckt.elements.find((x) => x.id === id)!; const r = e.r(s, cl);
    return Number.isFinite(r) ? (Vx[e.a] - Vx[e.b]) / r : 0;
  };
  let blewNow = false;
  if (ckt.blow && !s.blown && Math.abs(cur(V, closed)(ckt.blow.id)) > ckt.blow.amps) {
    s.blown = true; blewNow = true;
    V = solveNet(s, closed, emf);
  }
  return { V, closed, current: cur(V, closed), blewNow };
}

/** מד התנגדות בין שתי נקודות (המצבר מנותק). מוסיף 0.1 Ω של כבלי המודד, כמו במודד אמיתי. */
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

/** בהירות כל פנס באחוזים מנורה של 55 W ב־13.5 V (בערך כמו במנוע פועל), לפי P = U² / R */
export function lampInfo(res: Result) {
  const one = (p: Node, n: Node, id: string) => {
    const v = res.V[p] - res.V[n], i = res.current(id);
    const pct = i > 0.05 ? Math.round(Math.min(130, ((v * v) / LAMP / 70) * 100)) : 0;
    return { v, i, pct };
  };
  return { left: one('ELP', 'ELN', 'LAMPL'), right: one('ERP', 'ERN', 'LAMPR') };
}

/** לחץ שבו המנוע מניע (בקושי מתחת ל־2.0 bar), להמחשה */
export const START_BAR = 1.3, GOOD_START_BAR = 2.0;

export const FAULTS: Record<FaultId, { circuit: CircuitId; fix: RepairId; complaint: string; name: string }> = {
  f15: { circuit: 'fuel', fix: 'fuse15', name: 'נתיך המשאבה F15 שרוף', complaint: 'הרכב הגיע בגרירה. המנוע מסתובב במתנע, אבל לא מניע. הלקוח אומר שאתמול בבוקר הכול עבד.' },
  f3: { circuit: 'fuel', fix: 'fuse3', name: 'נתיך ההצתה F3 שרוף', complaint: 'המנוע מסתובב במתנע ולא מניע. כשמסובבים את המפתח ל־ON לא שומעים את המשאבה מזמזמת מאחור.' },
  coil: { circuit: 'fuel', fix: 'relay', name: 'סליל הממסר K1 קרוע', complaint: 'מתניע ולא מניע. הלקוח מספר שבימים האחרונים לפעמים היה צריך כמה ניסיונות עד שהמנוע הניע.' },
  contact: { circuit: 'fuel', fix: 'relay', name: 'מגעי הממסר K1 שרופים (התנגדות גבוהה)', complaint: 'קשה להניע בבוקר. בנסיעה, בעלייה או בהאצה חזקה, המנוע מגמגם ומאבד כוח. בסרק נראה תקין.' },
  c2: { circuit: 'fuel', fix: 'c2', name: 'מחבר C2 של המשאבה חלוד', complaint: 'המנוע מגמגם בהאצה ובעלייה, ולפעמים קשה להניע. הרכב עבר חורף עם הרבה גשם והמחבר נמצא מתחת לרכב.' },
  g2: { circuit: 'fuel', fix: 'g2', name: 'הארקת המשאבה G2 חלודה', complaint: 'קשה להניע, ובעלייה המנוע מאבד כוח. במוסך אחר כבר החליפו מסנן דלק, ולא עזר.' },
  pumpOpen: { circuit: 'fuel', fix: 'pump', name: 'משאבת הדלק M1 לא עובדת (מגע פנימי קרוע)', complaint: 'הרכב הגיע בגרירה: נכבה בנסיעה ומאז מתניע ולא מניע.' },
  pumpSeized: { circuit: 'fuel', fix: 'pump', name: 'משאבת הדלק M1 תפוסה (זרם גבוה)', complaint: 'מתניע ולא מניע. הלקוח כבר החליף נתיך פעם אחת בעצמו, והרכב שוב לא מניע.' },
  wire85: { circuit: 'fuel', fix: 'wire85', name: 'חוט קרוע בין הממסר (הדק 85) ל־ECU', complaint: 'מתניע ולא מניע. לפני שבוע החליפו מצבר והזיזו את הרתמה ליד תיבת הממסרים.' },
  hF20: { circuit: 'lights', fix: 'hFuse20', name: 'נתיך ממסר האורות F20 שרוף', complaint: 'שני הפנסים הנמוכים לא נדלקים. האורות הגבוהים ואורות החניה עובדים.' },
  hF21: { circuit: 'lights', fix: 'hFuse21', name: 'נתיך הפנס השמאלי F21 שרוף', complaint: 'הפנס הנמוך השמאלי לא נדלק. הימני עובד רגיל.' },
  hLampR: { circuit: 'lights', fix: 'hLampR', name: 'הנורה הימנית E2 שרופה', complaint: 'הפנס הנמוך הימני לא נדלק. הלקוח בטוח שזה "משהו בחשמל", כי הנורה לא ישנה.' },
  hG3: { circuit: 'lights', fix: 'hG3', name: 'הארקת הפנס השמאלי G3 חלודה', complaint: 'הפנס השמאלי חלש וצהבהב בהשוואה לימני. כבר החליפו לו נורה חדשה, ולא עזר.' },
  hC3: { circuit: 'lights', fix: 'hC3', name: 'מחבר C3 של הפנס הימני חלוד', complaint: 'הפנס הימני חלש בהשוואה לשמאלי. הרכב עבר תאונה קלה בצד ימין לפני חצי שנה.' },
  hCoil: { circuit: 'lights', fix: 'hRelay', name: 'סליל הממסר K2 קרוע', complaint: 'האורות הנמוכים לא נדלקים בכלל. כשמפעילים את המתג לא שומעים קליק בתיבת הממסרים.' },
  hG5: { circuit: 'lights', fix: 'hG5', name: 'הארקת הממסר G5 מנותקת', complaint: 'האורות הנמוכים לא נדלקים. לפני שבוע תיקנו פח ליד תיבת הממסרים.' },
  hContact: { circuit: 'lights', fix: 'hRelay', name: 'מגעי הממסר K2 שרופים (התנגדות גבוהה)', complaint: 'שני הפנסים הנמוכים חלשים. בלילה הלקוח בקושי רואה את הכביש. הנורות חדשות.' },
};

export const REPAIRS: Record<RepairId, { circuit: CircuitId; name: string; cost: number; min: number }> = {
  fuse15: { circuit: 'fuel', name: 'להחליף נתיך F15 (משאבה)', cost: 5, min: 5 },
  fuse3: { circuit: 'fuel', name: 'להחליף נתיך F3 (הצתה)', cost: 5, min: 5 },
  relay: { circuit: 'fuel', name: 'להחליף ממסר K1', cost: 60, min: 10 },
  c2: { circuit: 'fuel', name: 'לנקות ולתקן את המחבר C2', cost: 80, min: 30 },
  g2: { circuit: 'fuel', name: 'לנקות ולהדק את נקודת ההארקה G2', cost: 60, min: 25 },
  pump: { circuit: 'fuel', name: 'להחליף משאבת דלק M1', cost: 900, min: 90 },
  wire85: { circuit: 'fuel', name: 'לתקן את החוט בין הדק 85 ל־ECU', cost: 150, min: 45 },
  ecu: { circuit: 'fuel', name: 'להחליף מחשב מנוע (ECU)', cost: 2500, min: 120 },
  hFuse20: { circuit: 'lights', name: 'להחליף נתיך F20 (ממסר אורות)', cost: 5, min: 5 },
  hFuse21: { circuit: 'lights', name: 'להחליף נתיך F21 (פנס שמאל)', cost: 5, min: 5 },
  hFuse22: { circuit: 'lights', name: 'להחליף נתיך F22 (פנס ימין)', cost: 5, min: 5 },
  hLampL: { circuit: 'lights', name: 'להחליף נורה שמאלית E1', cost: 40, min: 15 },
  hLampR: { circuit: 'lights', name: 'להחליף נורה ימנית E2', cost: 40, min: 15 },
  hG3: { circuit: 'lights', name: 'לנקות ולהדק את ההארקה G3 (שמאל)', cost: 60, min: 25 },
  hG4: { circuit: 'lights', name: 'לנקות ולהדק את ההארקה G4 (ימין)', cost: 60, min: 25 },
  hC3: { circuit: 'lights', name: 'לנקות ולתקן את המחבר C3 (ימין)', cost: 80, min: 30 },
  hRelay: { circuit: 'lights', name: 'להחליף ממסר K2', cost: 60, min: 10 },
  hG5: { circuit: 'lights', name: 'לתקן את ההארקה G5 של הממסר', cost: 60, min: 25 },
  hSwitch: { circuit: 'lights', name: 'להחליף מתג אורות', cost: 250, min: 40 },
  hUnit: { circuit: 'lights', name: 'להחליף פנס קדמי שלם', cost: 1200, min: 60 },
};

/** קוד תקלה בקישור של המורה, כדי שהשם לא יופיע בכתובת. תקלות חדשות נוספות בסוף, כך שקישורים ישנים ממשיכים לעבוד. */
export const FAULT_IDS = Object.keys(FAULTS) as FaultId[];
export const faultsOf = (c: CircuitId) => FAULT_IDS.filter((id) => FAULTS[id].circuit === c);
export const encodeFault = (id: FaultId) => (FAULT_IDS.indexOf(id) * 37 + 11).toString(36);
export const decodeFault = (code: string): FaultId | null => {
  const n = parseInt(code, 36), i = (n - 11) / 37;
  return Number.isInteger(i) && FAULT_IDS[i] ? FAULT_IDS[i] : null;
};

/** ניקוד: 100, פחות מדידות מעבר ל־10, רמזים ותיקונים מיותרים */
export function score(m: { measures: number; hints: number; wrong: number }) {
  return Math.max(0, 100 - 2 * Math.max(0, m.measures - 10) - 5 * m.hints - 20 * m.wrong);
}
