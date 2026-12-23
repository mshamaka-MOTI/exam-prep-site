// מנוע משותף למעבדות האינטראקטיביות (src/components/labs).
// כל מעבדה מגדירה איור SVG ורשימת משימות; כאן: נקודות התקדמות, בדיקה, משוב, דיווח לגיליון והקראה.
import { send } from './track';

export type Option = { t: string; ok?: boolean; why: string };
export type Task = {
  id: string;
  title: string;
  prompt: () => string;
  setup?: () => void; // רץ בכל כניסה למשימה (ובכל "מספרים חדשים")
  field?: string; // שדה מספר; הערך = היחידות שמוצגות לידו
  options?: Option[];
  check?: (value: number) => [boolean, string];
  find?: Record<string, [boolean, string]>; // לחיצה על חלק באיור (.lab-hot[data-part])
  explore?: (box: HTMLElement) => void; // מצב חופשי: בונה את הפקדים בתוך box
};

export const pick = (a: number, b: number, st = 1) => a + st * Math.floor(Math.random() * ((b - a) / st + 1));
export const fmt = (n: number) => (Math.round(n * 100) / 100).toString();
export const near = (x: number, y: number, tol: number) => Math.abs(x - y) <= tol;
export const still = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-motion');

export function runLab(root: HTMLElement, lab: string, tasks: Task[], opts: { onShow?: (t: Task) => void; speakFix?: (s: string) => string } = {}) {
  const topic = location.pathname.replace(/\/$/, '').split('/topic/')[1] ?? '';
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const svg = $<SVGSVGElement>('svg:not(.ico-i)');
  const prompt = $('.lab-prompt'), input = $('.lab-input'), fb = $('.lab-fb'), dots = $('.lab-dots');
  const btnCheck = $<HTMLButtonElement>('.lab-check'), btnNext = $<HTMLButtonElement>('.lab-next');
  const btnPrev = $<HTMLButtonElement>('.lab-prev'), btnNew = $<HTMLButtonElement>('.lab-new');
  const btnSpeak = $<HTMLButtonElement>('.lab-speak');
  root.querySelectorAll<HTMLElement>('[data-js-only]').forEach((el) => (el.hidden = false));
  root.classList.add('lab-on');
  // פריסה בסגנון "מסך אחד": מימין האיור והמכשיר שמתחתיו, משמאל למעלה ההסבר, ומתחתיו המשימה והשאלה
  const fig = root.querySelector('.lab-fig'), side = root.querySelector('.lab-side');
  if (fig && side) {
    const meter = side.querySelector(':scope > .meter');
    if (meter) fig.append(meter);
    const info = document.createElement('details');
    info.className = 'lab-info';
    info.open = !matchMedia('(max-width: 899px)').matches;
    info.innerHTML = '<summary>הסבר ונוסחאות</summary>';
    const meta = root.querySelector(':scope > .lab-meta'), cap = fig.querySelector('.lab-cap');
    if (meta) info.append(meta);
    if (cap) info.append(cap);
    if (meta || cap) side.prepend(info);
    info.querySelector('summary')!.addEventListener('click', () => (info.dataset.user = '1'));
  }
  // אם השאלה לא נכנסת בעמודה, מקפלים את ההסבר (כל עוד התלמיד לא פתח או סגר אותו בעצמו)
  const fit = () => {
    const info = root.querySelector<HTMLDetailsElement>('.lab-info'), col = root.querySelector<HTMLElement>('.lab-side');
    if (!info || !col || info.dataset.user || !info.open) return;
    if (col.scrollHeight > col.clientHeight + 4) info.open = false;
  };
  // המעבדה מוסתרת עד שמגיעים לשלב שלה: בודקים שוב כשהיא מקבלת גודל
  if (side && 'ResizeObserver' in window) new ResizeObserver(() => fit()).observe(side);

  const KEY = (id: string) => `rp:lab:${lab}:${id}`;
  tasks.forEach((t, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = String(i + 1); b.title = t.title;
    b.addEventListener('click', () => show(i));
    li.append(b); dots.append(li);
  });
  let cur = 0;
  let chosen: number | null = null;
  const paintDots = () => dots.querySelectorAll('button').forEach((b, i) => {
    b.dataset.state = localStorage.getItem(KEY(tasks[i].id)) ?? '';
    b.setAttribute('aria-current', String(i === cur));
  });
  const report = (t: Task, ok: boolean) => {
    const first = localStorage.getItem(KEY(t.id)) ? '' : '1';
    send('practice', { question: `lab/${lab}/${t.id}`, topic, heading: 'התנסות: ' + t.title, qkind: 'lab', result: ok ? 'good' : 'bad', how: 'auto', first });
    if (ok || first) localStorage.setItem(KEY(t.id), ok ? 'good' : 'bad');
    paintDots();
  };
  const feedback = (ok: boolean, html: string) => {
    fb.hidden = false; fb.dataset.ok = String(ok); fb.innerHTML = html;
    // במסך רחב העמודה השמאלית נגללת בפני עצמה: מוודאים שהמשוב נראה
    const col = fb.closest<HTMLElement>('.lab-side');
    if (col && col.scrollHeight > col.clientHeight) col.scrollTop = col.scrollHeight;
  };

  svg.querySelectorAll<SVGElement>('.lab-hot').forEach((el) => {
    el.setAttribute('tabindex', '-1');
    const hit = () => {
      const t = tasks[cur];
      if (!t.find) return;
      const r = t.find[el.dataset.part!];
      if (!r) return;
      svg.querySelectorAll('.lab-hot').forEach((x) => x.classList.remove('picked'));
      el.classList.add('picked');
      feedback(r[0], r[1]);
      report(t, r[0]);
    };
    el.addEventListener('click', hit);
    el.addEventListener('keydown', (e) => { const k = (e as KeyboardEvent).key; if (k === 'Enter' || k === ' ') { e.preventDefault(); hit(); } });
  });

  const show = (i: number) => {
    cur = Math.max(0, Math.min(tasks.length - 1, i));
    const t = tasks[cur];
    chosen = null;
    fb.hidden = true;
    t.setup?.();
    opts.onShow?.(t);
    root.classList.toggle('lab-finding', !!t.find);
    svg.querySelectorAll<SVGElement>('.lab-hot').forEach((x) => { x.classList.remove('picked'); x.setAttribute('tabindex', t.find ? '0' : '-1'); });
    prompt.innerHTML = `<span class="lab-n">משימה ${cur + 1} מתוך ${tasks.length}:</span> ${t.prompt()}`;
    input.innerHTML = '';
    if (t.options) {
      input.innerHTML = `<div class="lab-opts" role="radiogroup">${t.options.map((o, k) => `<button type="button" class="option" data-k="${k}">${o.t}</button>`).join('')}</div>`;
      input.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b) => b.addEventListener('click', () => {
        chosen = Number(b.dataset.k);
        input.querySelectorAll<HTMLElement>('[data-k]').forEach((x) => (x.dataset.state = x === b ? 'picked' : ''));
      }));
    } else if (t.field !== undefined) {
      input.innerHTML = `<label class="lab-num">התשובה שלי <input type="text" inputmode="decimal" dir="ltr" autocomplete="off"> <span>${t.field}</span></label>`;
      input.querySelector('input')!.addEventListener('keydown', (e) => { if (e.key === 'Enter') btnCheck.click(); });
    } else if (t.explore) t.explore(input);
    btnCheck.hidden = !!t.find || !!t.explore;
    btnNew.hidden = t.field === undefined;
    btnPrev.disabled = cur === 0;
    btnNext.hidden = cur === tasks.length - 1;
    paintDots();
    requestAnimationFrame(fit);
  };

  btnCheck.addEventListener('click', () => {
    const t = tasks[cur];
    if (t.options) {
      if (chosen === null) return feedback(false, 'בחרו קודם תשובה אחת.');
      const o = t.options[chosen];
      input.querySelectorAll<HTMLElement>('[data-k]').forEach((x) => {
        const k = Number(x.dataset.k);
        x.dataset.state = t.options![k].ok ? 'right' : k === chosen ? 'wrong' : '';
      });
      feedback(!!o.ok, o.why);
      return report(t, !!o.ok);
    }
    const raw = (input.querySelector('input')?.value ?? '').replace(',', '.').trim();
    if (t.field !== undefined && !raw) return feedback(false, 'כתבו קודם מספר.');
    const [ok, why] = t.check!(Number(raw));
    feedback(ok, why);
    report(t, ok);
  });
  btnNew.addEventListener('click', () => show(cur));
  btnNext.addEventListener('click', () => show(cur + 1));
  btnPrev.addEventListener('click', () => show(cur - 1));

  if ('speechSynthesis' in window) {
    btnSpeak.hidden = false;
    btnSpeak.addEventListener('click', () => {
      if (speechSynthesis.speaking) { speechSynthesis.cancel(); btnSpeak.setAttribute('aria-pressed', 'false'); return; }
      let text = [prompt.textContent, fb.hidden ? '' : fb.textContent].join('. ');
      if (opts.speakFix) text = opts.speakFix(text);
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'he-IL';
      const he = speechSynthesis.getVoices().find((v) => v.lang.startsWith('he'));
      if (he) u.voice = he;
      u.rate = 0.95;
      u.onend = () => btnSpeak.setAttribute('aria-pressed', 'false');
      btnSpeak.setAttribute('aria-pressed', 'true');
      speechSynthesis.speak(u);
    });
  }

  show(0);
  // משימות מותאמות (explore) מדווחות ומציגות משוב בעצמן
  return { show, current: () => tasks[cur], report: (ok: boolean) => report(tasks[cur], ok), feedback };
}
