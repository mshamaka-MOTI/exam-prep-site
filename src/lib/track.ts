// זיהוי סטודנט ושליחת כניסות והערות לגיליון Google של המרצה (דרך Apps Script).
// כל אירוע נכנס קודם לתור מקומי ונשלח כשיש כתובת יעד; כך דבר לא הולך לאיבוד.
import { feedback } from '../data/site';
import { pathOf } from '../data/paths';
import { lClasses, lClassesOf, lAddMembers, lRegister } from './localdb';

// token: אישור מהשרת שהמייל אומת בקוד. skipUntil: כניסה זמנית בלי אימות כשהשרת לא זמין (מסומנת בגיליון כלא מאומתת).
// role: סטודנט (ברירת מחדל) או מרצה מאושר. fw/year/exams: התשובות לשאלות ההרשמה. cls: קוד כיתה שקיבל מהמרצה (רשות).
export type Student = {
  name: string; email: string; group: string; path?: string; hv?: boolean; token?: string; skipUntil?: number;
  role?: 'student' | 'lecturer'; fw?: string; year?: string; exams?: string[]; cls?: string; inst?: string;
  classes?: SClass[]; seen?: string[]; // הכיתות שהסטודנט משויך אליהן; seen: כיתות שהבחינות שלהן כבר נוספו לו
};
// כיתה של סטודנט (מרשימת הכיתה או מקוד), עם ההגדרות שממלאות לו מראש את הבחינות
export type SClass = { code: string; name: string; teacher: string; fw: string; year: string; exams: string[]; hv: boolean };
const STUDENT = 'rp:student';
const OUTBOX = 'rp:outbox';

export function getStudent(): Student | null {
  try {
    const s = JSON.parse(localStorage.getItem(STUDENT) || 'null');
    return s && s.name && s.email && s.group ? s : null;
  } catch {
    return null;
  }
}

export function setStudent(s: Student) {
  localStorage.setItem(STUDENT, JSON.stringify(s));
}

type Event = Record<string, string>;

function readOutbox(): Event[] {
  try {
    return JSON.parse(localStorage.getItem(OUTBOX) || '[]');
  } catch {
    return [];
  }
}

// בהרצה מקומית (שרת פיתוח) לא שולחים כלום לגיליון, כדי לא לזהם את הנתונים בבדיקות
const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

// visit/comment/quiz נשלחים מיד. practice/lesson (הרבה אירועים קטנים) נאספים ונשלחים בצרורות:
// כשמצטברים 15, או כשהסטודנט עוזב את הדף.
export function send(kind: 'visit' | 'comment' | 'quiz' | 'practice' | 'lesson' | 'plan', data: Event = {}) {
  if (LOCAL) return;
  const s = getStudent();
  if (!s) return; // לומדים בלי הרשמה: לא נשלח כלום לגיליון
  const ev: Event = {
    kind,
    time: new Date().toISOString(),
    name: s?.name ?? '',
    email: s?.email ?? '',
    group: s?.group ?? '',
    token: s?.token ?? '',
    page: location.pathname,
    title: document.title.split(' | ')[0],
    ...data,
  };
  const box = readOutbox();
  box.push(ev);
  localStorage.setItem(OUTBOX, JSON.stringify(box.slice(-300)));
  if ((kind !== 'practice' && kind !== 'lesson') || box.length >= 15) flush();
}

if (!LOCAL) {
  addEventListener('pagehide', () => flush());
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
}

// Apps Script לא מחזיר CORS, לכן שולחים no-cors ולא קוראים את התשובה.
export async function flush() {
  if (!feedback.endpoint) return;
  const all = readOutbox();
  if (!all.length) return;
  const box = all.slice(0, 100); // keepalive מוגבל ל־64KB
  localStorage.setItem(OUTBOX, JSON.stringify(all.slice(100)));
  try {
    await fetch(feedback.endpoint, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(box),
      keepalive: true,
    });
  } catch {
    localStorage.setItem(OUTBOX, JSON.stringify([...box, ...readOutbox()].slice(-300)));
  }
}

