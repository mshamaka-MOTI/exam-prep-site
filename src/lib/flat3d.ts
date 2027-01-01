// התרשים השטוח שמתחת למעבדות תלת־ממד (Flat3d.astro). לפני שהמודל נטען בוחרים מצב בכפתורים (או במחוון),
// ואחרי כן התרשים עוקב אחרי המודל, והכפתורים מעבירים את המודל עצמו לאותו רגע.
/** k: המצב (מספר השלב במודל). v: המיקום (המחוון, או מה ש־pos מחזיר מהמודל). r: קריאה מהמודל לפי השם שלה, או '' כשאין מודל. */
export type FlatState = { k: number; v: number; live: boolean; r: (label: string) => string };
/** draw מצייר מצב אחד. pos: כשצריך לעקוב אחרי המודל ברציפות, המיקום מתוך ה־sheet שלו. */
export function flat3d(name: string, draw: (fig: HTMLElement, s: FlatState) => void, pos?: (sheet: any) => number) {
  document.querySelectorAll<HTMLElement>(`.f3[data-flat="${name}"]`).forEach((fig) => {
    const $ = <T extends HTMLElement>(s: string) => fig.querySelector<T>(s);
    const btns = [...fig.querySelectorAll<HTMLButtonElement>('[data-k]')];
    const range = $<HTMLInputElement>('.f3-range input');
    const s: FlatState = { k: Number(fig.dataset.start), v: 0, live: false, r: () => '' };
    let sheet: any = null, seen = false, raf = 0;
    const show = () => {
      draw(fig, s);
      btns.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.k) === s.k)));
    };
    btns.forEach((b) => b.addEventListener('click', () => {
      const at = Number(b.dataset.at);
      if (sheet) { sheet.setPlaying(false); sheet.jumpTo(at, 0); return; }
      s.k = Number(b.dataset.k);
      s.v = Number(b.dataset.v ?? at);
      if (range) range.value = String(s.v);
      show();
    }));
    range?.addEventListener('input', () => { s.v = Number(range.value); s.k = -1; show(); });
    const first = btns.find((b) => Number(b.dataset.k) === s.k);
    s.v = Number(first?.dataset.v ?? first?.dataset.at ?? 0);
    if (range) range.value = String(s.v);
    show();

    const lab = fig.closest('.lab')!;
    const loop = () => {
      raf = seen ? requestAnimationFrame(loop) : 0;
      const v = pos!(sheet);
      if (v !== s.v) { s.v = v; draw(fig, s); }
    };
    window.addEventListener('message', (e) => {
      const f = lab.querySelector('iframe');
      if (e.origin !== location.origin || !f || e.source !== f.contentWindow || e.data?.type !== 'inkworks') return;
      s.k = e.data.phase.k;
      s.r = (label) => e.data.readouts.find((x: { label: string }) => x.label === label)?.text ?? '';
      if (!sheet) {
        sheet = (f.contentWindow as any).__sheet;
        s.live = true;
        if (range) $('.f3-range')!.hidden = true;
        if (!btns[0].dataset.at) $('.f3-btns')!.hidden = true;
        $('.f3-follow')!.hidden = false;
        $('.f3-t')!.setAttribute('aria-live', 'off'); // השלב מוקרא כבר בנתונים החיים של המודל
        if (pos) new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (seen && !raf) loop(); }).observe(fig);
      }
      if (pos) s.v = pos(sheet);
      show();
    });
  });
}
export const put = (el: Element | null, t: string) => { if (el && el.textContent !== t) el.textContent = t; };
