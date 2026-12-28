import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { exams } from '../src/data/exams.ts';
import { HS3710 } from '../src/data/hs3710.ts';
import { SHARED_LESSONS, sharedIn } from '../src/data/shared-lessons.ts';

const ids = Object.keys(SHARED_LESSONS);
const body = (id: string) => readFileSync(`src/content/topics/${id}.md`, 'utf8');

test('כל שיעור משותף קיים, ומשויך לתיכון, למה"ט ולמכללה', () => {
  const units = HS3710.flatMap((s) => s.units);
  for (const id of ids) {
    assert.ok(existsSync(`src/content/topics/${id}.md`), id);
    assert.ok(units.some((u) => u.lessons.includes(id)), `${id}: לא מקושר בתיכון`);
    const codes = [id.split('/')[0], ...SHARED_LESSONS[id].map((s) => s.exam)];
    const tracks = new Set(codes.map((c) => exams.find((e) => e.code === c)?.track));
    assert.ok(tracks.has('mahat') && tracks.has('college'), `${id}: ${[...tracks]}`);
    assert.equal(new Set(codes).size, codes.length, `${id}: שאלון כפול`);
  }
});

test('כל שיוך מצביע על קורס שקיים בשאלון', () => {
  for (const id of ids) for (const s of SHARED_LESSONS[id]) {
    assert.ok(exams.find((e) => e.code === s.exam)?.courses?.some((c) => c.id === s.course), `${id} → ${s.exam}/${s.course}`);
    assert.ok(sharedIn(s.exam, s.course).includes(id));
  }
});

test('לכל שיעור משותף יש שאלות תרגול, ובדיקות ההבנה תקינות', () => {
  for (const id of ids) {
    const [exam, slug] = id.split('/');
    assert.equal(readdirSync(`src/content/questions/${exam}/practice`).filter((f) => new RegExp(`^${slug}-\\d+\\.md$`).test(f)).length, 5, id);
    const checks = [...body(id).matchAll(/<div class="check" data-ok="(\d)">([\s\S]*?)<\/div>/g)];
    assert.ok(checks.length >= 3, id);
    for (const [, ok, html] of checks) assert.ok(Number(ok) >= 1 && Number(ok) <= (html.match(/^- /gm) ?? []).length, `${id}: ${html.slice(0, 60)}`);
  }
});

test('כל איור בשיעור משותף קיים', () => {
  for (const id of ids) for (const [, f] of body(id).matchAll(/src="\.\.\/\.\.\/\.\.\/(figures\/[^"]+)"/g)) assert.ok(existsSync('public/' + f), `${id}: ${f}`);
});
