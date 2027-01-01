import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { START as GS, speedKmh, rpmAt, shifts, gearAt } from '../src/lib/gearsaw.ts';
import { kin, aTdc, aBdc, vMaxAngle, halfAngle, vMean } from '../src/lib/piston.ts';
import { START as ML, cycle, psi, tempAt, particle, phaseAt, pipeAt } from '../src/lib/mollier.ts';
import { PINS, reading, decode, behind } from '../src/lib/obd.ts';

// מעבדות מיקוד אביב תשפ"ז: החישובים זהים לדוגמאות שבשיעורים
const close = (a: number, b: number, tol: number, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);

test('גרף המשור: הדוגמה מ־737911/drivetrain', () => {
  close(speedKmh(6000, 3.5, 4.0, 0.3), 48.5, 0.1, 'הילוך 1 ב־6,000');
  const sh = shifts(GS);
  assert.deepEqual(sh.map((x) => Math.round(x.nAfter)), [3600, 4000, 4286]);
  close(sh[1].v, 80.8, 0.1); close(sh[2].v, 121.2, 0.1);
  close(rpmAt(speedKmh(3000, 2.1, 4, 0.3), 2.1, 4, 0.3), 3000, 1e-6, 'פונקציה הפוכה');
  assert.equal(gearAt(GS, 10), 0); assert.equal(gearAt(GS, 60), 1); assert.equal(gearAt(GS, 150), 3);
  // סל"ד הגלגלים (737911/2021-spring/q05): 4,650 / (3·4) = 387.5
  close(4650 / (3 * 4), 387.5, 1e-9);
});

test('קינמטיקת הבוכנה: הדוגמה מ־737913/engine-calc', () => {
  const k = kin(90, 0.3, 4000, 75);
  close(k.x, 39.7, 0.06, 'מיקום ב־75°'); close(k.v, 19.6, 0.05, 'מהירות ב־75°');
  close(aTdc(90, 0.3, 4000), 10260, 10, 'תאוצה בנמ"ע'); close(aBdc(90, 0.3, 4000), 5530, 10, 'תאוצה בנמ"ת');
  close(vMean(90, 4000), 12, 1e-9, 'מהירות ממוצעת');
  // התאוצה מרבית בנמ"ע, ואפס כשהמהירות מרבית
  for (let a = 1; a < 360; a++) assert.ok(kin(90, 0.3, 4000, a).acc < kin(90, 0.3, 4000, 0).acc);
  close(kin(90, 0.3, 4000, vMaxAngle(0.3)).acc, 0, 1e-6); close(vMaxAngle(0.3), 75, 0.5);
  const ha = halfAngle(0.3);
  assert.ok(ha < 90 && ha > 75); close(kin(90, 0.3, 4000, ha).x, 45, 0.01, 'חצי מהלך');
  close(kin(90, 0, 4000, 90).x, 45, 1e-9, 'בלי טלטל: חצי מהלך ב־90°');
});

test('מולייר: לחצים כמו בטבלה בשיעור, וכל שלב במקום הנכון', () => {
  const c = cycle(ML);
  const [p1, p2, p3, p4, p5, p6] = c.pts;
  assert.ok(psi(c.pl) >= 20 && psi(c.pl) <= 40, 'לחץ נמוך 20–40 psi: ' + psi(c.pl));
  assert.ok(psi(c.ph) >= 180 && psi(c.ph) <= 250, 'לחץ גבוה 180–250 psi: ' + psi(c.ph));
  assert.ok(p3.T >= 65 && p3.T <= 85, 'יציאת המדחס 65–85°C: ' + p3.T);
  assert.equal(p5.h, p6.h, 'שסתום התפשטות: אנתלפיה קבועה');
  assert.ok(p2.h > p1.h && p4.h > p5.h, 'שיחון יתר וקירור יתר');
  assert.ok(c.cop > 2 && c.cop < 6, 'COP ' + c.cop);
  assert.equal(phaseAt(p6.h, p6.p).k, 'mix'); assert.equal(phaseAt(p2.h, p2.p).k, 'gas'); assert.equal(phaseAt(p5.h - 1, p5.p).k, 'liq');
  // החלקיק עובר בכל ארבעת הרכיבים, והחם ביותר ביציאת המדחס
  const seen = new Set<string>();
  let hot = -99;
  for (let t = 0; t < 1; t += 0.005) { const q = particle({ ...ML, t }); seen.add(q.part); hot = Math.max(hot, tempAt(ML, q.part, q.h, q.p)); }
  assert.equal(seen.size, 4); close(hot, p3.T, 2);
});

