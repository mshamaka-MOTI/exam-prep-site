// שיעור בעמודים בגובה המסך, ושאלות הבנה קצרות בתוך השיעור.
// 1) במחשב (מסך רחב וגבוה מספיק) כל שלב ארוך מתחלק לכמה עמודים, כך שכל עמוד נכנס במסך בלי לגלול.
//    החלוקה נעשית בדפדפן לפי הגובה האמיתי של כל פסקה, טבלה ואיור, ומתעדכנת כשמשנים את גודל החלון.
//    כותרת לא נשארת לבד בתחתית עמוד, ושאלת הבנה תמיד סוגרת עמוד.
// 2) שאלת הבנה כותבים בסיכום כך (הפסקה הראשונה = השאלה, הרשימה = התשובות, ומה שאחריה = ההסבר):
//      <div class="check" data-ok="2">
//
//      **שאלה?**
//
//      - תשובה 1
//      - תשובה 2
//
//      הסבר קצר שמופיע אחרי תשובה נכונה.
//
//      </div>
//    בלי JavaScript הכול מוצג כרגיל, כולל ההסבר.
// כרגע החלוקה לעמודים פועלת רק בשיעור שיש בו שאלות הבנה (שיעור לדוגמה).

const DESKTOP = '(min-width: 900px) and (min-height: 560px)';
const HEADER = 64; // הכותרת הדביקה של האתר (גם ה־stepbar נדבק מתחתיה)

type Group = {
  first: HTMLElement; title: string; pages: HTMLElement[];
  base: Element[]; nodes: Element[]; // הילדים המקוריים, והילדים אחרי פיצול רשימות ארוכות
  lists: { orig: HTMLElement; parts: HTMLElement[] }[];
};

const keepWithNext = (n: Element) =>
  /^H[2-4]$/.test(n.tagName) || (n.tagName === 'P' && /[:：]\s*$/.test(n.textContent ?? ''));

export function paginate(root: HTMLElement, steps: HTMLElement[]) {
  if (!root.querySelector('.check')) return null;
  const mq = matchMedia(DESKTOP);
  const groups: Group[] = steps
    .filter((s) => s.matches('.summary.step') && !s.matches('.lab-step'))
    .map((s) => ({ first: s, title: s.dataset.stepTitle ?? '', base: [...s.children], nodes: [...s.children], pages: [s], lists: [] }));
  let lastKey = '';

  // הגובה שנשאר לתוכן: המסך פחות הכותרת, סרגל השלבים וכפתורי הניווט
  const avail = () => {
    const bar = root.querySelector<HTMLElement>('.stepbar');
    const nav = root.querySelector<HTMLElement>('.stepnav');
    const barH = bar ? bar.offsetHeight + 8 : 70;
    const navH = nav ? nav.offsetHeight + 24 : 84;
    return innerHeight - HEADER - barH - navH - 10;
  };

  const unsplit = () => {
    for (const g of groups) {
      if (g.pages.length > 1) {
        g.first.append(...g.nodes);
        g.pages.slice(1).forEach((p) => p.remove());
        steps.splice(steps.indexOf(g.first) + 1, g.pages.length - 1);
        g.pages = [g.first];
      }
      for (const { orig, parts } of g.lists) {
        orig.append(...parts.flatMap((p) => [...p.children]));
        parts[0].replaceWith(orig);
        parts.slice(1).forEach((p) => p.remove());
      }
      g.lists = [];
      g.nodes = g.base.slice();
    }
  };

  // רשימה ארוכה מתפרקת לפריטים, כדי שאפשר יהיה לחתוך אותה בין שני עמודים
  const splitLists = (g: Group, h: number) => {
    for (const el of g.base) {
      if (!/^(UL|OL)$/.test(el.tagName) || el.children.length < 3 || el.getBoundingClientRect().height < h * 0.35) continue;
      const orig = el as HTMLElement;
      const start = orig.tagName === 'OL' ? Number(orig.getAttribute('start') || 1) : 0;
      const parts = [...orig.children].map((li, i) => {
        const p = orig.cloneNode(false) as HTMLElement;
        p.classList.add('lp-split');
        if (start) p.setAttribute('start', String(start + i));
        p.append(li);
        return p;
      });
      parts[0].classList.add('lp-first');
      parts[parts.length - 1].classList.add('lp-last');
      orig.replaceWith(...parts);
      g.lists.push({ orig, parts });
    }
    g.nodes = [...g.first.children];
  };

  const split = () => {
    const h = avail();
    for (const g of groups) {
      splitLists(g, h);
      const n = g.nodes.length;
      if (n < 2) continue;
      // רכיב בלי תיבה (למשל <script> בסוף השלב) מחזיר top = 0, וזה שובר את המדידה.
      // לכן מודדים לפי הרכיב האחרון שנראה, ורכיב בלי תיבה מקבל את המקום של מה שאחריו
      const shown = (x: Element) => x.getClientRects().length > 0;
      const tops = g.nodes.map((x) => x.getBoundingClientRect().top);
      const last = [...g.nodes].reverse().find(shown) ?? g.nodes[n - 1];
      const endLast = last.getBoundingClientRect().bottom + parseFloat(getComputedStyle(last).marginBottom || '0');
      for (let i = n - 1; i >= 0; i--) if (!shown(g.nodes[i])) tops[i] = i < n - 1 ? tops[i + 1] : endLast;
      const end = (i: number) => (i < n - 1 ? tops[i + 1] : endLast);
      // שאלת הבנה סוגרת עמוד, אלא אם כל מה שנשאר בשלב נכנס איתה באותו עמוד
      const stopAfter = (i: number, s: number) => g.nodes[i].matches('.check') && end(n - 1) - tops[s] > h;
      const ranges: [number, number][] = [];
      let s = 0;
      while (s < n) {
        let e = s;
        while (e + 1 < n && !stopAfter(e, s) && end(e + 1) - tops[s] <= h) e++;
        while (e + 1 < n && e > s && keepWithNext(g.nodes[e])) e--;
        // עמוד בלי תוכן שנראה (למשל רק סימון נסתר) מצטרף לעמוד הקודם
        if (ranges.length && end(e) - tops[s] < 4) ranges[ranges.length - 1][1] = e;
        else ranges.push([s, e]);
        s = e + 1;
      }
      if (ranges.length < 2) continue;
      const pages = [g.first];
      let prev = g.first;
      ranges.slice(1).forEach(([a, b], k) => {
        const p = document.createElement('section');
        p.className = 'summary step step-cont';
        p.dataset.stepTitle = `${g.title} (${k + 2}/${ranges.length})`;
        p.append(...g.nodes.slice(a, b + 1));
        prev.after(p);
        prev = p;
        pages.push(p);
      });
      g.pages = pages;
      steps.splice(steps.indexOf(g.first) + 1, 0, ...pages.slice(1));
    }
  };

  const run = () => {
    const key = mq.matches ? `${innerWidth}x${innerHeight}` : 'off';
    if (key === lastKey) return false;
    lastKey = key;
    root.classList.add('measuring');
    unsplit();
    if (mq.matches) split();
    root.classList.remove('measuring');
    root.classList.toggle('paged', mq.matches);
    return true;
  };
  run();

  return {
    // מעדכן את החלוקה אחרי טעינת הגופנים או שינוי גודל החלון, ונשאר באותו מקום בשיעור
    watch(learn: { index: number; keep: (el: Element | null) => void }) {
      const again = (force: boolean) => {
        const curEl = steps[learn.index]?.firstElementChild ?? null;
        if (force && lastKey !== 'off') lastKey = '';
        if (run()) learn.keep(curEl);
      };
      document.fonts?.ready.then(() => again(true));
      let t = 0;
      addEventListener('resize', () => {
        clearTimeout(t);
        t = window.setTimeout(() => again(false), 250);
      });
    },
  };
}

