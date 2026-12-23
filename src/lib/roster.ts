// רשימת כיתה: הדבקה מאקסל, תצוגה מקדימה, הוספה והסרה.
// סטודנט שהמייל שלו ברשימה נכנס לאתר עם המייל בלבד (בלי קוד ובלי מייל אימות) ומשויך לכיתה לבד.
// משותף למסך המרצה ולמסך הכיתות של המנהל; call שולח את הבקשה לשרת דרך הערוץ של כל מסך.
export type Member = { email: string; name: string; added: string; by: string; registered: boolean };
type Reply = { ok: boolean; err?: string; members?: Member[]; added?: number; bad?: number };
type Call = (req: Record<string, unknown>) => Promise<Reply>;

const EMAIL = /[^\s<>,;"'()]+@[^\s<>,;"'()]+\.[^\s<>,;"'()]+/;

// כל שורה מהאקסל: המייל, ושאר התאים (בלי מספרים) כשם. שורת כותרת או שורה בלי מייל נספרות כשגויות
export function parsePaste(text: string): { list: { email: string; name: string }[]; bad: string[] } {
  const list: { email: string; name: string }[] = [];
  const bad: string[] = [];
  const seen = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const m = EMAIL.exec(line);
    if (!m) { if (!/mail|מייל|דוא/i.test(line)) bad.push(line.trim().slice(0, 60)); continue; }
    const email = m[0].toLowerCase().replace(/[.;,]+$/, '');
    if (seen.has(email)) continue;
    seen.add(email);
    const name = line.replace(m[0], '').split(/\t|,|;/).map((x) => x.trim()).filter((x) => x && !/^\d+$/.test(x)).join(' ').slice(0, 60);
    list.push({ email, name });
  }
  return { list, bad };
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => {
  const x = document.createElement(tag);
  if (text) x.textContent = text;
  if (cls) x.className = cls;
  return x;
};
const btn = (text: string, cls = 'btn') => { const b = el('button', text, cls); b.type = 'button'; return b; };
const ERR: Record<string, string> = { auth: 'הכניסה פגה. היכנסו שוב.', network: 'אין חיבור לשרת.', server: 'שגיאה בשרת.', bad: 'הפעולה לא התקבלה. אם זה קורה תמיד, צריך לפרסם גרסה חדשה של ה-Apps Script.' };

export function mountRoster(root: HTMLElement, code: string, call: Call) {
  root.innerHTML = '';
  root.classList.add('roster');
  let members: Member[] = [];

  const ta = el('textarea', '', 'roster-paste');
  ta.rows = 5;
  ta.placeholder = 'מדביקים כאן עמודה מאקסל (או כמה עמודות: שם ומייל). מייל אחד בכל שורה.';
  ta.setAttribute('aria-label', 'הדבקת רשימת מיילים');
  const preview = el('p', '', 'roster-preview');
  const add = btn('➕ הוספה לרשימה', 'btn btn-main');
  add.disabled = true;
  const msg = el('p', '', 'roster-msg');
  msg.setAttribute('role', 'status');
  const sum = el('p', '', 'roster-sum');
  const table = el('table', '', 'adm-table roster-table');
  const fail = (err?: string) => { msg.textContent = ERR[err ?? ''] ?? 'משהו השתבש.'; };

  let parsed = parsePaste('');
  ta.addEventListener('input', () => {
    parsed = parsePaste(ta.value);
    const have = new Set(members.map((m) => m.email));
    const fresh = parsed.list.filter((m) => !have.has(m.email)).length;
    add.disabled = !fresh;
    preview.textContent = !ta.value.trim() ? '' :
      `נמצאו ${parsed.list.length} מיילים: ${fresh} חדשים` + (parsed.list.length - fresh ? `, ${parsed.list.length - fresh} כבר ברשימה` : '') +
      (parsed.bad.length ? `. ⚠️ ${parsed.bad.length} שורות בלי מייל תקין: ${parsed.bad.slice(0, 3).join(' | ')}${parsed.bad.length > 3 ? ' ...' : ''}` : '.');
  });
  add.addEventListener('click', async () => {
    const have = new Set(members.map((m) => m.email));
    const list = parsed.list.filter((m) => !have.has(m.email));
    if (!list.length) return;
    add.disabled = true;
    msg.textContent = 'שומר את הרשימה...';
    const r = await call({ a: 'addmembers', code, list });
    if (!r.ok) { add.disabled = false; return fail(r.err); }
    msg.textContent = `✓ נוספו ${r.added ?? list.length} סטודנטים. הם נכנסים לאתר עם המייל בלבד ומשויכים לכיתה לבד. שלחו להם את קישור האתר (למשל בקבוצת הכיתה).`;
    ta.value = ''; preview.textContent = ''; parsed = parsePaste('');
    paint(r.members ?? []);
  });

  function paint(list: Member[]) {
    members = list;
    const reg = list.filter((m) => m.registered).length;
    sum.textContent = list.length ? `${list.length} ברשימה · ${reg} כבר נכנסו לאתר · ${list.length - reg} עוד לא נכנסו` : 'הרשימה ריקה.';
    table.innerHTML = '';
    if (!list.length) return;
    const head = el('tr');
    for (const t of ['שם', 'דוא"ל', 'מצב', 'נוסף', '']) head.append(el('th', t));
    const th = el('thead'); th.append(head);
    const tb = el('tbody');
    for (const m of list) {
      const tr = el('tr');
      const st = el('span', m.registered ? '✓ נכנס/ה' : 'עוד לא נכנס/ה', 'roster-st');
      st.dataset.st = m.registered ? 'ok' : 'no';
      const mail = el('span', m.email); mail.dir = 'ltr';
      const del = btn('הסרה');
      del.addEventListener('click', async () => {
        if (!confirm(`להסיר את ${m.name || m.email} מהכיתה? הוא/היא לא יופיע/תופיע יותר בדוח הכיתה.`)) return;
        const r = await call({ a: 'delmember', code, member: m.email });
        if (!r.ok) return fail(r.err);
        msg.textContent = '✓ הוסר מהרשימה.';
        paint(r.members ?? []);
      });
      // "קוד": הצטרף לבד עם קוד כיתה, לפני שהקודים בוטלו
      const by = m.by === 'קוד' ? 'הצטרף/ה עם קוד' : m.by;
      for (const c of [m.name || '—', mail, st, (by ? by + ' · ' : '') + (m.added ? new Date(m.added).toLocaleDateString('he-IL') : ''), del]) {
        const td = el('td'); td.append(c); tr.append(td);
      }
      tb.append(tr);
    }
    table.append(th, tb);
  }

  const row = el('div', '', 'roster-row');
  row.append(add);
  const wrap = el('div', '', 'roster-scroll');
  wrap.append(table);
  root.append(el('h4', 'רשימת הסטודנטים'), ta, preview, row, msg, sum, wrap);

  (async () => {
    sum.textContent = 'טוען את הרשימה...';
    const r = await call({ a: 'members', code });
    if (!r.ok) return fail(r.err);
    paint(r.members ?? []);
  })();
}
