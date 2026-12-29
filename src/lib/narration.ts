// נגן ההסבר הקולי של המעבדות (src/components/labs/Narration.astro). התסריטים: src/data/narration.ts.
// הנגן לא מכיר את המודל: בתחילת כל קטע הוא שולח אירוע narr:cue ({ go, at, cmd, play }) והמעבדה מזיזה את המודל.
// לעולם לא מתחיל לבד. שלושה מצבים: audio (קובצי קול), speech (הקול העברי של המכשיר), text (קריאה בלבד).
export type Cue = { go?: number; at?: number; cmd?: string; play?: boolean };
export type Mode = 'audio' | 'speech' | 'text';
type State = 'idle' | 'playing' | 'paused' | 'waiting' | 'ended';

const LABEL: Record<State, string> = { idle: 'הפעלת ההסבר', playing: 'עצירה', paused: 'המשך ההסבר', waiting: 'המשך ההסבר', ended: 'שוב מההתחלה' };
const NOTE: Record<Mode, string> = {
  audio: '',
  speech: 'ההסבר מוקרא בקול של המכשיר שלכם.',
  text: 'במכשיר הזה אין קול עברי, אז ההסבר כתוב. עברו קטע אחרי קטע, והמודל יזוז איתכם.',
};
const GAP = 250; // הפסקה בין קטעים, באלפיות שנייה

/** הקול העברי של המכשיר, ועדיף קול נשי: Hila (Edge), Carmit (אייפון ומק), hec/hee (אנדרואיד).
 *  אנדרואיד מסמן לפעמים iw במקום he. בלי קול עברי לא מקריאים בכלל. */
export const hebrewVoice = (list: SpeechSynthesisVoice[]) => {
  const he = list.filter((v) => /^(he|iw)\b/i.test(v.lang.replace('_', '-')));
  return he.find((v) => /hila|carmit|x-he[ce]-/i.test(`${v.name} ${v.voiceURI}`)) ?? he[0];
};

