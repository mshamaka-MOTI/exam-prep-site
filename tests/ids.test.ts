import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { prepareSvg, scopeCss } from '../src/lib/anim-figures.mjs';

const ids = (html: string) =>
  [...html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<template[\s\S]*?<\/template>/g, '').matchAll(/<([a-zA-Z][\w-]*)[^>]*?\sid="([^"]+)"/g)]
    .map((m) => m[2]);
const dupes = (list: string[]) => [...new Set(list.filter((x, i) => list.indexOf(x) !== i))];

test('שני עותקים של אותו איור בדף לא חולקים מזהים, וכל ההפניות מתעדכנות', () => {
  const svg = readFileSync('public/figures/lessons/crank-mechanism.svg', 'utf8');
  const a = prepareSvg(svg, 'fa-1-crank-'), b = prepareSvg(svg, 'fa-2-crank-');
  assert.deepEqual(dupes([...ids(a), ...ids(b)]), []);
  for (const out of [a, b]) {
    const own = new Set(ids(out));
    for (const m of out.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)) assert.ok(own.has(m[1] ?? m[2]), 'הפניה שבורה: ' + m[0]);
  }
  assert.match(a, /<svg id="fa-1-crank-root" class="anim-fig" data-anim=""/);
});

test('הסגנון של האיור תחום לאיור עצמו', () => {
  const css = scopeCss('text{direction:rtl}.t,.s{fill:#000}.f{animation:fl 1s}@keyframes fl{to{opacity:0}}', '#p-root', 'p-');
  assert.equal(css, '#p-root text{direction:rtl}#p-root .t,#p-root .s{fill:#000}#p-root .f{animation:p-fl 1s}@keyframes p-fl{to{opacity:0}}');
});

test('אין מזהים כפולים באף דף בנוי (dist)', (t) => {
  if (!existsSync('dist')) return t.skip('אין תיקיית dist: מריצים קודם npm run build');
  const pages: string[] = [];
  const walk = (d: string) => readdirSync(d).forEach((n) => { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') && pages.push(p); });
  walk('dist');
  assert.ok(pages.length > 50);
  const bad = pages
    .map((p) => [p, dupes(ids(readFileSync(p, 'utf8')))] as const)
    .filter(([, d]) => d.length);
  assert.deepEqual(bad.map(([p, d]) => `${p}: ${d.slice(0, 5).join(', ')}`), []);
});

test('בחוברת הסיכומים מזהי הכותרות מקבלים קידומת של הנושא, וקישורים פנימיים מתעדכנים', async () => {
  const { scopeHeadingIds, topicIdPrefix } = await import('../src/lib/print.ts');
  const prefix = topicIdPrefix('737001/engine-block');
  assert.equal(prefix, '737001-engine-block-');
  const html = '<h2 id="תפקיד">תפקיד</h2><p><a href="#תפקיד">ראו</a> <a href="#other">אחר</a></p><svg id="fa-1-root"></svg>';
  assert.equal(
    scopeHeadingIds(html, prefix),
    '<h2 id="737001-engine-block-תפקיד">תפקיד</h2><p><a href="#737001-engine-block-תפקיד">ראו</a> <a href="#other">אחר</a></p><svg id="fa-1-root"></svg>',
  );
});
