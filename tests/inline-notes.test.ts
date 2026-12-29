// רמזים והסברי טעויות עוברים דרך מנוע הנוסחאות, כך ש־$...$ מוצג כנוסחה משמאל לימין ולא כקוד גולמי.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inlineHtml } from '../src/lib/inline.ts';

const src = readFileSync(new URL('../src/components/Question.astro', import.meta.url), 'utf8');

test('Question.astro מציג רמזים דרך inlineHtml', () => {
  assert.match(src, /data-hint=\{i\}\s+set:html=\{inlineHtml\(h\)\}/);
  assert.doesNotMatch(src, /data-hint=\{i\}>\{h\}</);
});

test('Question.astro מציג הסברי אפשרויות דרך inlineHtml, והכותרת נשארת', () => {
  assert.match(src, /data-note=\{i \+ 1\}[^\n]*<\/b> <span set:html=\{inlineHtml\(n\)\} \/>/);
  assert.match(src, /למה \$\{letters\[i\]\} נכונה:/);
  assert.match(src, /למה \$\{letters\[i\]\} שגויה:/);
});

test('inlineHtml: נוסחה בין $...$ הופכת ל־KaTeX', () => {
  const html = inlineHtml('נוסחה: $v = 72 / 3.6 = 20\\ \\text{m/s}$');
  assert.match(html, /class="katex"/);
  assert.doesNotMatch(html, /\$/);
  assert.match(html, /^נוסחה: /);
});

test('inlineHtml: טקסט רגיל נשאר כמו שהוא, ותווים מיוחדים מנוקים', () => {
  assert.equal(inlineHtml('הלחץ עולה כשהטמפרטורה עולה'), 'הלחץ עולה כשהטמפרטורה עולה');
  assert.equal(inlineHtml('a < b & c > d'), 'a &lt; b &amp; c &gt; d');
  assert.equal(inlineHtml('<script>x</script>'), '&lt;script&gt;x&lt;/script&gt;');
});
