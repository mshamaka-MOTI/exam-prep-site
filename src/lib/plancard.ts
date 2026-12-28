// כרטיס התוכנית: מלא בראש "המסלול שלי" (/my/<שאלון>), ומקוצר ב-/my/ ובדף הבית.
// בלי נקודות, בלי הפסד על החמצה ובלי דירוג: ספירה לאחור, מוכנות, יעד שבועי, רצף, המשימה של היום ומפת הנושאים.
import { getStudent, verified } from './track';
import { url } from './url';
import { MASTERY } from '../data/learning';
import { getPlan, markBadges, summary, type Summary } from './planstore';
import { masteryLevel, PHASE_TEXT } from './plan';
import { STATUS_LABEL } from './progress';

const el = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const link = (href: string, text: string, cls = '') => { const a = el('a', cls, text) as HTMLAnchorElement; a.href = href; return a; };
const openWizard = () => document.dispatchEvent(new CustomEvent('rp:plan-open'));

export const planReady = () => verified() && !!getStudent()?.token;

function ring(done: number, goal: number) {
  const p = Math.min(100, Math.round((done / Math.max(1, goal)) * 100));
  const box = el('div', 'pc-ring');
  box.style.setProperty('--p', String(p));
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `השבוע: ${done} שאלות מתוך יעד של ${goal}`);
  box.append(el('b', '', `${done}/${goal}`), el('small', '', 'השבוע'));
  return box;
}

function head(s: Summary, short: boolean) {
  const row = el('div', 'pc-head');
  const c = el('div', 'pc-count');
  const exam = s.main ? `${s.main.code} ${s.main.name}` : '';
  if (s.left === null) c.append(el('b', '', '✓'), el('small', '', 'הבחינה עברה'));
  else c.append(el('b', '', s.left === 0 ? 'היום' : String(s.left)), el('small', '', s.left === 0 ? 'הבחינה היום. בהצלחה!' : 'ימים לבחינה'));
  if (exam) c.append(el('small', 'muted', exam));
  const ready = el('div', 'pc-ready');
  ready.append(el('span', 'pc-label', `מוכן ל־${s.readiness}% מהבחינה`));
  const bar = el('div', 'my-bar'); const fill = el('span'); fill.style.width = s.readiness + '%'; bar.append(fill);
  bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100'); bar.setAttribute('aria-valuenow', String(s.readiness));
  bar.setAttribute('aria-label', 'מוכנות לבחינה');
  ready.append(bar);
  ready.append(el('span', 'pc-streak', s.streak ? `${s.streak} ימים ברצף` + (s.weeksDone ? ` · ${s.weeksDone} שבועות ביעד` : '') : s.weeksDone ? `${s.weeksDone} שבועות ביעד` : 'הרצף מתחיל בשאלה הראשונה של היום'));
  if (!short) ready.append(el('p', 'pc-phase', PHASE_TEXT[s.phase]));
  row.append(c, ring(s.weekDone, s.weekly), ready);
  return row;
}

function tasksList(s: Summary) {
  const sec = el('section', 'pc-tasks');
  const doneN = s.tasks.filter((t) => t.done).length;
  const h = el('h3', '', 'המשימה של היום');
  if (s.tasks.length) h.append(el('small', 'muted', ` · ${doneN} מתוך ${s.tasks.length}`));
  sec.append(h);
  if (!s.tasks.length) { sec.append(el('p', 'muted', 'אין משימה להיום. אפשר לבחור נושא מהמפה למטה.')); return sec; }
  const ol = el('ol', 'pc-list');
  for (const t of s.tasks) {
    const li = el('li');
    li.dataset.done = String(t.done);
    li.append(el('span', 'pc-mark', t.done ? '✓' : ''));
    li.firstElementChild!.setAttribute('aria-hidden', 'true');
    if (t.kind === 'exam') {
      li.append(link(t.url, `מבחן מלא: ${t.label}`), el('small', 'muted', ' · מבחן מלא אחד בשבוע, עם שעון, כמו בבחינה'));
    } else {
      li.append(link(t.url, t.title), el('small', 'muted', ' · ' + t.topic + (t.bucket === 'review' ? ' · חזרה' : '')));
    }
    if (t.done) li.append(el('span', 'sr-only', ' (בוצע היום)'));
    ol.append(li);
  }
  sec.append(ol);
  return sec;
}

