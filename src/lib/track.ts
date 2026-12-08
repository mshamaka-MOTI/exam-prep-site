// זיהוי סטודנט ושליחת כניסות והערות לגיליון Google של המרצה (דרך Apps Script).
// כל אירוע נכנס קודם לתור מקומי ונשלח כשיש כתובת יעד; כך דבר לא הולך לאיבוד.
import { feedback } from '../data/site';

export type Student = { name: string; email: string; group: string };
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

export function send(kind: 'visit' | 'comment' | 'quiz', data: Event = {}) {
  if (LOCAL) return;
  const s = getStudent();
  const ev: Event = {
    kind,
    time: new Date().toISOString(),
    name: s?.name ?? '',
    email: s?.email ?? '',
    group: s?.group ?? '',
    page: location.pathname,
    title: document.title.split(' | ')[0],
    ...data,
  };
  const box = readOutbox();
  box.push(ev);
  localStorage.setItem(OUTBOX, JSON.stringify(box.slice(-200)));
  flush();
}

// Apps Script לא מחזיר CORS, לכן שולחים no-cors ולא קוראים את התשובה.
export async function flush() {
  if (!feedback.endpoint) return;
  const box = readOutbox();
  if (!box.length) return;
  localStorage.setItem(OUTBOX, '[]');
  try {
    await fetch(feedback.endpoint, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(box),
      keepalive: true,
    });
  } catch {
    localStorage.setItem(OUTBOX, JSON.stringify([...box, ...readOutbox()].slice(-200)));
  }
}
