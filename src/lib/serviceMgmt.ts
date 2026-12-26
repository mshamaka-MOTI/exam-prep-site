// מודל למעבדת "ניהול מרכז שירות" (שיעור 737001/people-management). בלי DOM.
// מטריצת דחוף־חשוב, תכנון יום עם מרווח, פרקי התוכנית העסקית, מאזן בוחן, גיוס והדרכה, הרצברג.
// כל העובדות לפי השיעור. מספרי השעות ויתרות החשבונות האקראיות להמחשה בלבד.

// ---------- מטריצת דחוף־חשוב (אייזנהאואר) ----------
export type QuadId = 'do' | 'plan' | 'deleg' | 'drop';
export const QUADS: Record<QuadId, { urgent: boolean; important: boolean; action: string; ex: string[] }> = {
  do: { urgent: true, important: true, action: 'עושים עכשיו', ex: ['רכב לקוח שמחכה', 'תקלת בטיחות'] },
  plan: { urgent: false, important: true, action: 'מתכננים', ex: ['הדרכה, תחזוקת ציוד', 'תוכנית שיווק'] },
  deleg: { urgent: true, important: false, action: 'מאצילים', ex: ['הזמנת חלקים שגרתית', 'טלפונים'] },
  drop: { urgent: false, important: false, action: 'מבטלים או דוחים', ex: ['שיחות ארוכות', 'דואר אלקטרוני לא נחוץ'] },
};
export const quadOf = (urgent: boolean, important: boolean): QuadId =>
  important ? (urgent ? 'do' : 'plan') : urgent ? 'deleg' : 'drop';

// משימות לדוגמה מהשיעור (ועוד כמה באותה רוח), עם סיבה קצרה
export type MxItem = { t: string; urgent: boolean; important: boolean; why: string };
export const MX_ITEMS: MxItem[] = [
  { t: 'רכב של לקוח מחכה על המתקן', urgent: true, important: true, why: 'הלקוח מחכה עכשיו, וזה ליבת העבודה של המוסך.' },
  { t: 'תקלת בטיחות במתקן הרמה', urgent: true, important: true, why: 'בטיחות לא מחכה: יש סכנה ממשית לעובדים.' },
  { t: 'הדרכת עובדים על רכב חשמלי', urgent: false, important: true, why: 'חשוב מאוד לעתיד, אבל אף אחד לא מחכה לזה היום.' },
  { t: 'תחזוקה תקופתית לציוד', urgent: false, important: true, why: 'מונעת תקלות בעתיד, אבל אפשר לקבוע לה מועד.' },
  { t: 'הכנת תוכנית שיווק לשנה הבאה', urgent: false, important: true, why: 'בונה את העסק לטווח ארוך, בלי לחץ של היום.' },
  { t: 'הזמנת חלקים שגרתית מהספק', urgent: true, important: false, why: 'צריך לעשות היום, אבל עובד אחר יכול לבצע.' },
  { t: 'מענה לטלפונים של ספקים', urgent: true, important: false, why: 'דורש תגובה מהירה, אבל לא מחייב את המנהל עצמו.' },
  { t: 'שיחה ארוכה עם סוכן מכירות', urgent: false, important: false, why: 'לא דחופה ולא מקדמת את המוסך.' },
  { t: 'קריאת דואר אלקטרוני לא נחוץ', urgent: false, important: false, why: 'לא דחוף ולא חשוב: גוזל זמן.' },
];

// ---------- תכנון יום עבודה ----------
// מרווח לתקלות לא צפויות: לפי השיעור בערך 15–20% מהזמן
export const MARGIN_MIN = 15, MARGIN_MAX = 20;
export const availableHours = (techs: number, hours: number) => Math.max(0, techs) * Math.max(0, hours);
// כמה שעות תקן משבצים כשמשאירים marginPct אחוז מהזמן פנוי
export const plannedHours = (available: number, marginPct: number) => available * (1 - marginPct / 100);
export function dayPlan(techs: number, hours: number, marginPct: number, wasteH: number) {
  const available = availableHours(techs, hours);
  const plan = plannedHours(available, marginPct);
  const margin = available - plan;
  const waste = Math.max(0, wasteH);
  return { available, plan, margin, waste, left: margin - waste, overflow: Math.max(0, waste - margin) };
}

