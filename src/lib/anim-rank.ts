// "הכי שימושי לשאלון שלך" בדף האנימציות: המעבדות של הנושאים שחוזרים הכי הרבה בבחינות העבר של השאלון.
// המשקל של כל נושא הוא אותו weight שהתוכנית האישית משתמשת בו (src/pages/plandata/[code].json.ts):
// כמה שאלות בבחינות העבר היו בנושא, ביחס לנושא הנפוץ ביותר בשאלון. נושא בלי שאלות בבחינות לא נכנס.
// קובץ בלי DOM, כדי שאפשר יהיה לבדוק אותו ב־node --test.
export const USEFUL_COUNT = 6;

export type LabRef = { id: string; topics: string[] };

export function rankLabs(labs: LabRef[], weight: Record<string, number>, n = USEFUL_COUNT): string[] {
  const seen = new Set<string>();
  return labs
    .map((l, i) => ({ id: l.id, i, w: Math.max(0, ...l.topics.map((t) => weight[t] ?? 0)), hits: l.topics.filter((t) => (weight[t] ?? 0) > 0).length }))
    .filter((x) => x.w > 0 && !seen.has(x.id) && seen.add(x.id))
    .sort((a, b) => b.w - a.w || b.hits - a.hits || a.i - b.i)
    .slice(0, n)
    .map((x) => x.id);
}