export function mountNarration(el: HTMLElement, lab: HTMLElement) {
  const $ = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
  const items = [...el.querySelectorAll<HTMLButtonElement>('.narr-all [data-seg]')];
  const playBtn = $<HTMLButtonElement>('.narr-play'), prev = $<HTMLButtonElement>('.narr-prev'), next = $<HTMLButtonElement>('.narr-next');
  const text = $('.narr-text'), count = $('.narr-count'), note = $('.narr-note');
  const more = [...lab.querySelectorAll<HTMLButtonElement>('.narr-continue')];
  // הנגן מעל המודל: מביאים אותו לראש המסך. הנגן בעמודת ההסבר, ליד המודל: רק מוודאים שהוא נראה
  const where = el.closest('.lab-side, .l3d-side') ? 'nearest' : 'start';
  const synth: SpeechSynthesis | undefined = 'speechSynthesis' in window ? window.speechSynthesis : undefined;
  let mode: Mode = el.dataset.audio === '1' ? 'audio' : 'text';
  let state: State = 'idle';
  let i = 0;
  let run = 0;           // עולה בכל התחלה ועצירה, כדי שסיום של קטע ישן לא יקדם את הנגן
  let resumable = false; // אפשר להמשיך מאמצע הקובץ (רק בקובצי קול, ורק באותו קטע)
  let timer = 0;
  let audio: HTMLAudioElement | null = null;

  const paint = () => {
    el.dataset.state = state;
    el.dataset.mode = mode;
    playBtn.hidden = mode === 'text';
    playBtn.querySelector('span')!.textContent = LABEL[state];
    text.textContent = items[i].textContent;
    // בזמן השמעה קורא מסך לא מקריא את הטקסט מעל הקול
    text.setAttribute('aria-live', state === 'playing' ? 'off' : 'polite');
    count.textContent = `קטע ${i + 1} מתוך ${items.length}`;
    prev.disabled = i === 0;
    next.disabled = i === items.length - 1;
    note.textContent = NOTE[mode];
    note.hidden = !NOTE[mode];
    items.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    more.forEach((b) => (b.hidden = state !== 'waiting'));
  };
  const cue = () => {
    const d = items[i].dataset;
    const detail: Cue = { go: d.go === undefined ? undefined : Number(d.go), at: d.at === undefined ? undefined : Number(d.at), cmd: d.cmd, play: d.play === undefined ? undefined : true };
    el.dispatchEvent(new CustomEvent<Cue>('narr:cue', { bubbles: true, detail }));
  };
  const silence = () => {
    run++;
    clearTimeout(timer);
    audio?.pause();
    if (mode === 'speech') synth?.cancel();
  };
  const ended = (r: number) => {
    if (r !== run) return;
    resumable = false;
    if (i === items.length - 1) { state = 'ended'; return paint(); }
    if (items[i].dataset.wait !== undefined) {
      state = 'waiting';
      paint();
      el.dispatchEvent(new CustomEvent('narr:wait', { bubbles: true }));
      return;
    }
    timer = window.setTimeout(() => { if (r === run) say(i + 1); }, GAP);
  };
  const speak = (r: number) => {
    const u = new SpeechSynthesisUtterance(items[i].textContent ?? '');
    u.lang = 'he-IL';
    const v = hebrewVoice(synth!.getVoices());
    if (v) u.voice = v;
    u.rate = 0.95;
    u.onend = () => ended(r);
    u.onerror = () => { if (r === run) { state = 'paused'; paint(); } };
    synth!.speak(u);
  };
  // קובץ שלא נטען (למשל בלי חיבור): עוברים לקול של המכשיר, ואם אין, לטקסט
  const fallback = (r: number) => {
    if (r !== run) return;
    silence();
    resumable = false;
    mode = synth && hebrewVoice(synth.getVoices()) ? 'speech' : 'text';
    state = 'paused';
    paint();
  };
  const startAudio = (r: number, fresh: boolean) => {
    // אותו רכיב קול לכל הקטעים: באייפון רק רכיב שהופעל בלחיצה ממשיך לבד לקטע הבא
    audio ??= new Audio();
    if (fresh) audio.src = items[i].dataset.src!;
    audio.onended = () => ended(r);
    audio.onerror = () => fallback(r);
    audio.play()?.catch((e: Error) => {
      if (r !== run || e.name === 'AbortError') return;
      if (e.name === 'NotAllowedError') { state = 'paused'; resumable = true; return paint(); }
      fallback(r);
    });
  };
  const say = (k: number) => {
    silence();
    i = Math.max(0, Math.min(items.length - 1, k));
    state = 'playing';
    resumable = mode === 'audio';
    paint();
    cue();
    if (mode === 'audio') startAudio(run, true);
    else speak(run);
  };
  // מעבר ידני: אם ההסבר מתנגן ממשיכים להשמיע מהקטע החדש, אחרת רק מציגים אותו ומזיזים את המודל
  const move = (k: number) => {
    if (state === 'playing') return say(k);
    silence();
    i = Math.max(0, Math.min(items.length - 1, k));
    state = i === 0 ? 'idle' : 'paused';
    resumable = false;
    paint();
    cue();
  };
  const pause = () => {
    if (state !== 'playing') return;
    silence();
    state = 'paused';
    paint();
  };
  const toggle = () => {
    if (state === 'playing') return pause();
    if (state === 'ended') return say(0);
    if (state === 'waiting') return say(i + 1);
    if (state === 'paused' && resumable && mode === 'audio' && audio) {
      silence();
      state = 'playing';
      paint();
      return startAudio(run, false);
    }
    say(i);
  };

  playBtn.addEventListener('click', () => {
    if (state === 'idle') el.scrollIntoView({ block: where }); // הנגן למעלה והמודל מתחתיו, גם בטלפון
    toggle();
  });
  prev.addEventListener('click', () => move(i - 1));
  next.addEventListener('click', () => move(i + 1));
  items.forEach((b, k) => b.addEventListener('click', () => move(k)));
  more.forEach((b) => b.addEventListener('click', () => { el.scrollIntoView({ block: where }); playBtn.focus({ preventScroll: true }); toggle(); }));

  // רשימת הקולות מגיעה לפעמים באיחור
  const voices = () => {
    if (mode !== 'text' || state === 'playing' || !synth || !hebrewVoice(synth.getVoices())) return;
    mode = 'speech';
    paint();
  };
  if (synth) { voices(); synth.addEventListener?.('voiceschanged', voices); }

  // עוזבים את השלב, את הלשונית או את הדף: ההסבר נעצר
  if ('IntersectionObserver' in window) new IntersectionObserver(() => { if (el.offsetParent === null) pause(); }).observe(el);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);

  paint();
  return { pause, state: () => state, mode: () => mode, index: () => i };
}
