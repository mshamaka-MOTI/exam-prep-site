// תצוגה בשלבים: פריט אחד על המסך בכל פעם, עם מונה, פס התקדמות, "הקודם / הבא" ורשימת כל השלבים.
// בלי JavaScript הכול מוצג ברצף כרגיל, ולכן זה רק שיפור לתצוגה.

export type StepOpts = {
  root: HTMLElement; // המיכל: הפס העליון נכנס בתחילתו והניווט בסופו
  items: () => HTMLElement[]; // הפריטים שמשתתפים כרגע (אחרי סינון)
  title: (el: HTMLElement, i: number) => string;
  noun: string; // "שלב" / "שאלה"
  plural: string; // "שלבים" / "שאלות"
  next: string; // התווית של כפתור "הבא"
  last?: string; // התווית בפריט האחרון, אם יש פעולת סיום
  onLast?: () => void;
  key?: string; // מפתח לשמירת המיקום במכשיר
  status?: (el: HTMLElement) => string | undefined; // צבע בתוכן העניינים (good/partial/bad)
  onShow?: (i: number, n: number) => void; // נקרא בכל הצגה של פריט
  inToc?: (el: HTMLElement) => boolean; // false = הפריט לא מופיע ברשימת כל השלבים (למשל עמוד המשך)
};

const FLOW = 'rp:flow'; // "all" = הכול ברצף, כל ערך אחר = בשלבים

// מצב מעבדה: הסרגל העליון ושורת השלבים נשלפים כשמצביעים על ראש המסך, ונסתרים כשמתרחקים מהם
let peekOn = false;
function initPeek() {
  if (peekOn) return;
  peekOn = true;
  const h = document.documentElement;
  const bottom = () => Math.max(0, ...[...document.querySelectorAll('.site-header, .stepbar')].map((e) => e.getBoundingClientRect().bottom));
  addEventListener('mousemove', (e) => {
    if (!h.classList.contains('lab-focus')) return;
    if (e.clientY < 14) {
      const hd = document.querySelector<HTMLElement>('.site-header');
      if (hd) h.style.setProperty('--hdr-h', hd.offsetHeight + 'px');
      h.classList.add('lab-peek');
    } else if (h.classList.contains('lab-peek') && e.clientY > bottom() + 24 && !document.querySelector('.stepbar details[open], .site-header details[open]')) h.classList.remove('lab-peek');
  }, { passive: true });
  document.addEventListener('focusin', (e) => {
    if (h.classList.contains('lab-focus') && (e.target as Element)?.closest?.('.site-header, .stepbar')) h.classList.add('lab-peek');
  });
}

