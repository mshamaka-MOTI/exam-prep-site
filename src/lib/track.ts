// זיהוי סטודנט ושליחת כניסות והערות לגיליון Google של המרצה (דרך Apps Script).
// כל אירוע נכנס קודם לתור מקומי ונשלח כשיש כתובת יעד; כך דבר לא הולך לאיבוד.
import { feedback } from '../data/site';

// token: אישור מהשרת שהמייל אומת בקוד. skipUntil: כניסה זמנית בלי אימות כשהשרת לא זמין (מסומנת בגיליון כלא מאומתת).
export type Student = { name: string; email: string; group: string; path?: string; hv?: boolean; token?: string; skipUntil?: number };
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
export function send(kind: 'visit' | 'comment' | 'quiz' | 'practice' | 'lesson', data: Event = {}) {
  if (LOCAL) return;
  const s = getStudent();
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

// ---- אימות מייל בקוד חד־פעמי (דרך אותו Apps Script) ----
export type AuthReply = { ok: boolean; err?: string; token?: string };
export async function auth(req: { a: 'send' | 'verify'; email: string; name?: string; code?: string }): Promise<AuthReply> {
  if (LOCAL) {
    // בהרצה מקומית לא שולחים מיילים: הקוד תמיד 123456
    await new Promise((r) => setTimeout(r, 300));
    if (req.a === 'send') { console.info('קוד בדיקה מקומי: 123456'); return { ok: true }; }
    return req.code === '123456' ? { ok: true, token: 'local-test' } : { ok: false, err: 'wrong' };
  }
  try {
    const r = await fetch(feedback.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ auth: req }),
    });
    return (await r.json()) as AuthReply;
  } catch {
    return { ok: false, err: 'network' };
  }
}

// נכנס לאתר: פרטים מלאים, מסלול, ומייל מאומת (או דחייה זמנית כשהשרת לא היה זמין)
export function verified(s = getStudent()): boolean {
  return !!s?.path && (!!s.token || (s.skipUntil ?? 0) > Date.now());
}
