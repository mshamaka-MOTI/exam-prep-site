// מודל המעבדה "הקמת מוסך" (garage-setup): שלבי רישיון עסק, מי אחראי על מה, בחירת מגרש,
// הצעת מחיר (פרטי חובה, חישוב, עדכון), סוגי חלקים ומספרים מהחוק. בלי DOM.
// כל עובדה כאן לקוחה מהשיעור 737001/garage-setup. המחירים והשעות בחישוב: להמחשה בלבד.

export type Rng = () => number;
export const rint = (a: number, b: number, rnd: Rng = Math.random) => a + Math.floor(rnd() * (b - a + 1));
export const anyOf = <T>(a: readonly T[], rnd: Rng = Math.random): T => a[Math.floor(rnd() * a.length)];
export function shuffle<T>(a: readonly T[], rnd: Rng = Math.random): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

// ---------- רישיון עסק ----------
export const LICENSE_STEPS = [
  'הגשת בקשה לרשות המקומית',
  'צירוף מסמכים: תשריטים, אישור כיבוי אש, אישורי בריאות ותברואה ואיכות הסביבה',
  'תשלום אגרה',
  'ביקורת של מפקחים',
] as const;
export const LICENSE_DELAYS = ['אי עמידה בתקנות בטיחות', 'ליקויים בתשתיות', 'מסמכים חסרים'] as const;

/** השלב שבא מיד אחרי שלב i (או null אם i הוא האחרון) */
export const nextStep = (i: number): number | null => (i >= 0 && i < LICENSE_STEPS.length - 1 ? i + 1 : null);

// ---------- מי אחראי ----------
export type Auth = 'local' | 'transport' | 'env' | 'labour';
export const AUTHS: Record<Auth, string> = {
  local: 'הרשות המקומית',
  transport: 'משרד התחבורה',
  env: 'המשרד להגנת הסביבה',
  labour: 'משרד העבודה',
};
export const AUTH_RULE: Record<Auth, string> = {
  local: 'הרשות המקומית נותנת רישיון עסק, אחרי אישורי כיבוי אש, בריאות וסביבה, אגרה וביקורת.',
  transport: 'משרד התחבורה נותן רישיון להפעלת מוסך לפי חוק רישוי שירותים ומקצועות בענף הרכב, ומפקח עליו.',
  env: 'המשרד להגנת הסביבה (היחידה לאיכות הסביבה ברשות המקומית) מאשר את בור מפריד השומנים.',
  labour: 'משרד העבודה אחראי על מתקני הרווחה לעובדים לפי פקודת הבטיחות בעבודה.',
};
export type AuthItem = { t: string; auth: Auth };
export const AUTH_ITEMS: AuthItem[] = [
  { t: 'רישיון עסק למוסך', auth: 'local' },
  { t: 'רישיון להפעלת מוסך (תיקון רכבים)', auth: 'transport' },
  { t: 'רישיון למוסך נייד', auth: 'transport' },
  { t: 'רישיון למוסך מומחה בתוצר מסוים', auth: 'transport' },
  { t: 'דרישה לקבל העתקים של הצעות מחיר וחשבוניות', auth: 'transport' },
  { t: 'אישור רשמי לבור מפריד השומנים', auth: 'env' },
  { t: 'שירותים, מקלחות, חדר הלבשה וחדר אוכל לעובדים', auth: 'labour' },
  { t: 'ארון עזרה ראשונה וכיורים לרחיצת ידיים לעובדים', auth: 'labour' },
];

// ---------- בחירת מגרש ----------
export type Crit = { id: string; name: string; good: string; bad: string; why: string };
export const CRITERIA: Crit[] = [
  { id: 'access', name: 'נגישות', good: 'מגרש פינתי: נכנסים מרחוב אחד ויוצאים לשני', bad: 'רחוב ללא מוצא: כניסה ויציאה מאותו פתח צר', why: 'נגישות: צריך כיווני גישה נוחים, ועדיף כניסה מצד אחד ויציאה מהשני.' },
  { id: 'customers', name: 'לקוחות ותחרות', good: 'הרבה רכבים באזור, ומעט מוסכים קרובים', bad: 'מעט לקוחות באזור, ושלושה מוסכים באותו רחוב', why: 'קרבה ללקוחות ותחרות: מוסך צריך לקוחות קרובים, ותחרות צפופה פוגעת בהכנסה.' },
  { id: 'permits', name: 'היתרים ותשתיות', good: 'ייעוד הקרקע מתאים למוסך, ויש חשמל וחיבור לביוב', bad: 'ייעוד הקרקע לא מתאים למוסך, ואין חיבור לביוב', why: 'היתרים ותשתיות: בלי ייעוד קרקע מתאים, חשמל וביוב אי אפשר להקים מוסך.' },
  { id: 'facing', name: 'כיוון המבנה', good: 'פתח המבנה פונה לצפון', bad: 'פתח המבנה פונה לדרום, לשמש הישירה', why: 'כיוון המבנה: עדיף פתח לצפון, עם פחות שמש ישירה וחום, ותאורה טבעית נוחה.' },
  { id: 'env', name: 'סביבה', good: 'אין בקרבת מקום מפעלים שיוצרים אבק ורעש', bad: 'צמוד למפעל שמעלה אבק ורעש', why: 'סביבה: מתרחקים ממפעלים שיוצרים אבק ורעש.' },
  { id: 'size', name: 'גודל ועלות', good: 'שטח שמספיק לעמדות ולחניה, בשכירות סבירה', bad: 'שטח קטן מדי לחניית הרכבים שממתינים, בשכירות גבוהה', why: 'גודל הנכס ועלות השכירות: צריך מקום לעמדות ולחניה, במחיר שהעסק יכול לשאת.' },
];
export type Lot = { name: string; flaw: Crit | null; lines: string[] };
export const LOT_NAMES = ['מגרש א', 'מגרש ב', 'מגרש ג'] as const;

