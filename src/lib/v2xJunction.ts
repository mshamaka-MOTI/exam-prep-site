// מודל למעבדת "צומת עם V2X" (שיעור 737001/smart-mobility). בלי DOM.
// מבט מלמעלה, מטרים, ציר y כלפי צפון. מרכז הצומת ב־(0,0). רכב A נוסע צפונה בנתיב x = 3.
// חיישנים (מצלמה ומכ"ם) רואים רק בקו ראייה ישיר: בניין חוסם אותם. הודעת V2X עוברת גם מאחורי הבניין.
// כל המספרים כאן (טווחים, השהיה, תאוטה, זמן תגובה, מהירויות) להמחשה בלבד, לא נתוני תקן.

export type Scn = 'car' | 'light' | 'ped' | 'ems';
export type Mode = 'v2x' | 'sensors';
export type Rect = [number, number, number, number]; // x1, y1, x2, y2

export const W = 6; // חצי רוחב הכביש
export const LANE = 3; // מרכז הנתיב
export const STOP_Y = -12; // קו העצירה של רכב A
export const PED_Y = -9.5; // מעבר החצייה
export const BUILDINGS: Rect[] = [
  [-90, -90, -10, -10], // דרום־מערב: מסתיר את רכב B
  [10, -90, 90, -10], // דרום־מזרח: מסתיר את רכב החירום ואת הולך הרגל
];
export const TRUCK: Rect = [6.5, -26, 9.5, -12]; // משאית חונה במפרץ, רק בתרחיש הולך הרגל
export const blockers = (scn: Scn): Rect[] => (scn === 'ped' ? [...BUILDINGS, TRUCK] : BUILDINGS);

export const P = {
  T: 8, // שניות עד שרכב A (בלי לבלום) מגיע לנקודת המפגש
  tr: 1, // זמן תגובה, s (להמחשה)
  a: 7, // תאוטת בלימה, m/s² (להמחשה)
  latency: 0.1, // השהיה, s (כמו בדוגמה בשיעור)
  sensorRange: 100, // m (להמחשה)
  vB: 40, // קמ"ש, רכב B
  vE: 60, // קמ"ש, רכב חירום
  vPed: 2.5, // m/s, הולך רגל ממהר (להמחשה)
  lightLead: 1.5, // הרמזור מתחלף לצהוב 1.5 s לפני שרכב A מגיע לקו העצירה
};

export const ms = (kmh: number) => kmh / 3.6;
// דרך בזמן נתון במהירות קבועה (S = v · t, כמו בשיעור)
export const distIn = (vms: number, t: number) => vms * t;
// דרך עצירה = דרך תגובה + דרך בלימה
export const stopDist = (vms: number, tr = P.tr, a = P.a) => vms * tr + (vms * vms) / (2 * a);

// נקודת המפגש (y של רכב A) בכל תרחיש
export const conflictY: Record<Scn, number> = { car: -LANE, light: STOP_Y, ped: PED_Y, ems: LANE };

// האם הקטע בין שתי נקודות חוצה מלבן (Liang–Barsky)
export function segHitsRect(x0: number, y0: number, x1: number, y1: number, r: Rect) {
  const [rx1, ry1, rx2, ry2] = r;
  const dx = x1 - x0, dy = y1 - y0;
  let t0 = 0, t1 = 1;
  const p = [-dx, dx, -dy, dy], q = [x0 - rx1, rx2 - x0, y0 - ry1, ry2 - y0];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; continue; }
    const t = q[i] / p[i];
    if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return t0 <= t1;
}
export const losClear = (ax: number, ay: number, bx: number, by: number, rs: Rect[] = BUILDINGS) => !rs.some((r) => segHitsRect(ax, ay, bx, by, r));

export const startY = (scn: Scn, vKmh: number) => conflictY[scn] - ms(vKmh) * P.T;

