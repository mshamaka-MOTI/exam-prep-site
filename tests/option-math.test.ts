// נוסחאות באפשרויות של שאלה סגורה ($d_v$, $C_3H_8$) מוצגות עם KaTeX בכל דף שמציג אפשרויות, ולא כטקסט עם דולרים.
// נכתב בעקבות הערת סטודנט על בחינת ההתמצאות ב־97006 יניקה ופליטה. הרצה: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { inlineHtml } from '../src/lib/inline.ts';

test('נוסחה באפשרות הופכת ל־KaTeX עם כתב תחתי, בלי דולרים', () => {
  const html = inlineHtml('מקטינים את גובה פתיחת השסתום $d_v$.');
  assert.ok(html.includes('class="katex"'));
  assert.ok(html.includes('<msub>'), 'd_v מוצג עם אות קטנה למטה');
  assert.ok(!html.includes('$'));
  assert.ok(html.startsWith('מקטינים את גובה פתיחת השסתום '));
});

test('טקסט בלי נוסחה נשאר כמו שהוא, ותווים מיוחדים מנוקים', () => {
  assert.equal(inlineHtml('יחס דחיסה גדול מ־1'), 'יחס דחיסה גדול מ־1');
  assert.equal(inlineHtml('A < B'), 'A &lt; B');
});

test('כל דף ורכיב שמציג אפשרויות של שאלה עובר דרך inlineHtml', () => {
  const walk = (d: string): string[] =>
    readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.astro') ? [join(d, e.name)] : []));
  const files = [...walk('src/pages'), ...walk('src/components')];
  let checked = 0;
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    // אפשרויות של שאלה מהתוכן: d.options או q.data.options
    for (const m of src.matchAll(/(?:\bd|q\.data)\.options!?\.map\(\((\w+)[^)]*\)\s*=>([\s\S]{0,300})/g)) {
      checked++;
      const [, v, body] = m;
      assert.ok(body.includes(`inlineHtml(${v})`), `${f}: האפשרויות מוצגות בלי inlineHtml, ולכן $...$ יופיע כטקסט`);
    }
  }
  assert.ok(checked >= 4, `נמצאו רק ${checked} מקומות שמציגים אפשרויות`);
});
