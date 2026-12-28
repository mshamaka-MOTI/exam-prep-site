// מודל המעבדה "הזרם בגוף האדם" (body-current): חוק אוהם, מסלול הזרם, עור יבש או רטוב, הגנה ומערכת צפה (IT).
// בלי DOM, כדי שאפשר יהיה לבדוק ב־tests/body-current.test.ts.
// מקורות הערכים (באתר):
// - 1,000 Ω יד ליד בעור יבש, 500 Ω רגל לרגל: 737919/hv-hazards (וגם 737913/hv-safety ודף הנוסחאות hybrid-hv).
// - 1,000 Ω יבש ו־460 Ω רטוב במסלול יד–רגל, ומברג בטור (4,000 Ω נקי, 2,000 Ω רטוב): שאלת הבחינה 737913/2025-spring/q14.
// - ספים: כ־1 mA מורגש (תרגול 737913 hv-safety-10), כ־20 mA בחצי שנייה כבר מסוכן (737919/hv-hazards),
//   כ־20 mA למשך כחצי שנייה: הסף המסוכן (החלטת המורה, 27.12.2026: ערך אחד בכל האתר).
//   המשמעות של 20 mA: התכווצות שרירים וקושי לשחרר, לא סף לפרפור חדרים. פרפור: מעשרות mA, לפי משך הזרם (IEC 60479, דרך emf-portal.org).
//   במודל אזור 4 מתחיל ב־T_DANGER = 20, פישוט מחמיר: בתקן הגבול תלוי במשך (כ־40 mA מעל 2 שניות, כ־50 mA בשנייה). גבול השחרור כאן 15 mA: להמחשה (בתרגול: "בערך 10 mA"),
//   כדי שהדוגמה של 12 V מהשיעור (12 mA: "מורגש, בדרך כלל לא מסוכן") תיפול באזור השני.
// - רגל לרגל ברטוב (230 Ω): להמחשה, באותו יחס כמו 1,000 → 460.

export type VoltId = '12dc' | '230ac' | '400dc' | '800dc';
export type PathId = 'hh' | 'hf' | 'ff';
export type Contact = 'poles' | 'chassis' | 'leak';

export const VOLTS: Record<VoltId, { u: number; ac: boolean; label: string; it: boolean; minusChassis: boolean }> = {
  '12dc': { u: 12, ac: false, label: '12 V DC', it: false, minusChassis: true }, // מצבר: המינוס מחובר לשלדה
  '230ac': { u: 230, ac: true, label: '230 V AC', it: false, minusChassis: false }, // כמו בשאלת הבחינה: רק מגע בשתי נקודות
  '400dc': { u: 400, ac: false, label: '400 V DC', it: true, minusChassis: false }, // סוללת הנעה: מערכת צפה
  '800dc': { u: 800, ac: false, label: '800 V DC', it: true, minusChassis: false },
};

export const PATHS: Record<PathId, { name: string; dry: number; wet: number; heart: boolean; hands: number; feet: number }> = {
  hh: { name: 'יד ליד', dry: 1000, wet: 460, heart: true, hands: 2, feet: 0 },
  hf: { name: 'יד לרגל', dry: 1000, wet: 460, heart: true, hands: 1, feet: 1 },
  ff: { name: 'רגל לרגל', dry: 500, wet: 230, heart: false, hands: 0, feet: 2 },
};

/** מתח גבוה ברכב (Voltage class B): מעל 60 V DC או מעל 30 V AC */
export const isHighVoltage = (u: number, ac: boolean) => (ac ? u > 30 : u > 60);

export const bodyR = (path: PathId, wet: boolean) => (wet ? PATHS[path].wet : PATHS[path].dry);

/** האזור בגרף הרגישות (1–4) לפי הזרם ב־mA. 0 = אין זרם */
export const T_PERCEIVE = 1, T_LETGO = 15, T_WARN = 20, T_DANGER = 20;
export function zone(mA: number): 0 | 1 | 2 | 3 | 4 {
  if (mA <= 0) return 0;
  if (mA < T_PERCEIVE) return 1;
  if (mA < T_LETGO) return 2;
  if (mA < T_DANGER) return 3;
  return 4;
}

export type Scenario = { volt: VoltId; path: PathId; wet: boolean; gloves: boolean; shoes: boolean; contact: Contact; tool?: number };
export type Result = { mA: number; R: number; closed: boolean; why: '' | 'no-circuit' | 'gloves' | 'shoes' };

/** אילו מצבי מגע אפשריים בכל מתח */
export const contactsFor = (v: VoltId): Contact[] => (VOLTS[v].it ? ['poles', 'chassis', 'leak'] : v === '12dc' ? ['poles', 'chassis'] : ['poles']);

export function current(s: Scenario): Result {
  const v = VOLTS[s.volt], p = PATHS[s.path];
  const R = bodyR(s.path, s.wet) + (s.tool ?? 0);
  const contact = contactsFor(s.volt).includes(s.contact) ? s.contact : 'poles';
  // מערכת צפה: קוטב אחד ושלדה לא סוגרים מעגל, אלא אם הקוטב השני כבר דולף לשלדה
  if (v.it && contact === 'chassis') return { mA: 0, R, closed: false, why: 'no-circuit' };
  // הגנה: כפפות בידוד חוסמות מסלול שעובר ביד, נעליים מבודדות חוסמות מסלול שעובר ברגל (בידוד תקין: הזרם זניח)
  if (s.gloves && p.hands > 0) return { mA: 0, R, closed: false, why: 'gloves' };
  if (s.shoes && p.feet > 0) return { mA: 0, R, closed: false, why: 'shoes' };
  return { mA: (v.u / R) * 1000, R, closed: true, why: '' };
}

/** סדר העזרה הראשונה לפי 737919/hv-hazards */
export const FIRST_AID = [
  'לא נוגעים בנפגע בידיים כל עוד הוא עלול להיות מחובר למתח',
  'מנתקים את מקור המתח, או מרחיקים אותו במוט החילוץ המבודד',
  'מזעיקים עזרה (מד"א 101)',
  'לא מגיב ולא נושם כרגיל: מתחילים עיסויי חזה, ומחברים דפיברילטור (AED) מיד כשהוא מגיע',
  'שולחים לבדיקה רפואית גם נפגע שנראה בסדר',
];