// מיקום הסכנה (רכב B, הולך רגל, רכב חירום) בזמן t. כולם מגיעים לנקודת המפגש בזמן T.
export function hazardAt(scn: Scn, t: number): { x: number; y: number } {
  const left = P.T - t;
  if (scn === 'car') return { x: LANE - ms(P.vB) * left, y: -LANE };
  if (scn === 'ems') return { x: LANE + ms(P.vE) * left, y: LANE };
  if (scn === 'ped') return { x: LANE + P.vPed * left, y: PED_Y }; // בא ממזרח, מאחורי הבניין והמשאית
  return { x: 10, y: STOP_Y - 2 }; // הרמזור עומד במקום
}

// מצב הרמזור בתרחיש 'light': ירוק, צהוב (1.5 s) ואז אדום
export const lightAt = (t: number): 'g' | 'y' | 'r' => (t < P.T - P.lightLead ? 'g' : t < P.T ? 'y' : 'r');

// רגע הגילוי: חיישנים מול V2X
export function detect(scn: Scn, vKmh: number) {
  const v = ms(vKmh), y0 = startY(scn, vKmh);
  let tSensor = P.T;
  if (scn === 'light') tSensor = P.T - P.lightLead; // המצלמה רואה את הרמזור, אבל רק ברגע שהוא מתחלף
  else {
    for (let t = 0; t <= P.T; t += 0.01) {
      const yA = y0 + v * t, h = hazardAt(scn, t);
      if (Math.hypot(h.x - LANE, h.y - yA) <= P.sensorRange && losClear(LANE, yA, h.x, h.y, blockers(scn))) { tSensor = Math.round(t * 100) / 100; break; }
    }
  }
  const tV2x = P.latency; // ההודעה הראשונה נקלטת אחרי ההשהיה (ובמקרה של רמזור: כולל הזמן עד שיתחלף)
  const yc = conflictY[scn];
  const dSensor = yc - (y0 + v * tSensor), dV2x = yc - (y0 + v * tV2x);
  const need = stopDist(v);
  return { tSensor, tV2x, gain: tSensor - tV2x, dSensor, dV2x, need, okSensor: need <= dSensor, okV2x: need <= dV2x, v };
}

// תאוטה לבלימה נוחה כשיש הרבה מקום (להמחשה): הרכב מאט בהדרגה לקראת קו העצירה
export const A_SOFT = 3;

// מיקום ומהירות של רכב A בזמן t: נוסע במהירות קבועה, ואחרי האזהרה וזמן התגובה בולם.
// התאוטה: מה שצריך כדי לעצור מטר לפני קו העצירה, לפחות A_SOFT ולכל היותר P.a.
export function carA(scn: Scn, vKmh: number, mode: Mode, t: number) {
  const d = detect(scn, vKmh), v = d.v, y0 = startY(scn, vKmh);
  const tb = (mode === 'v2x' ? d.tV2x : d.tSensor) + P.tr;
  if (t <= tb) return { y: y0 + v * t, v, braking: false, a: 0 };
  const room = STOP_Y - 1 - (y0 + v * tb);
  const a = room > 0 ? Math.min(P.a, Math.max(A_SOFT, (v * v) / (2 * room))) : P.a;
  const tau = Math.min(t - tb, v / a);
  return { y: y0 + v * tb + v * tau - (a * tau * tau) / 2, v: Math.max(0, v - a * (t - tb)), braking: true, a };
}

// ציור סכמטי: מטרים → פיקסלים מהמרכז. עד 10 מ' מהמרכז (הצומת והמדרכות) 5 פיקסלים למטר, ומעבר לזה הרחוב מקוצר, 2.7 פיקסלים למטר.
export const CX = 170, CY = 118;
const px = (m: number) => Math.sign(m) * (Math.abs(m) <= 10 ? 5 * Math.abs(m) : 50 + 2.7 * (Math.abs(m) - 10));
export const X = (x: number) => CX + px(x);
export const Y = (y: number) => CY - px(y);
