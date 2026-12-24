import { test } from 'node:test';
import assert from 'node:assert/strict';
import { desired, steady, shots, leakOff, START_MIN, type Inputs } from '../src/lib/commonrail.ts';

const I = (o: Partial<Inputs> = {}): Inputs => ({ load: 0.05, rpm: 800, fault: 'none', bad: 2, type: 'sol', ...o });

test('לחץ רצוי: כ־300 בסרק, כ־2000 בעומס מלא', () => {
  assert.ok(desired(0.05, 800) >= 250 && desired(0.05, 800) <= 400, String(desired(0.05, 800)));
  assert.ok(desired(1, 4500) >= 1950, String(desired(1, 4500)));
  assert.ok(desired(0.8, 2500) > desired(0.3, 2500));
});

test('מערכת תקינה מגיעה ללחץ הרצוי בכל מצב', () => {
  for (const load of [0.05, 0.5, 1]) for (const rpm of [800, 2000, 3000, 4500]) {
    const s = steady(I({ load, rpm }));
    assert.equal(s.P, s.D, `${load} ${rpm}`);
    assert.ok(s.mu < 100);
  }
  assert.ok(steady(I({ rpm: 200, load: 0 })).P >= START_MIN);
});

test('מסנן סתום: תקין בסרק, חסר לחץ בעומס, שסתום המינון פתוח לגמרי', () => {
  assert.equal(steady(I({ fault: 'filter' })).P, steady(I({ fault: 'filter' })).D);
  const s = steady(I({ fault: 'filter', load: 1, rpm: 3000 }));
  assert.ok(s.P < s.D * 0.7, `${s.P} ${s.D}`);
  assert.equal(s.mu, 100);
  assert.ok(steady(I({ fault: 'filter', rpm: 200, load: 0 })).P >= START_MIN);
});

test('מזרק דולף, אוויר ו־PCV דולף: אין לחץ התנעה', () => {
  for (const fault of ['inj', 'air', 'pcv'] as const) {
    const s = steady(I({ fault, rpm: 200, load: 0 }));
    assert.ok(s.P < START_MIN, `${fault} ${s.P}`);
    assert.equal(shots(I({ fault, rpm: 200, load: 0 }), s.P).length, 0);
  }
});

test('בדיקת החזר: המזרק התקול מחזיר פי כמה מהאחרים', () => {
  const v = leakOff({ fault: 'inj', bad: 2 }, 300, 30);
  const ok = v.filter((_, i) => i !== 2);
  assert.ok(v[2] > 4 * Math.max(...ok));
  assert.ok(ok.every((x) => x > 0.5 && x < 10), v.join(' '));
  assert.ok(v[2] < 60);
});

test('הזרקות: מקדימה לפני הראשית, ההזרקה מתקדמת עם הסל"ד ומתארכת עם העומס', () => {
  const at = (o: Partial<Inputs>) => { const inp = I(o); return shots(inp, steady(inp).P); };
  const idle = at({ load: 0.3, rpm: 1500 });
  assert.deepEqual(idle.map((s) => s.kind), ['pilot', 'main', 'post']);
  assert.ok(idle[0].soi + idle[0].dur < idle[1].soi);
  const lo = at({ load: 0.5, rpm: 1500 }).find((s) => s.kind === 'main')!;
  const hi = at({ load: 0.5, rpm: 3500 }).find((s) => s.kind === 'main')!;
  assert.ok(hi.soi < lo.soi - 3, `${hi.soi} ${lo.soi}`);
  const small = at({ load: 0.2, rpm: 2000 }).find((s) => s.kind === 'main')!;
  const big = at({ load: 1, rpm: 2000 }).find((s) => s.kind === 'main')!;
  assert.ok(big.dur > small.dur && big.q > small.q);
  assert.equal(at({ load: 0.3, rpm: 1500, type: 'piezo' }).filter((s) => s.kind === 'pilot').length, 2);
  assert.ok(at({ load: 0.3, rpm: 1500, regen: true }).some((s) => s.kind === 'post' && s.soi >= 70));
  for (const s of at({ load: 1, rpm: 4500 })) assert.ok(s.soi > -40 && s.soi + s.dur < 90, JSON.stringify(s));
});
