// ההתנהגות של כרטיס שאלה (src/components/Question.astro): בחירה, דירוג ביטחון, רמזים, פתרון, סימון ושמירה.
// נפרד מהרכיב, כי בתרגול המעורב (src/pages/practice) הכרטיסים נטענים אחרי שהדף כבר מוצג.
import { send, needLogin, verified } from './track';
import { mark, readHist, type Mark } from './progress';
import { pickSimilar } from './similar';
import { REVIEW } from '../data/learning';
const KEY = 'rp:';

export function wireQuestion(card: HTMLElement) {
  const id = card.dataset.q!;
  const CKEY = KEY + 'conf:' + id; // דירוג הביטחון האחרון בשאלה
  const isOpen = card.dataset.kind === 'open';
  const minChars = Number(card.dataset.min) || 20;
  let skipped = false; // הסטודנט דילג ישר לפתרון, בלי לנסות

  const report = (result: string, how: string) => {
    const first = localStorage.getItem(KEY + id) ? '' : '1';
    send('practice', {
      question: id,
      topic: card.dataset.topic ?? '',
      heading: card.querySelector('.q-head h3')?.textContent?.trim() ?? '',
      qkind: card.dataset.kind ?? '',
      result,
      how,
      first,
      confidence: localStorage.getItem(CKEY) ?? '',
      skipped: skipped ? '1' : '',
    });
  };
  const paint = () => {
    const v = localStorage.getItem(KEY + id);
    card.dataset.status = v ?? '';
    card.querySelectorAll<HTMLButtonElement>('[data-mark]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.mark === v)),
    );
  };
  paint();

  // ---- חיווי שמירה ----
  const savedNote = card.querySelector<HTMLElement>('.q-saved')!;
  let answeredNow = false;
  const RESULT: Record<Mark, string> = isOpen ? { good: 'הצלחתי', partial: 'חלקית', bad: 'לא הצלחתי' } : { good: 'נכון', partial: 'חלקית', bad: 'לא נכון' };
  const paintSaved = () => {
    const v = localStorage.getItem(KEY + id) as Mark | null;
    savedNote.hidden = !v;
    if (!v) return;
    savedNote.dataset.r = v;
    const t = readHist()[id]?.[0];
    savedNote.textContent = answeredNow ? `✓ התשובה נשמרה: ${RESULT[v]}` : `כבר עניתם על השאלה${t ? ' ב־' + new Date(t).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }) : ''}: ${RESULT[v]}. אפשר לענות שוב, והתשובה האחרונה קובעת.`;
  };
  paintSaved();
  document.addEventListener('rp:marked', (e) => { if ((e as CustomEvent).detail?.id === id) { answeredNow = true; paintSaved(); } });
  document.addEventListener('rp:synced', () => { paint(); paintSaved(); });

  // ---- אחרי טעות: מתי השאלה תחזור לחזרה (src/lib/plan.ts dueDay), קישור לשיעור ולשאלה דומה ----
  const miss = card.querySelector<HTMLElement>('.after-miss');
  const showMiss = (m: Mark | null) => {
    if (!miss) return;
    miss.hidden = !m || m === 'good';
    if (miss.hidden) return;
    const days = m === 'bad' ? REVIEW.failDays : REVIEW.shakyDays;
    miss.querySelector('.after-miss-due')!.textContent = `השאלה נשמרה לחזרה ${days === 1 ? 'מחר' : `בעוד ${days} ימים`}.`;
    const link = miss.querySelector<HTMLAnchorElement>('[data-similar-link]');
    if (!link) return;
    // קודם שאלה שעוד לא נענתה, אחר כך שאלה שטעו בה; לא שאלה שכבר הצליחו בה
    const cands = JSON.parse(miss.dataset.similar || '[]') as [string, string][];
    const pick = pickSimilar(cands.map((c) => c[0]), (x) => localStorage.getItem(KEY + x));
    link.hidden = !pick;
    if (!pick) return;
    link.href = `${miss.dataset.base}${card.dataset.topic}/#q-${pick.replace(/\//g, '-')}`;
    link.querySelector('span')!.textContent = cands.find((c) => c[0] === pick)![1];
  };

  // ---- דירוג ביטחון: שורת כפתורים שמופיעה לפני הבדיקה או לפני הפתרון ----
  const conf = card.querySelector<HTMLElement>('.conf')!;
  let afterConf: (() => void) | null = null;
  const askConf = (question: string, then: () => void) => {
    conf.querySelector('.conf-q')!.textContent = question;
    conf.querySelectorAll('[data-conf]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    conf.hidden = false;
    afterConf = then;
    conf.querySelector<HTMLButtonElement>('[data-conf]')!.focus({ preventScroll: true });
  };
  conf.querySelectorAll<HTMLButtonElement>('[data-conf]').forEach((b) =>
    b.addEventListener('click', () => {
      localStorage.setItem(CKEY, b.dataset.conf!);
      b.setAttribute('aria-pressed', 'true');
      conf.hidden = true;
      const go = afterConf;
      afterConf = null;
      go?.();
    }),
  );

  // ---- שליפה לפני פתרון ----
  const sol = card.querySelector<HTMLElement>('.solution');
  const solBtn = card.querySelector<HTMLButtonElement>('[data-action="solution"]');
  const skipBtn = card.querySelector<HTMLButtonElement>('[data-action="skip"]');
  const gateNote = card.querySelector<HTMLElement>('.gate-note');
  const ans = card.querySelector<HTMLTextAreaElement>('.my-answer textarea');
  const hintsLeft = () => !!card.querySelector('[data-hint][hidden]');
  let checked = false; // שאלה סגורה: נבדקה בביקור הזה
  let solSeen = !sol; // שאלה פתוחה: הפתרון נפתח בביקור הזה (בלי פתרון באתר אין למה לחכות)
  const markBox = card.querySelector<HTMLElement>('.mark')!;
  // שאלה סגורה שנענתה לא נכון: אי אפשר לסמן "הצלחתי", כי הסימון האחרון נכנס לציון הנושא
  const showMark = () => { markBox.hidden = !(isOpen ? solSeen : checked && localStorage.getItem(KEY + id) !== 'bad'); };
  showMark();
  const unlocked = () =>
    !!localStorage.getItem(KEY + id) || // כבר תרגל את השאלה בעבר
    (isOpen ? (ans?.value.trim().length ?? 0) >= minChars || (card.querySelector('[data-hint]') !== null && !hintsLeft()) : checked);
  const gate = () => {
    if (!sol || !solBtn) return;
    const open = !sol.hidden;
    const u = unlocked() || open;
    if (isOpen) {
      solBtn.disabled = !u;
      skipBtn!.hidden = u;
      gateNote!.hidden = u;
      gateNote!.textContent = `נסו לענות קודם: הפתרון נפתח אחרי ${minChars} תווים ב"התשובה שלי"${card.querySelector('[data-hint]') ? ' או אחרי כל הרמזים' : ''}.`;
    } else {
      solBtn.hidden = !u; // שאלה סגורה: הפתרון מופיע אחרי בחירת תשובה
    }
  };
  const showSolution = (show: boolean) => {
    sol!.hidden = !show;
    if (show) { solSeen = true; showMark(); }
    solBtn!.textContent = show ? 'הסתר פתרון' : 'הצג פתרון';
    solBtn!.setAttribute('aria-expanded', String(show));
    gate();
  };
  solBtn?.addEventListener('click', () => {
    if (!sol!.hidden) return showSolution(false);
    if (isOpen && !conf.hidden) return; // כבר מחכים לדירוג
    if (isOpen && !skipped) askConf('לפני הפתרון: כמה אתם בטוחים בתשובה שלכם?', () => showSolution(true));
    else showSolution(true);
  });
  skipBtn?.addEventListener('click', () => {
    skipped = true;
    conf.hidden = true;
    afterConf = null;
    showSolution(true);
  });

  // התשובה של הסטודנט לשאלה פתוחה: נשמרת אוטומטית במכשיר
  if (ans) {
    const AKEY = KEY + 'ans:' + id;
    const note = card.querySelector<HTMLElement>('.my-answer-note')!;
    ans.value = localStorage.getItem(AKEY) ?? '';
    let t: number | undefined;
    ans.addEventListener('input', () => {
      gate();
      clearTimeout(t);
      t = window.setTimeout(() => {
        const v = ans.value.trim();
        if (v) localStorage.setItem(AKEY, ans.value);
        else localStorage.removeItem(AKEY);
        note.textContent = v ? 'נשמר ✓ (במכשיר הזה בלבד)' : 'נשמר אוטומטית במכשיר הזה בלבד.';
      }, 400);
    });
  }
  gate();

  // דיווח על טעות או הערה, נשלח למרצה עם מזהה השאלה
  const form = card.querySelector<HTMLFormElement>('form.report')!;
  const done = form.querySelector<HTMLElement>('.report-done')!;
  const repBtn = card.querySelector<HTMLButtonElement>('[data-action="report"]')!;
  const showReport = (show: boolean) => { form.hidden = !show; repBtn.setAttribute('aria-expanded', String(show)); };
  repBtn.addEventListener('click', () => {
    showReport(form.hidden);
    done.hidden = true;
    if (!form.hidden) form.querySelector('textarea')!.focus();
  });
  form.querySelector('[data-action="report-cancel"]')!.addEventListener('click', () => { showReport(false); repBtn.focus(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const heading = card.querySelector('.q-head h3')?.textContent ?? '';
    const ev = { question: id, heading, type: String(fd.get('type')), text: String(fd.get('text')).trim() };
    // המרצה עונה להערות לפי שם וכיתה, ולכן הערה נשלחת רק אחרי הרשמה
    needLogin('כדי שהמרצה יקבל את ההערה ויוכל לענות לכם, הירשמו פעם אחת. ההערה תישלח מיד אחרי הכניסה.', () => send('comment', ev));
    form.reset();
    done.textContent = verified() ? 'תודה! ההערה נשלחה למרצה.' : 'ההערה תישלח למרצה מיד אחרי ההרשמה.';
    done.hidden = false;
    setTimeout(() => showReport(false), 2500);
  });

  card.querySelector('[data-action="hint"]')?.addEventListener('click', (e) => {
    const next = card.querySelector<HTMLElement>('[data-hint][hidden]');
    if (next) next.hidden = false;
    (e.currentTarget as HTMLButtonElement).setAttribute('aria-expanded', 'true');
    if (!hintsLeft()) (e.currentTarget as HTMLButtonElement).disabled = true;
    gate();
  });

  // ---- שאלה סגורה: בחירה, דירוג ביטחון, בדיקה, הסבר למסיחים וסימון אוטומטי ----
  const list = card.querySelector<HTMLElement>('.options');
  if (list) {
    const answer = Number(list.dataset.answer);
    const verdict = card.querySelector<HTMLElement>('.verdict')!;
    const notes = card.querySelector<HTMLElement>('.opt-notes');
    const opts = [...list.querySelectorAll<HTMLButtonElement>('[data-choice]')];
    const check = (b: HTMLButtonElement) => {
      const choice = Number(b.dataset.choice);
      const ok = choice === answer;
      opts.forEach((o) => {
        o.dataset.state = Number(o.dataset.choice) === answer ? 'right' : o === b ? 'wrong' : '';
      });
      verdict.hidden = false;
      verdict.dataset.ok = String(ok);
      verdict.textContent = ok ? 'נכון!' : 'לא נכון. התשובה הנכונה מסומנת בירוק.';
      if (notes) {
        // קודם ההסבר לתשובה שנבחרה, ואחריו ההסבר לתשובה הנכונה
        notes.querySelectorAll<HTMLElement>('[data-note]').forEach((p) => (p.hidden = true));
        for (const n of ok ? [answer] : [choice, answer]) {
          const p = notes.querySelector<HTMLElement>(`[data-note="${n}"]`)!;
          p.hidden = false;
          notes.append(p);
        }
        notes.hidden = false;
      }
      report(ok ? 'good' : 'bad', 'auto');
      mark(id, ok ? 'good' : 'bad');
      showMiss(ok ? null : 'bad');
      checked = true;
      showMark();
      paint();
      gate();
    };
    opts.forEach((b) =>
      b.addEventListener('click', () => {
        // בחירה חדשה: מסמנים אותה, ושואלים כמה בטוחים לפני הבדיקה
        opts.forEach((o) => (o.dataset.state = o === b ? 'picked' : ''));
        verdict.hidden = true;
        if (notes) notes.hidden = true;
        showMiss(null);
        askConf('כמה אתם בטוחים? הבחירה תיבדק אחרי שתסמנו', () => check(b));
      }),
    );
  }

  card.querySelectorAll<HTMLButtonElement>('[data-mark]').forEach((b) =>
    b.addEventListener('click', () => {
      report(b.dataset.mark!, 'self');
      mark(id, b.dataset.mark as Mark);
      showMiss(b.dataset.mark as Mark);
      paint();
      gate();
    }),
  );
}
