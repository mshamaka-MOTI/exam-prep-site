import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { NARRATION } from '../src/data/narration.ts';
import { hebrewVoice } from '../src/lib/narration.ts';

for (const [lab, segs] of Object.entries(NARRATION)) {
  test('הסבר קולי: התסריט תקין: ' + lab, () => {
    assert.ok(existsSync(`public/labs/${lab}`), 'אין מעבדה כזאת');
    assert.equal(new Set(segs.map((s) => s.id)).size, segs.length, 'מזהה כפול');
    for (const s of segs) {
      // הטקסט נקרא בקול: בלי ספרות, אותיות לועזיות, קיצורים או סימנים
      assert.doesNotMatch(s.text, /[0-9A-Za-z"״׳°%()\/–—]/, `${lab}/${s.id}`);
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
