// האזורים של האתר: מי נכנס, לאן, ומה רואים שם. דף השער (/) שואל "איפה לומדים או מלמדים?", וכל תשובה מובילה לאזור.
// אזור לא נועל שום דבר: תכנים מאזורים אחרים נשארים בתפריט הצדדי (src/components/AreaMenu.astro).
import { HV_EXAM } from './paths.ts';

export type AreaId = 'mahat' | 'college' | 'hs' | 'teach';
export type Area = { id: AreaId; path: string; name: string; gate: string; hint: string; icon: 'tool' | 'school' | 'book' | 'users' };

// name: השם הקצר בכותרת ובתפריט. gate: הכותרת בכרטיס בדף השער
export const AREAS: Area[] = [
  { id: 'mahat', path: '/mahat/', name: 'מה"ט', gate: 'סטודנט/ית במה"ט', hint: 'הנדסאי רכב: 97006, 97007 ופרויקט הגמר', icon: 'tool' },
  { id: 'college', path: '/college/', name: 'כיתות יג–יד', gate: 'סטודנט/ית בכיתה יג או יד', hint: 'משרד החינוך, תחבורה מתקדמת ואוטוטק', icon: 'school' },
  { id: 'hs', path: '/hs/', name: 'מורי תיכון', gate: 'מורה בתיכון, כיתות י–יב', hint: 'שקפים, מפות לימוד ודפי עבודה, 3710 ו־3720', icon: 'book' },
  { id: 'teach', path: '/teach/', name: 'מורים ומרצים', gate: 'מורה או מרצה במכללה', hint: 'הכיתות והדוחות שלכם, וכל התכנים באתר', icon: 'users' },
];
export const isArea = (x: unknown): x is AreaId => AREAS.some((a) => a.id === x);
export const areaPath = (id: AreaId) => AREAS.find((a) => a.id === id)!.path;

// האזור של מי שרשום: לפי המסגרת שבחר, ומרצה באזור המורים. לימוד עצמאי: אין אזור, והוא בוחר בדף השער
export const FW_AREA: Record<string, AreaId> = { mahat: 'mahat', moe: 'college' };
export function areaOfStudent(s?: { role?: string; fw?: string } | null): AreaId | '' {
  if (!s) return '';
  return s.role === 'lecturer' ? 'teach' : FW_AREA[s.fw ?? ''] ?? '';
}

// ---- ההתמחות בכיתות יג–יד ----
// נשמרת דרך רשימת השאלונים של הסטודנט (אין שדה נפרד בגיליון): 737001 ו־737003 משותפים, והשאר שונים בכל התמחות
export type SpecId = '3791' | '3792';
export const SPECS: { id: SpecId; name: string; from: string; exams: string[] }[] = [
  { id: '3791', name: 'הנדסת יישומי אוטוטק', from: 'המשך ל־3710', exams: ['737911', '737913'] },
  { id: '3792', name: 'הנדסת אוטוטק', from: 'המשך ל־3720', exams: ['737921', '737923'] },
];
export const COLLEGE_EXAMS: { code: string; year: 'yg' | 'yd'; spec: SpecId | '' }[] = [
  { code: '737001', year: 'yg', spec: '' },
  { code: '737911', year: 'yg', spec: '3791' },
  { code: '737921', year: 'yg', spec: '3792' },
  { code: '737003', year: 'yd', spec: '' },
  { code: '737913', year: 'yd', spec: '3791' },
  { code: '737923', year: 'yd', spec: '3792' },
];
export const specOfExam = (code: string): SpecId | '' => SPECS.find((s) => s.exams.includes(code))?.id ?? '';
/** ההתמחות שעולה מרשימת השאלונים. both: שאלונים של שתיהן, כלומר עוד לא נבחרה התמחות */
export function specOf(exams: string[] = []): SpecId | 'both' | '' {
  const found = SPECS.filter((s) => s.exams.some((e) => exams.includes(e)));
  return found.length > 1 ? 'both' : found[0]?.id ?? '';
}
/** אותה רשימת שאלונים בהתמחות אחרת: כל שאלון של ההתמחות השנייה מוחלף במקביל שלו. both: שני השאלונים */
export function withSpec(exams: string[], spec: SpecId | 'both' | ''): string[] {
  if (!spec) return exams;
  const twins = (code: string) => {
    const at = SPECS.find((s) => s.exams.includes(code))?.exams.indexOf(code);
    if (at === undefined) return [code];
    return SPECS.filter((s) => spec === 'both' || s.id === spec).map((s) => s.exams[at]);
  };
  return [...new Set(exams.flatMap(twins))];
}

// ---- מה פתוח בלי כניסה ----
// השער, האזורים, רשימות ודפי מידע פתוחים לכולם. ההרשמה מגיעה כשפותחים שיעור, תרגול, מבחן או חומר להדפסה.
// לוח הזמנים של הפרויקט (project/schedule) מציג קבוצות של סטודנטים, ולכן נשאר אחרי כניסה.
// admin: לדפי הניהול יש כניסה משלהם. במפות ההתמחויות של התיכון (hs/3710) פתוחה המפה, והמצגות שמתחתיה אחרי כניסה
const OPEN = /^\/(|(admin|welcome)(\/.*)?|(mahat|college|teach|exams|topics|animations|circular|resources|databases|strategy|project|accessibility|terms)\/?|hs(\/37\d0)?\/?|exam\/\d+\/?)$/;
export const isOpenPage = (rel: string) => OPEN.test(rel);

// השאלונים של כל אזור, לכרטיסים בדף האזור ולחיפוש בתוכו
export const AREA_EXAMS: Record<'mahat' | 'college', string[]> = {
  mahat: ['97006', '97007', HV_EXAM],
  college: [...COLLEGE_EXAMS.map((e) => e.code), '773701', HV_EXAM],
};
