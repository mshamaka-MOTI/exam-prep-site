// מסך המרצה: קודי כיתה ודוח כיתה, דרך אותו Apps Script ({ teacher: ... }).
// כל בקשה נושאת את המייל והאסימון של המרצה; השרת בודק שהמייל מאושר בלשונית "מרצים".
import { feedback } from '../data/site';
import { getStudent } from './track';
import { lClasses, lNewClass, lSetClass, lClassOps, lCount, lMembersOf } from './localdb';

export type ClassCode = { code: string; name: string; created: string; fw?: string; year?: string; exams?: string[]; hv?: boolean; members?: number };
export type StudentRow = {
  name: string; email: string; group: string; exams: string; joined: string; last: string; days: number;
  week: number; practice: number; success: number | null; quizN: number; quiz: Record<string, number>;
};
export type WeakTopic = { topic: string; title: string; practice: number | null; tries: number; quiz: number | null; quizzed: number; score: number };
export type Comment = { time: string; name: string; heading: string; type: string; text: string; link: string; done: boolean };
export type Report = { students: StudentRow[]; waiting?: { email: string; name: string; invited: string }[]; weak: WeakTopic[]; titles: Record<string, string>; comments: Comment[] };
export type TeacherReply = { ok: boolean; err?: string; codes?: ClassCode[] } & Partial<Report> & Record<string, any>;

const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

export async function teacherCall(req: { a: string } & Record<string, unknown>): Promise<TeacherReply> {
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
  const me = getStudent()!;
  const mine = () => lClasses().filter((c) => c.email === me.email && c.active).map((c) => ({ ...c, members: lCount(c.code) }));
  if (req.a === 'newcode') lNewClass(String(req.name), me.email, me.name, req as never);
  if (req.a === 'delcode') lSetClass(String(req.code), { active: false });
  if (req.a === 'setcode') lSetClass(String(req.code), req);
  if (['members', 'addmembers', 'delmember', 'invite'].includes(req.a)) return lClassOps(req, me.name);
  const codes = mine();
  if (req.a !== 'report') return { ok: true, codes };
  const day = (n: number) => new Date(Date.now() - n * 864e5).toISOString();
  return {
    ok: true,
    titles: { '737923/networks': 'רשתות תקשורת ברכב', '737923/simulation': 'סימולציה ובדיקות', '737913/brakes': 'מערכות בלימה' },
    waiting: lMembersOf(String(req.code)).filter((m) => !m.registered).map((m) => ({ email: m.email, name: m.name, invited: m.invited })),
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
