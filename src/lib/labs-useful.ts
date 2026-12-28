// "הכי שימושי לשאלון שלך" בדף האנימציות: לכל שאלון, המעבדות שהנושאים שלהן מופיעים הכי הרבה בבחינות העבר שלו.
// לשאלון בלי בחינות עבר באתר סופרים את כל השאלות שלו.
type Lab = { id: string; topics: { id: string; exam: string }[] };
type Q = { id: string; topic: string };

export const USEFUL_COUNT = 6;
const PER_TOPIC = 2; // לא יותר משתי מעבדות מאותו נושא, כדי שהרשימה תהיה מגוונת
const pastExam = (id: string) => /^[^/]+\/20\d\d-/.test(id);

export function usefulLabs(labs: Lab[], questions: Q[], exam: string): string[] {
  const own = questions.filter((q) => q.id.startsWith(exam + '/'));
  const past = own.filter((q) => pastExam(q.id));
  const n = new Map<string, number>();
  for (const q of past.length ? past : own) n.set(q.topic, (n.get(q.topic) ?? 0) + 1);
  const used = new Map<string, number>();
  const out: string[] = [];
  const ranked = labs
    .map((l) => ({ id: l.id, top: l.topics.filter((t) => t.exam === exam).map((t) => ({ t: t.id, n: n.get(t.id) ?? 0 })).sort((a, b) => b.n - a.n)[0] }))
    .filter((x) => x.top && x.top.n > 0)
    .sort((a, b) => b.top.n - a.top.n);
  for (const { id, top } of ranked) {
    if ((used.get(top.t) ?? 0) >= PER_TOPIC) continue;
    used.set(top.t, (used.get(top.t) ?? 0) + 1);
    out.push(id);
    if (out.length === USEFUL_COUNT) break;
  }
  return out;
}
