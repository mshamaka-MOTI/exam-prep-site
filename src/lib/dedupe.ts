// שאלה סגורה שהופיעה כמה פעמים (במאגר וגם בבחינה, או בכמה מועדים) מוצגת בדף הנושא ובבחינת ההתמצאות פעם אחת.
// זהות = אותו שאלון, אותן אפשרויות (בלי תלות בסדר, ברווחים ובפיסוק) ואותה תשובה נכונה.
// מטפלים רק בקבוצות שיש בהן שאלה ממועד בחינה; המבחנים המלאים לא משתנים.
import type { CollectionEntry } from 'astro:content';

type Q = CollectionEntry<'questions'>;
const norm = (s: string) => s.replace(/[\s.,:;׳'"״־\-–]/g, '').replace(/שניים/g, '2');

/** מפתח הזהות של שאלה סגורה (null לשאלה פתוחה). משמש גם את "שאלה דומה" (src/lib/similar.ts). */
export function key(q: Q) {
  const d = q.data;
  if (d.kind !== 'closed' || !d.options?.length || !d.answer) return null;
  return `${d.exam}|${norm(d.options[d.answer - 1])}|${d.options.map(norm).sort().join('|')}`;
}

/** מחזיר את הרשימה בלי כפילויות (באותו סדר), ולכל שאלה שנשארה: איפה עוד היא הופיעה. */
export function dedupe(list: Q[]): { list: Q[]; also: Map<string, string[]> } {
  const groups = new Map<string, Q[]>();
  for (const q of list) {
    const k = key(q);
    if (k) groups.set(k, [...(groups.get(k) ?? []), q]);
  }
  const drop = new Set<string>();
  const also = new Map<string, string[]>();
  for (const g of groups.values()) {
    if (g.length < 2 || !g.some((q) => q.data.sitting)) continue;
    // שומרים את השאלה מהמועד החדש ביותר
    const keep = [...g].sort((a, b) => (b.data.sitting ?? '').localeCompare(a.data.sitting ?? ''))[0];
    for (const q of g) if (q.id !== keep.id) drop.add(q.id);
    also.set(keep.id, g.filter((q) => q.id !== keep.id).map((q) => q.data.source.label));
  }
  return { list: list.filter((q) => !drop.has(q.id)), also };
}
