// האזור של המבקר בדפדפן הזה: מה שבחר בדף השער, ואם לא בחר, לפי המסגרת שנרשם אליה.
// rp:area ו־rp:view נמחקים בהתנתקות עם שאר הפרטים (logoutLocal ב־Base.astro), כדי שהבא במחשב משותף יתחיל מהשער.
import { AREAS, areaOfStudent, isArea, type Area, type AreaId, type SpecId } from '../data/areas';
import { getStudent } from './track';

const KEY = 'rp:area';
const VIEW = 'rp:view';

export function readArea(): AreaId | '' {
  const a = localStorage.getItem(KEY);
  return isArea(a) ? a : areaOfStudent(getStudent());
}
export const setArea = (id: AreaId | '') => (id ? localStorage.setItem(KEY, id) : localStorage.removeItem(KEY));
export const areaInfo = (id = readArea()): Area | undefined => AREAS.find((a) => a.id === id);

// הכיתה וההתמחות שבחר בדף כיתות יג–יד מי שעוד לא נרשם. ממלאים מראש את שאלות ההרשמה
export type View = { year: 'yg' | 'yd'; spec: SpecId | '' };
export function readView(): View | null {
  try {
    const v = JSON.parse(localStorage.getItem(VIEW) || 'null');
    return v && (v.year === 'yg' || v.year === 'yd') ? { year: v.year, spec: v.spec === '3791' || v.spec === '3792' ? v.spec : '' } : null;
  } catch { return null; }
}
export const saveView = (v: View) => localStorage.setItem(VIEW, JSON.stringify(v));

// מי שענה "עוד לא יודע/ת" על שאלת ההתמחות נשאר עם שאלוני שתי ההתמחויות, ולא נשאל שוב במכשיר הזה
const LATER = 'rp:spec-later';
export const specLater = () => localStorage.getItem(LATER) === '1';
export const setSpecLater = (on: boolean) => (on ? localStorage.setItem(LATER, '1') : localStorage.removeItem(LATER));
