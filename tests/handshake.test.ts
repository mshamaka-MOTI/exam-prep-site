import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { cp, cpHigh, cpLow, dutyAmps, isDigital, mayClose, CABLE, DC } from '../public/labs/handshake-ac/js/model.js';
import * as AC from '../public/labs/handshake-ac/js/scenes.js';
import * as D from '../public/labs/handshake-dc/js/scenes.js';
import { CUES as QA } from '../public/labs/handshake-ac/js/cues.js';
import { CUES as QD } from '../public/labs/handshake-dc/js/cues.js';
import { SCRIPTS } from '../src/data/narration-scripts.ts';
const near = (a: number, b: number, e: number) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
const dig = (st: any) => ({ plug: st.plug > 0.97, s2: st.s2 > 0.9, ready: st.ready, duty: st.duty ?? DC.duty, fault: st.fault });
const at = (M: any, m: string) => { const s = new M.Battery(false); s.command(m); return s; };
const run = (M: any, m: string, f: (a: any, b: any, t: number) => void) => { const s = at(M, m), T = s.cue().dur + 1, d = 0.01; for (let t = 0; t < T; t += d) f(M.stateAt(s, t), M.stateAt(s, t + d), t); };

test('קו CP: 12, 9 ו־6 וולט יוצאים מהנגדים, ובלי דיודה החצי השלילי לא מגיע למינוס 12', () => {
  near(cpHigh(false, false), 12, 1e-9); near(cpHigh(true, false), 9, 0.15); near(cpHigh(true, true), 6, 0.15);
  near(cpLow(true, true), -12, 1e-9); near(cpLow(false, false), -8.8, 0.05); near(cpLow(false, true), -5.6, 0.05);
});
test('הזרם: 50% הם 30 אמפר, 5% הם סימן להודעות, ונגדי הכבל לפי התקן', () => {
  near(dutyAmps(50), 30, 1e-9); near(dutyAmps(10), 6, 1e-9); assert.ok(isDigital(5) && !isDigital(10)); assert.deepEqual(CABLE, [[1500, 13], [680, 20], [220, 32], [100, 63]]);
});
test('העמדה סוגרת מגענים רק במצב C עם דיודה תקינה', () => {
  const b = { plug: true, s2: true, ready: true, duty: 50 }; assert.ok(mayClose(b));
  for (const x of [{ plug: false }, { s2: false }, { ready: false }, { fault: 'short' }, { fault: 'diode' }, { fault: 'open' }]) assert.ok(!mayClose({ ...b, ...x }), JSON.stringify(x));
  assert.equal(cp({ ...b, fault: 'short' }).name, 'E'); assert.equal(cp({ ...b, fault: 'open' }).hi, 12);
});
test('AC, בכל רגע בסיפור: אין זרם בלי מגענים, נסגרים רק כשמותר, נפתחים בלי זרם, והתקע נעול כל עוד יש בו מתח', () => {
  for (const m of AC.ORDER as string[]) run(AC, m, (a, b, t) => {
    const w = `${m} ${t.toFixed(2)}`; if (a.i > 0.01) assert.ok(a.k > 0.99 || m === 'fault', w); if (a.k > 0.01) assert.ok(a.lock > 0.9, w);
    if (b.k > a.k) { assert.ok(mayClose(dig(b)), 'סגירה ' + w); assert.ok(a.i < 0.01, w); }
    if (m === 'stop' && b.k < a.k) { assert.ok(a.i < 0.01, 'פתיחה ' + w); assert.equal(cp(dig(a) as any).name, 'B'); }
  });
  const end = at(AC, 'fault'); const z = AC.stateAt(end, end.cue().dur); assert.equal(z.k, 0);
});
test('DC: מגעני הרכב נסגרים בהפרש קטן מ־20 וולט, זזים בלי זרם, ובבדיקת הבידוד הסוללה מנותקת', () => {
  let closed = 0, opened = 0;
  for (const m of D.ORDER as string[]) run(D, m, (a, b, t) => {
    const w = `${m} ${t.toFixed(2)}`;
    if (b.kc > a.kc) { closed++; near(a.Vc, DC.Vb, DC.near); assert.ok(a.I < 1, w); } if (b.kc < a.kc) { opened++; assert.ok(a.I < 1, 'פתיחה ' + w); }
    if (a.I > 1) assert.ok(a.kc > 0.9 && a.ks > 0.9 && a.lock > 0.9, w); if (a.Vc >= DC.safe) assert.ok(a.lock > 0.9, 'נעול ' + w); if (m === 'iso') assert.equal(a.kc, 0, w);
  });
  assert.ok(closed === 1 && opened === 2, `${closed} ${opened}`);
  const s = at(D, 'iso'); let top = 0; for (let t = 0; t < s.cue().dur; t += 0.05) top = Math.max(top, D.stateAt(s, t).Vc); near(top, DC.Vtest, 1);
});
test('DC: כשהסוללה מתמלאת הרכב מבקש פחות', () => { let p = D.ampsAt(0.1); for (let q = 0.1; q <= 1; q += 0.05) { assert.ok(D.ampsAt(q) <= p + 1e-9); p = D.ampsAt(q); } assert.ok(D.ampsAt(0.95) < D.ampsAt(0.5) / 2); });
test('לכל סצנה יש טקסט, תזמון וקטע קול, באותו סדר', () => {
  for (const [M, Q, id] of [[AC, QA, 'handshake-ac'], [D, QD, 'handshake-dc']] as any) { assert.deepEqual(Object.keys(M.INFO), M.ORDER); assert.deepEqual(Object.keys(Q), M.ORDER); const g = (SCRIPTS as any)[id]; assert.deepEqual(g.map((x: any) => x.cmd), M.ORDER); for (const x of g) assert.ok(existsSync(`public/labs/${id}/voice/${x.id}.mp3`)); }
});
test('השאלות לתרגול והמתח בתקלת הדיודה במעגל התרגול נכונים', () => {
  const t = (f: string) => readFileSync(`src/components/labs/${f}.astro`, 'utf8'); for (const f of ['HandshakeDcLab', 'ChargingLab']) for (const m of t(f).matchAll(/id: '(737919\/practice\/[\w-]+)'/g)) assert.match(readFileSync(`src/content/questions/${m[1]}.md`, 'utf8'), /^topic: "737919\/charging"/m);
  assert.ok(t('ChargingLab').includes('−5.6 V') && !t('ChargingLab').includes('8.8'));
});
