// תרגול מעורב מכמה נושאים (src/pages/practice): אילו שאלות מתאימות לבחירה, ובאיזה סדר.
// קובץ בלי DOM ובלי astro, כדי שאפשר יהיה לבדוק אותו ב־node --test.
import type { Hist } from './progress.ts';

export type PTopic = { id: string; title: string; qs: [string, 0 | 1][] }; // 1 = שאלה סגורה
export type PChoice = { from: 'all' | 'weak' | 'pick'; topics: string[]; kind: '' | '0' | '1'; n: number };
export type PItem = { id: string; topic: string };

/** השאלות שמתאימות לבחירה, לפי נושא. weak: שאלות שהסימון האחרון שלהן הוא טעות או "חלקית" */
export function matching(data: PTopic[], c: PChoice, hist: Hist): { topic: string; ids: string[] }[] {
  return data
    .filter((t) => c.from !== 'pick' || c.topics.includes(t.id))
    .map((t) => ({ topic: t.id, ids: t.qs.filter(([id, k]) => (!c.kind || String(k) === c.kind) && (c.from !== 'weak' || (!!hist[id] && hist[id][1] !== 'good'))).map(([id]) => id) }))
    .filter((t) => t.ids.length);
}
export const countMatching = (data: PTopic[], c: PChoice, hist: Hist) => matching(data, c, hist).reduce((n, t) => n + t.ids.length, 0);

const shuffle = <T>(a: T[], rand: () => number): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

/** n שאלות בסבב בין הנושאים. בכל נושא: קודם שאלות שעוד לא נענו, אחר כך שאלות שטעו בהן, ובסוף שאלות שהצליחו בהן */
export function pickPractice(data: PTopic[], c: PChoice, hist: Hist, rand: () => number = Math.random): PItem[] {
  const rank = (id: string) => (!hist[id] ? 0 : hist[id][1] === 'good' ? 2 : 1);
  const lists = shuffle(matching(data, c, hist), rand).map((t) => ({ topic: t.topic, ids: shuffle(t.ids, rand).sort((a, b) => rank(a) - rank(b)) }));
  const out: PItem[] = [];
  for (let i = 0; out.length < c.n && lists.some((l) => i < l.ids.length); i++) {
    for (const l of lists) if (i < l.ids.length && out.length < c.n) out.push({ id: l.ids[i], topic: l.topic });
  }
  return out;
}