// ---- אימות מייל: קישור קסם (ראשי) או קוד חד־פעמי (גיבוי), דרך אותו Apps Script ----
// send: שולח מייל עם קישור וקוד, ומחזיר poll. link: פתיחת הקישור (t). poll: האם הקישור כבר נפתח במכשיר אחר. verify: קוד.
// plan: התוכנית האחרונה של הסטודנט מהגיליון (לשונית "תוכניות"), כדי שתעבור למכשיר חדש
export type AuthReply = { ok: boolean; err?: string; token?: string; poll?: string; student?: Student; plan?: unknown; name?: string; teacher?: string; classes?: SClass[] };
type Profile = Omit<Student, 'token' | 'skipUntil' | 'classes' | 'seen'>;
export type AuthReq =
  | ({ a: 'send'; back: string } & Profile)
  | ({ a: 'profile'; token: string } & Profile)
  | { a: 'cls'; code: string }
  | { a: 'verify'; email: string; code: string }
  | { a: 'link'; t: string }
  | { a: 'poll'; p: string }
  | { a: 'me'; email: string; token: string };
const LOCAL_ML = 'rp:local-ml';
export const LOCAL_CODES = 'rp:local-codes';
// בהרצה מקומית: מרצה שהמייל שלו מתחיל ב-pending ממתין לאישור, ב-reject נדחה, וכל השאר מאושרים
// סטודנטים רשומים (כמו לשונית הרישום בגיליון): נשמרים גם אחרי התנתקות, כדי לבדוק כניסה חוזרת
const LOCAL_STUDS = 'rptest:students';
const localStuds = (): Record<string, Student> => JSON.parse(localStorage.getItem(LOCAL_STUDS) || '{}');
const localSave = (s: Student) => localStorage.setItem(LOCAL_STUDS, JSON.stringify({ ...localStuds(), [s.email]: s }));
function localMerge(w: Student): Student {
  const old = localStuds()[w.email];
  if (!old) return w;
  const out = { ...w };
  for (const k of ['name', 'group', 'fw', 'year', 'cls'] as const) if (!out[k]) out[k] = old[k]!;
  if (!out.exams?.length) { out.exams = old.exams; if (!w.fw) out.hv = old.hv; }
  return { ...out, path: pathOf(out.fw, out.year) };
}
function localResult(st: Student): AuthReply {
  if (st.role === 'lecturer' && /^pending/.test(st.email)) return { ok: false, err: 'lect-pending' };
  if (st.role === 'lecturer' && /^reject/.test(st.email)) return { ok: false, err: 'lect-rejected' };
  if (st.role !== 'lecturer') {
    if (st.cls && localClass(st.cls).ok) lAddMembers(st.cls, [{ email: st.email, name: st.name }], 'קוד');
    lRegister(st.email);
    st = localMerge(st);
    localSave(st);
  }
  return { ok: true, token: 'local-test', student: st, classes: st.role === 'lecturer' ? [] : lClassesOf(st.email) };
}
function localClass(code: string): AuthReply {
  const all: { code: string; name: string }[] = JSON.parse(localStorage.getItem(LOCAL_CODES) || '[]');
  const n = lClasses().find((x) => x.code === code && x.active);
  if (n) return { ok: true, name: n.name, teacher: n.teacher };
  const c = code === 'TEST22' ? { code, name: 'כיתת בדיקה' } : all.find((x) => x.code === code);
  return c ? { ok: true, name: c.name, teacher: 'מרצה לדוגמה' } : { ok: false, err: 'bad-class' };
}
export async function auth(req: AuthReq): Promise<AuthReply> {
  if (LOCAL) {
    // בהרצה מקומית לא שולחים מיילים: הקוד תמיד 123456, והקישור מודפס במסוף
    await new Promise((r) => setTimeout(r, 300));
    if (req.a === 'cls') return localClass(req.code.toUpperCase());
    if (req.a === 'me') return { ok: true, classes: lClassesOf(req.email) };
    if (req.a === 'profile') {
      const { a, token, ...student } = req;
      if (student.cls && !localClass(student.cls).ok) return { ok: false, err: 'bad-class' };
      if (student.cls) lAddMembers(student.cls, [{ email: student.email, name: student.name }], 'קוד');
      localSave(student);
      return { ok: true, student, classes: lClassesOf(student.email) };
    }
    if (req.a === 'send') {
      const { a, back, ...student } = req;
      if (/^quota/.test(student.email)) return { ok: false, err: 'quota' }; // בדיקה מקומית: מכסת מיילים נגמרה
      if (student.cls && !localClass(student.cls).ok) return { ok: false, err: 'bad-class' };
      localStorage.setItem(LOCAL_ML, JSON.stringify({ student, used: false }));
      console.info('קוד בדיקה מקומי: 123456 · קישור בדיקה: ' + back + '#ml=' + 'a'.repeat(40));
      return { ok: true, poll: 'b'.repeat(40) };
    }
    const m = JSON.parse(localStorage.getItem(LOCAL_ML) || 'null');
    if (req.a === 'link') {
      if (!m || req.t !== 'a'.repeat(40)) return { ok: false, err: 'link-expired' };
      const res = localResult(m.student);
      localStorage.setItem(LOCAL_ML, JSON.stringify({ ...m, used: true, res }));
      return res;
    }
    if (req.a === 'poll') {
      if (!m) return { ok: false, err: 'expired' };
      if (!m.used) return { ok: false, err: 'wait' };
      localStorage.removeItem(LOCAL_ML);
      return m.res;
    }
    if (!m) return { ok: false, err: 'expired' };
    return req.code === '123456' ? localResult(m.student) : { ok: false, err: 'wrong' };
  }
  try {
    const r = await fetch(feedback.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ auth: req }),
      keepalive: req.a === 'profile', // שמירת פרטים לא נקטעת כשעוברים מיד לדף אחר
    });
    return (await r.json()) as AuthReply;
  } catch {
    return { ok: false, err: 'network' };
  }
}

