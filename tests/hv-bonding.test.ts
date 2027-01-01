import test from 'node:test';
import assert from 'node:assert/strict';
import { BAT, BOND, TOOLS, fault, two, four, pos, val, verdict, READ, LIMIT, STRICT, JOINT, LEAD } from '../public/labs/hv-bonding/js/model.js';
import { ORDER, INFO, UI, Battery } from '../public/labs/hv-bonding/js/scenes.js';
import { CUES } from '../public/labs/hv-bonding/js/cues.js';
import { SCRIPTS } from '../src/data/narration-scripts.ts';
const near = (a: number, b: number, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('שתי תקלות: חיבור טוב שורף את הנתיך, חיבור רע או מנותק לא, והמתח נשאר בין המעטפות', () => {
  const g = fault(BOND.good), r = fault(BOND.rust), o = fault(BOND.off);
  assert.ok(g.blows && g.I > 1000 && g.I < 10000 && g.U < 60); assert.ok(!r.blows && Math.round(r.I) === 8 && Math.round(r.U) === 399); assert.ok(!o.blows && o.I === 0 && o.U === BAT.V);
  for (const R of [0.001, 0.1, 1, 50]) { const f = fault(R); near(f.I * BAT.r + f.U, BAT.V, 1e-6); }        // חוק המתחים
  assert.ok(fault(0.1, 0.1).blows);                                                                          // גם בגבול התקנה, בשני החיבורים
});
test('המדידה: שני חוטים מראים את החוטים, ארבעה מראים את החיבור', () => { near(two() - 2 * LEAD, JOINT); near(four(), JOINT); assert.equal(two().toFixed(1), '0.2'); near(four() * 1000, 0.6); });
test('המכשירים: רק שניים מבחינים בין חיבור טוב לרע', () => { assert.deepEqual(Object.entries(TOOLS as any).filter(([, t]: any) => t.sees).map(([k]) => k), ['mohm', 'bond']); for (const t of Object.values(TOOLS) as any[]) { assert.equal(t.good !== t.bad, t.sees); assert.ok(t.vk <= 1 && t.ik <= 1); } });
test('הגבולות והסולם', () => { near(pos(0.1), 0); near(pos(1000), 1); for (const m of [0.3, 7, 250]) near(val(pos(m)), m, 1e-6); assert.deepEqual([0.6, 5, STRICT, 25, 99, LIMIT, 300].map(verdict), ['good', 'ok', 'odd', 'odd', 'odd', 'fail', 'fail']); assert.equal(Math.floor(READ[2] / READ[0] / 10) * 10, 40); });
test('לכל סצנה יש טקסט, תזמון וקטע קול, באותו סדר', () => { assert.deepEqual(Object.keys(INFO), ORDER); assert.deepEqual(Object.keys(CUES), ORDER); assert.deepEqual((SCRIPTS as any)['hv-bonding'].map((g: any) => g.cmd), ORDER); });
test('הכפתורים: כל בחירה מסומנת ויש לה הסבר', () => { for (const m of ['two', 'tools', 'kelvin', 'points']) { const s: any = new Battery(false); s.command(m); for (const [c] of UI.buttons(s) as any) { s.command(c); assert.equal(s.mode, m); assert.ok((UI.buttons(s) as any).find((b: any) => b[0] === c)[2], c); assert.ok(UI.note(s).length > 10, c); } } });
