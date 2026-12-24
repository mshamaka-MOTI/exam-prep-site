// תרגול לסעיפי המיקוד (src/data/focus.ts, השדה practice): כל שאלה קיימת, מוצגת בדף הנושא שלה, והקישורים בדף המיקוד תקינים.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import YAML from 'yaml';
import { focus, focusItems } from '../src/data/focus.ts';
import { dedupe } from '../src/lib/dedupe.ts';

const Q = 'src/content/questions';
const file = (id: string) => `${Q}/${id}.md`;
const front = (id: string) => YAML.parse(readFileSync(file(id), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)![1]);
const all = focus.flatMap((f) => focusItems(f).map((it) => ({ code: f.code, ...it })));

test('לכל סעיף מיקוד יש שאלות תרגול, בלי כפילויות', () => {
  assert.ok(all.length >= 80);
  for (const it of all) {
    const ids = it.practice ?? [];
    assert.ok(ids.length > 0, `אין תרגול ל־${it.code} שאלה ${it.n}`);
    assert.equal(new Set(ids).size, ids.length, `שאלה כפולה ב־${it.code} שאלה ${it.n}`);
  }
});

test('כל שאלה ברשימות התרגול קיימת במאגר', () => {
  const missing = all.flatMap((it) => (it.practice ?? []).filter((id) => !existsSync(file(id))).map((id) => `${it.code}/${it.n}: ${id}`));
  assert.deepEqual(missing, []);
});

test('כל שאלה מוצגת בדף הנושא שלה (לא הוסרה ככפילות), ולכן יש לה עוגן #q-…', () => {
  const ids = [...new Set(all.flatMap((it) => it.practice ?? []))];
  const topics = new Set(ids.map((id) => front(id).topic as string));
  // כל השאלות של הנושאים האלה, כדי להריץ את אותה הסרת כפילויות כמו בדף הנושא (src/lib/dedupe.ts)
  const byTopic = new Map<string, { id: string; data: any }[]>();
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.md') ? [join(d, e.name)] : []));
  for (const p of walk(Q)) {
    const id = p.split(/[\\/]/).join('/').slice(Q.length + 1, -3);
    const data = front(id);
    if (topics.has(data.topic)) byTopic.set(data.topic, [...(byTopic.get(data.topic) ?? []), { id, data: { kind: 'open', ...data } }]);
  }
  const shown = new Set([...byTopic.values()].flatMap((list) => dedupe(list as any).list.map((q) => q.id)));
  assert.deepEqual(ids.filter((id) => !shown.has(id)), []);
});

test('שאלות שנכתבו לאתר מסומנות כשאלות תרגול ולא כשאלות מבחן', () => {
  for (const id of new Set(all.flatMap((it) => it.practice ?? []))) {
    if (!id.includes('/practice/')) continue;
    const d = front(id);
    assert.equal(d.sitting, undefined, id);
    assert.doesNotMatch(d.source.label, /משרד החינוך|מה"ט/, id);
  }
});

test('הקישורים "תרגול לסעיף" בדפי המיקוד הבנויים מובילים לשאלה קיימת (dist)', (t) => {
  if (!existsSync('dist/focus')) return t.skip('אין תיקיית dist: מריצים קודם npm run build');
  const cache = new Map<string, string>();
  const page = (p: string) => cache.get(p) ?? (cache.set(p, existsSync(p) ? readFileSync(p, 'utf8') : ''), cache.get(p)!);
  let n = 0;
  const broken: string[] = [];
  for (const f of focus) {
    const html = page(`dist/focus/${f.code}/index.html`);
    assert.ok(html, `אין דף מיקוד ${f.code}`);
    const block = [...html.matchAll(/<details class="fx-practice"[\s\S]*?<\/details>/g)].map((m) => m[0]).join('');
    for (const m of block.matchAll(/href="[^"]*?\/topic\/([^"#]+?)\/?#(q-[^"]+)"/g)) {
      n++;
      if (!page(`dist/topic/${m[1]}/index.html`).includes(`id="${m[2]}"`)) broken.push(`${f.code}: ${m[1]}#${m[2]}`);
    }
  }
  assert.ok(n >= 500, `נמצאו רק ${n} קישורים`);
  assert.deepEqual(broken, []);
});
