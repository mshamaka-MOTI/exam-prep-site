// זיהוי סטודנט ושליחת כניסות והערות לגיליון Google של המרצה (דרך Apps Script).
// כל אירוע נכנס קודם לתור מקומי ונשלח כשיש כתובת יעד; כך דבר לא הולך לאיבוד.
import { ENDPOINT, MOCK, callServer } from './endpoint';
import { pathOf } from '../data/paths';
import { specOf, withSpec } from '../data/areas';
import { lClassesOf, lRegister, lJoinClass, lAddMembers } from './localdb';

// token: אישור חתום מהשרת (סטודנט: אחרי כניסה במייל; מרצה: אחרי סיסמה). skipUntil, cls: מגרסאות קודמות (כניסה בלי אימות, קוד כיתה), לא בשימוש.
// role: סטודנט (ברירת מחדל) או מרצה מאושר. fw/year/exams: התשובות לשאלות ההרשמה.
export type Student = {
  name: string; email: string; group: string; path?: string; hv?: boolean; token?: string; skipUntil?: number;
  role?: 'student' | 'lecturer'; fw?: string; year?: string; exams?: string[]; cls?: string; inst?: string;
  classes?: SClass[]; seen?: string[]; // הכיתות שהסטודנט משויך אליהן; seen: כיתות שהבחינות שלהן כבר נוספו לו
};
// כיתה של סטודנט (מרשימת הכיתה), עם כל המרצים שלה וההגדרות שממלאות לו מראש את הבחינות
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

// בהרצה מקומית בלי שרת בדיקה (MOCK) לא שולחים כלום, כדי לא לזהם את הנתונים בבדיקות

// visit/comment/quiz נשלחים מיד. practice/lesson (הרבה אירועים קטנים) נאספים ונשלחים בצרורות:
// אחרי 4 שניות בלי תשובה נוספת, כשמצטברים 15, או כשהסטודנט עוזב את הדף.
const FLUSH_IDLE_MS = 4000;
const SENDING_MS = 20e3; // אחרי כמה זמן בלי תשובה מהשרת שולחים שוב
let flushTimer = 0;
export function send(kind: 'visit' | 'comment' | 'quiz' | 'practice' | 'lesson' | 'plan', data: Event = {}) {
  if (MOCK) return;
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
  clearTimeout(flushTimer);
  if ((kind !== 'practice' && kind !== 'lesson') || box.length >= 15) flush();
  else flushTimer = window.setTimeout(() => flush(), FLUSH_IDLE_MS);
}

if (!MOCK) {
  addEventListener('pagehide', () => flush());
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
  // אירועים שהדף הקודם שלח ולא קיבל עליהם אישור
  setTimeout(() => flush(), SENDING_MS + 1000);
}

// צרור שנשלח נשאר ב־rp:sending עד שהשרת עונה. בלי זה, מעבר לדף אחר באתר באמצע השליחה מוחק תשובות:
// כש־service worker פעיל, הדפדפן מבטל בקשה של דף שנסגר. צרור בלי אישור חוזר לתור ונשלח שוב,
// והשרת לא רושם פעמיים אותו אירוע (dropSeen_ ב־feedback/apps-script.gs).
type Batch = { id: string; t: number; box: Event[] };
const SENDING = 'rp:sending';
const readSending = (): Batch[] => { try { return JSON.parse(localStorage.getItem(SENDING) || '[]'); } catch { return []; } };
const writeSending = (list: Batch[]) => (list.length ? localStorage.setItem(SENDING, JSON.stringify(list)) : localStorage.removeItem(SENDING));

/** מחכה שכל מה שנשלח מהדפדפן יקבל אישור */
export async function sent() {
  while (readSending().length || readOutbox().length) await new Promise((r) => setTimeout(r, 200));
}

