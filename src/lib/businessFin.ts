// מודל המעבדה "ניהול עסקי" (737001/business): נקודת איזון, פחת, תשומות ותפוקות,
// ומאגרי התרחישים (צורת התאגדות, מאזן או רווח והפסד, הוצאה קבועה או משתנה). בלי DOM.
// כל החישובים כמו בשיעור: תרומה לשעה = מחיר − הוצאה משתנה; נקודת איזון = קבועות ÷ תרומה.

export const contribution = (price: number, varCost: number) => price - varCost;

/** נקודת האיזון בשעות עבודה: ההכנסות שוות להוצאות. */
export function breakEven(fixed: number, price: number, varCost: number) {
  const c = contribution(price, varCost);
  return c > 0 ? fixed / c : Infinity;
}

/** רווח (חיובי) או הפסד (שלילי) כשמוכרים hours שעות. */
export const profitAt = (fixed: number, price: number, varCost: number, hours: number) =>
  hours * contribution(price, varCost) - fixed;

export const revenueAt = (price: number, hours: number) => price * hours;
export const totalCostAt = (fixed: number, varCost: number, hours: number) => fixed + varCost * hours;

/** פחת שנתי בשיטת הקו הישר: מחיר הנכס מתחלק שווה על שנות השימוש. */
export const annualDep = (cost: number, life: number) => cost / life;

/** ערך הנכס במאזן אחרי year שנים (לא יורד מתחת לאפס). */
export const bookValue = (cost: number, life: number, year: number) =>
  Math.max(0, cost - annualDep(cost, life) * Math.min(year, life));

export type IoState = 'profit' | 'loss' | 'even';
/** תשומות מול תפוקות: תשומות גדולות מהתפוקות = לא רווחי. */
export const ioState = (inputs: number, outputs: number): IoState =>
  outputs > inputs ? 'profit' : outputs < inputs ? 'loss' : 'even';

// ---- מחוללי מספרים "עגולים" למשימות (rnd מוחלף בבדיקות) ----
type Rnd = () => number;
const pickFrom = <T>(a: readonly T[], rnd: Rnd) => a[Math.floor(rnd() * a.length)];

export type BeCase = { fixed: number; price: number; varCost: number; be: number };
/** מקרה נקודת איזון עם תשובה שלמה: קבועות = שעות × תרומה. */
export function genBe(rnd: Rnd = Math.random): BeCase {
  const varCost = pickFrom([50, 80, 100, 120], rnd);
  const c = pickFrom([100, 150, 200, 250], rnd);
  const be = pickFrom([160, 180, 200, 240, 250, 280, 300, 320, 360, 400], rnd);
  return { fixed: be * c, price: varCost + c, varCost, be };
}

export type DepCase = { cost: number; life: number; annual: number };
/** מקרה פחת (באלפי ₪): מחיר שמתחלק בדיוק בשנות השימוש. */
export function genDep(rnd: Rnd = Math.random): DepCase {
  const life = pickFrom([4, 5, 6, 8, 10], rnd);
  const annual = pickFrom([5, 6, 8, 10, 12, 15, 20, 25], rnd);
  return { cost: annual * life, life, annual };
}

