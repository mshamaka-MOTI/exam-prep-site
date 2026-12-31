import type { IndexBranch } from './topic-index/types.ts';
import { ENGINE } from './topic-index/engine.ts';
import { VEHICLE } from './topic-index/vehicle.ts';
import { ELECTRIC } from './topic-index/electric.ts';
import { SCIENCE } from './topic-index/science.ts';

export type { IndexBranch, IndexTopic } from './topic-index/types.ts';

// העץ עצמו מחולק לקבצים לפי תחום בתיקייה topic-index, וההסבר איך מוסיפים נושא: topic-index/types.ts.
// שיעור או מעבדה חדשים שלא שובצו מופיעים לבד בענף "עוד" (src/lib/topic-tree.ts), כך שדבר לא נעלם.
// הבדיקה tests/topic-index.test.ts מוודאת שכל הפניה קיימת.
export const TOPIC_INDEX: IndexBranch[] = [...ENGINE, ...VEHICLE, ...ELECTRIC, ...SCIENCE];

export const OTHER_BRANCH = { id: 'other', title: 'עוד שיעורים', blurb: 'שיעורים ואנימציות שעוד לא שובצו באינדקס.' };

// מקורות הסעיפים. group: שם התוכנית כמו שמוצג לסטודנט. unit: "פרק" במה"ט, "סעיף" במשרד החינוך
type Unit = 'פרק' | 'סעיף';
type Source = { group: string; course: string; unit: Unit; url: string };
const from = (group: string, unit: Unit, url: string, courses: Record<string, string>) =>
  Object.fromEntries(Object.entries(courses).map(([k, course]) => [k, { group, course, unit, url } as Source]));

export const SOURCES: Record<string, Source> = {
  ...from('מה"ט, הנדסאי רכב', 'פרק', 'https://www.gov.il/BlobFolder/guide/vehicle-engineering/he/mahat_curriculum_vehicle-engineering-curriculum.pdf',
    { mE: 'תורת המנוע', mV: 'תורת הרכב', mL: 'מערכות חשמל ואלקטרוניקה ברכב', mD: 'אבחון תקלות במנוע וברכב', mH: 'רכב היברידי וחשמלי' }),
  ...from('יישומי אוטוטק, כיתה יג', 'סעיף', '/docs/syllabus-13-autotech-applications.pdf',
    { a13s: 'הנדסת מערכות הרכב', a13d: 'מערכות סיוע לנהג', a13e: 'מנועים', a13t: 'העברת הכוח', a13h: 'רכב היברידי וחשמלי', a13c: 'תקשורת וסייבר', a13l: 'מערכות חשמל' }),
  ...from('יישומי אוטוטק, כיתה יד', 'סעיף', '/docs/syllabus-14-autotech-applications.pdf',
    { a14s: 'הנדסת מערכות הרכב', a14d: 'מערכות סיוע לנהג', a14e: 'מנועים', a14t: 'העברת הכוח', a14h: 'רכב היברידי וחשמלי', a14c: 'תקשורת וסייבר', a14l: 'מערכות חשמל' }),
  ...from('מדעי התחבורה, כיתה יג', 'סעיף', '/docs/syllabus-13-transport-science.pdf',
    { t13m: 'תשתיות לתחבורה חכמה', t13p: 'פיזיקה', t13h: 'תרמודינמיקה', t13c: 'כימיה וחומרים', t13y: 'הנדסה אוטומוטיבית', t13e: 'חשמל ואלקטרוניקה', t13n: 'אנגלית טכנית', t13g: 'ניהול מרכז שירות' }),
  ...from('מדעי התחבורה, כיתה יד', 'סעיף', '/docs/syllabus-14-transport-science.pdf',
    { t14m: 'תשתיות לתחבורה חכמה', t14p: 'פיזיקה', t14h: 'תרמודינמיקה', t14c: 'כימיה וחומרים', t14y: 'הנדסה אוטומוטיבית', t14b: 'בקרה', t14e: 'חשמל ואלקטרוניקה', t14n: 'אנגלית טכנית', t14g: 'ניהול מרכז שירות' }),
  ...from('הנדסת אוטוטק (3792)', 'סעיף', 'https://meyda.education.gov.il/files/Pop/0files/advanced-transportation/Curriculum-3792.pdf',
    { x92s: 'הנדסת מערכות הרכב', x92d: 'בטיחות וסיוע לנהג', x92e: 'מנועים והנעות חלופיות', x92t: 'העברת הכוח', x92h: 'רכב היברידי וחשמלי', x92c: 'תקשורת וסייבר', x92r: 'רובוטיקה ורכב אוטונומי' }),
};

/** 'mE:20' → המקור והסעיף. */
export function parseCur(cur: string) {
  const [key, n] = cur.split(':');
  return { key, n, ...SOURCES[key] };
}