export const TIME_WASTERS = ['חיפוש כלים וחלקים', 'המתנה לאישור לקוח', 'הפרעות באמצע עבודה', 'ישיבות בלי מטרה', 'עבודה חוזרת על תיקון'];
// דברים שמופיעים בשיעור כפעולות טובות, ולא כגוזלי זמן
export const NOT_WASTERS = ['ישיבת בוקר קצרה לחלוקת תפקידים', 'בדיקה לפני מסירה בידי אדם נוסף', 'עבודה לפי רשימת בדיקה', 'שיתוף ידע בתקלה קשה'];

// ---------- תוכנית עסקית ----------
export type BpId = 'exec' | 'desc' | 'market' | 'services' | 'mkt' | 'ops' | 'staff' | 'fin' | 'risk';
export const BP_CHAPTERS: { id: BpId; name: string; what: string }[] = [
  { id: 'exec', name: 'תקציר מנהלים', what: 'העסק בכמה שורות: שירות, לקוחות, השקעה, רווח' },
  { id: 'desc', name: 'תיאור העסק', what: 'סוג המוסך, רישיון, מיקום, צורת התאגדות' },
  { id: 'market', name: 'ניתוח שוק', what: 'רכבים באזור, מתחרים, מחירים, מגמות' },
  { id: 'services', name: 'שירותים ומחירים', what: 'מה מציעים, מחיר שעת עבודה, מה מייחד' },
  { id: 'mkt', name: 'שיווק', what: 'ציי רכב, חברות ליסינג, אתר, המלצות' },
  { id: 'ops', name: 'תפעול', what: 'שטח, עמדות, ציוד, ספקים, שעות פעילות' },
  { id: 'staff', name: 'כוח אדם', what: 'תקן עובדים, מנהל מקצועי, שכר, הדרכה' },
  { id: 'fin', name: 'תוכנית כספית', what: 'השקעה, הוצאות, הכנסות, נקודת איזון, תזרים' },
  { id: 'risk', name: 'סיכונים', what: 'מה יכול להשתבש ומה עושים' },
];
export const BP_ITEMS: { t: string; ch: BpId }[] = [
  { t: 'נקודת האיזון של המוסך', ch: 'fin' },
  { t: 'תזרים מזומנים לשלוש עד חמש שנים', ch: 'fin' },
  { t: 'ההשקעה הראשונית בציוד ובשיפוץ', ch: 'fin' },
  { t: 'כמה מוסכים מתחרים יש באזור', ch: 'market' },
  { t: 'מגמת הרכב החשמלי באזור', ch: 'market' },
  { t: 'מחיר שעת עבודה במוסך', ch: 'services' },
  { t: 'מי יהיה המנהל המקצועי', ch: 'staff' },
  { t: 'כמה טכנאים צריך ומה השכר', ch: 'staff' },
  { t: 'כמה עמדות ומתקני הרמה יהיו', ch: 'ops' },
  { t: 'שעות הפעילות והספקים', ch: 'ops' },
  { t: 'הסכם שירות עם חברת ליסינג', ch: 'mkt' },
  { t: 'צורת ההתאגדות של העסק', ch: 'desc' },
  { t: 'מה עושים אם נפתח מתחרה חדש', ch: 'risk' },
  { t: 'מחסור בטכנאים בשוק', ch: 'risk' },
  { t: 'העסק כולו בכמה שורות למשקיע', ch: 'exec' },
];

// ---------- מאזן בוחן ----------
export type Side = 'd' | 'c'; // חובה / זכות
export type Acct = { name: string; side: Side; amount: number };
// הדוגמה מהשיעור (מוסך קטן, בשקלים): 385,000 בכל צד
export const LESSON_TB: Acct[] = [
  { name: 'קופה ובנק', side: 'd', amount: 40000 },
  { name: 'ציוד', side: 'd', amount: 120000 },
  { name: 'מלאי חלקים', side: 'd', amount: 30000 },
  { name: 'לקוחות', side: 'd', amount: 15000 },
  { name: 'ספקים', side: 'c', amount: 25000 },
  { name: 'הלוואה מהבנק', side: 'c', amount: 80000 },
  { name: 'הון בעלים', side: 'c', amount: 70000 },
  { name: 'הכנסות', side: 'c', amount: 210000 },
  { name: 'הוצאות שכר', side: 'd', amount: 130000 },
  { name: 'שכירות וחשמל', side: 'd', amount: 50000 },
];
export const EQUITY = 6; // השורה שמאזנת במאזן אקראי
export function totals(tb: Acct[]) {
  let debit = 0, credit = 0;
  for (const a of tb) a.side === 'd' ? (debit += a.amount) : (credit += a.amount);
  return { debit, credit, diff: debit - credit, balanced: Math.abs(debit - credit) < 0.5 };
}
// היתרה שחייבת להיות בשורה i כדי שהמאזן יתאזן
export function missingAmount(tb: Acct[], i: number) {
  const rest = tb.filter((_, k) => k !== i);
  const t = totals(rest);
  return tb[i].side === 'd' ? t.credit - t.debit : t.debit - t.credit;
}
// מאזן אקראי סביב הדוגמה (כפולות של 1,000), והון הבעלים משלים לאיזון
export function randomTB(rnd: () => number = Math.random): Acct[] {
  const tb = LESSON_TB.map((a) => ({ ...a, amount: Math.max(1000, Math.round((a.amount * (0.6 + 0.8 * rnd())) / 1000) * 1000) }));
  tb[EQUITY].amount = 0;
  const m = missingAmount(tb, EQUITY);
  if (m < 10000) { tb[0].amount += 10000 - m; } // שומרים הון חיובי
  tb[EQUITY].amount = missingAmount(tb, EQUITY);
  return tb;
}

