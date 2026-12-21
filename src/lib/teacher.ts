// מסך המרצה: קודי כיתה ודוח כיתה, דרך אותו Apps Script ({ teacher: ... }).
// כל בקשה נושאת את המייל והאסימון של המרצה; השרת בודק שהמייל מאושר בלשונית "מרצים".
import { feedback } from '../data/site';
import { getStudent, LOCAL_CODES } from './track';

export type ClassCode = { code: string; name: string; created: string };
export type StudentRow = {
  name: string; email: string; group: string; exams: string; joined: string; last: string; days: number;
  week: number; practice: number; success: number | null; quizN: number; quiz: Record<string, number>;
};
export type WeakTopic = { topic: string; title: string; practice: number | null; tries: number; quiz: number | null; quizzed: number; score: number };
export type Comment = { time: string; name: string; heading: string; type: string; text: string; link: string; done: boolean };
export type Report = { students: StudentRow[]; weak: WeakTopic[]; titles: Record<string, string>; comments: Comment[] };
export type TeacherReply = { ok: boolean; err?: string; codes?: ClassCode[] } & Partial<Report>;

const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

export async function teacherCall(req: { a: 'codes' } | { a: 'newcode'; name: string } | { a: 'delcode'; code: string } | { a: 'report'; code: string }): Promise<TeacherReply> {
  const s = getStudent();
  if (!s?.token || s.role !== 'lecturer') return { ok: false, err: 'auth' };
  if (LOCAL) return local(req);
  try {
    const r = await fetch(feedback.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ teacher: { ...req, email: s.email, token: s.token } }),
    });
    return (await r.json()) as TeacherReply;
  } catch {
    return { ok: false, err: 'network' };
  }
}

// בהרצה מקומית: קודים נשמרים בדפדפן, והדוח מדומה
async function local(req: Parameters<typeof teacherCall>[0]): Promise<TeacherReply> {
  await new Promise((r) => setTimeout(r, 250));
  let codes: ClassCode[] = JSON.parse(localStorage.getItem(LOCAL_CODES) || '[]');
  if (req.a === 'newcode') {
    const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const code = Array.from({ length: 6 }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
    codes = [...codes, { code, name: req.name, created: new Date().toISOString() }];
  }
  if (req.a === 'delcode') codes = codes.filter((c) => c.code !== req.code);
  localStorage.setItem(LOCAL_CODES, JSON.stringify(codes));
  if (req.a !== 'report') return { ok: true, codes };
  const day = (n: number) => new Date(Date.now() - n * 864e5).toISOString();
  return {
    ok: true,
    titles: { '737923/networks': 'רשתות תקשורת ברכב', '737923/simulation': 'סימולציה ובדיקות', '737913/brakes': 'מערכות בלימה' },
    students: [
      { name: 'נועה כהן', email: 'noa@example.com', group: 'יד 2', exams: '737913, 737923', joined: day(20), last: day(0), days: 9, week: 34, practice: 120, success: 82, quizN: 4, quiz: { '737923/networks': 88, '737913/brakes': 92 } },
      { name: 'איתי לוי', email: 'itay@example.com', group: 'יד 2', exams: '737923', joined: day(18), last: day(3), days: 4, week: 6, practice: 41, success: 55, quizN: 2, quiz: { '737923/networks': 48, '737923/simulation': 61 } },
      { name: 'מאיה רז', email: 'maya@example.com', group: 'יד 2', exams: '737913', joined: day(2), last: '', days: 0, week: 0, practice: 0, success: null, quizN: 0, quiz: {} },
    ],
    weak: [
      { topic: '737923/networks', title: 'רשתות תקשורת ברכב', practice: 48, tries: 22, quiz: 68, quizzed: 2, score: 58 },
      { topic: '737923/simulation', title: 'סימולציה ובדיקות', practice: 63, tries: 9, quiz: 61, quizzed: 1, score: 62 },
    ],
    comments: [
      { time: day(1), name: 'איתי לוי', heading: 'שאלה 4 – פיני OBD', type: 'לא הבנתי את הפתרון', text: 'למה פין 16 ולא 4?', link: '#', done: false },
    ],
  };
}
