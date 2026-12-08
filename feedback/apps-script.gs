/**
 * מקבל כניסות והערות מאתר "מוכנים לבחינה" וכותב אותן לגיליון שאליו הסקריפט מחובר.
 * התקנה: Extensions → Apps Script בגיליון, להדביק קובץ זה, Deploy → New deployment →
 * Web app, Execute as: Me, Who has access: Anyone. את כתובת ה-/exec מעתיקים ל-src/data/site.ts.
 */
const SHEETS = {
  visit: { name: 'כניסות', head: ['זמן', 'שם', 'דוא"ל', 'כיתה', 'דף', 'כותרת', 'הערה'] },
  comment: { name: 'הערות', head: ['זמן', 'שם', 'דוא"ל', 'כיתה', 'שאלה', 'כותרת', 'סוג', 'תוכן', 'קישור', 'טופל?'] },
};
const SITE = 'https://mshamaka-moti.github.io';

function sheet_(kind) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const def = SHEETS[kind];
  let sh = ss.getSheetByName(def.name);
  if (!sh) {
    sh = ss.insertSheet(def.name);
    sh.appendRow(def.head);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, def.head.length).setFontWeight('bold').setBackground('#dbe8fb');
    sh.setRightToLeft(true);
  }
  return sh;
}

function clip_(v, n) {
  return String(v == null ? '' : v).slice(0, n);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    let events = JSON.parse(e.postData.contents);
    if (!Array.isArray(events)) events = [events];
    events.slice(0, 200).forEach(function (ev) {
      const when = new Date(ev.time || Date.now());
      const name = clip_(ev.name, 60);
      const email = clip_(ev.email, 100);
      const group = clip_(ev.group, 60);
      if (ev.kind === 'comment') {
        sheet_('comment').appendRow([
          when, name, email, group, clip_(ev.question, 120), clip_(ev.heading, 120),
          clip_(ev.type, 60), clip_(ev.text, 2000), SITE + clip_(ev.page, 300), false,
        ]);
      } else if (ev.kind === 'visit') {
        sheet_('visit').appendRow([when, name, email, group, clip_(ev.page, 300), clip_(ev.title, 200), clip_(ev.note, 60)]);
      }
    });
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}

// בדיקה מהדפדפן: פתיחת כתובת ה-/exec צריכה להחזיר "ok"
function doGet() {
  return ContentService.createTextOutput('ok');
}

// להריץ פעם אחת מהעורך: יוצר את הלשוניות ולשונית סיכום לפי סטודנט
function setup() {
  sheet_('visit');
  sheet_('comment');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sum = ss.getSheetByName('סטודנטים');
  if (!sum) sum = ss.insertSheet('סטודנטים');
  sum.setRightToLeft(true);
  sum.getRange('A1').setFormula(
    "=QUERY('כניסות'!A:D, \"select B, C, D, count(A), min(A), max(A) where C <> '' group by B, C, D order by max(A) desc " +
      "label count(A) 'צפיות בדפים', min(A) 'כניסה ראשונה', max(A) 'כניסה אחרונה'\", 1)"
  );
}
