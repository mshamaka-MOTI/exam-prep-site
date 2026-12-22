// שאלה אחת כקובץ JSON, למחולל הבחינות: הוא טוען רק את השאלות שנבחרו לבחינה
import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { inlineHtml } from '../../lib/inline';
import { termsHtml } from '../../lib/terms';
import { fixedOrder } from '../../lib/sim';
import { exams } from '../../data/exams';

type Q = CollectionEntry<'questions'>;
const simExams = new Set(exams.filter((e) => e.active && e.sittings?.length).map((e) => e.code));

export async function getStaticPaths() {
  const qs = await getCollection('questions', (q) => simExams.has(q.data.exam));
  return qs.map((q) => ({ params: { id: q.id }, props: { q } }));
}

export const GET: APIRoute = ({ props }) => {
  const q = (props as { q: Q }).q;
  const html = q.rendered?.html ?? '';
  const [body, rest = ''] = html.split('<!-- solution -->');
  const [sol, model = ''] = rest.split('<!-- model-answer -->');
  const d = q.data;
  return new Response(
    JSON.stringify({
      title: d.title,
      source: d.source.label,
      kind: d.kind,
      body,
      sol: sol + termsHtml(q),
      model,
      figure: d.figure ?? null,
      options: d.kind === 'closed' ? (d.options ?? []).map(inlineHtml) : null,
      answer: d.answer ?? null,
      fixed: d.kind === 'closed' ? fixedOrder(q, sol) : true,
    }),
    { headers: { 'Content-Type': 'application/json' } },
  );
};
