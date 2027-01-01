import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { NARRATION } from '../src/data/narration.ts';
import { hebrewVoice } from '../src/lib/narration.ts';
import { LAB_CATEGORIES } from '../src/lib/labs-categories.ts';

// קוד הרכיב של כל מעבדה, לפי המזהה שלה
const CODE = new Map<string, string>();
for (const f of readdirSync('src/components/labs')) {
  const code = readFileSync('src/components/labs/' + f, 'utf8');
  const id = code.match(/data-lab="([\w-]+)"/)?.[1] ?? code.match(/^  id="([\w-]+)"/m)?.[1];
  if (id) CODE.set(id, code);
}

test('הסבר קולי: לכל אנימציה בדף האנימציות יש תסריט ונגן', () => {
  const ids = LAB_CATEGORIES.flatMap((c) => c.labs).filter((id) => CODE.has(id));
  assert.ok(ids.length >= 109);
  assert.deepEqual(ids.filter((id) => !NARRATION[id]), []);
  for (const id of ids) assert.match(CODE.get(id) ?? '', /<Narration|<Lab3d|<Lesson2d/, id);
});

test('הסבר קולי: המצבים שהתסריט מפעיל קיימים בשיעור', () => {
  for (const [lab, segs] of Object.entries(NARRATION)) {
    const code = CODE.get(lab)!;
    for (const s of segs) if (s.cmd && !(lab === 'gearbox-3d' && /^[1-4]$/.test(s.cmd))) assert.ok(new RegExp(`(cmd|key): ['"]${s.cmd}['"]`).test(code), `${lab}/${s.id}: ${s.cmd}`);
  }
});

for (const [lab, segs] of Object.entries(NARRATION)) {
  test('הסבר קולי: התסריט תקין: ' + lab, () => {
    assert.ok(CODE.has(lab), 'אין מעבדה כזאת');
    assert.equal(new Set(segs.map((s) => s.id)).size, segs.length, 'מזהה כפול');
    for (const s of segs) {
      // הטקסט נקרא בקול: בלי סימנים ובלי ספרות. ראשי תיבות מקצועיים בלועזית מותרים
      assert.doesNotMatch(s.text.replace(/דו״ח|מכ״ם|או״ם|V2X/g, ''), /[0-9"״׳°%()\/–—]/, `${lab}/${s.id}`);
      assert.ok(s.text.length <= 340, `${lab}/${s.id} ארוך מדי לקטע אחד`);
      if (s.at !== undefined) assert.ok(s.at >= 0 && s.at < 720);
    }
  });
  test('הסבר קולי: קובצי הקול: כולם או אף אחד: ' + lab, () => {
    const dir = `public/labs/${lab}/voice`;
    if (!existsSync(dir)) return;
    const files = readdirSync(dir).filter((f) => f.endsWith('.mp3')).sort();
    assert.deepEqual(files, segs.map((s) => s.id + '.mp3').sort());
    for (const f of files) assert.ok(statSync(`${dir}/${f}`).size < 320_000, f + ' כבד מדי לטלפון');
  });
}

test('הסבר קולי: הרגעים והמספרים כמו במודל המנוע', () => {
  const src = readFileSync('public/labs/engine-3d/js/mechanisms/engine3d.js', 'utf8');
  const [, IO, IC, EO, EC] = src.match(/IO = (\d+), IC = (\d+), EO = (\d+), EC = (\d+)/)!.map(Number);
  const at = Object.fromEntries(NARRATION['engine-3d'].map((s) => [s.id, s.at]));
  const inside = (x: number, a: number, b: number) => x >= a && x <= b;
  assert.ok(inside(at['06']!, 0, EC), 'חפיפה');
  assert.ok(inside(at['07']!, EC + 1, 180), 'יניקה, אחרי סגירת הפליטה');
  assert.equal(at['08'], 180 + IC);
  assert.equal(IC, 48);
  assert.ok(inside(at['09']!, 350, 360), 'הצתה');
  assert.match(src, /SPARK_AT = 350/);
  assert.ok(inside(at['10']!, 540, 720 - IO - 1), 'פליטה, הבוכנה עולה ולפני החפיפה');
  assert.ok(EO > 0);
  assert.match(src, /CRANK_TEETH = 20, CAM_TEETH = 40/);
});

test('הסבר קולי: קול עברי מזוהה גם כ־iw ועם קו תחתון, ואחר לא', () => {
  const v = (lang: string) => ({ lang }) as SpeechSynthesisVoice;
  assert.equal(hebrewVoice([v('en-US'), v('he-IL')])?.lang, 'he-IL');
  assert.equal(hebrewVoice([v('iw_IL')])?.lang, 'iw_IL');
  assert.equal(hebrewVoice([v('en-US'), v('hi-IN')]), undefined);
  const n = (name: string) => ({ lang: 'he-IL', name, voiceURI: name }) as SpeechSynthesisVoice;
  assert.equal(hebrewVoice([n('Microsoft Asaf - Hebrew (Israel)'), n('Microsoft Hila Online (Natural) - Hebrew (Israel)')])?.name.includes('Hila'), true, 'קול נשי קודם');
  assert.equal(hebrewVoice([n('Microsoft Asaf - Hebrew (Israel)')])?.name.includes('Asaf'), true);
});