// שומר את פרטי הסטודנט בשרת, עם האסימון שלו. קוד כיתה ישן שבוטל לא חוסם את השמירה: שומרים בלעדיו.
// newCls: הסטודנט הקליד עכשיו קוד, ואז קוד שגוי הוא שגיאה שצריך להציג
export async function saveStudent(st: Student, newCls = false): Promise<AuthReply> {
  const { token, skipUntil, classes, seen, ...prof } = st;
  if (!token) return { ok: false, err: 'auth' };
  const r = await auth({ a: 'profile', token, ...prof });
  return r.err === 'bad-class' && !newCls && prof.cls ? auth({ a: 'profile', token, ...prof, cls: '' }) : r;
}

// נכנס לאתר: פרטים מלאים, מסלול, ומייל מאומת (או דחייה זמנית כשהשרת לא היה זמין)
export function verified(s = getStudent()): boolean {
  return !!s?.path && (!!s.token || (s.skipUntil ?? 0) > Date.now());
}
export const isLecturer = (s = getStudent()) => s?.role === 'lecturer' && !!s.token;
// מאומת בלי מסגרת וכיתה (רישום ישן, או כניסה במייל בלבד בלי רישום): בוחר פעם אחת, בלי לאמת שוב את המייל
export const needsProfile = (s = getStudent()) => !!s && verified(s) && s.role !== 'lecturer' && !s.fw;

// פעולה שצריכה זהות (שמירת ציון, הערה למרצה): רשום מבצע מיד; אחרת נפתח חלון ההרשמה, והפעולה רצה אחרי הכניסה
export function needLogin(why: string, then: () => void) {
  if (verified()) return then();
  document.dispatchEvent(new CustomEvent('rp:need-login', { detail: { why, then } }));
}

// כיתות מהשרת: שומרים אותן אצל הסטודנט, ומוסיפים לו את הבחינות של כיתה שעוד לא ראה (איחוד של כל הכיתות).
// changed: הבחינות השתנו, וצריך לשמור אותן גם בשרת
export function applyClasses(s: Student, classes: SClass[] | undefined): { s: Student; changed: boolean } {
  if (!classes) return { s, changed: false };
  const seen = new Set(s.seen ?? []);
  const fresh = classes.filter((c) => !seen.has(c.code));
  const out: Student = { ...s, classes, seen: [...new Set([...(s.seen ?? []), ...classes.map((c) => c.code)])] };
  if (!s.fw) return { s: { ...out, seen: s.seen }, changed: false }; // עוד לא ענה על השאלות: הכיתות ימלאו אותן מראש
  const exams = [...new Set([...(s.exams ?? []), ...fresh.flatMap((c) => c.exams)])];
  const hv = !!s.hv || fresh.some((c) => c.hv);
  const changed = exams.length !== (s.exams ?? []).length || hv !== !!s.hv;
  return { s: { ...out, exams, hv }, changed };
}
// מילוי מראש של המסגרת והכיתה בחלון הכניסה לפי הכיתות של המרצים: המסגרת והשנה של הכיתה הראשונה שהוגדרו לה, ואיחוד הבחינות
export function classPreset(classes: SClass[] | undefined) {
  const list = classes ?? [];
  const first = list.find((c) => c.fw);
  const exams = [...new Set(list.flatMap((c) => c.exams))];
  if (!first && !exams.length) return null;
  return { fw: first?.fw ?? '', year: first?.year ?? '', exams, hv: list.some((c) => c.hv) };
}
export const classesText = (cs: SClass[] | undefined) => (cs ?? []).map((c) => c.name + (c.teacher ? ' · ' + c.teacher : '')).join(', ');