// Apps Script לא מחזיר CORS, לכן שולחים no-cors ולא קוראים את התשובה.
// resend: לשלוח שוב מיד גם את מה שעוד מחכה לאישור (לפני התנתקות)
export async function flush(resend = false) {
  if (!ENDPOINT) return;
  const now = Date.now();
  const sending = readSending();
  const stale = sending.filter((b) => resend || now - b.t > SENDING_MS);
  const all = [...stale.flatMap((b) => b.box), ...readOutbox()].slice(-300);
  if (!all.length) return;
  const box = all.slice(0, 100); // keepalive מוגבל ל־64KB
  const batch: Batch = { id: now + '-' + Math.random().toString(36).slice(2, 8), t: now, box };
  writeSending([...sending.filter((b) => !stale.includes(b)), batch]);
  localStorage.setItem(OUTBOX, JSON.stringify(all.slice(100)));
  try {
    await fetch(ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(box),
      keepalive: true,
    });
  } catch {
    localStorage.setItem(OUTBOX, JSON.stringify([...box, ...readOutbox()].slice(-300)));
  }
  writeSending(readSending().filter((b) => b.id !== batch.id));
}

// ---- כניסה, דרך אותו Apps Script ----
// סטודנט: login עם המייל. מייל מוכר (ברשימת כיתה, או שאומת פעם אחת) נכנס מיד; מייל חדש מקבל קישור פעם אחת (poll מחכה לו).
// מרצה: lreq (בקשה עם סיסמה), llogin (כניסה), lreset (קישור לקביעת סיסמה במייל), lsetpw (קביעת הסיסמה מהקישור).
// history: מה הסטודנט עשה בכל שאלה, בחינה ושיעור, כדי להציג אותו גם במכשיר חדש (src/lib/sync.ts)
// me: פעם בביקור, הכיתות העדכניות וגם הכניסה הקודמת (prev). activity: כל הפעילות של הסטודנט, ללוח האישי.
// plan: התוכנית האחרונה של הסטודנט מהגיליון (לשונית "תוכניות"), כדי שתעבור למכשיר חדש
export type TopicStat = { n: number; f: number; fs: number; q: number | null; qn: number; ls: number; lo: number; last: string };
export type Activity = { login: string; joined: string; days: string[]; weeks: { week: string; practice: number; lessons: number; quizzes: number; days: number }[]; topics: Record<string, TopicStat>; minutes?: number };
export type AuthReply = { ok: boolean; err?: string; token?: string; poll?: string; student?: Student; plan?: unknown; classes?: SClass[]; prev?: string; cls?: { name: string; teacher: string }; added?: number } & Partial<Activity>;
type Profile = Omit<Student, 'token' | 'skipUntil' | 'classes' | 'seen' | 'cls'>;
export type AuthReq =
  | { a: 'login'; email: string; back: string }
  | ({ a: 'profile'; token: string } & Profile)
  | { a: 'link'; t: string }
  | { a: 'poll'; p: string }
  | { a: 'me'; email: string; token: string }
  | { a: 'activity'; email: string; token: string }
  | { a: 'history'; email: string; token: string }
  | { a: 'joininfo'; code: string; k: string }
  | { a: 'join'; email: string; token: string; code: string; k: string }
  | { a: 'lreq'; email: string; name: string; inst: string; pass: string }
  | { a: 'llogin'; email: string; pass: string }
  | { a: 'lreset'; email: string; back: string }
  | { a: 'lsetpw'; t: string; pass: string };

