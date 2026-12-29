// "אחרי טעות" (src/components/Question.astro): שאלה דומה לתרגול מיד אחרי טעות.
// מועמדות: אותו נושא, אותו סוג (סגורה/פתוחה), לא השאלה עצמה ולא כפילות שלה ממועד אחר (src/lib/dedupe.ts).
// דירוג: מונחים משותפים, אותו סוג שאלה (חישוב/הסבר/...), אותו שאלון, ושאלה ממועד בחינה.
// הבחירה בזמן ריצה: קודם שאלה שעוד לא נענתה, אחר כך שאלה שטעו בה; שאלה שכבר הצליחו בה לא מוצעת.
// קובץ בלי DOM ובלי astro, כדי שאפשר יהיה לבדוק אותו ב־node --test.

export type SimQ = {
  id: string;
  topic: string;
  kind: string;
  type: string;
  exam: string;
  terms: string[];
  sitting?: string;
  dup?: string | null; // מפתח הכפילות של dedupe: אותה שאלה בכמה מועדים
};

export const SIMILAR_COUNT = 5;

export function rankSimilar(q: SimQ, pool: SimQ[], n = SIMILAR_COUNT): string[] {
  const terms = new Set(q.terms);
  return pool
    .filter((c) => c.id !== q.id && c.topic === q.topic && c.kind === q.kind && !(q.dup && c.dup === q.dup))
    .map((c, i) => ({
      id: c.id,
      i,
      s:
        3 * c.terms.filter((t) => terms.has(t)).length +
        (c.type === q.type ? 2 : 0) +
        (c.exam === q.exam ? 1 : 0) +
        (c.sitting ? 1 : 0),
    }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, n)
    .map((c) => c.id);
}

/** status: הסימון השמור לשאלה (rp:<id>): 'good' / 'partial' / 'bad', או null אם עוד לא נענתה. */
export function pickSimilar(ids: string[], status: (id: string) => string | null): string | null {
  return ids.find((id) => !status(id)) ?? ids.find((id) => status(id) !== 'good') ?? null;
}
