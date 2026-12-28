// דף הבית: כפתור ראשי אחד.
// מי שעוד לא התחיל: "10 שאלות להיום". מי שהתחיל: "המשך מהמקום שעצרת".
// "המקום שעצרת": המשימה הבאה בתוכנית האישית; אחרת השיעור או השאלה האחרונים (rp:lastlesson, rp:hist);
// נושא שכל השאלות בו נענו מוביל לנושא המומלץ, ומי ששולט בכל הנושאים מגיע למבחנים המלאים.
// קובץ בלי DOM ובלי astro, כדי שאפשר יהיה לבדוק אותו ב־node --test.
type Mark = 'good' | 'partial' | 'bad';
export type Hist = Record<string, [number, Mark]>;
export type TopicRef = { id: string; title: string; qids: string[]; base: string };
export type PlanTask = { url: string; title?: string; label?: string; topic?: string; kind?: string; done: boolean };
export type LastLesson = { topic: string; t: number };
export type Next = { kind: 'today' | 'continue'; href: string; title: string; why: string; btn: string };

export const LAST_LESSON = 'rp:lastlesson';
export const CONTINUE_TITLE = 'המשך מהמקום שעצרת';

const qAnchor = (base: string, topic: string, id: string) => `${base}topic/${topic}/#q-${id.replace(/\//g, '-')}`;

export function homeNext(o: {
  code: string; // השאלון הראשון של הסטודנט
  base: string; // url('/')
  started: boolean; // ענה על שאלה כלשהי או סיים חימום
  todaySize: number;
  hist: Hist;
  topics: TopicRef[]; // הנושאים בשאלונים של הסטודנט
  lesson?: LastLesson | null;
  planTasks?: PlanTask[] | null;
  rec?: TopicRef | null; // הנושא המומלץ (recommend ב־src/lib/progress.ts)
}): Next {
  const { code, base, hist, topics } = o;
  if (!o.started) {
    return { kind: 'today', href: `${base}start/${code}/`, title: `${o.todaySize} שאלות להיום`, why: `${o.todaySize} שאלות קצרות מ־${code}, כל אחת מנושא אחר. אחרי כל תשובה רואים מיד אם צדקתם, ולמה.`, btn: 'מתחילים' };
  }
  const cont = (href: string, why: string): Next => ({ kind: 'continue', href, title: CONTINUE_TITLE, why, btn: 'להמשיך' });

  // 1. תוכנית אישית: המשימה הבאה שעוד לא בוצעה היום
  const task = o.planTasks?.find((t) => !t.done);
  if (task) return cont(task.url, task.kind === 'exam' ? `המשימה הבאה בתוכנית: מבחן מלא, ${task.label ?? ''}`.trim() : `המשימה הבאה בתוכנית: ${task.title ?? ''}${task.topic ? ` (${task.topic})` : ''}`);

  // 2. השאלה האחרונה שנענתה בשאלונים של הסטודנט, או השיעור האחרון אם נפתח אחריה
  const topicOf = new Map<string, TopicRef>();
  for (const t of topics) for (const id of t.qids) topicOf.set(id, t);
  let lastT = 0, lastTopic: TopicRef | undefined;
  for (const [id, [t]] of Object.entries(hist)) {
    const tp = topicOf.get(id);
    if (tp && t > lastT) { lastT = t; lastTopic = tp; }
  }
  const lessonTopic = o.lesson ? topics.find((t) => t.id === o.lesson!.topic) : undefined;
  if (lessonTopic && o.lesson!.t > lastT) return cont(`${lessonTopic.base}topic/${lessonTopic.id}/`, `השיעור "${lessonTopic.title}", מהשלב שבו עצרתם.`);
  if (lastTopic) {
    const left = lastTopic.qids.filter((id) => !hist[id]);
    if (left.length) return cont(qAnchor(lastTopic.base, lastTopic.id, left[0]), `"${lastTopic.title}": עוד ${left.length === 1 ? 'שאלה אחת' : left.length + ' שאלות'} בנושא.`);
  }

  // 3. הנושא שסיימתם מלא: לנושא המומלץ, ואם אין כזה, למבחן מלא
  if (o.rec) {
    const touched = o.rec.qids.some((id) => hist[id]);
    return cont(`${o.rec.base}topic/${o.rec.id}/${touched ? '#practice' : ''}`, `${lastTopic ? 'סיימתם את השאלות בנושא הקודם. ' : ''}הנושא הבא: "${o.rec.title}".`);
  }
  return cont(`${base}exam/${code}/#sittings`, 'שולטים בכל הנושאים. הזמן למבחן מלא, עם שעון, כמו בבחינה.');
}

/** קורא את השיעור האחרון מ־localStorage (או מכל אחסון דומה) בלי לזרוק שגיאה */
export function readLastLesson(get: (k: string) => string | null): LastLesson | null {
  try {
    const v = JSON.parse(get(LAST_LESSON) || 'null');
    return v && typeof v.topic === 'string' && typeof v.t === 'number' ? v : null;
  } catch { return null; }
}
