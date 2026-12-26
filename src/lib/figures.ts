// בקר משותף לכל האיורים המונפשים בדף (svg[data-anim], מוטמעים בבנייה על ידי src/lib/anim-figures.mjs).
// לכל איור: עצירה/הפעלה, צעד קודם/הבא ומחוון זמן. נעצר מראש כשביקשו "פחות תנועה" או "עצירת אנימציות",
// ונעצר לבד כשהאיור יוצא מהמסך. מחלקות הרצועה (.motion-ctl, .motion-btn, .motion-range) משותפות גם למעבדות.

const reduced = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-motion');

const secs = (v: string | null): number => {
  if (!v) return 0;
  const m = v.trim().match(/^([\d.]+)\s*(ms|s|min|h)?$/);
  if (!m) return 0;
  const n = parseFloat(m[1]);
  return m[2] === 'ms' ? n / 1000 : m[2] === 'min' ? n * 60 : m[2] === 'h' ? n * 3600 : n;
};

type Fig = { svg: SVGSVGElement; playing: boolean; auto: boolean; sync: () => void };
const figs: Fig[] = [];
const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>';
const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15L19.5 12z" fill="currentColor"/></svg>';

function setup(svg: SVGSVGElement) {
  if (svg.dataset.animReady) return;
  svg.dataset.animReady = '1';
  const durs = [...svg.querySelectorAll('animate, animateTransform, animateMotion, set')].map((a) => secs(a.getAttribute('dur')));
  const D = Math.max(...durs, 0) || 4;
  const declared = (svg.dataset.steps || '').split(',').filter((s) => s.trim() !== '').map(Number).filter((n) => Number.isFinite(n) && n >= 0 && n < D);
  const steps = declared.length ? [...new Set(declared)].sort((a, b) => a - b) : [0, 1, 2, 3].map((i) => (i * D) / 4);
  const SCALE = 1000;

  const bar = document.createElement('div');
  bar.className = 'motion-ctl';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'שליטה באנימציה');
  bar.innerHTML = `
    <button type="button" class="motion-btn motion-play"></button>
    <button type="button" class="motion-btn motion-prev"><span aria-hidden="true">→</span> צעד קודם</button>
    <button type="button" class="motion-btn motion-next">צעד הבא <span aria-hidden="true">←</span></button>
    <label class="motion-time"><span class="motion-sr">זמן באנימציה</span>
      <input type="range" class="motion-range" dir="ltr" min="0" max="${SCALE}" step="1" value="0" /></label>
    <span class="motion-step" aria-hidden="true"></span>`;
  const play = bar.querySelector<HTMLButtonElement>('.motion-play')!;
  const range = bar.querySelector<HTMLInputElement>('.motion-range')!;
  const stepOut = bar.querySelector<HTMLElement>('.motion-step')!;
  svg.after(bar);
  svg.closest('figure')?.classList.add('has-motion');

  const now = () => ((svg.getCurrentTime() % D) + D) % D;
  const stepAt = (t: number) => {
    let k = 0;
    steps.forEach((s, i) => { if (t + 1e-3 >= s) k = i; });
    return k;
  };
  const f: Fig = { svg, playing: true, auto: false, sync: () => {} };
  f.sync = () => {
    const t = now();
    const k = stepAt(t);
    range.value = String(Math.round((t / D) * SCALE));
    const txt = `שלב ${k + 1} מתוך ${steps.length}`;
    range.setAttribute('aria-valuetext', txt);
    stepOut.textContent = txt;
    play.innerHTML = f.playing ? `${ICON_PAUSE}<span>עצירה</span>` : `${ICON_PLAY}<span>הפעלה</span>`;
    play.setAttribute('aria-label', f.playing ? 'עצירה של האנימציה' : 'הפעלה של האנימציה');
  };
  const setPlaying = (on: boolean) => {
    f.playing = on;
    f.auto = false;
    if (on) svg.unpauseAnimations(); else svg.pauseAnimations();
    f.sync();
    if (on) tick();
  };
  const seek = (t: number) => {
    if (f.playing) setPlaying(false);
    svg.setCurrentTime(Math.min(Math.max(t, 0), D - 1e-3));
    f.sync();
  };
  let raf = 0;
  const tick = () => {
    cancelAnimationFrame(raf);
    const loop = () => { f.sync(); if (f.playing) raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
  };

  play.addEventListener('click', () => setPlaying(!f.playing));
  bar.querySelector('.motion-next')!.addEventListener('click', () => seek(steps[(stepAt(now()) + 1) % steps.length]));
  bar.querySelector('.motion-prev')!.addEventListener('click', () => {
    const t = now(), k = stepAt(t);
    // באמצע שלב: חוזרים לתחילתו; בתחילת שלב: לשלב הקודם
    seek(t - steps[k] > 0.25 && !f.playing ? steps[k] : steps[(k - 1 + steps.length) % steps.length]);
  });
  range.addEventListener('input', () => seek((Number(range.value) / SCALE) * D));

  figs.push(f);
  if (reduced()) { svg.pauseAnimations(); svg.setCurrentTime(0); f.playing = false; }
  f.sync();
  if (f.playing) tick();
  io?.observe(svg);
}

// יוצא מהמסך: עוצרים (וזוכרים שזו עצירה אוטומטית); חוזר: ממשיכים רק אם רץ לפני כן
const io = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
      for (const e of entries) {
        const f = figs.find((x) => x.svg === e.target);
        if (!f) continue;
        if (!e.isIntersecting && f.playing) { f.svg.pauseAnimations(); f.playing = false; f.auto = true; f.sync(); }
        else if (e.isIntersecting && f.auto) { f.svg.unpauseAnimations(); f.playing = true; f.auto = false; f.sync(); requestAnimationFrame(function loop() { f.sync(); if (f.playing) requestAnimationFrame(loop); }); }
      }
    })
  : null;

function init() {
  document.querySelectorAll<SVGSVGElement>('svg[data-anim]').forEach((svg) => {
    if (typeof svg.pauseAnimations === 'function') setup(svg);
  });
}
init();

// הפעלת "עצירת אנימציות" בתפריט הנגישות עוצרת את כל האיורים מיד
new MutationObserver(() => {
  if (!document.documentElement.classList.contains('a11y-motion')) return;
  for (const f of figs) if (f.playing || f.auto) { f.svg.pauseAnimations(); f.playing = false; f.auto = false; f.sync(); }
}).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