// ---- הרצה מקומית בלי שרת (MOCK) ----
// סטודנט: מייל שמתחיל ב-new מקבל "קישור" (מודפס במסוף); כל מייל אחר נכנס מיד. quota@ מדמה מכסת מיילים שנגמרה.
// מרצה: נשמר ב-rp:local-lects (כמו מסך המנהל המקומי). בקשה חדשה ממתינה עד שמאשרים אותה במסך המנהל המקומי.
const LOCAL_ML = 'rp:local-ml';
const LOCAL_STUDS = 'rptest:students'; // סטודנטים רשומים: נשמרים גם אחרי התנתקות, כדי לבדוק כניסה חוזרת
const LOCAL_LECTS = 'rp:local-lects';
const LOCAL_PW = 'rptest:lect-pw';
const localStuds = (): Record<string, Student> => JSON.parse(localStorage.getItem(LOCAL_STUDS) || '{}');
const localSave = (s: Student) => localStorage.setItem(LOCAL_STUDS, JSON.stringify({ ...localStuds(), [s.email]: s }));
function localLogin(email: string): AuthReply {
  const old = localStuds()[email];
  const st: Student = old ? { ...old, path: pathOf(old.fw, old.year) } : { role: 'student', name: '', email, group: '', fw: '', year: '', path: 'all', exams: [] };
  lRegister(email);
  localSave(st);
  return { ok: true, token: 'local-test', student: st, classes: lClassesOf(email) };
}
type LLect = { email: string; name: string; inst: string; status: string; asked: string; codes: number };
const lLects = (): LLect[] => JSON.parse(localStorage.getItem(LOCAL_LECTS) || '[]');
const lPw = (): Record<string, string> => JSON.parse(localStorage.getItem(LOCAL_PW) || '{}');
function localLect(req: Extract<AuthReq, { a: 'lreq' | 'llogin' | 'lreset' | 'lsetpw' }>): AuthReply {
  const lect = (e: string) => lLects().find((l) => l.email === e);
  const ok = (l: LLect): AuthReply => ({ ok: true, token: 'local-lect', student: { role: 'lecturer', name: l.name, email: l.email, group: l.inst, inst: l.inst, path: 'all' } });
  if (req.a === 'lreq') {
    if (req.pass.length < 8) return { ok: false, err: 'weak' };
    localStorage.setItem(LOCAL_PW, JSON.stringify({ ...lPw(), [req.email]: req.pass }));
    const l = lect(req.email);
    if (l?.status === 'מאושר') return ok(l);
    if (!l) localStorage.setItem(LOCAL_LECTS, JSON.stringify([...lLects(), { email: req.email, name: req.name, inst: req.inst, status: 'ממתין', asked: new Date().toISOString(), codes: 0 }]));
    return { ok: false, err: 'lect-pending' };
  }
  if (req.a === 'llogin') {
    const l = lect(req.email);
    if (!l) return { ok: false, err: 'no-lect' };
    if (l.status === 'נדחה') return { ok: false, err: 'lect-rejected' };
    if (!lPw()[req.email]) return { ok: false, err: 'nopass' };
    if (lPw()[req.email] !== req.pass) return { ok: false, err: 'wrong-pass' };
    return l.status === 'מאושר' ? ok(l) : { ok: false, err: 'lect-pending' };
  }
  if (req.a === 'lreset') {
    localStorage.setItem(LOCAL_ML, JSON.stringify({ pw: req.email }));
    console.info('קישור מקומי לקביעת סיסמה: ' + req.back + '#pw=' + 'c'.repeat(40));
    return { ok: true };
  }
  const m = JSON.parse(localStorage.getItem(LOCAL_ML) || 'null');
  if (!m?.pw || req.t !== 'c'.repeat(40)) return { ok: false, err: 'link-expired' };
  if (req.pass.length < 8) return { ok: false, err: 'weak' };
  localStorage.removeItem(LOCAL_ML);
  localStorage.setItem(LOCAL_PW, JSON.stringify({ ...lPw(), [m.pw]: req.pass }));
  const l = lect(m.pw);
  return l?.status === 'מאושר' ? ok(l) : { ok: false, err: 'lect-pending' };
}
function localActivity(): AuthReply {
  const day = (n: number) => new Date(Date.now() - n * 864e5);
  const iso = (n: number) => day(n).toISOString().slice(0, 10);
  const weeks = Array.from({ length: 16 }, (_, i) => {
    const d = day((15 - i) * 7); d.setDate(d.getDate() - d.getDay());
    const v = i < 10 ? 0 : (i * 7) % 23;
    return { week: d.toISOString().slice(0, 10), practice: v, lessons: Math.round(v / 3), quizzes: i % 3 === 0 ? 1 : 0, days: Math.min(5, Math.round(v / 5)) };
  });
  return {
    ok: true, login: day(2).toISOString(), joined: day(40).toISOString(),
    days: [0, 1, 2, 4, 5, 9, 12, 13, 20].map(iso), weeks, minutes: 95,
    topics: {
      '737923/networks': { n: 24, f: 18, fs: 15, q: 85, qn: 2, ls: 8, lo: 8, last: day(1).toISOString() },
      '737923/engine-calc': { n: 9, f: 9, fs: 3.5, q: 52, qn: 1, ls: 4, lo: 10, last: day(4).toISOString() },
      '737923/chassis': { n: 0, f: 0, fs: 0, q: null, qn: 0, ls: 2, lo: 9, last: day(12).toISOString() },
    },
  };
}
export async function auth(req: AuthReq): Promise<AuthReply> {
  if (MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    if (req.a === 'me') return { ok: true, classes: lClassesOf(req.email), prev: new Date(Date.now() - 2 * 864e5).toISOString() };
    if (req.a === 'activity') return localActivity();
    if (req.a === 'history') return { ok: false, err: 'bad' }; // אין גיליון בהרצה מקומית
    if (req.a === 'joininfo' || req.a === 'join') {
      const c = lJoinClass(req.code, req.k);
      if (!c) return { ok: false, err: 'join-bad' };
      const cls = { name: c.name, teacher: c.teacher };
      if (req.a === 'joininfo') return { ok: true, cls };
      const added = lAddMembers(c.code, [{ email: req.email, name: localStuds()[req.email]?.name ?? '' }], 'קישור הצטרפות');
      return { ok: true, added, cls, classes: lClassesOf(req.email) };
    }
    if (req.a === 'profile') {
      const { a, token, ...student } = req;
      localSave(student as Student);
      return { ok: true, student: student as Student, classes: lClassesOf(student.email) };
    }
    if (req.a === 'lreq' || req.a === 'llogin' || req.a === 'lreset' || req.a === 'lsetpw') return localLect(req);
    if (req.a === 'login') {
      if (/^quota/.test(req.email)) return { ok: false, err: 'quota' };
      if (!/^new/.test(req.email) || localStuds()[req.email] || lClassesOf(req.email).length) return localLogin(req.email);
      localStorage.setItem(LOCAL_ML, JSON.stringify({ email: req.email, used: false }));
      console.info('קישור כניסה מקומי: ' + req.back + '#ml=' + 'a'.repeat(40));
      return { ok: true, poll: 'b'.repeat(40) };
    }
    const m = JSON.parse(localStorage.getItem(LOCAL_ML) || 'null');
    if (req.a === 'link') {
      if (!m?.email || req.t !== 'a'.repeat(40)) return { ok: false, err: 'link-expired' };
      const res = localLogin(m.email);
      localStorage.setItem(LOCAL_ML, JSON.stringify({ ...m, used: true, res }));
      return res;
    }
    if (!m?.email) return { ok: false, err: 'expired' };
    if (!m.used) return { ok: false, err: 'wait' };
    localStorage.removeItem(LOCAL_ML);
    return m.res;
  }
  // שמירת פרטים לא נקטעת כשעוברים מיד לדף אחר
  return callServer<AuthReply>({ auth: req }, req.a === 'profile');
}

// שומר את פרטי הסטודנט בשרת, עם האסימון שלו
export async function saveStudent(st: Student): Promise<AuthReply> {
  const { token, skipUntil, classes, seen, cls, ...prof } = st;
  if (!token) return { ok: false, err: 'auth' };
  return auth({ a: 'profile', token, ...prof });
}

// נכנס לאתר: יש אסימון מהשרת (המייל אומת, או שהוא ברשימה של כיתה). מסגרת אולי עוד לא נבחרה: needsProfile
export function verified(s = getStudent()): boolean {
  return !!s?.token && !!s.email;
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
  // כיתה עם השאלונים של שתי ההתמחויות לא מחזירה את ההתמחות השנייה למי שכבר בחר (גם בכניסה ממכשיר חדש)
  const spec = specOf(s.exams);
  const own = (c: SClass) => (spec && spec !== 'both' && specOf(c.exams) === 'both' ? withSpec(c.exams, spec) : c.exams);
  const exams = [...new Set([...(s.exams ?? []), ...fresh.flatMap(own)])];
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