/** שלושה מגרשים: אחד טוב בכל הקריטריונים, ולכל אחד מהאחרים פגם אחד. best = האינדקס של הטוב */
export function makeLots(rnd: Rng = Math.random): { lots: Lot[]; best: number } {
  const [f1, f2] = shuffle(CRITERIA, rnd);
  const kinds: (Crit | null)[] = shuffle([null, f1, f2], rnd);
  // לכל מגרש שלוש שורות. המגרש הטוב מראה את הצד הטוב של שני הפגמים, כדי שאפשר להשוות
  const rest = CRITERIA.filter((c) => c !== f1 && c !== f2);
  const lots = kinds.map((flaw, i) => {
    const lines = flaw
      ? shuffle([flaw.bad, ...shuffle(rest, rnd).slice(0, 2).map((g) => g.good)], rnd)
      : shuffle([f1.good, f2.good, anyOf(rest, rnd).good], rnd);
    return { name: LOT_NAMES[i], flaw, lines };
  });
  return { lots, best: kinds.indexOf(null) };
}

// ---------- הצעת מחיר ----------
export const QUOTE_REQUIRED = [
  'הפעולות שיבוצעו ברכב',
  'שעות העבודה הצפויות',
  'החלקים (מוצרי התעבורה) שיורכבו',
  'היקף האחריות לחלקים ולעבודה',
  'פירוט התשלומים',
] as const;
/** פרטים שלא נמצאים ברשימת החובה שבשיעור */
export const QUOTE_EXTRA = [
  'שם הספק שממנו נקנו החלקים',
  'שעות הפתיחה של המוסך',
  'מספר העובדים במוסך',
  'שם המכונאי שיבצע את העבודה',
] as const;

/** שעות לחיוב: הערכת המוסך, אבל לא יותר משעות היצרן (סעיף 139: הן הזמן המרבי) */
export const billHours = (estimate: number, maker: number) => Math.min(estimate, maker);
export const quoteTotal = (estimate: number, maker: number, rate: number, parts: number) =>
  billHours(estimate, maker) * rate + parts;

export type QuoteCase = { job: string; maker: number; estimate: number; rate: number; parts: number };
export const JOBS = ['החלפת רצועת תזמון', 'החלפת רפידות ודסקיות בלם', 'החלפת משאבת מים', 'החלפת מצמד'] as const;
export function makeQuote(rnd: Rng = Math.random): QuoteCase {
  const maker = rint(2, 8, rnd) / 2; // 1–4 שעות בחצאי שעה
  const over = rnd() < 0.7; // לרוב המכונאי מעריך יותר מהיצרן
  const estimate = over ? maker + rint(1, 3, rnd) / 2 : Math.max(0.5, maker - 0.5);
  return { job: anyOf(JOBS, rnd), maker, estimate, rate: rint(10, 18, rnd) * 25, parts: rint(4, 30, rnd) * 50 };
}

// ---------- סוגי חלקים ----------
export type PartKind = 'orig' | 'alt' | 'refurb' | 'no';
export const PART_KIND: Record<PartKind, string> = {
  orig: 'מקורי',
  alt: 'חליפי',
  refurb: 'משופץ',
  no: 'אסור להתקין',
};
export const PART_RULE: Record<PartKind, string> = {
  orig: 'מקורי = מיצרן הרכב.',
  alt: 'חליפי = מיצרן אחר, ועומד בתקן.',
  refurb: 'משופץ = משומש שעבר עיבוד ובדיקה והוכשר לשימוש.',
  no: 'אסור להתקין ברכב חלק שלא מתאים לדגם הרכב (סעיף 133).',
};
export const PARTS: { t: string; kind: PartKind }[] = [
  { t: 'מסנן שמן שיוצר בידי יצרן הרכב', kind: 'orig' },
  { t: 'מסנן אוויר של יצרן הרכב, באריזה שלו', kind: 'orig' },
  { t: 'רפידות בלם של יצרן אחר, שעומדות בתקן', kind: 'alt' },
  { t: 'מצמד של יצרן אחר, שעומד בתקן', kind: 'alt' },
  { t: 'אלטרנטור משומש שעבר עיבוד ובדיקה, והוכשר לשימוש', kind: 'refurb' },
  { t: 'מתנע משומש ששופץ ונבדק', kind: 'refurb' },
  { t: 'משאבת מים של דגם אחר, שלא מתאימה לדגם הרכב', kind: 'no' },
];

