// התוכנית השנתית של המורה בדפדפן: שמירה במכשיר (rp:yplan) ובשרת (teacherCall yplan / yplan-save, לשונית "תוכניות שנתיות").
// השרת גם מחליט אם הכלי פתוח למרצה (בשלב הבדיקה: רק בעל האתר). בהרצה מקומית (MOCK) אין שרת: הכלי פתוח והשמירה רק במכשיר.
import { MOCK } from './endpoint';
import { teacherCall } from './teacher';
import { isLecturer } from './track';
import { cleanPlan, type YPlan } from './yearplan';

const KEY = 'rp:yplan';

export function localPlan(): YPlan | null {
  try { return cleanPlan(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return null; }
}
function keepLocal(p: YPlan) {
  localStorage.setItem(KEY, JSON.stringify(p));
}

export type Access = { open: true; plan: YPlan | null; server: boolean } | { open: false; why: 'login' | 'closed' | 'server' };

/** האם הכלי פתוח, ואיזו תוכנית לטעון (החדשה מבין המכשיר והשרת) */
export async function openPlan(): Promise<Access> {
  if (!isLecturer()) return { open: false, why: 'login' };
  const mine = localPlan();
  if (MOCK) return { open: true, plan: mine, server: false };
  const r = await teacherCall({ a: 'yplan' });
  if (!r.ok) {
    if (r.err === 'closed') return { open: false, why: 'closed' };
    if (r.err === 'network' && mine) return { open: true, plan: mine, server: false }; // בלי אינטרנט: ממשיכים עם מה שבמכשיר
    return { open: false, why: 'server' };
  }
  const theirs = cleanPlan(r.plan);
  const plan = theirs && (!mine || theirs.updated > mine.updated) ? theirs : mine;
  if (plan) keepLocal(plan);
  return { open: true, plan, server: true };
}

/** שומר במכשיר מיד, ובשרת. מחזיר אם נשמר בשרת */
export async function savePlan(p: YPlan): Promise<'server' | 'local'> {
  p.updated = Date.now();
  keepLocal(p);
  if (MOCK) return 'local';
  const r = await teacherCall({ a: 'yplan-save', plan: p });
  return r.ok ? 'server' : 'local';
}
