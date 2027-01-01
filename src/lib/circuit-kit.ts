// כלי עזר משותפים לתרשימי החשמל: נקודות מדידה, זרם נע ומניפה. העיצוב: src/styles/circuit-kit.css, הסמלים: symbols.ts

/** קטע זרם: מזהה, נתיב (בכיוון החיובי), ומקום לחץ: x, y וזווית (אפשר בלי חץ) */
export type Flow = [id: string, d: string, arrow?: [number, number, number]];
/** הילה מתחת לחוטים */
export const glows = (f: Flow[]) => f.map(([k, d]) => `<path class="ck-glow" data-flow="${k}" d="${d}" hidden />`).join('');
/** נקודות נעות וחץ מעל החוטים */
export const dots = (f: Flow[]) => f.map(([k, d, a]) =>
  `<g class="ck-dots" data-flow="${k}" hidden><path d="${d}" />${a ? `<g transform="translate(${a[0]} ${a[1]}) rotate(${a[2]})"><path class="ck-arrow" d="M-5.5 -6L6.5 0L-5.5 6Z" /></g>` : ''}</g>`).join('');

/** מציג את הזרם בקטע: i חיובי = בכיוון הנתיב, שלילי = הפוך. מתחת ל־min הקטע מוסתר. הנקודות נעות מהר יותר בזרם גדול */
export function setFlow(svg: Element, id: string, i: number, min = 0.02) {
  svg.querySelectorAll<SVGElement>(`[data-flow="${id}"]`).forEach((el) => {
    el.toggleAttribute('hidden', !(Math.abs(i) >= min));
    el.toggleAttribute('data-rev', i < 0);
    el.style.setProperty('--ck-t', `${Math.max(0.35, Math.min(1.8, 1.3 / Math.sqrt(Math.abs(i) || 1))).toFixed(2)}s`);
    el.querySelector('.ck-arrow')?.setAttribute('transform', i < 0 ? 'rotate(180)' : '');
  });
}

/** נקודת מדידה עם שטח לחיצה גדול */
export const pin = (id: string, x: number, y: number, name: string, hit = 17) =>
  `<g class="ck-pin" data-pin="${id}" data-name="${name}" data-x="${x}" data-y="${y}"><circle cx="${x}" cy="${y}" r="${hit}" class="ck-hit" /><circle cx="${x}" cy="${y}" r="5" class="ck-pt" /></g>`;

/** שלושה להבים סביב (0,0). להב אחד צבוע, כדי לראות את הסיבוב */
export const blades = (r: number) => [0, 120, 240].map((a) =>
  `<path class="ck-blade${a ? '' : ' ck-mark'}" transform="rotate(${a})" d="M0 0C${-r * 0.5} ${-r * 0.35} ${-r * 0.42} ${-r} ${r * 0.08} ${-r}C${r * 0.42} ${-r * 0.8} ${r * 0.28} ${-r * 0.3} 0 0Z" />`).join('') + '<circle r="3.2" fill="#1f2937" />';