// טעויות רישום: האם מאזן הבוחן מגלה אותן?
export type ErrKind = 'one-side' | 'amount' | 'not-recorded' | 'wrong-account';
export const ERRORS: Record<ErrKind, { t: string; shows: boolean; why: string }> = {
  'one-side': { t: 'נרשם רק בצד אחד', shows: true, why: 'רישום בצד אחד בלבד מוסיף לחובה ולא לזכות (או להפך), ולכן הסכומים לא שווים.' },
  amount: { t: 'סכום שגוי בצד אחד', shows: true, why: 'בצד אחד נרשם סכום אחר מהצד השני, ולכן נוצר הפרש בין החובה לזכות.' },
  'not-recorded': { t: 'לא נרשם בכלל', shows: false, why: 'פעולה שלא נרשמה לא משנה אף צד, ולכן המאזן נשאר מאוזן. צריך בקרה נוספת.' },
  'wrong-account': { t: 'נרשם בשני הצדדים, אבל לחשבון הלא נכון', shows: false, why: 'אותו סכום נכנס לחובה ולזכות, רק בחשבון אחר. הסכומים שווים, והטעות לא מתגלה.' },
};
// מחזיר מאזן אחרי הטעות ואת השורה שהשתנתה (-1 אם אין שינוי נראה)
export function applyError(tb: Acct[], kind: ErrKind, amount: number): { tb: Acct[]; row: number } {
  const out = tb.map((a) => ({ ...a }));
  if (kind === 'one-side') { out[1].amount += amount; return { tb: out, row: 1 }; } // קניית ציוד: רק בחובה
  if (kind === 'amount') { out[7].amount += amount; return { tb: out, row: 7 }; } // הכנסה נרשמה בסכום גדול מדי בזכות
  if (kind === 'wrong-account') { out[9].amount += amount; out[8].amount -= amount; return { tb: out, row: 9 }; } // שכר נרשם כשכירות
  return { tb: out, row: -1 };
}

// ---------- עובדים והדרכה ----------
export const RECRUIT_STEPS = [
  { name: 'הגדרת תפקיד', sub: 'מה יעשה, הכשרה, רישיונות, שכר' },
  { name: 'מקורות גיוס', sub: 'מכללות, המלצות, אתרי דרושים' },
  { name: 'סינון וראיון', sub: 'ראיון מובנה, מבחן מעשי, ממליצים' },
  { name: 'קבלה', sub: 'הודעה בכתב, תקופת ניסיון, תיק עובד' },
  { name: 'קליטה', sub: 'צוות ונהלים, בטיחות, חונך' },
];
export const TRAIN_STEPS = [
  { name: 'זיהוי צורך', sub: 'תקלות חוזרות, טכנולוגיה חדשה, חוק' },
  { name: 'תכנון', sub: 'מטרה, משתתפים, מועד, עלות' },
  { name: 'ביצוע', sub: 'עם תרגול מעשי, לא רק הרצאה' },
  { name: 'הערכה', sub: 'מבחן, צפייה בעבודה, שינוי במדדים' },
];

export const HYGIENE = ['שכר', 'תנאי עבודה', 'יחס הוגן'];
export const MOTIVATORS = ['הכרה', 'אחריות', 'התפתחות', 'עבודה מעניינת'];
export const herzbergOf = (f: string): 'hyg' | 'mot' | null => (HYGIENE.includes(f) ? 'hyg' : MOTIVATORS.includes(f) ? 'mot' : null);
