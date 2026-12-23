import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// קישורי "שאלות לתרגול" במעבדות הדו־ממד: כל מזהה חייב להיות שאלה קיימת, ובנושא שבו היא מוצגת
for (const f of ['SteeringLab', 'SuspTypesLab']) test('שאלות התרגול קיימות: ' + f, () => {
  const src = readFileSync(`src/components/labs/${f}.astro`, 'utf8');
  const block = src.slice(src.indexOf('const practice'), src.indexOf('---', src.indexOf('const practice')));
  let topic = '', n = 0;
  for (const line of block.split('\n')) {
    const t = line.match(/^\s*'(\d+\/[\w-]+)': \[/);
    if (t) topic = t[1];
    for (const m of line.matchAll(/id: '([^']+)'/g)) {
      const file = `src/content/questions/${m[1]}.md`;
      assert.ok(existsSync(file), 'אין שאלה: ' + m[1]);
      assert.match(readFileSync(file, 'utf8'), new RegExp(`^topic: "${topic}"`, 'm'), `${m[1]} לא בנושא ${topic}`);
      n++;
    }
  }
  assert.ok(n >= 10);
});