export function stepper(o: StepOpts) {
  initPeek();
  let cur = 0;
  const top = document.createElement('div');
  top.className = 'stepbar no-print';
  top.innerHTML =
    '<div class="stepbar-row"><span class="step-count" aria-live="polite"></span>' +
    `<details class="step-toc"><summary>כל ה${o.plural}</summary><ol></ol></details>` +
    '<button type="button" class="step-mode"></button></div>' +
    '<div class="step-progress" aria-hidden="true"><span></span></div>';
  const nav = document.createElement('nav');
  nav.className = 'stepnav no-print';
  nav.setAttribute('aria-label', `מעבר בין ה${o.plural}`);
  nav.innerHTML =
    '<button type="button" class="btn step-prev">→ הקודם</button>' +
    '<button type="button" class="btn btn-main step-next"></button>';
  o.root.prepend(top);
  o.root.append(nav);

  const count = top.querySelector<HTMLElement>('.step-count')!;
  const toc = top.querySelector<HTMLDetailsElement>('.step-toc')!;
  const tocList = toc.querySelector('ol')!;
  const bar = top.querySelector<HTMLElement>('.step-progress span')!;
  const mode = top.querySelector<HTMLButtonElement>('.step-mode')!;
  const prev = nav.querySelector<HTMLButtonElement>('.step-prev')!;
  const next = nav.querySelector<HTMLButtonElement>('.step-next')!;

  const flowAll = () => localStorage.getItem(FLOW) === 'all';

  const paint = () => {
    const items = o.items();
    const all = flowAll();
    o.root.classList.toggle('stepping', !all);
    mode.textContent = all ? 'תצוגה בשלבים' : 'הצג הכול ברצף';
    mode.title = all ? `מעבר לתצוגה של ${o.noun} אחת בכל פעם` : `הצגת כל ה${o.plural} ברצף בדף אחד`;
    if (!items.length) {
      top.hidden = nav.hidden = true;
      return;
    }
    top.hidden = false;
    cur = Math.max(0, Math.min(cur, items.length - 1));
    o.root.querySelectorAll('.step-off').forEach((e) => e.classList.remove('step-off'));
    if (!all) items.forEach((el, i) => el.classList.toggle('step-off', i !== cur));
    // מצב מעבדה: כשהשלב הנוכחי הוא מעבדה, הסרגל העליון של האתר נסתר ונשלף רק במעבר עכבר בראש המסך (CSS: html.lab-focus)
    const el0 = items[cur];
    document.documentElement.classList.remove('lab-peek');
    document.documentElement.classList.toggle('lab-focus', !all && !!(el0?.matches('.lab[data-lab]') || el0?.querySelector('.lab[data-lab]')));
    count.hidden = toc.hidden = all;
    // "שאלה 26 · חלק ב׳" בדף מבחן: לא חוזרים פעמיים על "שאלה 26"
    const t = o.title(items[cur], cur).replace(new RegExp(`^${o.noun} \\d+( · )?`), '');
    count.textContent = `${o.noun} ${cur + 1} מתוך ${items.length}` + (t ? ` · ${t}` : '');
    bar.style.width = `${((cur + 1) / items.length) * 100}%`;
    top.querySelector<HTMLElement>('.step-progress')!.hidden = all;
    nav.hidden = all;
    prev.disabled = cur === 0;
    const isLast = cur === items.length - 1;
    next.hidden = isLast && !o.onLast;
    next.textContent = isLast ? o.last ?? '' : o.next;
    tocList.innerHTML = '';
    items.forEach((el, i) => {
      if (o.inToc && !o.inToc(el)) return;
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.title(el, i);
      if (i === cur) b.setAttribute('aria-current', 'step');
      const s = o.status?.(el);
      if (s) b.dataset.status = s;
      b.addEventListener('click', () => {
        toc.open = false;
        go(i);
      });
      li.append(b);
      tocList.append(li);
    });
    if (o.key) localStorage.setItem(o.key, String(cur));
    if (!all) o.onShow?.(cur, items.length);
  };

  const go = (i: number, focus = true) => {
    cur = i;
    paint();
    if (!focus || flowAll()) return;
    const el = o.items()[cur];
    // מעבדה במסך רחב: גוללים כך שכל המעבדה (איור ושאלה) תיכנס במסך, מתחת לסרגל השלבים
    const lab = el?.matches('.lab-on') ? el : el?.querySelector('.lab-on');
    if (lab && matchMedia('(min-width: 900px)').matches) lab.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else if (el) {
      // סרגל השלבים דביק, ולכן scrollIntoView עליו לא זז (הוא תמיד "נראה"), ובטלפון הדף החדש נשאר מוצג מהסוף.
      // גוללים לתחילת הפריט עצמו, מתחת לסרגל הדביק
      const stick = parseFloat(getComputedStyle(top).top) || 0;
      const y = el.getBoundingClientRect().top + scrollY - stick - top.offsetHeight - 12;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
    }
    const h = el?.querySelector<HTMLElement>('h2, h3') ?? el;
    if (h) {
      h.setAttribute('tabindex', '-1');
      h.focus({ preventScroll: true });
    }
  };

  prev.addEventListener('click', () => go(cur - 1));
  next.addEventListener('click', () => (cur === o.items().length - 1 ? o.onLast?.() : go(cur + 1)));
  mode.addEventListener('click', () => {
    localStorage.setItem(FLOW, flowAll() ? 'steps' : 'all');
    paint();
  });

  if (o.key) cur = Number(localStorage.getItem(o.key) || 0) || 0;
  paint();

  return {
    refresh: paint,
    // מעבר לפריט מסוים (למשל מקישור #q-...); בתצוגה ברצף רק גוללים אליו
    show(el: Element | null) {
      if (!el) return;
      const i = o.items().findIndex((x) => x === el || x.contains(el));
      if (i < 0) return;
      if (flowAll()) el.scrollIntoView({ block: 'start' });
      else go(i);
    },
    // אחרי שהפריטים השתנו (למשל חלוקה מחדש לעמודים): נשארים בפריט שמכיל את el, בלי לגלול
    keep(el: Element | null) {
      const i = el ? o.items().findIndex((x) => x === el || x.contains(el)) : -1;
      if (i >= 0) cur = i;
      paint();
    },
    get index() {
      return cur;
    },
  };
}
