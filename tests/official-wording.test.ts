// שומר על הנוסח הרשמי: לכל שאלה שלא נכתבה לאתר נשמרת "טביעת אצבע" של נוסח השאלה, האפשרויות, התשובה והאיור.
// מותר להוסיף לשאלה רמזים, הסברים למסיחים (optionNotes), מונחים או פתרון: אלה לא נכללים בטביעה.
// שינוי מכוון בנוסח רשמי (למשל תיקון הקלדה מול השאלון המקורי): UPDATE_OFFICIAL=1 node --test tests/official-wording.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import YAML from 'yaml';
import { isSiteWritten } from '../src/lib/question-source.ts';

const Q = 'src/content/questions';
const SNAP = 'tests/official-wording.json';
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));

function prints() {
  const out: Record<string, string> = {};
  for (const f of walk(Q).filter((x) => x.endsWith('.md')).sort()) {
    const raw = readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
    const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    if (!m) continue;
    const d = YAML.parse(m[1]);
    if (isSiteWritten(d.source?.label ?? '')) continue;
    const stem = m[2].split('<!-- solution -->')[0].trim();
    const key = JSON.stringify([stem, d.kind ?? 'open', d.options ?? null, d.answer ?? null, d.figure ?? null]);
    const id = f.replace(/\\/g, '/').slice(Q.length + 1, -3);
    out[id] = createHash('sha1').update(key).digest('hex').slice(0, 12);
  }
  return out;
}

test('נוסח, אפשרויות ותשובה של שאלה רשמית לא השתנו', (t) => {
  const now = prints();
  if (process.env.UPDATE_OFFICIAL === '1' || !existsSync(SNAP)) {
    writeFileSync(SNAP, JSON.stringify(now, null, 0).replace(/","/g, '",\n"') + '\n');
    t.diagnostic(`נשמרו ${Object.keys(now).length} טביעות ב־${SNAP}`);
    return;
  }
  const saved: Record<string, string> = JSON.parse(readFileSync(SNAP, 'utf8'));
  const changed = Object.keys(saved).filter((id) => id in now && now[id] !== saved[id]);
  const gone = Object.keys(saved).filter((id) => !(id in now));
  const added = Object.keys(now).filter((id) => !(id in saved));
  if (added.length) t.diagnostic(`${added.length} שאלות רשמיות חדשות שעוד אין להן טביעה (לא נכשל)`);
  assert.deepEqual(changed, [], 'השתנה נוסח רשמי');
  assert.deepEqual(gone, [], 'שאלה רשמית נמחקה או הועברה');
});

test('שאלה שנכתבה לאתר מזוהה לפי תווית המקור', () => {
  assert.ok(isSiteWritten('שאלת תרגול של האתר, לפי נושאי המאגר'));
  assert.ok(isSiteWritten('תרגול מוטיטק: שאלה מקורית באנגלית טכנית'));
  assert.ok(isSiteWritten('תרגול: חיישני ניהול המנוע'));
  assert.ok(!isSiteWritten('מה"ט 97006, קיץ 2025 מועד א, שאלה 3'));
  assert.ok(!isSiteWritten('מאגר שאלות מה"ט 97006, שאלות סגורות'));
  assert.ok(!isSiteWritten('חוברת תרגול באבחון תקלות, שאלה 4'));
});