// ---- מאגרי תרחישים ----
export type Form = 'osek' | 'co';
export type FormCase = { t: string; ans: Form; osek: string; co: string };
export const FORM_CASES: FormCase[] = [
  {
    t: 'מכונאי פותח לבד מוסך קטן. הוא רוצה הקמה זולה ודיווח פשוט, ולא מתכנן הלוואות גדולות.',
    ans: 'osek',
    osek: 'נכון. עוסק מורשה: הקמה פשוטה וזולה ודיווח פשוט. בלי חובות גדולים, הסיכון לנכסים הפרטיים קטן.',
    co: 'לא מתאים. חברה בע"מ דורשת עורך דין, רואה חשבון, אגרת רשם החברות ודוחות שנתיים. זה יקר מדי למה שהוא צריך.',
  },
  {
    t: 'שלושה שותפים רוצים להכניס משקיע שיקנה חלק מהעסק, ובעתיד אולי למכור את חלקם.',
    ans: 'co',
    osek: 'לא מתאים. בעוסק מורשה קשה לגייס הון, ואין מניות שאפשר למכור.',
    co: 'נכון. בחברה בע"מ אפשר לגייס הון ולהעביר מניות: המשקיע קונה מניות.',
  },
  {
    t: 'בעל מוסך לוקח הלוואה גדולה לציוד. הוא רוצה שהבית הפרטי שלו לא ייפגע אם העסק ייכשל.',
    ans: 'co',
    osek: 'לא מתאים. בעוסק מורשה אין הפרדה: חובות העסק נופלים גם על הנכסים הפרטיים, כולל הבית.',
    co: 'נכון. בחברה בע"מ יש הפרדה בין נכסי החברה לנכסים הפרטיים. אחריות בעלי המניות מוגבלת.',
  },
  {
    t: 'חשמלאי רכב נייד עובד לבד. הוא רוצה לחסוך בעורך דין, ברואה חשבון ובאגרה שנתית.',
    ans: 'osek',
    osek: 'נכון. עוסק מורשה פותחים בפשטות, בלי אגרת רשם החברות ובלי אגרה שנתית.',
    co: 'לא מתאים. בדיוק את ההוצאות האלה חברה בע"מ דורשת: עורך דין, רואה חשבון, אגרה ודוחות שנתיים.',
  },
  {
    t: 'בעל עסק קטן רוצה לשלם מס הכנסה כיחיד, ולא לשלם פעמיים: מס חברות ואחר כך מס על דיבידנד.',
    ans: 'osek',
    osek: 'נכון. עוסק מורשה משלם מס הכנסה כיחיד, בלי "כפל מס".',
    co: 'לא מתאים. בחברה בע"מ יש "כפל מס": מס חברות, ואחר כך מס על הדיבידנד לבעלי המניות.',
  },
  {
    t: 'רשת מוסכים מתכננת לפתוח סניפים ולגייס כסף ממשקיעים. היא מוכנה לשלם על ניהול ודיווח.',
    ans: 'co',
    osek: 'לא מתאים. עוסק מורשה מתאים לעסק פשוט. קשה לגייס בו הון ממשקיעים.',
    co: 'נכון. חברה בע"מ: גיוס הון, העברת מניות ואחריות מוגבלת. עלויות הניהול והדיווח הן המחיר.',
  },
];

export type Stmt = 'bs' | 'pl';
export type StmtItem = { t: string; ans: Stmt; why: string };
export const STMT_ITEMS: StmtItem[] = [
  { t: 'ערך מעמדי ההרמה ביום 31.12', ans: 'bs', why: 'זה נכס, ונמדד ביום אחד. נכסים נמצאים במאזן, צילום של רגע מסוים.' },
  { t: 'ההכנסות מטיפולים ותיקונים במשך השנה', ans: 'pl', why: 'הכנסות לאורך תקופה. דוח רווח והפסד מראה הכנסות פחות הוצאות בתקופה.' },
  { t: 'יתרת ההלוואה מהבנק שעוד לא הוחזרה, נכון להיום', ans: 'bs', why: 'זו התחייבות במועד מסוים. התחייבויות נמצאות במאזן.' },
  { t: 'הוצאות החלקים והשמנים ברבעון האחרון', ans: 'pl', why: 'הוצאה לאורך תקופה (רבעון). היא נכנסת לדוח רווח והפסד.' },
  { t: 'ההון של הבעלים ביום סגירת הדוחות', ans: 'bs', why: 'הון במועד מסוים. המאזן מראה נכסים, התחייבויות והון.' },
  { t: 'דמי השכירות ששולמו במשך השנה', ans: 'pl', why: 'הוצאה של תקופה (שנה). היא מקטינה את הרווח בדוח רווח והפסד.' },
  { t: 'הכסף בבנק ביום 31.12', ans: 'bs', why: 'נכס ביום אחד. המאזן הוא צילום של רגע.' },
  { t: 'הפחת של הציוד השנה, שנרשם כהוצאה', ans: 'pl', why: 'פחת נרשם כהוצאה בדוח רווח והפסד ומקטין את הרווח. (במאזן רואים רק את ערך הנכס שירד.)' },
];

export type CostKind = 'fixed' | 'var';
export type CostItem = { t: string; ans: CostKind };
export const COST_ITEMS: CostItem[] = [
  { t: 'שכירות המבנה', ans: 'fixed' },
  { t: 'ביטוח המוסך', ans: 'fixed' },
  { t: 'משכורות בסיס', ans: 'fixed' },
  { t: 'פחת ציוד', ans: 'fixed' },
  { t: 'חלקי חילוף', ans: 'var' },
  { t: 'שמנים', ans: 'var' },
  { t: 'חומרי ניקוי', ans: 'var' },
  { t: 'עמלות', ans: 'var' },
];
