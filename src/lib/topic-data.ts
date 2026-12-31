// אוסף את התוכן של האתר (שיעורים, מעבדות, שאלות) לבניית אינדקס הנושאים. החישוב עצמו ב־topic-tree.ts
import { getCollection, render } from 'astro:content';
import { exams } from '../data/exams';
import { TOPIC_INDEX } from '../data/topic-index';
import { labCatalog } from './labs-catalog';
import { dedupe } from './dedupe';
import { buildTopicData, type TopicData } from './topic-tree';

let cache: Promise<TopicData> | null = null;

async function build(): Promise<TopicData> {
  const active = exams.filter((e) => e.active);
  const rank = (code: string) => active.findIndex((e) => e.code === code);
  const topics = (await getCollection('topics', (t) => !t.data.draft && rank(t.data.exam) >= 0))
    .sort((a, b) => rank(a.data.exam) - rank(b.data.exam) || a.data.order - b.data.order);
  const lessons = await Promise.all(topics.map(async (t) => ({
    id: t.id, title: t.data.title, exam: t.data.exam, headings: (await render(t)).headings.map(({ slug, text }) => ({ slug, text })),
  })));
  // אותן שאלות כמו בדף הנושא, אחרי איחוד כפולות, כדי שכל קישור יוביל לשאלה שמוצגת שם
  const all = (await getCollection('questions')).sort((a, b) => a.data.difficulty - b.data.difficulty || a.data.order - b.data.order);
  const questions = topics.flatMap((t) => dedupe(all.filter((q) => q.data.topic === t.id)).list.map((q) => ({
    id: q.id, topic: t.id, exam: q.data.exam, title: q.data.title, stem: (q.body ?? '').split('<!-- solution -->')[0],
  })));
  return buildTopicData({
    index: TOPIC_INDEX,
    exams: active,
    lessons,
    labs: (await labCatalog()).map((l) => ({ id: l.id, title: l.title, topics: l.topics.map((t) => t.id) })),
    questions,
    warn: (m) => console.warn(`[topic-index] ${m}`),
  });
}

export const topicData = () => (cache ??= build());
