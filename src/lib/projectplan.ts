// קבוצות פרויקט גמר: לוח זמנים שראש המגמה קובע לכל קבוצה (מסך /admin/project/), וסטודנטים בוחרים קבוצה ב-/project/schedule/.
// הנתונים נשמרים בלשונית "קבוצות פרויקט" בגיליון, דרך ה-Apps Script (feedback/apps-script.gs).
import { feedback } from '../data/site';

export type Milestone = { t: string; d: string };
export type PGroup = {
  id: string; name: string; type: 'college' | 'practicum'; active: boolean;
  college: string; head: string; coord: string; fee: number;
  milestones: Milestone[]; final: string; internal: string; external: string;
};

export const TYPE_NAME = { college: 'פרויקט במכללה (דגם פעיל)', practicum: 'פרקטיקום בתעשייה' } as const;

// הצעת ברירת מחדל: ימים לפני הגשת הספר הסופי. המנהל משנה כל שורה.
export const TEMPLATE: Record<PGroup['type'], { t: string; off: number }[]> = {
  college: [
    { off: -140, t: 'הצעת פרויקט חתומה' },
    { off: -105, t: 'תכנון ראשוני: הגדרת הצורך, סקר ספרות, מטרה, דרישות בטיחות ותרשים סכמטי של הדגם' },
    { off: -70, t: 'תכנון מפורט: רשימת ציוד ורכיבים, חישובים הנדסיים, ותחילת בניית הדגם' },
    { off: -35, t: 'דגם פעיל עובד: מדידות, ניתוח תקלות ותרשים מלבנים' },
    { off: -21, t: 'טיוטה מלאה של ספר הפרויקט, מצגת וסרטון של הדגם פועל' },
  ],
  practicum: [
    { off: -140, t: 'הצעת פרויקט חתומה ואישור מעסיק' },
    { off: -105, t: 'משימות קליטה: המוסך, סקיצה, מבנה ארגוני, עמדת עבודה ובטיחות' },
    { off: -77, t: 'מקרי בוחן 1–2' },
    { off: -56, t: 'מקרי בוחן 3–4' },
    { off: -35, t: 'מקרי בוחן 5–6 ואישור מעסיק על השעות' },
    { off: -21, t: 'טיוטה מלאה של ספר הפרויקט ומצגת' },
  ],
};

const DAY = 86400000;
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export const parse = (s: string) => new Date(s + 'T00:00:00Z');
export const he = (s: string) => { const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };
// שישי ושבת מוקדמים ליום חמישי
export const toThu = (d: Date) => { while (d.getUTCDay() === 5 || d.getUTCDay() === 6) d = new Date(+d - DAY); return d; };
export const shift = (s: string, days: number) => iso(toThu(new Date(+parse(s) + days * DAY)));

export function suggest(type: PGroup['type'], final: string): Milestone[] {
  return TEMPLATE[type].map((m) => ({ t: m.t, d: shift(final, m.off) }));
}

// כל השורות שהסטודנט רואה, לפי הסדר
export function timeline(g: PGroup): (Milestone & { info?: boolean })[] {
  const rows: (Milestone & { info?: boolean })[] = [...g.milestones];
  if (g.final) rows.push({ t: 'ספר סופי חתום (הגשה סופית)', d: g.final });
  if (g.internal) rows.push({ t: 'הגנה פנימית במכללה', d: g.internal });
  if (g.external) rows.push({ t: 'המכללה שולחת PDF לבוחנים (עד שבועיים לפני ההגנה)', d: shift(g.external, -14), info: true });
  if (g.external) rows.push({ t: 'הגנה חיצונית', d: g.external });
  return rows;
}

export function warnings(g: PGroup): string[] {
  const w: string[] = [];
  const ds = timeline(g).map((r) => r.d).filter(Boolean);
  if (ds.some((d, i) => i > 0 && d < ds[i - 1])) w.push('יש תאריכים שלא לפי הסדר.');
  if (g.milestones.some((m) => !m.d)) w.push('יש שלב בלי תאריך.');
  if (!g.final) w.push('חסר תאריך הגשה סופית.');
  if (g.internal && g.final && g.internal <= g.final) w.push('ההגנה הפנימית צריכה להיות אחרי ההגשה הסופית.');
  if (g.external && g.final && g.final > shift(g.external, -14)) w.push('ההגשה הסופית אחרי המועד שבו המכללה שולחת את הספר לבוחנים.');
  return w;
}