// ---------- מספרים מהחוק ----------
export type LawNum = { q: string; a: number; unit: string; why: string };
export const LAW_NUMS: LawNum[] = [
  { q: 'כמה זמן שומרים את הצעות המחיר, כולל העדכונים?', a: 1, unit: 'שנים', why: 'שומרים את הצעות המחיר והעדכונים <bdi dir="ltr">1</bdi> שנה מיום שניתנו.' },
  { q: 'המנהל במשרד התחבורה דרש העתקים של הצעות מחיר וחשבוניות. תוך כמה ימים מעבירים?', a: 7, unit: 'ימים', why: 'מעבירים את ההעתקים תוך <bdi dir="ltr">7</bdi> ימים מהדרישה.' },
  { q: 'המנהל המקצועי נעדר. מעל כמה ימים בשנה המוסך לא נותן שירות?', a: 60, unit: 'ימים', why: 'אם המנהל המקצועי נעדר יותר מ־<bdi dir="ltr">60</bdi> יום בשנה, המוסך לא נותן שירות.' },
  { q: 'כמה שנות ניסיון במוסך צריך ממלא מקום של המנהל המקצועי, לפחות?', a: 5, unit: 'שנים', why: 'ממלא מקום צריך תעודת מקצוע, <bdi dir="ltr">5</bdi> שנות ניסיון לפחות במוסך, והצהרה של המנהל המקצועי.' },
  { q: 'כמה ממלאי מקום למנהל המקצועי צריך לפחות כדי לקבל רישיון מוסך?', a: 1, unit: 'ממלאי מקום', why: 'אחד מתנאי הרישיון: ממלא מקום <bdi dir="ltr">1</bdi> לפחות, מבין העובדים.' },
  { q: 'כמה פרטים חייבים להופיע בשלט המוסך (במוסך מומחה)?', a: 4, unit: 'פרטים', why: 'בשלט: שם ומספר רישיון, סוג המוסך, התוצר (במוסך מומחה) ומחיר כולל לשעת עבודה. סך הכול <bdi dir="ltr">4</bdi>.' },
];

// ---------- כיוון המבנה ----------
export const DIRS = ['צפון', 'מזרח', 'דרום', 'מערב'] as const;
/** פתחים בציור: 0 למעלה, 1 ימין, 2 למטה, 3 שמאל. north = הפתח שהחץ מצביע אליו (סיבוב החץ / 90) */
export const northDoor = (rotDeg: number) => (((Math.round(rotDeg / 90) % 4) + 4) % 4);
/** לאיזה כיוון פונה פתח d כשהצפון בפתח n (בכיוון השעון: צפון, מזרח, דרום, מערב) */
export const doorFacing = (d: number, n: number) => DIRS[(((d - n) % 4) + 4) % 4];

// ---------- אזורי המוסך (לחיפוש ולמצב חופשי) ----------
export type Zone = { name: string; what: string };
export const ZONES: Record<string, Zone> = {
  welfare: { name: 'מתקני רווחה', what: 'שירותים, מקלחות, חדר הלבשה, חדר אוכל, כיורים וארון עזרה ראשונה, לפי פקודת הבטיחות בעבודה (משרד העבודה)' },
  hazmat: { name: 'אחסון חומרים מסוכנים', what: 'שמנים, דלק ונוזלים. עומדים בתוך מאצרה, אגן שתופס דליפה ממכלים, עם אוורור ומטף' },
  store: { name: 'מחסן חלקים', what: 'קרוב לעמדות העבודה, עם בקרת מלאי' },
  office: { name: 'משרד ואזור לקוחות', what: 'מופרד מאזור העבודה, בגלל רעש, אדים ובטיחות' },
  reception: { name: 'קבלת רכבים', what: 'קרוב לכניסה, חניה לרכבים שממתינים, דלפק ללקוח' },
  bays: { name: 'עמדות עבודה', what: 'מעמדי הרמה, מרווח סביב הרכב, תאורה טובה, ויניקת גזי פליטה בעמדות שבהן המנוע עובד (CO, גז רעיל בלי ריח)' },
  drain: { name: 'ניקוז הרצפה', what: 'אוסף את המים מהרצפה ומוביל אותם לבור מפריד השומנים. אסור לשפוך אליו נוזל קירור או נוזל בלמים' },
  separator: { name: 'בור מפריד שומנים', what: 'מתקן על צנרת הביוב בין המוסך לביוב העירוני. מונע מעבר של שמנים לביוב. מאשר: המשרד להגנת הסביבה' },
  sewer: { name: 'ביוב עירוני', what: 'צנרת העירייה. שמן לא אמור להגיע אליה' },
};
