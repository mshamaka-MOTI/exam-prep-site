// קטלוג האנימציות והמעבדות של האתר, נבנה לבד בזמן הבנייה.
// לא צריך לעדכן כאן כלום כשמוסיפים מעבדה: הקטלוג קורא את קובצי המעבדות (src/components/labs),
// את רשימת המעבדות ב־content.config.ts (הסדר שם = סדר ההוספה, החדשות בסוף),
// ואת שדה labs בדפי הנושא. מעבדה שלא מופיעה באף נושא פעיל לא נכנסת לקטלוג.
// תמונה מייצגת: public/labs/<id>/poster.webp (בתלת־ממד: public/labs/<dir>/poster.webp), 760 רוחב.
// כשמוסיפים מעבדה מוסיפים גם תמונה. בלעדיה הכרטיס בדף האנימציות מציג סמל כללי, והבנייה מדפיסה אזהרה.
import { getCollection } from 'astro:content';
import fs from 'node:fs';
import path from 'node:path';
import { exams } from '../data/exams';
import cfgRaw from '../content.config.ts?raw';

export type LabTopic = { id: string; title: string; exam: string; examName: string };
export type LabEntry = {
  id: string;
  title: string;
  goal: string;
  minutes?: number;
  kind: '3d' | '2d';
  poster?: string; // נתיב יחסי לשורש האתר, למשל /labs/turbo-3d/poster.webp
  posterW?: number;
  posterH?: number;
  topics: LabTopic[];
  rank: number; // מקום ברשימת ההוספה: גבוה = חדש יותר
  isNew: boolean;
};

/** כמה מהמעבדות האחרונות שנוספו מסומנות "חדש". */
export const NEW_COUNT = 6;

const files = import.meta.glob('../components/labs/*.astro', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const decode = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'");
const posterOf = (dir: string) =>
  fs.existsSync(path.join(process.cwd(), 'public', 'labs', dir, 'poster.webp')) ? `/labs/${dir}/poster.webp` : undefined;
/** תלת־ממד רק כשדף המעבדה טוען מודל (תיקיית js/mechanisms). גם מעבדות שטוחות משתמשות בעטיפה Lab3d. */
const is3d = (dir: string) => fs.existsSync(path.join(process.cwd(), 'public', 'labs', dir, 'js', 'mechanisms'));
const plain = (s: string) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const attr = (src: string, name: string) => src.match(new RegExp('(?:^|\\s)' + name + '="([^"]*)"'))?.[1];

type Meta = Omit<LabEntry, 'topics' | 'rank' | 'isNew'>;

function parseLab(src: string): Meta | null {
  if (src.includes('<Lab3d')) {
    const block = src.slice(src.indexOf('<Lab3d'));
    const id = attr(block, 'id');
    if (!id) return null;
    const dir = attr(block, 'dir') ?? id;
    return {
      id,
      title: plain(attr(block, 'stepTitle') ?? id),
      goal: plain(attr(block, 'goal') ?? ''),
      minutes: Number(block.match(/minutes=\{(\d+)\}/)?.[1]) || undefined,
      kind: is3d(dir) ? '3d' : '2d',
      poster: posterOf(dir),
      posterW: Number(block.match(/posterW=\{(\d+)\}/)?.[1]) || undefined,
      posterH: Number(block.match(/posterH=\{(\d+)\}/)?.[1]) || undefined,
    };
  }
  if (src.includes('<Lesson2d')) {
    // מעבדת דו־ממד שעטופה ב־Lesson2d (SteeringLab, SuspTypesLab): אותם שדות כמו Lab3d
    const block = src.slice(src.indexOf('<Lesson2d'));
    const id = attr(block, 'id');
    if (!id) return null;
    return {
      id,
      title: plain(attr(block, 'stepTitle') ?? id),
      goal: plain(attr(block, 'goal') ?? ''),
      minutes: Number(block.match(/minutes=\{(\d+)\}/)?.[1]) || undefined,
      kind: '2d',
      poster: posterOf(id),
    };
  }
  const tag = src.match(/<section[^>]*\bdata-lab="([^"]+)"[^>]*>/);
  if (!tag) return null;
  const meta = src.match(/class="lab-meta"[^>]*>([\s\S]*?)<\/(?:p|div)>/)?.[1] ?? '';
  return {
    id: tag[1],
    title: plain(attr(tag[0], 'data-step-title') ?? tag[1]),
    goal: plain(meta.replace(/<span class="chip">[\s\S]*?<\/span>/, '')),
    minutes: Number(meta.match(/כ[־-]?(\d+)\s*דקות/)?.[1]) || undefined,
    kind: tag[1].endsWith('-3d') ? '3d' : '2d',
    poster: posterOf(tag[1]),
  };
}

/** סדר ההוספה של המעבדות, מתוך z.enum של labs ב־content.config.ts. */
function addOrder(): string[] {
  const m = cfgRaw.match(/labs:\s*z\.array\(z\.enum\(\[([^\]]*)\]/);
  return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : [];
}

let cache: LabEntry[] | null = null;

/** כל המעבדות שמופיעות בנושאים פעילים, מהחדשה לישנה. */
export async function labCatalog(): Promise<LabEntry[]> {
  if (cache) return cache;
  const metas = new Map<string, Meta>();
  for (const src of Object.values(files)) {
    const m = parseLab(src);
    if (m) metas.set(m.id, m);
  }
  const active = new Set(exams.filter((e) => e.active).map((e) => e.code));
  const rankExam = (code: string) => exams.findIndex((e) => e.code === code);
  const examName = (code: string) => exams.find((e) => e.code === code)?.name ?? '';
  const topics = (await getCollection('topics', (t) => !t.data.draft && active.has(t.data.exam)))
    .sort((a, b) => rankExam(a.data.exam) - rankExam(b.data.exam) || a.data.order - b.data.order);
  const order = addOrder();
  const out: LabEntry[] = [];
  for (const [id, m] of metas) {
    const ts = topics.filter((t) => t.data.labs.includes(id as never));
    if (!ts.length) continue;
    out.push({
      ...m,
      topics: ts.map((t) => ({ id: t.id, title: t.data.title, exam: t.data.exam, examName: examName(t.data.exam) })),
      rank: order.indexOf(id),
      isNew: false,
    });
  }
  out.sort((a, b) => b.rank - a.rank);
  out.slice(0, NEW_COUNT).forEach((e) => (e.isNew = true));
  const noPoster = out.filter((e) => !e.poster).map((e) => e.id);
  if (noPoster.length) console.warn(`[labs-catalog] מעבדות בלי תמונה מייצגת (public/labs/<id>/poster.webp): ${noPoster.join(', ')}`);
  cache = out;
  return out;
}

/** כתובת שפותחת את שלב המעבדה בדף הנושא. */
export const labHref = (topicId: string, labId: string) => `/topic/${topicId}/#lab-${labId}`;
