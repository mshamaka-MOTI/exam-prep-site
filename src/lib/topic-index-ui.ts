// הצד של הדפדפן בדף /topics/: חיפוש, סינון לפי שאלון, ופתיחת נושא. הדף עצמו מגיע מהשרת עם רשימת הנושאים,
// ולכן גם בלי JavaScript אפשר להיכנס מכל נושא לשיעור שלו.
import { makeSearch, type Hit } from './topic-search.ts';
import type { DBranch, DTopic, TopicData } from './topic-tree.ts';

type Opts = {
  data: TopicData;
  href: (path: string) => string;
  mine?: string[]; // השאלונים של הסטודנט: הקישורים שלהם קודם
  blank?: boolean; // לפתוח שיעורים בלשונית חדשה
};
const PAGE = 10; // תוצאות במסך הראשון
const Q_FIRST = 4; // שאלות שמוצגות מכל שאלון לפני "עוד"

type Kid = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string | boolean | undefined> = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== false) el.setAttribute(k, v === true ? '' : v);
  el.append(...kids.filter((x): x is Node | string => !!x));
  return el;
}
const questionsText = (n: number) => (n === 1 ? 'שאלה אחת' : `${n} שאלות`);

export function mountTopicIndex(root: HTMLElement, { data, href, mine = [], blank = false }: Opts) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const form = $<HTMLFormElement>('[data-ti-form]');
  const input = $<HTMLInputElement>('[data-ti-q]');
  const select = $<HTMLSelectElement>('[data-ti-exam]');
  const clear = $<HTMLButtonElement>('[data-ti-clear]');
  const status = $('[data-ti-status]');
  const results = $('[data-ti-results]');
  const tree = $('[data-ti-tree]');
  const search = makeSearch(data);
  const known = Object.keys(data.exams);
  const order = [...known].sort((a, b) => Number(mine.includes(b)) - Number(mine.includes(a)));
  const examOf = (lesson: string) => data.lessons[lesson].exam;
  const rank = (code: string) => order.indexOf(code);
  const ext = blank ? { target: '_blank', rel: 'noopener' } : {};
  const link = (path: string, ...kids: Kid[]) => h('a', { href: href(path), ...ext }, ...kids);
  const code = (c: string) => h('bdi', { class: 'ti-code', title: data.exams[c] }, c);

  // ---- הכרטיס של נושא: שיעורים, אנימציות ותרגול ----
  const body = (t: DTopic): HTMLElement => {
    const ex = select.value;
    const ok = (c: string) => !ex || c === ex;
    const box = h('div', { class: 'ti-body' });
    const part = (title: string, ...kids: Kid[]) => box.append(h('section', { class: 'ti-part' }, h('h4', {}, title), ...kids));

    const at = t.at.filter((a) => ok(examOf(a.id)));
    if (at.length) part('לומדים', h('ul', { class: 'ti-links' }, ...[...at].sort((a, b) => rank(examOf(a.id)) - rank(examOf(b.id))).map((a) => {
      const l = data.lessons[a.id];
      return h('li', {}, link(`/topic/${a.id}/${a.slug ? '#' + encodeURIComponent(a.slug) : ''}`, a.text ?? l.title), ' ',
        h('span', { class: 'ti-where' }, a.text ? `בשיעור ${l.title} · ` : '', code(l.exam)));
    })));

    const labs = (t.labs ?? []).map((l) => ({ ...l, in: l.in.filter((x) => ok(examOf(x))).sort((a, b) => rank(examOf(a)) - rank(examOf(b))) })).filter((l) => l.in.length);
    if (labs.length) part('אנימציות ומעבדות', h('ul', { class: 'ti-links' }, ...labs.map((l) =>
      h('li', {}, link(`/topic/${l.in[0]}/#lab-${l.id}`, data.labs[l.id]), ' ', h('span', { class: 'ti-where' }, code(examOf(l.in[0])))))));

    const groups = new Map<string, number[]>();
    for (const i of t.q ?? []) {
      const c = data.questions[i][0].split('/')[0];
      if (ok(c)) groups.set(c, [...(groups.get(c) ?? []), i]);
    }
    const all = (t.all ?? []).filter(([id]) => ok(examOf(id))).sort((a, b) => rank(examOf(a[0])) - rank(examOf(b[0])));
    if (groups.size || all.length) {
      part('מתרגלים',
        ...[...groups].sort((a, b) => rank(a[0]) - rank(b[0])).map(([c, list]) => {
          const item = (i: number) => h('li', {}, link(questionPath(data.questions[i][0]), data.questions[i][1]));
          const ul = h('ul', { class: 'ti-links' }, ...list.slice(0, Q_FIRST).map(item));
          const wrap = h('div', { class: 'ti-qs' }, h('p', { class: 'ti-qhead' }, 'שאלון ', code(c), ` · ${questionsText(list.length)}`), ul);
          if (list.length > Q_FIRST) {
            const more = h('button', { type: 'button', class: 'ti-more' }, `עוד ${questionsText(list.length - Q_FIRST)}`);
            more.addEventListener('click', () => {
              const rest = list.slice(Q_FIRST).map(item);
              ul.append(...rest);
              more.remove();
              rest[0].querySelector('a')!.focus();
            });
            wrap.append(more);
          }
          return wrap;
        }),
        all.length > 0 && h('ul', { class: 'ti-links' }, ...all.map(([id, n]) =>
          h('li', {}, link(`/topic/${id}/#practice`, `כל התרגול של ${data.lessons[id].title}`), ' ', h('span', { class: 'ti-where' }, `${questionsText(n)} · `, code(examOf(id)))))));
    }
    box.append(t.cur
      ? h('p', { class: 'ti-cur' }, h('b', {}, 'בתוכנית הלימודים: '), t.cur.join(' · '))
      : h('p', { class: 'ti-cur' }, 'לא נמצא לנושא הזה סעיף מפורש בתוכניות הלימודים.'));
    return box;
  };
  /** מזהה שאלה ← הכתובת שלה בדף הנושא */
  const lessonOfQ = new Map<string, string>();
  data.questions.forEach(([id, , lesson]) => lessonOfQ.set(id, lesson));
  const questionPath = (id: string) => `/topic/${lessonOfQ.get(id)}/#q-${id.replace(/\//g, '-')}`;

  const card = (t: DTopic, where: string, tag: 'li' | 'div' = 'li') => {
    const codes = order.filter((c) => t.exams.includes(c) && (!select.value || c === select.value));
    const d = h('details', { class: 'ti-topic', 'data-topic': t.id },
      h('summary', {},
        h('span', { class: 'ti-title' }, t.title),
        h('span', { class: 'ti-meta' }, where && `${where} · `, ...codes.flatMap((c, i) => [i ? ' ' : '', code(c)]))));
    d.addEventListener('toggle', () => { if (d.open && !d.querySelector('.ti-body')) d.append(body(t)); });
    return h(tag, {}, d);
  };
  const open = (el: Element | null | undefined) => {
    const d = el?.closest('details') ?? el?.querySelector('details');
    if (d) d.open = true;
    return d as HTMLDetailsElement | undefined;
  };

  // ---- העץ המלא, לפי ענפים ----
  const visible = (b: DBranch) => b.topics.filter((t) => !select.value || t.exams.includes(select.value));
  const branch = (b: DBranch, isOpen = false) => {
    const list = visible(b);
    const d = h('details', { class: 'ti-branch', id: 'b-' + b.id, open: isOpen },
      h('summary', {}, h('h2', {}, b.title), ' ', h('span', { class: 'ti-n' }, `(${list.length})`), h('span', { class: 'ti-blurb' }, b.blurb)));
    const fill = () => { if (d.open && !d.querySelector('.ti-list')) d.append(h('ul', { class: 'ti-list' }, ...list.map((t) => card(t, '')))); };
    d.addEventListener('toggle', fill);
    fill();
    return d;
  };
  const drawTree = () => {
    const was = new Set([...tree.querySelectorAll<HTMLDetailsElement>('.ti-branch[open]')].map((d) => d.id));
    tree.replaceChildren(...data.branches.filter((b) => visible(b).length).map((b) => branch(b, was.has('b-' + b.id))));
  };

  // ---- חיפוש ----
  const count = (n: number) => (n === 1 ? 'נמצא נושא אחד' : `נמצאו ${n} נושאים`);
  const draw = () => {
    const q = input.value.trim();
    const ex = select.value;
    clear.hidden = !input.value;
    tree.hidden = !!q;
    results.hidden = !q;
    results.replaceChildren();
    if (!q) {
      const n = data.branches.reduce((s, b) => s + visible(b).length, 0);
      status.textContent = ex ? `${n} נושאים בשאלון ${ex}, לפי ענפים.` : '';
      return;
    }
    const r = search(q, ex);
    const inBranch = r.branches.reduce((s, b) => s + visible(b).length, 0);
    const n = r.topics.length + inBranch;
    if (!n) {
      const other = ex ? search(q) : null;
      const m = other ? other.topics.length + other.branches.length : 0;
      status.textContent = m ? `לא נמצא בשאלון ${ex}.` : 'לא נמצא נושא כזה. נסו מילה אחרת, או בחרו ענף מהרשימה.';
      if (m) {
        const b = h('button', { type: 'button', class: 'btn' }, 'לחפש בכל השאלונים');
        b.addEventListener('click', () => { select.value = ''; changed(); input.focus(); });
        results.append(b);
      } else tree.hidden = false;
      return;
    }
    status.textContent = r.mode === 'near' ? `אין התאמה מדויקת. ${n === 1 ? 'הנושא הקרוב' : 'הנושאים הקרובים'} למה שהוקלד:`
      : r.mode === 'some' ? 'אין נושא שמתאים לכל המילים. אלה מתאימים לחלק מהן:'
      : count(n) + (r.asked !== q ? ` עבור "${r.asked}"` : '');
    results.append(...r.branches.map((b) => branch(b, true)));
    if (r.branches.length && r.topics.length) results.append(h('h2', { class: 'ti-also' }, 'מופיע גם בנושאים'));
    const ul = h('ul', { class: 'ti-list' });
    const add = (hits: Hit[]) => ul.append(...hits.map((x) => card(x.topic, x.branch.title)));
    const first = r.branches.length ? 5 : PAGE;
    add(r.topics.slice(0, first));
    if (r.topics.length) results.append(ul);
    if (r.topics.length > first) {
      const more = h('button', { type: 'button', class: 'btn' }, `להציג עוד ${r.topics.length - first}`);
      more.addEventListener('click', () => {
        const at = ul.children.length;
        add(r.topics.slice(first));
        more.remove();
        ul.children[at].querySelector('summary')!.focus();
      });
      results.append(more);
    }
    // מצאנו בדיוק את הנושא: פותחים אותו מיד
    if (!r.branches.length && (r.topics.length === 1 || (r.topics[0].exact && !r.topics[1].exact))) open(ul.firstElementChild);
  };
  const remember = () => {
    const p = new URLSearchParams();
    if (input.value.trim()) p.set('q', input.value.trim());
    if (select.value) p.set('exam', select.value);
    const s = p.toString();
    try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '')); } catch { /* תצוגה מקדימה בתוך מסגרת */ }
  };
  const changed = () => { drawTree(); draw(); remember(); };

  input.addEventListener('input', () => { draw(); remember(); });
  select.addEventListener('change', changed);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = open(results.querySelector('.ti-topic'));
    d?.querySelector('summary')!.focus();
  });
  clear.addEventListener('click', () => { input.value = ''; draw(); remember(); input.focus(); });
  // חצים עוברים בין הנושאים, Esc חוזר לשדה החיפוש
  root.addEventListener('keydown', (e) => {
    const heads = [...root.querySelectorAll<HTMLElement>('summary')].filter((s) => s.offsetParent);
    const i = heads.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape' && document.activeElement === input) { input.value = ''; draw(); remember(); }
    else if (e.key === 'Escape') { e.preventDefault(); input.focus(); }
    else if (e.key === 'ArrowDown' && (i >= 0 || document.activeElement === input) && heads[i + 1]) { e.preventDefault(); heads[i + 1].focus(); }
    else if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); (heads[i - 1] ?? input).focus(); }
  });
  root.querySelectorAll<HTMLElement>('[data-ti-try]').forEach((b) => b.addEventListener('click', () => { input.value = b.textContent!.trim(); draw(); remember(); input.focus(); }));

  // ---- כתובת: ?q=בלמים, ?exam=97006, או #knock-sensor לנושא מסוים ----
  const p = new URLSearchParams(location.search);
  if (known.includes(p.get('exam') ?? '')) select.value = p.get('exam')!;
  input.value ||= p.get('q') ?? ''; // מה שהוקלד לפני שהנתונים נטענו נשאר
  drawTree();
  draw();
  const byHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const b = data.branches.find((x) => 'b-' + x.id === id || x.topics.some((t) => t.id === id));
    if (!b) return;
    input.value = '';
    draw();
    const d = tree.querySelector<HTMLDetailsElement>('#b-' + b.id);
    if (!d) return;
    d.open = true;
    if (!d.querySelector('.ti-list')) d.append(h('ul', { class: 'ti-list' }, ...visible(b).map((t) => card(t, ''))));
    const t = open(d.querySelector(`[data-topic="${CSS.escape(id)}"]`));
    (t ?? d).scrollIntoView({ block: 'start' });
  };
  addEventListener('hashchange', byHash);
  byHash();
}
