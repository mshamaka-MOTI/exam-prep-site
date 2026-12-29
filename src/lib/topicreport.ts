// מצייר את הציון והמשוב בנושא (src/components/TopicReport.astro), ומעדכן אחרי כל תשובה ואחרי שחזור מהחשבון.
import { leftText, readTopicGrade, topicFeedback, type TopicGrade } from './grade';
import { readLesson } from './history';
import { synced } from './sync';
import { getStudent } from './track';

type Data = { id: string; scored: boolean; base: string; quiz: string; qs: [string, string][] };
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const link = (href: string, text: string, cls = '') => { const a = el('a', cls, text); a.href = href; return a; };

const box = document.querySelector<HTMLElement>('[data-topic-report]');
if (box) {
  const d: Data = JSON.parse(box.dataset.topicReport!);
  const titles = new Map(d.qs);
  const topic = { id: d.id, scored: d.scored, qids: d.qs.map((q) => q[0]) };
  const line = document.querySelector<HTMLElement>('[data-topic-line]');

  const lessonText = () => {
    const l = readLesson(d.id);
    return !l || l[0] < 2 ? 'עוד לא התחלתם' : l[0] >= l[1] ? 'הושלם ✓' : `שלב ${l[0]} מתוך ${l[1]}`;
  };
  const practiceText = (g: TopicGrade) => (g.answered ? `${g.answered} מתוך ${g.total} שאלות · ${g.practice}% הצלחה` : `0 מתוך ${g.total} שאלות`);
  const quizText = (g: TopicGrade) => (!d.scored ? 'אין בנושא הזה' : g.quiz === null ? 'עוד לא עשיתם' : `${g.quiz}` + (g.tries > 1 ? ` (הגבוה מ־${g.tries} ניסיונות)` : ''));

  const paint = () => {
    const g = readTopicGrade(topic);
    const f = topicFeedback(g);
    if (!g.total && !d.scored) return; // נושא בלי שאלות: אין מה לסכם

    if (line) {
      line.hidden = false;
      line.dataset.state = g.state;
      line.textContent = '';
      if (g.state === 'none') line.append(`בסיום הנושא מקבלים ציון ומשוב. כדי לסיים: ${leftText(g)}. כל תשובה נשמרת.`);
      else {
        line.append(el('b', '', g.state === 'done' ? `✓ הנושא הושלם · הציון שלכם: ${g.grade}` : g.grade === null ? 'הנושא בתהליך' : `הנושא בתהליך · ציון ביניים: ${g.grade}`));
        line.append(g.state === 'done' ? ' ' : ` · נשאר: ${leftText(g)} `);
        if (document.querySelector('[data-tab="exam"]')) line.append(link('#exam', 'למשוב'));
      }
    }

    box.hidden = false;
    box.dataset.band = f.band === null || g.state !== 'done' ? '' : String(f.band);
    box.textContent = '';
    const ring = el('div', 'score-ring');
    ring.append(el('span', 'score-num', g.grade === null ? '–' : String(g.grade)), el('small', '', g.state === 'done' ? 'ציון בנושא' : 'ציון ביניים'));
    const body = el('div', 'tr-body');
    body.append(el('h2', '', f.title));
    f.lines.forEach((t) => body.append(el('p', '', t)));
    const dl = el('dl', 'tr-facts');
    for (const [k, v] of [['שיעור', lessonText()], ['תרגול', practiceText(g)], ['בחינת התמצאות', quizText(g)]]) { const w = el('div'); w.append(el('dt', '', k), el('dd', '', v)); dl.append(w); }
    body.append(dl);
    if (g.wrong.length) {
      const det = el('details', 'tr-wrong');
      det.append(el('summary', '', g.wrong.length === 1 ? 'שאלה אחת לתקן' : `${g.wrong.length} שאלות לתקן`));
      const ul = el('ul');
      g.wrong.forEach((id) => { const li = el('li'); li.append(link(d.base + '#q-' + id.replace(/\//g, '-'), titles.get(id) ?? id)); ul.append(li); });
      det.append(ul);
      body.append(det);
    }
    if (g.total > 0 || d.scored) {
      const how = d.scored && g.total ? `ציון הנושא: חצי מהתרגול (התשובה האחרונה בכל שאלה) וחצי מבחינת ההתמצאות (הציון הגבוה). מסיימים נושא אחרי ${g.need} שאלות תרגול ובחינה.`
        : d.scored ? 'ציון הנושא הוא הציון הגבוה בבחינת ההתמצאות.' : `ציון הנושא לפי התרגול (התשובה האחרונה בכל שאלה). מסיימים נושא אחרי ${g.need} שאלות.`;
      body.append(el('p', 'muted tr-how', how));
    }
    body.append(el('p', 'muted tr-saved', synced() ? `✓ שמור בחשבון שלך (${getStudent()!.email}), ויופיע בכל כניסה עם המייל.` : 'נשמר במכשיר הזה.'));
    box.append(ring, body);
  };
  paint();
  for (const ev of ['rp:marked', 'rp:synced', 'rp:quiz-done', 'rp:lesson']) document.addEventListener(ev, paint);
}
