// נתונים ל"אחרי טעות" (src/components/Question.astro), מחושבים פעם אחת בבנייה:
// לכל נושא, השאלות שמוצגות בדף הנושא (אותו מיון ואותו dedupe כמו ב־src/pages/topic/[...id].astro),
// כדי שהקישור לשאלה דומה תמיד יוביל לשאלה שקיימת בדף. וגם שם הנושא, והאם יש לו שיעור.
import { getCollection, type CollectionEntry } from 'astro:content';
import { dedupe, key } from './dedupe';
import type { SimQ } from './similar';

type Q = CollectionEntry<'questions'>;

export const toSim = (q: Q): SimQ => ({
  id: q.id,
  topic: q.data.topic,
  kind: q.data.kind,
  type: q.data.type,
  exam: q.data.exam,
  terms: (q.data.terms ?? []).map((t) => (typeof t === 'string' ? t : t.id)), // reference('glossary') מגיע כ־{ collection, id }
  sitting: q.data.sitting,
  dup: key(q),
});

type Pool = {
  pool: (topic: string) => SimQ[];
  title: (id: string) => string;
  topicTitle: (topic: string) => string;
  hasLesson: (topic: string) => boolean;
};

let cache: Promise<Pool> | null = null;

async function build(): Promise<Pool> {
  const [questions, topics] = await Promise.all([getCollection('questions'), getCollection('topics')]);
  const byTopic = new Map<string, Q[]>();
  for (const q of questions) byTopic.set(q.data.topic, [...(byTopic.get(q.data.topic) ?? []), q]);
  const pools = new Map<string, SimQ[]>();
  for (const [topic, list] of byTopic) {
    const sorted = list.sort((a, b) => a.data.difficulty - b.data.difficulty || a.data.order - b.data.order);
    pools.set(topic, dedupe(sorted).list.map(toSim));
  }
  const titles = new Map(questions.map((q) => [q.id, q.data.title]));
  const tmap = new Map(topics.map((t) => [t.id, t]));
  return {
    pool: (topic) => pools.get(topic) ?? [],
    title: (id) => titles.get(id) ?? '',
    topicTitle: (topic) => tmap.get(topic)?.data.title ?? '',
    hasLesson: (topic) => { const t = tmap.get(topic); return !!t && ((t.body ?? '').trim().length > 0 || t.data.labs.length > 0); },
  };
}

export function topicPool(): Promise<Pool> {
  return (cache ??= build());
}
