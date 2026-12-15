// טקסט קצר מתוך frontmatter (למשל אפשרות בשאלה סגורה) ל־HTML: מנקה תווים מיוחדים, ומציג נוסחאות $...$ עם KaTeX.
import katex from 'katex';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function inlineHtml(text: string): string {
  return text
    .split(/(\$[^$]+\$)/g)
    .map((part) =>
      /^\$[^$]+\$$/.test(part)
        ? katex.renderToString(part.slice(1, -1), { throwOnError: false, strict: 'ignore' })
        : esc(part),
    )
    .join('');
}