test('שקע האבחון: הפינים העיקריים, המדידות ופענוח הקודים', () => {
  assert.equal(PINS.length, 16);
  const g = (n: number) => PINS[n - 1];
  assert.equal(g(4).group, 'ground'); assert.equal(g(5).group, 'ground');
  assert.match(g(6).name, /CAN High/); assert.match(g(14).name, /CAN Low/);
  assert.equal(g(16).group, 'power'); assert.equal(g(7).group, 'kline');
  assert.equal(reading('term', 'none').v, '60 Ω'); assert.equal(reading('term', 'term1').v, '120 Ω');
  assert.equal(reading('bat', 'fuse').ok, false);
  const d = decode('p0301')!;
  assert.equal(d.code, 'P0301'); assert.match(d.parts[0], /Powertrain/); assert.match(d.parts[1], /גנרי/); assert.match(d.parts[2], /הצתה/);
  assert.match(decode('U0100')!.parts[0], /Network/);
  assert.equal(decode('X1234'), null); assert.equal(decode('P03'), null);
});

// קישורי התרגול: כל שאלה קיימת ושייכת לנושא שבו המעבדה מוצגת; המעבדה רשומה בשיעור ויש לה מקום בטקסט
test('מולייר: המסלול במעגל רציף, והקרר בו באותו קטע כמו בדיאגרמה', () => {
  for (let i = 0; i < 7; i++) assert.deepEqual(pipeAt(i, 1), pipeAt((i + 1) % 7, 0));
  for (let t = 0; t < 1; t += 0.05) {
    const q = particle({ ...ML, t }), [x, y] = pipeAt(q.i, q.f);
    if (q.part === 'cond') assert.ok(y < 128); // למעלה
    if (q.part === 'evap') assert.ok(y > 128); // למטה
    if (q.part === 'comp') assert.ok(x > 300);
    if (q.part === 'valve') assert.ok(x < 120);
  }
});

const LABS: [string, string][] = [['GearSawLab', 'gear-saw'], ['PistonKinLab', 'piston-kin'], ['MollierLab', 'mollier'], ['ObdDlcLab', 'obd-dlc']];
for (const [f, id] of LABS) test('תרגול ומיקום: ' + f, () => {
  const src = readFileSync(`src/components/labs/${f}.astro`, 'utf8');
  const block = src.slice(src.indexOf('const practice'), src.indexOf('};', src.indexOf('const practice')));
  let topic = '', n = 0;
  for (const line of block.split('\n')) {
    const t = line.match(/^\s*'(\d+\/[\w-]+)': \[/);
    if (t) {
      topic = t[1];
      const md = readFileSync(`src/content/topics/${topic}.md`, 'utf8');
      assert.match(md, new RegExp(`^labs: \\[.*"${id}"`, 'm'), `${id} לא ברשימת labs של ${topic}`);
      assert.ok(md.includes(`<div data-lab-slot="${id}"></div>`), `אין מקום ל־${id} ב־${topic}`);
    }
    for (const m of line.matchAll(/id: '([^']+)'/g)) {
      const file = `src/content/questions/${m[1]}.md`;
      assert.ok(existsSync(file), 'אין שאלה: ' + m[1]);
      assert.match(readFileSync(file, 'utf8'), new RegExp(`^topic: "${topic}"`, 'm'), `${m[1]} לא בנושא ${topic}`);
      n++;
    }
  }
  assert.ok(n >= 1);
});

test('שקע האבחון: התרשים שמאחורי כל פין', () => {
  for (const p of PINS) { const b = behind(p.n); assert.ok(b.svg.includes(`>${p.n}</text>`) && b.text.length > 20, `פין ${p.n}`); }
  const ohm = (f: 'none' | 'term1') => (behind(6, f).svg.match(/120 Ω/g) ?? []).length;
  assert.equal(ohm('none'), 2); assert.equal(ohm('term1'), 1);
  assert.ok(behind(16).text.includes('נתיך') && behind(16, 'fuse').svg.includes('0 V'));
});