// ---- שאלות הבנה ----
export function enhanceChecks(root: HTMLElement, topicId: string) {
  const checks = [...root.querySelectorAll<HTMLElement>('.check')];
  if (!checks.length) return;
  const KEY = 'rp:chk:' + topicId;
  let saved: Record<string, number> = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
  const total = checks.length;
  const score = () => Object.values(saved).filter((v) => v === 1).length;

  checks.forEach((box, qi) => {
    const list = box.querySelector('ul, ol');
    if (!list) return;
    const ok = Number(box.dataset.ok);
    const items = [...list.children] as HTMLElement[];
    const why = [...box.children].filter((c) => c !== list && list.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING);
    box.classList.add('enhanced');
    box.setAttribute('role', 'group');
    const tag = document.createElement('p');
    tag.className = 'check-tag';
    tag.textContent = `בדיקה קצרה · שאלה ${qi + 1} מתוך ${total}`;
    box.prepend(tag);
    why.forEach((w) => w.classList.add('check-why'));
    const fb = document.createElement('p');
    fb.className = 'check-fb';
    fb.setAttribute('aria-live', 'polite');
    list.after(fb);
    const opts = document.createElement('div');
    opts.className = 'check-opts';
    const buttons = items.map((li, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'check-opt';
      b.innerHTML = li.innerHTML;
      b.addEventListener('click', () => answer(i + 1, b));
      opts.append(b);
      return b;
    });
    list.replaceWith(opts);

    const solved = () => {
      box.classList.add('solved');
      buttons.forEach((x, i) => { x.disabled = true; if (i + 1 === ok) x.classList.add('ok'); });
      const s = score();
      fb.innerHTML = `<b>נכון!</b> ${s === total ? 'ענית נכון על כל שאלות הבדיקה בשיעור.' : `ענית נכון על ${s} מתוך ${total} שאלות הבדיקה בשיעור.`}`;
    };
    function answer(n: number, b: HTMLButtonElement) {
      if (n === ok) {
        if (saved[qi] !== 1) { saved[qi] = 1; localStorage.setItem(KEY, JSON.stringify(saved)); }
        solved();
        box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
      } else {
        b.disabled = true;
        b.classList.add('no');
        fb.innerHTML = '<b>לא בדיוק.</b> נסו תשובה אחרת.';
      }
    }
    if (saved[qi] === 1) solved();
  });
}
