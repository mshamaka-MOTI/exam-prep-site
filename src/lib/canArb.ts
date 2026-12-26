// מודל לבוררות ב־CAN (מעבדה can-arb), בלי DOM.
// הקו הוא "AND חוטי": מספיק שמשדר אחד שולח 0 (דומיננטי) כדי שהקו יהיה 0. רק כשכולם שולחים 1 (רצסיבי) הקו 1.
// כל משדר משווה את מה ששלח למה שהוא קורא בקו. מי ששלח 1 וקרא 0 מפסיק לשדר (הפסיד) והופך למקלט.
// המתחים לפי השיעורים: רצסיבי שני החוטים 2.5 V, דומיננטי CAN-H 3.5 V ו־CAN-L 1.5 V.

export const ID_BITS = 11;
export const MAX_ID = 0x7ff;

/** ביטים של המזהה לפי סדר השידור: הביט המשמעותי ביותר ראשון. */
export const toBits = (id: number, n = ID_BITS): number[] => Array.from({ length: n }, (_, i) => (id >> (n - 1 - i)) & 1);
export const toBin = (id: number, n = ID_BITS) => toBits(id, n).join('');
export const hex = (id: number) => '0x' + id.toString(16).toUpperCase().padStart(3, '0');

/** קורא מזהה הקסדצימלי ("0x1A5" או "1A5"). מחזיר null אם לא תקין או מעל 11 ביט. */
export function parseId(s: string): number | null {
  const m = s.trim().match(/^(?:0x)?([0-9a-f]{1,3})$/i);
  if (!m) return null;
  const v = parseInt(m[1], 16);
  return v <= MAX_ID ? v : null;
}

/** הקו: AND של כל הביטים שמשודרים עכשיו. בלי משדרים הקו במנוחה, 1 (רצסיבי). */
export const busBit = (sent: number[]) => (sent.every((b) => b === 1) ? 1 : 0);

export type Arb = {
  ids: number[];
  bits: number[][]; // ביטים של כל משדר
  bus: number[]; // מה שהיה בקו בכל ביט
  drop: (number | null)[]; // באיזה ביט (מ־0) כל משדר הפסיק; null = לא הפסיק
  active: boolean[][]; // active[i][k]: האם משדר k עוד שידר בביט i
  winner: number; // אינדקס המשדר שזכה (-1 אם יש תיקו של מזהים זהים)
};

export function arbitrate(ids: number[]): Arb {
  const bits = ids.map((id) => toBits(id));
  const on = ids.map(() => true);
  const drop: (number | null)[] = ids.map(() => null);
  const bus: number[] = [];
  const active: boolean[][] = [];
  for (let i = 0; i < ID_BITS; i++) {
    active.push([...on]);
    const b = busBit(bits.filter((_, k) => on[k]).map((x) => x[i]));
    bus.push(b);
    bits.forEach((x, k) => {
      if (on[k] && x[i] !== b) { on[k] = false; drop[k] = i; }
    });
  }
  const left = on.flatMap((v, k) => (v ? [k] : []));
  return { ids, bits, bus, drop, active, winner: left.length === 1 ? left[0] : -1 };
}

/** מתחי הקו לפי השיעורים. */
export const levels = (bit: number) => (bit ? { h: 2.5, l: 2.5, diff: 0 } : { h: 3.5, l: 1.5, diff: 2 });

/** סדר שליחת ההודעות: המנצח, ואחריו המפסידים מנסים שוב, וכל פעם שוב מנצח הנמוך. */
export const sendOrder = (ids: number[]) => ids.map((_, i) => i).sort((a, b) => ids[a] - ids[b]);

/** המפסיד האחרון (המקום השני): המשדר שהחזיק הכי הרבה ביטים לפני שעצר. */
export const runnerUp = (a: Arb) => sendOrder(a.ids)[1];

/** שלושה מזהים שונים. לשניים יש התחלה משותפת, כדי שהבוררות לא תיגמר תמיד בביט הראשון. */
export function randomIds(rnd: () => number = Math.random): number[] {
  const r = (n: number) => Math.floor(rnd() * n);
  for (;;) {
    const a = r(MAX_ID + 1);
    const k = 1 + r(9); // מספר הביטים המשותפים, 1–9
    const flip = ID_BITS - 1 - k; // הביט הראשון שבו הם שונים
    const keep = (a >> (flip + 1)) << (flip + 1);
    const b = keep | ((((a >> flip) & 1) ^ 1) << flip) | r(1 << flip);
    const c = r(MAX_ID + 1);
    const ids = [a, b, c];
    if (new Set(ids).size === 3) return ids.sort(() => rnd() - 0.5);
  }
}