// בהרצה מקומית לא פונים לשרת: הקבוצות נשמרות בדפדפן, והקוד למנהל הוא 123456
const LOCAL = typeof location !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const MOCK = 'rp:pg-mock';
const mock = (): PGroup[] => { try { return JSON.parse(localStorage.getItem(MOCK) || '[]'); } catch { return []; } };

export async function publicGroups(): Promise<PGroup[] | null> {
  if (LOCAL) return mock().filter((g) => g.active);
  try {
    const r = await fetch(feedback.endpoint + '?a=pgroups');
    const j = await r.json();
    return j.ok ? (j.groups as PGroup[]) : null;
  } catch {
    return null;
  }
}

export type Lecturer = { email: string; name: string; inst: string; status: string; asked: string; codes: number };
export type AdminClass = { code: string; name: string; email: string; teacher: string; created: string; active: boolean; students: number };
export type AdminReply = { ok: boolean; err?: string; token?: string; groups?: PGroup[]; lecturers?: Lecturer[]; classes?: AdminClass[] };

export async function adminCall(req: Record<string, unknown>): Promise<AdminReply> {
  if (LOCAL) {
    if (req.a === 'send') return { ok: true };
    if (req.a === 'verify') return req.code === '123456' ? { ok: true, token: 'local-admin' } : { ok: false, err: 'wrong' };
    if (req.token !== 'local-admin') return { ok: false, err: 'auth' };
    if (req.a === 'classes' || req.a === 'newclass' || req.a === 'setclass') {
      const ls = (JSON.parse(localStorage.getItem('rp:local-lects') || '[]') as Lecturer[]).filter((l) => l.status === 'מאושר');
      if (!ls.length) ls.push({ email: 'teacher@example.com', name: 'יוסי מורה', inst: 'תיכון עמל', status: 'מאושר', asked: '', codes: 0 });
      let cs: AdminClass[] = JSON.parse(localStorage.getItem('rp:local-classes') || '[]');
      const lec = ls.find((l) => l.email === req.email);
      if (req.a === 'newclass' && lec) cs.push({ code: Math.random().toString(36).slice(2, 8).toUpperCase(), name: String(req.name), email: lec.email, teacher: lec.name, created: new Date().toISOString(), active: true, students: 0 });
      if (req.a === 'setclass') cs = cs.map((c) => c.code !== req.code ? c : { ...c, ...(lec ? { email: lec.email, teacher: lec.name } : {}), ...(req.name ? { name: String(req.name) } : {}), ...(req.active != null ? { active: !!req.active } : {}) });
      localStorage.setItem('rp:local-classes', JSON.stringify(cs));
      return { ok: true, classes: cs, lecturers: ls };
    }
    if (req.a === 'lecturers' || req.a === 'setlect') {
      const K = 'rp:local-lects';
      let ls: Lecturer[] = JSON.parse(localStorage.getItem(K) || 'null') ?? [
        { email: 'pending@example.com', name: 'דנה מרצה', inst: 'מכללת אורט', status: 'ממתין', asked: new Date().toISOString(), codes: 0 },
        { email: 'teacher@example.com', name: 'יוסי מורה', inst: 'תיכון עמל', status: 'מאושר', asked: new Date(Date.now() - 9e8).toISOString(), codes: 2 },
      ];
      if (req.a === 'setlect') ls = ls.map((l) => (l.email === req.email ? { ...l, status: req.status === 'ok' ? 'מאושר' : req.status === 'no' ? 'נדחה' : 'ממתין' } : l));
      localStorage.setItem(K, JSON.stringify(ls));
      return { ok: true, lecturers: ls };
    }
    let all = mock();
    if (req.a === 'save') { const g = req.group as PGroup; if (!g.id) g.id = Math.random().toString(36).slice(2, 14); all = all.filter((x) => x.id !== g.id).concat(g); }
    if (req.a === 'delete') all = all.filter((x) => x.id !== req.id);
    localStorage.setItem(MOCK, JSON.stringify(all));
    return { ok: true, groups: all };
  }
  try {
    const r = await fetch(feedback.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ admin: req }) });
    return (await r.json()) as AdminReply;
  } catch {
    return { ok: false, err: 'network' };
  }
}
