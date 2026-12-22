// שמות זוויות הגלגלים בעברית ובלועזית. בשאלות הנוסח הוא רשמי ולא משתנה,
// ולכן המונחים מוצגים בסוף הפתרון, רק לזוויות שמופיעות בשאלה.
const TERMS: [RegExp, string][] = [
  [/camber|קמבר|זווית ה?שפיעה|(?<![א-ת])ה?שפיעה (חיובית|שלילית|קדמית|אחורית)/i, '<b>קמבר</b> (Camber) = שפיעת אופן'],
  [/caster|ק[א]?סט[ו]?ר|קדם[ ־-]ה?אופן/i, '<b>קסטר</b> (Caster) = קדם אופן'],
  [/(?<!closed-)\btoe\b(?![ -]out)|זווית ה?התכנסות|התכנסות (ה?אופנים|ה?גלגלים|יתר|חיובית|שגויה)/i, '<b>טו־אין</b> (Toe-in) = התכנסות אופנים'],
  [/(?<!closed-)\btoe\b(?![ -]in)|התבדרות/i, '<b>טו־אאוט</b> (Toe-out) = התבדרות אופנים'],
  [/\bKPI\b|\bSAI\b|king ?pin|צידוד יד הסרן|זווית ה?צידוד|ציר הצידוד/i, '<b>KPI</b> (נקרא גם SAI או Kingpin) = צידוד, נטיית ציר ההיגוי פנימה'],
  [/included angle|זווית ה?מאוחדת|זווית ה?כלולה/i, '<b>Included angle</b> = זווית מאוחדת (צידוד + שפיעה)'],
  [/thrust angle|זווית ה?דחף/i, '<b>Thrust angle</b> = זווית הדחף'],
];

export const findTerms = (text: string): string[] => TERMS.filter(([re]) => re.test(text)).map(([, t]) => t);

type Q = { data: { title: string; options?: string[] }; rendered?: { html?: string } };
/** רשימת המונחים לשאלה, להוספה בסוף הפתרון. ריק אם אין בשאלה זוויות גלגלים */
export function termsHtml(q: Q): string {
  const text = [q.data.title, ...(q.data.options ?? []), (q.rendered?.html ?? '').replace(/<[^>]+>/g, '')].join('\n');
  const list = findTerms(text);
  return list.length ? `<div class="terms"><p><b>המונחים בעברית:</b></p><ul>${list.map((t) => `<li>${t}</li>`).join('')}</ul></div>` : '';
}
