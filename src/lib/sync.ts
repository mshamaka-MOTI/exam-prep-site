// שחזור העבודה של הסטודנט מהחשבון (auth { a: 'history' }): אחרי כניסה, ופעם בכמה דקות בביקור.
// שרת ישן שלא מכיר את הבקשה: לא קורה כלום, והאתר ממשיך להציג רק מה שנשמר במכשיר (synced() = false).
import { auth, getStudent, isLecturer, verified } from './track';
import { mergeHistory, type HistoryReply } from './history';
import { SYNC } from '../data/learning';

const KEY = 'rp:sync'; // { email, t }: מתי העבודה של החשבון הזה שוחזרה לכאן
const last = (): { email: string; t: number } | null => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };

/** האם העבודה של הסטודנט המחובר שמורה בחשבון ומוצגת כאן (ולא רק במכשיר) */
export function synced(): boolean {
  const s = getStudent(), l = last();
  return !!s && verified(s) && !!l && l.email === s.email;
}

let running: Promise<boolean> | null = null;
/** מחזיר true אם נוסף משהו לדפדפן. אז נשלח גם האירוע rp:synced, והדפים מציירים שוב */
export function syncHistory(force = false): Promise<boolean> {
  return (running ??= run(force).finally(() => { running = null; }));
}
async function run(force: boolean): Promise<boolean> {
  const s = getStudent();
  if (!s || !s.token || !verified(s) || isLecturer(s)) return false;
  const l = last();
  if (!force && ((l?.email === s.email && Date.now() - l.t < SYNC.everyMinutes * 60e3) || sessionStorage.getItem('rp:no-sync'))) return false;
  const r = await auth({ a: 'history', email: s.email, token: s.token });
  if (!r.ok) {
    if (r.err === 'bad') sessionStorage.setItem('rp:no-sync', '1'); // שרת ישן: לא מנסים שוב בביקור הזה
    return false;
  }
  if (getStudent()?.email !== s.email) return false; // בינתיים התנתקו, או שנכנס סטודנט אחר
  const first = l?.email !== s.email;
  const n = mergeHistory(r as HistoryReply);
  localStorage.setItem(KEY, JSON.stringify({ email: s.email, t: Date.now() }));
  if (n || first) document.dispatchEvent(new CustomEvent('rp:synced'));
  return n > 0;
}

/** דף שכל התוכן שלו מחושב בטעינה (בלי שדות שממלאים): נטען שוב כשנוספה עבודה מהחשבון */
export const reloadOnSync = () => document.addEventListener('rp:synced', () => location.reload());