function topicMap(s: Summary) {
  const sec = el('section', 'pc-map');
  sec.append(el('h3', '', 'מפת הנושאים'));
  for (const d of s.data) {
    if (s.data.length > 1) sec.append(el('h4', '', `${d.code} ${d.name}`));
    const ul = el('ul', 'pc-topics');
    const states = s.states[d.code] ?? [];
    d.topics.forEach((t, i) => {
      const lv = masteryLevel(t, s.marks);
      const li = el('li');
      li.dataset.lv = String(lv);
      const a = link(`${d.base}topic/${t.id}/`, t.title);
      li.append(a, el('small', '', MASTERY.levels[lv]));
      if (states[i]?.status === 'review') { li.dataset.review = 'true'; li.append(el('small', 'pc-review', STATUS_LABEL.review)); }
      ul.append(li);
    });
    sec.append(ul);
  }
  return sec;
}

function toast(s: Summary) {
  if (!s.badges.length) return null;
  const b = el('p', 'pc-badge', s.badges[s.badges.length - 1].text);
  b.setAttribute('role', 'status');
  markBadges(s.badges.map((x) => x.id)); // כל אבן דרך מוצגת פעם אחת
  return b;
}

/** מצייר את הכרטיס. full = "המסלול שלי" של שאלון; short = דף הבית ו-/my/.
 *  quiet: בדף הבית הכפתור הראשי הוא "המשך מהמקום שעצרת" (src/lib/home-next.ts), ולכן הכפתור כאן משני */
export async function renderPlanCard(box: HTMLElement, mode: 'full' | 'short', quiet = false) {
  box.innerHTML = '';
  if (!planReady()) { box.hidden = true; return; }
  const plan = getPlan();
  if (!plan) {
    box.hidden = false;
    box.append(el('h2', '', 'מתי הבחינה, ובאיזה קצב?'), el('p', '', 'לא חובה. בוחרים מועד וקצב לימוד, ומקבלים משימה לכל יום ויעד שבועי עד הבחינה.'));
    const b = el('button', 'btn btn-main', 'בחירת מועד וקצב') as HTMLButtonElement;
    b.type = 'button'; b.addEventListener('click', openWizard);
    box.append(b);
    return;
  }
  const s = await summary(plan);
  box.hidden = false;
  const top = el('div', 'pc-top');
  top.append(el('h2', '', mode === 'full' ? 'התוכנית שלי' : 'התוכנית שלי להיום'));
  const ch = el('button', 'linklike pc-change', 'שינוי בחינה או קצב') as HTMLButtonElement;
  ch.type = 'button'; ch.addEventListener('click', openWizard);
  top.append(ch);
  box.append(top);
  const t = toast(s);
  if (t) box.append(t);
  box.append(head(s, mode === 'short'));
  if (mode === 'short') {
    const doneN = s.tasks.filter((x) => x.done).length;
    const p = el('p', 'pc-go');
    p.append(link(url(`/my/${s.main?.code ?? plan.main}/#today`), s.tasks.length ? `${quiet ? 'כל המשימות של היום' : 'למשימה של היום'} (${doneN}/${s.tasks.length}) ←` : 'ל"המסלול שלי" ←', quiet ? 'btn' : 'btn btn-main'));
    box.append(p);
    return;
  }
  box.append(tasksList(s), topicMap(s));
}

/** מחבר את הכרטיס לדף: מצייר, ומצייר מחדש כשהתוכנית או ההרשמה משתנות */
export function mountPlanCard(box: HTMLElement, mode: 'full' | 'short', quiet = false) {
  const draw = () => renderPlanCard(box, mode, quiet);
  document.addEventListener('rp:plan-changed', draw);
  document.addEventListener('rp:path', draw);
  addEventListener('storage', (e) => { if (e.key === 'rp:plan' || e.key === 'rp:student') draw(); });
  addEventListener('pageshow', (e) => { if ((e as PageTransitionEvent).persisted) draw(); }); // חזרה מדף שאלה: ✓ מעודכן
  return draw();
}
