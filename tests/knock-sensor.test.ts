import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simulate, limit, controlLoop, pressure, travel, FREQ, PERIOD, LOOP } from '../public/labs/knock-sensor/js/model.js';
import { Knock, SCENES, ORDER } from '../public/labs/knock-sensor/js/knock.js';

test('נקישות: בעירה תקינה בלי נקישה, ושיא הלחץ 10–15° אחרי הנמ"ע כמו בשיעור ההצתה', () => {
  const c = simulate(18, 95);
  assert.equal(c.knock, false);
  assert.ok(c.peakAt >= 10 && c.peakAt <= 15.5, 'שיא ב־' + c.peakAt);
  assert.ok(c.peak > 40 && c.peak < 80, 'לחץ שיא ' + c.peak);
});

test('נקישות: הקדמה גדולה נוקשת, אוקטן גבוה מרחיק את הגבול, והגבול יציב', () => {
  const c = simulate(28, 95);
  assert.ok(c.knock && c.knockAt! > 0 && c.knockAt! < 20 && c.peak > simulate(18, 95).peak);
  assert.ok(limit(98) > limit(95));
  for (const on of [95, 98]) for (let d = 8; d <= 36; d++) assert.equal(simulate(d, on).knock, d > limit(on), `${on}/${d}`);
  // התנודה מופיעה רק אחרי ההתלקחות
  assert.ok(Math.abs(pressure(c, c.knockAt! + PERIOD) - pressure(c, c.knockAt! + PERIOD / 2)) > 5);
});

test('נקישות: התדר מתאים לקוטר 86 מ"מ, והבוכנה בקצוות', () => {
  assert.ok(FREQ > 6000 && FREQ < 7000, String(FREQ));
  assert.ok(Math.abs(travel(0)) < 1e-9 && Math.abs(travel(180) - 1) < 1e-9);
});

test('נקישות: הבקרה מאחרת מיד אחרי כל נקישה, ומקדימה בצעדים קטנים', () => {
  const l = controlLoop();
  assert.ok(l.filter((x) => x.knock).length >= 3);
  l.slice(1).forEach((x, i) => { const d = x.adv - l[i].adv; assert.ok(l[i].knock ? d === -LOOP.retard : d === 0 || d === LOOP.step); });
});

test('נקישות: כל המצבים פועלים, גם בלי תנועה, ולכל מצב יש כפתור בשיעור', () => {
  const code = readFileSync('src/components/labs/KnockSensorLab.astro', 'utf8');
  for (const m of ORDER) {
    assert.match(code, new RegExp(`cmd: '${m}'`));
    const s = new Knock(); s.command(m); for (let i = 0; i < 900; i++) s.update(1 / 30);
    assert.equal(s.mode, m); assert.ok(Number.isFinite(s.a) && s.a >= -360 && s.a <= 360);
    const q = new Knock(true); q.command(m); assert.equal(q.playing, false);
  }
  assert.equal(Object.keys(SCENES).length, 12);
});
