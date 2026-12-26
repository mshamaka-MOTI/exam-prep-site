// מודל למעבדת "תחבורה חכמה וסביבה" (שיעור 737003/smart-mobility). בלי DOM.
// החישובים זהים לנוסחאות בשיעור: זמן בקטע, עלות ונקודת איזון בין תעריפים, carpool, אנרגיה שנטענה וטווח.
// הפליטה בעצירה (start-stop) מספרית להמחשה בלבד: השיעור לא נותן מספרים.

export const MICRO_VMAX = 25; // קמ"ש, מהירות מרבית מותרת במיקרומוביליות (לפי השיעור)

// זמן נסיעה בדקות: t = S / v (בשעות) כפול 60
export const tripMinutes = (km: number, v = MICRO_VMAX) => (km / v) * 60;

export type Tariff = { open: number; perMin: number };
export const cost = (t: Tariff, min: number) => t.open + t.perMin * min;

// נקודת האיזון: open_a + perMin_a·x = open_b + perMin_b·x. null כשהקווים מקבילים.
export function breakEven(a: Tariff, b: Tariff): number | null {
  const d = b.perMin - a.perMin;
  if (Math.abs(d) < 1e-12) return null;
  return (a.open - b.open) / d;
}

// איזה תעריף זול יותר במשך נסיעה נתון
export function cheaper(a: Tariff, b: Tariff, min: number): 'a' | 'b' | 'equal' {
  const ca = cost(a, min), cb = cost(b, min);
  if (Math.abs(ca - cb) < 1e-9) return 'equal';
  return ca < cb ? 'a' : 'b';
}

const r2 = (x: number) => Math.round(x * 100) / 100;
const choose = <T>(a: readonly T[], rnd: () => number) => a[Math.floor(rnd() * a.length)];

// זוג תעריפים עם נקודת איזון שלמה: א' = פתיחה יקרה ודקה זולה, ב' = פתיחה זולה ודקה יקרה
export function randomTariffs(rnd: () => number = Math.random): { a: Tariff; b: Tariff; x: number } {
  const x = choose([5, 8, 10, 12, 15, 20, 25], rnd);
  const d = choose([0.1, 0.2, 0.3, 0.4], rnd);
  const openB = choose([1, 2, 3], rnd);
  const perA = choose([0.3, 0.4, 0.5, 0.6], rnd);
  const a = { open: r2(openB + d * x), perMin: perA };
  const b = { open: openB, perMin: r2(perA + d) };
  return { a, b, x };
}

// carpool: עלות חודשית לבד (הלוך וחזור) ועלות לכל אחד כשמתחלקים
export function carpool(kmOneWay: number, pricePerKm: number, days: number, people: number) {
  const alone = 2 * kmOneWay * pricePerKm * days;
  return { alone, share: alone / people, saved: alone - alone / people };
}

// אנרגיה שנטענה: E = U · I · t (Wh), חלקי 1000 ל־kWh
export const energyWh = (u: number, i: number, h: number) => u * i * h;
export const energyKwh = (u: number, i: number, h: number) => energyWh(u, i, h) / 1000;
// טווח: אנרגיה (kWh) כפול צריכה (ק"מ לקוט"ש)
export const rangeKm = (kwh: number, kmPerKwh: number) => kwh * kmPerKwh;

// כללי רשות החשמל לטעינה ביתית (מהטבלה בשיעור)
export type RuleId = 'socket' | 'onecar' | 'rcd';
export const RULES: Record<RuleId, { rule: string; part: string; prevents: 'fire' | 'overcurrent' | 'shock' }> = {
  socket: { rule: 'טעינה משקע ביתי רגיל רק בחירום, עד שעתיים ו־10 A', part: 'socket', prevents: 'fire' },
  onecar: { rule: 'רכב אחד בלבד לכל נקודת חיבור', part: 'wallbox', prevents: 'overcurrent' },
  rcd: { rule: 'מפסק פחת ייעודי שמנתק בזרם דלף מעל 0.03 A', part: 'rcd', prevents: 'shock' },
};
export const RCD_TRIP_A = 0.03;
// מפסק הפחת מנתק כשזרם הדלף גדול מ־0.03 A
export const rcdTrips = (leakA: number) => leakA > RCD_TRIP_A;

// start-stop: פליטה לקילומטר = כל הגרמים חלקי הקילומטרים. בעמידה המנוע פולט בלי לעבור קילומטרים.
// gDrive: גרם לק"מ בנסיעה, gIdleMin: גרם לדקת סרק, km: דרך, idleMin: דקות עמידה. הכול להמחשה.
export function perKm(km: number, gDrive: number, idleMin: number, gIdleMin: number, startStop: boolean) {
  const total = km * gDrive + (startStop ? 0 : idleMin * gIdleMin);
  return total / km;
}
