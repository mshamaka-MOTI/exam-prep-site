// נתוני שאלון לתוכנית האישית (src/lib/planstore.ts): נושאים, שאלות, משקל כל נושא בבחינות העבר, מבחנים מלאים.
// אותו חישוב כמו בדף "המסלול שלי" (/my/<שאלון>), כדי שדף הבית, /my/ ואשף "הבחינה שלי" יוכלו לבנות את התוכנית.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { exams } from '../../data/exams';
import { dedupe } from '../../lib/dedupe';
import { url } from '../../lib/url';

export function getStaticPaths() {
  return exams.filter((e) => e.active).map((e) => ({ params: { code: e.code }, props: { code: e.code } }));
}

export const GET: APIRoute = async ({ props }) => {
  const { code } = props as { code: string };
  const exam = exams.find((e) => e.code === code)!;
  const topics = (await getCollection('topics', (t) => t.data.exam === code && !t.data.draft)).sort((a, b) => a.data.order - b.data.order);
  const all = await getCollection('questions', (q) => q.data.exam === code);
  const qs = dedupe(all).list;
  const past = new Map<string, number>();
  for (const q of all) if (q.data.sitting) past.set(q.data.topic, (past.get(q.data.topic) ?? 0) + 1);
  const maxPast = Math.max(1, ...past.values());
  const body = {
    code,
    name: exam.name,
    base: url('/'),
    topics: topics.map((t) => ({
      id: t.id,
      title: t.data.title,
      weight: (past.get(t.id) ?? 0) / maxPast,
      pastCount: past.get(t.id) ?? 0,
      qids: qs.filter((q) => q.data.topic === t.id).map((q) => q.id),
    })),
    titles: Object.fromEntries(qs.map((q) => [q.id, q.data.title])),
    sittings: (exam.sittings ?? []).map((s) => ({
      id: s.id,
      label: s.label,
      qids: all.filter((q) => q.data.sitting === s.id).map((q) => q.id),
    })),
  };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
};
