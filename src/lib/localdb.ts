// בהרצה מקומית בלבד (localhost): כיתות, רשימות כיתה וסטודנטים רשומים נשמרים בדפדפן,
// כדי שמסך המנהל, מסך המרצה וחלון ההרשמה יראו את אותם נתונים כמו בשרת.
export type LClass = { code: string; name: string; email: string; teacher: string; created: string; active: boolean; fw: string; year: string; exams: string[]; hv: boolean; join?: string };
type LMember = { code: string; email: string; name: string; added: string; by: string };

const read = <T>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
const write = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
export const lClasses = () => read<LClass[]>('rp:local-classes', []).map((c) => ({ fw: '', year: '', exams: [], hv: false, ...c }));
const saveClasses = (c: LClass[]) => write('rp:local-classes', c);
const lMembers = () => read<LMember[]>('rp:local-members', []);
const registered = () => new Set(read<string[]>('rp:local-registered', []));
export const lRegister = (email: string) => write('rp:local-registered', [...registered().add(email)]);

const rnd = (n: number) => Array.from({ length: n }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
// קישור הצטרפות: op 'new' מחליף את המפתח, 'off' מכבה (כמו setJoin_ בשרת)
export function lSetJoin(code: string, op: string) {
  saveClasses(lClasses().map((c) => (c.code !== code ? c : { ...c, join: op === 'off' ? '' : rnd(10) })));
}
export function lJoinClass(code: string, key: string) {
  return lClasses().find((c) => c.active && c.code === code.toUpperCase() && !!c.join && c.join === key.toUpperCase()) ?? null;
}
export function lNewClass(name: string, email: string, teacher: string, st: Partial<LClass>) {
  const code = rnd(6);
  saveClasses([...lClasses(), { code, name, email, teacher, created: new Date().toISOString(), active: true, fw: st.fw ?? '', year: st.year ?? '', exams: st.exams ?? [], hv: !!st.hv, join: rnd(10) }]);
  return code;
}
export function lSetClass(code: string, req: Record<string, unknown>, lec?: { email: string; name: string }) {
  saveClasses(lClasses().map((c) => c.code !== code ? c : {
    ...c,
    ...(lec ? { email: lec.email, teacher: lec.name } : {}),
    ...(req.name ? { name: String(req.name) } : {}),
    ...(req.active != null ? { active: !!req.active } : {}),
    ...(req.fw != null ? { fw: String(req.fw), year: String(req.year ?? ''), exams: (req.exams as string[]) ?? [], hv: !!req.hv } : {}),
  }));
}
export function lMembersOf(code: string) {
  const reg = registered();
  return lMembers().filter((m) => m.code === code).map((m) => ({ ...m, registered: reg.has(m.email) }));
}
export function lCount(code: string) { return lMembers().filter((m) => m.code === code).length; }
export function lClassesOf(email: string) {
  const codes = new Set(lMembers().filter((m) => m.email === email).map((m) => m.code));
  return lClasses().filter((c) => c.active && codes.has(c.code)).map(({ code, name, teacher, fw, year, exams, hv }) => ({ code, name, teacher, fw, year, exams, hv }));
}
export function lAddMembers(code: string, list: { email: string; name: string }[], by: string) {
  const all = lMembers();
  const have = new Set(all.filter((m) => m.code === code).map((m) => m.email));
  const add = list.filter((m) => !have.has(m.email)).map((m) => ({ code, email: m.email, name: m.name, added: new Date().toISOString(), by }));
  write('rp:local-members', [...all, ...add]);
  return add.length;
}

// פעולות הרשימה (members/addmembers/delmember), כמו classOps_ בשרת
export function lClassOps(req: Record<string, unknown>, by: string) {
  const code = String(req.code);
  if (req.a === 'addmembers') {
    const added = lAddMembers(code, req.list as { email: string; name: string }[], by);
    return { ok: true, added, members: lMembersOf(code) };
  }
  if (req.a === 'delmember') write('rp:local-members', lMembers().filter((m) => !(m.code === code && m.email === req.member)));
  return { ok: true, members: lMembersOf(code) };
}
