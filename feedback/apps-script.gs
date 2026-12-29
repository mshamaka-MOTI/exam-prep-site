/**
 * מקבל כניסות, תרגול, התקדמות בלימוד, ציונים והערות מאתר "מוטיטק" וכותב אותם לגיליון לפי SHEET_ID.
 * פרויקט Apps Script עצמאי. Deploy → Web app, Execute as: Me, Who has access: Anyone.
 * את כתובת ה-/exec מעתיקים ל-src/data/site.ts.
 *
 * אחרי עדכון הקוד:
 * 1. Deploy → Manage deployments → ✏️ → Version: New version → Deploy (הכתובת נשארת אותה כתובת).
 * 2. להריץ פעם אחת את setup מהעורך: יוצר את הלשוניות ומפעיל רענון אוטומטי של הדוחות כל 30 דקות.
 */
const SHEETS = {
  visit: { name: 'כניסות', head: ['זמן', 'שם', 'דוא"ל', 'כיתה', 'דף', 'כותרת', 'הערה', 'מאומת'] },
  quiz: { name: 'ציונים', head: ['זמן', 'שם', 'דוא"ל', 'כיתה', 'נושא', 'כותרת', 'ציון', 'נכונות', 'מתוך', 'שאלות שגויות', 'מאומת', 'שאלות נכונות'] },
  comment: { name: 'הערות', head: ['זמן', 'שם', 'דוא"ל', 'כיתה', 'שאלה', 'כותרת', 'סוג', 'תוכן', 'קישור', 'טופל?', 'מאומת'] },
  practice: { name: 'תרגול', head: ['זמן', 'שם', 'דוא"ל', 'כיתה', 'נושא', 'שאלה', 'כותרת השאלה', 'סוג שאלה', 'תוצאה', 'איך נבדק', 'ניסיון ראשון', 'דף', 'ביטחון', 'דילג לפתרון', 'מאומת'] },
  lesson: { name: 'לימוד', head: ['זמן', 'שם', 'דוא"ל', 'כיתה', 'נושא', 'כותרת', 'שלב', 'מתוך', 'מאומת'] },
  // התוכנית האישית ("הבחינה שלי"). העמודה האחרונה שומרת את התוכנית המלאה, כדי שתעבור למכשיר חדש בכניסה
  plan: { name: 'תוכניות', head: ['זמן', 'שם', 'דוא"ל', 'כיתה', 'שאלון', 'מועד', 'תאריך בחינה', 'עוצמה', 'יעד שבועי', 'ימים ושעה', 'טבלת כיתה', 'מאומת', 'נתוני תוכנית'] },
};
const SHEET_ID = '1Z7CoM7LocGFQ5K3rzAG48JZqoX0eKVYs4lfz7fls2nw'; // הגיליון 'מוכנים לבחינה – כניסות והערות'
const SITE = 'https://mshamaka-moti.github.io';

function ss_() {
  return SpreadsheetApp.openById(SHEET_ID);
}

function sheet_(kind) {
  const ss = ss_();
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

// כל טקסט שמגיע מהדפדפן עובר כאן לפני שהוא נכתב לגיליון.
// טקסט שמתחיל ב־= + - @ היה נכתב כנוסחה (למשל ‎=IMPORTXML(...)‎ ששולחת נתונים מהגיליון החוצה),
// ולכן מוסיפים לפניו גרש, וכך הגיליון שומר אותו כטקסט רגיל.
function clip_(v, n) {
  const s = String(v == null ? '' : v).slice(0, n);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  if (body && body.admin) {
    try { return admin_(body.admin); } catch (err) {
      console.error('admin ' + (body.admin.a || '') + ': ' + err);
      return json_({ ok: false, err: 'server' });
    }
  }
  if (body && body.teacher) {
    try { return teacher_(body.teacher); } catch (err) {
      console.error('teacher ' + (body.teacher.a || '') + ': ' + err);
      return json_({ ok: false, err: 'server' });
    }
  }
  if (body && body.auth) {
    try { return auth_(body.auth); } catch (err) {
      console.error('auth ' + (body.auth.a || '') + ': ' + err);
      return json_({ ok: false, err: 'server', msg: String(err).slice(0, 200) });
    }
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    let events = body;
    if (!Array.isArray(events)) events = [events];
    const ok = {};
    const verified = function (ev) {
      const k = String(ev.email || '') + '|' + String(ev.token || '');
      if (!(k in ok)) {
        ok[k] = tokenOk_(ev.email, ev.token) || lectTokOk_(ev.email, ev.token);
        // סטודנט שאומת לפני שהשרת התחיל לזכור מיילים מאומתים: נרשם עכשיו
        if (ok[k] && !isVerified_(norm_(ev.email))) markVerified_(norm_(ev.email));
      }
      return ok[k];
    };
    const rows = { visit: [], quiz: [], comment: [], practice: [], lesson: [], plan: [] };
    events.slice(0, 300).forEach(function (ev) {
      const who = [new Date(ev.time || Date.now()), clip_(ev.name, 60), clip_(ev.email, 100), clip_(ev.group, 60)];
      if (ev.kind === 'comment') {
        rows.comment.push(who.concat([clip_(ev.question, 120), clip_(ev.heading, 120), clip_(ev.type, 60), clip_(ev.text, 2000), SITE + clip_(ev.page, 300), false, verified(ev)]));
      } else if (ev.kind === 'quiz') {
        rows.quiz.push(who.concat([clip_(ev.topic, 120), clip_(ev.title, 200), Number(ev.score) || 0, Number(ev.right) || 0, Number(ev.total) || 0, clip_(ev.wrong, 1000), verified(ev), clip_(ev.good, 1000)]));
      } else if (ev.kind === 'visit') {
        rows.visit.push(who.concat([clip_(ev.page, 300), clip_(ev.title, 200), clip_(ev.note, 60), verified(ev)]));
      } else if (ev.kind === 'practice') {
        rows.practice.push(who.concat([clip_(ev.topic, 120), clip_(ev.question, 160), clip_(ev.heading, 200), clip_(ev.qkind, 10), clip_(ev.result, 10), clip_(ev.how, 10), ev.first === '1', clip_(ev.page, 300), clip_(ev.confidence, 10), ev.skipped === '1', verified(ev)]));
      } else if (ev.kind === 'lesson') {
        rows.lesson.push(who.concat([clip_(ev.topic, 120), clip_(ev.title, 200), Number(ev.step) || 0, Number(ev.of) || 0, verified(ev)]));
      } else if (ev.kind === 'plan') {
        rows.plan.push(who.concat([clip_(ev.exam, 120), clip_(ev.sitting, 60), clip_(ev.examDate, 120), clip_(ev.intensity, 20), Number(ev.weekly) || 0, clip_(ev.schedule, 60), clip_(ev.board, 10), verified(ev), clip_(ev.data, 2000)]));
      }
    });
    Object.keys(rows).forEach(function (k) {
      if (!rows[k].length) return;
      const sh = sheet_(k);
      rows[k] = dropSeen_(sh, rows[k]);
      if (!rows[k].length) return;
      sh.getRange(sh.getLastRow() + 1, 1, rows[k].length, rows[k][0].length).setValues(rows[k]);
    });
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}

// האתר שולח שוב אירוע שלא קיבל עליו אישור. אירוע שכבר נרשם (אותו זמן במדויק, אותו סטודנט ואותם פרטים) לא נרשם פעמיים.
// בודקים את השורות האחרונות בלבד: שליחה חוזרת מגיעה דקות אחרי הראשונה
const SEEN_ROWS = 600;
function dropSeen_(sh, list) {
  const key = function (r) { return (r[0] instanceof Date ? r[0].getTime() : r[0]) + '|' + r.slice(2, 9).join('|'); };
  const n = Math.min(SEEN_ROWS, sh.getLastRow() - 1), seen = {};
  if (n > 0) sh.getRange(sh.getLastRow() - n + 1, 1, n, list[0].length).getValues().forEach(function (r) { seen[key(r)] = 1; });
  return list.filter(function (r) { const k = key(r); if (seen[k]) return false; seen[k] = 1; return true; });
}

// ---------------- כניסה ----------------
// סטודנט: מקליד מייל ונכנס. מייל שנמצא ברשימת כיתה, או שאומת פעם אחת בקישור, נכנס מיד (בלי מייל ובלי קוד).
// מייל חדש מקבל פעם אחת קישור כניסה, כדי לוודא שהמייל אמיתי. אחרי הכניסה הוא מקבל אסימון חתום (HMAC)
// שנשלח עם כל אירוע, ובגיליון העמודה "מאומת" מסמנת אם האסימון תקף. הסוד נוצר פעם אחת ב-Script Properties.
// מרצה ומנהל: סיסמה. המכשיר זוכר אותם עד שמתנתקים, ואיפוס סיסמה מנתק את כל המכשירים.
const ALLOW = 'מורשים';
const TOKEN_DAYS = 180, BLOCK_MIN = 10, STAFF_DAYS = 365;

// מייל שאומת פעם אחת נשמר ב-Script Properties (v:<email>), ומאז נכנסים איתו בלי מייל
function isVerified_(email) {
  return PropertiesService.getScriptProperties().getProperty('v:' + email) !== null;
}
function markVerified_(email) {
  PropertiesService.getScriptProperties().setProperty('v:' + email, String(Date.now()));
}
function token_(email) {
  const exp = Date.now() + TOKEN_DAYS * 864e5;
  return exp + '.' + sign_(email + '|' + exp);
}

function secret_() {
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('AUTH_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('AUTH_SECRET', s); }
  return s;
}
function sign_(text) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, secret_())).replace(/=+$/, '');
}
function norm_(email) {
  return String(email || '').trim().toLowerCase();
}
function tokenOk_(email, token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2 || !(Number(parts[0]) > Date.now())) return false;
  return parts[1] === sign_(norm_(email) + '|' + parts[0]);
}
function allowed_(email) {
  const sh = ss_().getSheetByName(ALLOW);
  if (!sh || sh.getLastRow() < 2) return true;
  const list = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return norm_(r[0]); }).filter(String);
  return !list.length || list.indexOf(email) >= 0;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ---- סיסמאות (מרצים ומנהל) ----
// נשמרות ב-Script Properties (לא בגיליון) כ-hash עם מלח ועם הסוד של השרת, כך שגם מי שרואה את ההגדרות לא יכול לשחזר אותן.
// v: גרסת הסיסמה. היא נכנסת לחתימת האסימון, ולכן סיסמה חדשה מבטלת את כל האסימונים הקודמים.
const PW_MIN = 8;
function pwKey_(who) { return 'pw:' + who; }
function pwGet_(who) {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(pwKey_(who)) || 'null'); } catch (e) { return null; }
}
function pwHash_(salt, pass) {
  let h = salt + '|' + pass;
  for (let i = 0; i < 64; i++) h = sign_(h + '|' + i);
  return h;
}
function pwSet_(who, pass) {
  const old = pwGet_(who);
  const salt = Utilities.getUuid().replace(/-/g, '');
  const v = (old && old.v ? old.v : 0) + 1;
  PropertiesService.getScriptProperties().setProperty(pwKey_(who), JSON.stringify({ s: salt, h: pwHash_(salt, pass), v: v }));
  return v;
}
function pwOk_(who, pass) {
  const p = pwGet_(who);
  return !!p && pwHash_(p.s, String(pass || '')) === p.h;
}
function pwValid_(pass) {
  return typeof pass === 'string' && pass.length >= PW_MIN && pass.length <= 100;
}
// ניסיונות כושלים: עד 8 בעשר דקות לכל חשבון
function tooMany_(key) { return Number(CacheService.getScriptCache().get('f:' + key) || 0) >= 8; }
function failed_(key) {
  const c = CacheService.getScriptCache();
  c.put('f:' + key, String(Number(c.get('f:' + key) || 0) + 1), BLOCK_MIN * 60);
}
// אסימון של מרצה: חתום עם גרסת הסיסמה
function staffToken_(tag, email, v) {
  const exp = Date.now() + STAFF_DAYS * 864e5;
  return exp + '.' + sign_(tag + '|' + email + '|' + exp + '|' + v);
}
function staffTokOk_(tag, email, token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2 || !(Number(parts[0]) > Date.now())) return false;
  const p = pwGet_(tag === 'admin' ? '@admin' : email);
  return !!p && parts[1] === sign_(tag + '|' + email + '|' + parts[0] + '|' + p.v);
}
function lectTokOk_(email, token) { return staffTokOk_('L', norm_(email), token); }

// ---- קישורים במייל: כניסה ראשונה של סטודנט, וקביעת סיסמה ----
// הקישור מוביל לדף שבו ביקשו אותו: <דף>#ml=<מזהה> (כניסה) או #pw=<מזהה> (סיסמה למרצה) או #apw=<מזהה> (סיסמת מנהל).
// המזהה נמצא אחרי # ולכן לא נשלח לשום שרת, וסורקי קישורים במייל לא "משתמשים" בו.
// הדפדפן שביקש קישור כניסה שואל כל כמה שניות (poll) אם הוא נפתח, כך שאפשר לפתוח את המייל בטלפון ולהיכנס במחשב.
const LINK_MIN = 15; // כמה זמן הדפדפן שביקש את הקישור מחכה שייפתח
const LINK_DAYS = 7; // קישור כניסה: תקף שבוע, לכניסה אחת. נשמר ב־Script Properties (המטמון מחזיק עד 6 שעות בלבד)
const PWLINK_HOURS = 24; // קישור לקביעת סיסמה
function linkPut_(nonce, who, ms) {
  PropertiesService.getScriptProperties().setProperty('ml:' + nonce, JSON.stringify({ who: who, exp: Date.now() + (ms || LINK_DAYS * 864e5) }));
}
function linkTake_(nonce) {
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty('ml:' + nonce);
  if (!raw) return null;
  props.deleteProperty('ml:' + nonce); // קישור חד־פעמי
  const v = JSON.parse(raw);
  return v.exp > Date.now() ? v.who : null;
}
// ניקוי קישורים שפג תוקפם (רץ כל שעה)
function linkCleanup_() {
  const props = PropertiesService.getScriptProperties();
  const all = props.getProperties();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('ml:') !== 0) return;
    try { if (JSON.parse(all[k]).exp < Date.now()) props.deleteProperty(k); } catch (e) { props.deleteProperty(k); }
  });
}
function rand_() {
  return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
}
// מחזירים רק לדפים של האתר עצמו
function safeBack_(u) {
  u = String(u || '');
  // "?" מותר רק בדף ההצטרפות לכיתה (קוד הכיתה ומפתח הקישור)
  const q = u.indexOf('?');
  const path = q < 0 ? u : u.slice(0, q), query = q < 0 ? '' : u.slice(q);
  if (query && !(/\/join\/$/.test(path) && /^\?c=[A-Za-z0-9]{1,10}&k=[A-Za-z0-9]{1,12}$/.test(query))) return SITE_HOME;
  return path.indexOf(SITE_HOME) === 0 && /^[^\s"'<>#?\\]+$/.test(path) && u.length < 400 ? u : SITE_HOME;
}
// מייל עם כפתור אחד. lines: פסקאות טקסט (לא HTML)
function buttonMail_(to, subject, hi, lines, label, link, foot) {
  MailApp.sendEmail({
    to: to,
    name: 'מוטיטק',
    subject: subject,
    body: hi + '\n' + lines.join('\n') + '\n' + link + (foot ? '\n\n' + foot : ''),
    htmlBody: '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5">' +
      '<p>' + esc_(hi) + '</p>' + lines.map(function (l) { return '<p>' + esc_(l) + '</p>'; }).join('') +
      '<p style="margin:24px 0"><a href="' + link + '" style="background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:bold;font-size:18px;padding:14px 32px;border-radius:8px;display:inline-block">' + esc_(label) + '</a></p>' +
      (foot ? '<p style="color:#888;font-size:13px">' + esc_(foot) + '</p>' : '') + '</div>',
  });
}
function linkAuth_(req) {
  const cache = CacheService.getScriptCache();
  if (req.a === 'link') {
    const t = String(req.t || '');
    const who = /^[0-9a-f]{40}$/.test(t) && linkTake_(t);
    if (!who || who.kind) return json_({ ok: false, err: 'link-expired' });
    const res = finishLogin_(who);
    cache.put('p:' + who.poll, JSON.stringify(res), LINK_MIN * 60); // הדפדפן שביקש את הקישור ייכנס גם הוא
    return json_(res);
  }
  // poll
  const p = String(req.p || '');
  const v = /^[0-9a-f]{40}$/.test(p) && cache.get('p:' + p);
  if (!v) return json_({ ok: false, err: 'expired' });
  if (v === '0') return json_({ ok: false, err: 'wait' });
  cache.remove('p:' + p);
  return json_(JSON.parse(v));
}

// סטודנט שהמייל שלו אומת או נמצא ברשימת כיתה: נרשם בלשונית "סטודנטים" ומקבל אסימון
function finishLogin_(who) {
  markVerified_(who.email);
  const w = mergeStudent_(who);
  if (!w.name) w.name = rosterName_(w.email);
  upsertStudent_(w, true);
  return { ok: true, token: token_(w.email), student: studentOut_(w), classes: classesOf_(w.email), plan: lastPlan_(w.email) };
}
function studentOut_(w) {
  return { name: w.name, email: w.email, group: w.group, path: w.path, hv: w.hv, role: 'student', fw: w.fw, year: w.year, exams: w.exams };
}
// פרטי ההרשמה מהטופס, מנוקים (הכיתה נקבעת רק לפי רשימות הכיתה, לא לפי מה שהסטודנט מקליד)
function profile_(req, email) {
  const exams = (Array.isArray(req.exams) ? req.exams : []).map(function (x) { return String(x); })
    .filter(function (x) { return /^\d{5,6}$/.test(x); }).slice(0, 12);
  return {
    email: email, name: clip_(req.name, 60), group: clip_(req.group, 60), role: 'student',
    path: clip_(req.path, 20), hv: !!req.hv, fw: clip_(req.fw, 10), year: clip_(req.year, 10), exams: exams,
  };
}
// מייל מוכר: אומת בעבר בקישור, או שמרצה או המנהל הכניסו אותו לרשימת כיתה
function known_(email) {
  return isVerified_(email) || listedIn_(email).length > 0;
}

// ---- מרצים: בקשה עם סיסמה, כניסה, ואיפוס סיסמה במייל ----
function lectRow_(email) {
  const r = tabRows_(LECTS, LECTS_HEAD).filter(function (x) { return norm_(x[0]) === email; })[0];
  return r ? { email: email, name: String(r[1]), inst: String(r[2]), status: String(r[3]).trim() } : null;
}
function lectOut_(l) {
  return { role: 'lecturer', name: l.name, email: l.email, group: l.inst, inst: l.inst, path: 'all' };
}
function lectAuth_(req, email) {
  const L = lectRow_(email);
  if (req.a === 'lreq') {
    if (!pwValid_(req.pass)) return json_({ ok: false, err: 'weak' });
    const name = clip_(req.name, 60).trim(), inst = clip_(req.inst, 80).trim();
    if (name.length < 2 || inst.length < 2) return json_({ ok: false, err: 'bad' });
    if (L && L.status === LECT_OK && pwGet_(email)) return json_({ ok: false, err: 'exists' });
    if (L && L.status === LECT_NO) return json_({ ok: false, err: 'lect-rejected' });
    pwSet_(email, req.pass);
    upsertRow_(LECTS, LECTS_HEAD, email, function (old) {
      return [email, name, inst, old ? old[3] : LECT_WAIT, old ? old[4] : new Date(), new Date()];
    });
    // מרצה שכבר אושר (מלפני הסיסמאות) וקבע עכשיו סיסמה: נכנס מיד
    if (L && L.status === LECT_OK) return json_({ ok: true, token: staffToken_('L', email, pwGet_(email).v), student: lectOut_(lectRow_(email)) });
    if (!L) try {
      MailApp.sendEmail({ to: owner_(), name: 'מוטיטק', subject: 'בקשת מרצה חדשה: ' + name,
        body: name + ' (' + email + '), ' + inst + ', ביקש/ה להיכנס למוטיטק כמרצה.\nלאישור או דחייה: ' + SITE_HOME + 'admin/lecturers/' });
    } catch (e) { console.error('mail owner: ' + e); }
    return json_({ ok: false, err: 'lect-pending' });
  }
  if (req.a === 'llogin') {
    if (tooMany_('L' + email)) return json_({ ok: false, err: 'too-many' });
    if (!L) return json_({ ok: false, err: 'no-lect' });
    if (L.status === LECT_NO) return json_({ ok: false, err: 'lect-rejected' });
    if (!pwGet_(email)) return json_({ ok: false, err: 'nopass' });
    if (!pwOk_(email, req.pass)) { failed_('L' + email); return json_({ ok: false, err: 'wrong-pass' }); }
    if (L.status !== LECT_OK) return json_({ ok: false, err: 'lect-pending' });
    return json_({ ok: true, token: staffToken_('L', email, pwGet_(email).v), student: lectOut_(L) });
  }
  if (req.a === 'lreset') {
    // תמיד "נשלח", כדי שלא אפשר יהיה לבדוק דרך הטופס מי רשום כמרצה
    if (!L || L.status === LECT_NO) return json_({ ok: true });
    const cache = CacheService.getScriptCache();
    const n = Number(cache.get('r:' + email) || 0);
    if (n >= 3) return json_({ ok: false, err: 'too-many' });
    if (MailApp.getRemainingDailyQuota() < 1) return json_({ ok: false, err: 'quota' });
    cache.put('r:' + email, String(n + 1), BLOCK_MIN * 60 * 6);
    const nonce = rand_();
    linkPut_(nonce, { kind: 'lpw', email: email }, PWLINK_HOURS * 36e5);
    buttonMail_(email, 'קביעת סיסמה למוטיטק', 'שלום ' + (L.name || '') + ',',
      ['לקביעת סיסמה חדשה לכניסת מרצה באתר מוטיטק לחצו על הכפתור. הקישור תקף ' + PWLINK_HOURS + ' שעות, לשימוש אחד.',
        'אחרי קביעת הסיסמה, המכשירים שבהם היית מחובר/ת יתנתקו.'],
      'קביעת סיסמה', safeBack_(req.back) + '#pw=' + nonce, 'אם לא ביקשת לקבוע סיסמה, אפשר להתעלם מהמייל. הסיסמה הקיימת נשארת.');
    return json_({ ok: true });
  }
  if (req.a === 'lsetpw') {
    if (!pwValid_(req.pass)) return json_({ ok: false, err: 'weak' });
    const t = String(req.t || '');
    const who = /^[0-9a-f]{40}$/.test(t) && linkTake_(t);
    if (!who || who.kind !== 'lpw') return json_({ ok: false, err: 'link-expired' });
    const L2 = lectRow_(who.email);
    if (!L2 || L2.status === LECT_NO) return json_({ ok: false, err: 'lect-rejected' });
    const v = pwSet_(who.email, req.pass);
    if (L2.status !== LECT_OK) return json_({ ok: false, err: 'lect-pending' });
    return json_({ ok: true, token: staffToken_('L', who.email, v), student: lectOut_(L2) });
  }
  return json_({ ok: false, err: 'bad' });
}

function auth_(req) {
  if (req.a === 'link' || req.a === 'poll') return linkAuth_(req);
  if (req.a === 'lsetpw') return lectAuth_(req, '');
  // דף ההצטרפות: שם הכיתה והמרצים, לפני הכניסה (רק עם מפתח נכון)
  if (req.a === 'joininfo') {
    const c = joinClass_(req.code, req.k);
    if (!c) return json_({ ok: false, err: 'join-bad' });
    return json_({ ok: true, cls: { name: c.name, teacher: teacherText_(c, lectNames_()) } });
  }
  const email = norm_(req.email);
  if (!EMAIL_RE.test(email) || email.length > 100) return json_({ ok: false, err: 'email' });
  if (['lreq', 'llogin', 'lreset'].indexOf(req.a) >= 0) return lectAuth_(req, email);
  const cache = CacheService.getScriptCache();
  // סטודנט מחובר שעונה על שאלות ההרשמה או מעדכן פרטים, עם האסימון שכבר יש לו
  if (req.a === 'profile') {
    if (!tokenOk_(email, req.token)) return json_({ ok: false, err: 'auth' });
    if (req.role === 'lecturer') return json_({ ok: false, err: 'bad' });
    const w = profile_(req, email);
    upsertStudent_(w, false);
    return json_({ ok: true, student: studentOut_(w), classes: classesOf_(email) });
  }
  // פעם בביקור: הכיתות העדכניות של הסטודנט, ורישום הכניסה. prev: הכניסה הקודמת, ללוח האישי
  if (req.a === 'me') {
    if (!tokenOk_(email, req.token)) return json_({ ok: false, err: 'auth' });
    return json_({ ok: true, classes: classesOf_(email), prev: touchLogin_(email) });
  }
  // הצטרפות לכיתה בקישור: רק סטודנט שכבר נכנס (המייל אומת), כדי שהקישור לא יכניס לרשימה מיילים של אחרים
  if (req.a === 'join') {
    if (!tokenOk_(email, req.token)) return json_({ ok: false, err: 'auth' });
    const c = joinClass_(req.code, req.k);
    if (!c) return json_({ ok: false, err: 'join-bad' });
    const st = studentRow_(email);
    const r = addMembers_(c.code, [{ email: email, name: st ? st.name : '' }], BY_LINK);
    return json_({ ok: true, added: r.added, cls: { name: c.name, teacher: teacherText_(c, lectNames_()) }, classes: classesOf_(email) });
  }
  // הלוח האישי: כל הפעילות של הסטודנט מהגיליון
  if (req.a === 'activity') {
    if (!tokenOk_(email, req.token)) return json_({ ok: false, err: 'auth' });
    return json_(Object.assign({ ok: true }, activity_(email)));
  }
  // מה הסטודנט עשה בכל שאלה, בחינה ושיעור: האתר מציג את זה בכל מכשיר שנכנסים ממנו (src/lib/history.ts)
  if (req.a === 'history') {
    if (!tokenOk_(email, req.token)) return json_({ ok: false, err: 'auth' });
    return json_(Object.assign({ ok: true }, history_(email)));
  }
  // כניסה: מייל מוכר נכנס מיד; מייל חדש מקבל קישור פעם אחת. (send: השם הקודם, מדפים ישנים שעוד פתוחים)
  if (req.a === 'login' || (req.a === 'send' && req.role !== 'lecturer')) {
    const who0 = profile_(req, email);
    if (known_(email)) return json_(finishLogin_(who0));
    if (!allowed_(email)) return json_({ ok: false, err: 'not-allowed' });
    const n = Number(cache.get('n:' + email) || 0);
    if (n >= 3) return json_({ ok: false, err: 'too-many' });
    if (MailApp.getRemainingDailyQuota() < 1) return json_({ ok: false, err: 'quota' });
    cache.put('n:' + email, String(n + 1), BLOCK_MIN * 60);
    const nonce = rand_(), poll = rand_();
    linkPut_(nonce, Object.assign(who0, { poll: poll }));
    cache.put('p:' + poll, '0', LINK_MIN * 60);
    buttonMail_(email, 'כניסה ראשונה למוטיטק', 'שלום,',
      ['כדי להיכנס לאתר מוטיטק – הדרך הבטוחה להצלחה, לחצו על הכפתור. צריך לעשות את זה רק פעם אחת: מהכניסה הבאה נכנסים עם המייל בלבד.',
        'הכפתור תקף ' + LINK_DAYS + ' ימים. אפשר לפתוח אותו גם בטלפון: אם תפתחו אותו ב־' + LINK_MIN + ' הדקות הקרובות, גם המחשב שבו ביקשתם להיכנס יתחבר לבד.'],
      'כניסה לאתר', safeBack_(req.back) + '#ml=' + nonce, 'אם לא ביקשת להיכנס, אפשר להתעלם מהמייל.');
    return json_({ ok: true, poll: poll });
  }
  return json_({ ok: false, err: 'bad' });
}

// ---------------- סטודנטים, מרצים, כיתות ורשימות כיתה ----------------
const STUDENTS = 'רישום סטודנטים';
// קוד כיתה: מהתקופה שבה סטודנטים הצטרפו בקוד (בוטל). כניסה אחרונה: מתעדכנת פעם בביקור
const STUDENTS_HEAD = ['דוא"ל', 'שם', 'כיתה', 'מסגרת', 'שנה', 'שאלונים', 'מתח גבוה', 'קוד כיתה', 'נרשם', 'עודכן', 'כניסה אחרונה'];
const LECTS = 'מרצים';
const LECTS_HEAD = ['דוא"ל', 'שם', 'מוסד', 'סטטוס', 'ביקש', 'עודכן'];
const LECT_OK = 'מאושר', LECT_WAIT = 'ממתין', LECT_NO = 'נדחה';
// כיתה: מזהה (קוד), המרצה האחראי, מרצים נוספים, ובנוסף המסגרת, השנה והבחינות שממלאים מראש לסטודנטים שלה.
// מרצים נוספים: "מייל:מקצוע" מופרדים ב־; (למשל מרצה לחשמל ומרצה ל־ADAS באותה כיתה). כל מרצי הכיתה רואים את כל הכיתה
const CODES = 'קודי כיתה';
// קישור הצטרפות: מפתח סודי לקישור /join/?c=קוד&k=מפתח. ריק = הקישור כבוי. מרצה יכול לחדש אותו (הקישור הישן מפסיק לעבוד)
const CODES_HEAD = ['קוד', 'שם הכיתה', 'מרצה (דוא"ל)', 'שם המרצה', 'נוצר', 'פעיל', 'מסגרת', 'שנה', 'בחינות', 'מתח גבוה', 'מרצים נוספים', 'קישור הצטרפות'];
// רשימת הכיתה: מיילים שהמנהל או המרצים הדביקו (וגם מי שהצטרף פעם עם קוד, לפני שהקודים בוטלו). סטודנט יכול להיות בכמה כיתות
const MEMBERS = 'חברי כיתה';
const MEMBERS_HEAD = ['קוד כיתה', 'דוא"ל', 'שם', 'נוסף', 'נוסף על ידי', 'הזמנה נשלחה'];
// התוכנית השנתית של כל מרצה (מסך /teacher/yearplan/): המערכת, הכיתות והנושאים, כ־JSON
const YPLANS = 'תוכניות שנתיות';
const YPLANS_HEAD = ['דוא"ל', 'שם', 'עודכן', 'תוכנית'];
function yplanOpen_(email) {
  let owner = '';
  try { owner = norm_(Session.getEffectiveUser().getEmail()); } catch (e) { owner = ''; }
  const extra = String(PropertiesService.getScriptProperties().getProperty('YPLAN_OWNERS') || '').split(',').map(norm_).filter(String);
  return (!!owner && email === owner) || extra.indexOf(email) >= 0;
}
const FW_LABEL = { mahat: 'מה"ט', moe: 'משרד החינוך', other: 'אחר' };
const fwId_ = function (v) { v = String(v || ''); for (const k in FW_LABEL) if (FW_LABEL[k] === v || k === v) return k; return ''; };
const iso_ = function (d) { return d instanceof Date ? d.toISOString() : ''; };
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function tab_(name, head) {
  let sh = ss_().getSheetByName(name);
  if (sh) {
    // לשונית מגרסה קודמת עם פחות עמודות: משלימים את הכותרת
    if (sh.getLastColumn() < head.length) sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#dbe8fb');
    return sh;
  }
  sh = ss_().insertSheet(name);
  sh.setRightToLeft(true);
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#dbe8fb');
  sh.setFrozenRows(1);
  return sh;
}
function tabRows_(name, head) {
  const sh = tab_(name, head);
  return sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getValues();
}
// שורה לפי ערך בעמודה הראשונה: מעדכן אם קיימת, אחרת מוסיף. מחזיר את השורה הקודמת (או null)
function upsertRow_(name, head, key, row) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = tab_(name, head);
    const keys = sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]).trim().toLowerCase(); });
    const i = keys.indexOf(String(key).toLowerCase());
    const old = i >= 0 ? sh.getRange(i + 2, 1, 1, head.length).getValues()[0] : null;
    sh.getRange(i >= 0 ? i + 2 : sh.getLastRow() + 1, 1, 1, head.length).setValues([row(old)]);
    return old;
  } finally {
    lock.releaseLock();
  }
}

// ---- סטודנטים ----
function studentRow_(email) {
  const r = tabRows_(STUDENTS, STUDENTS_HEAD).filter(function (x) { return norm_(x[0]) === email; })[0];
  if (!r) return null;
  return { email: email, name: String(r[1]), group: String(r[2]), fw: fwId_(r[3]), year: String(r[4]),
    exams: String(r[5]).split(/[,\s]+/).filter(String), hv: r[6] === true, cls: String(r[7]) };
}
// login: כניסה (נרשם, או מכשיר חדש), ואז גם הכניסה האחרונה מתעדכנת. קוד הכיתה הישן נשמר כמו שהוא
function upsertStudent_(w, login) {
  upsertRow_(STUDENTS, STUDENTS_HEAD, w.email, function (old) {
    return [w.email, w.name, w.group, FW_LABEL[w.fw] || '', w.year || '',
      (w.exams || []).join(', '), !!w.hv, old ? old[7] : '', old ? old[8] : new Date(), new Date(), login ? new Date() : old ? old[10] : ''];
  });
}
// כניסה לאתר (פעם בביקור): מעדכן את "כניסה אחרונה" ומחזיר את הקודמת
function touchLogin_(email) {
  let prev = '';
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = tab_(STUDENTS, STUDENTS_HEAD);
    if (sh.getLastRow() < 2) return '';
    const keys = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return norm_(r[0]); });
    const i = keys.indexOf(email);
    if (i < 0) return '';
    const cell = sh.getRange(i + 2, 11);
    prev = iso_(cell.getValue());
    cell.setValue(new Date());
  } finally {
    lock.releaseLock();
  }
  return prev;
}
// מה שהסטודנט שלח עכשיו גובר; שדה ריק נלקח מההרשמה הקודמת (למשל כניסה ממכשיר חדש)
function mergeStudent_(w) {
  const old = studentRow_(w.email);
  if (!old) return w;
  const out = Object.assign({}, w);
  ['name', 'group', 'fw', 'year'].forEach(function (k) { if (!out[k]) out[k] = old[k]; });
  if (!out.exams || !out.exams.length) { out.exams = old.exams; if (!w.fw) out.hv = old.hv; }
  out.path = pathOf_(out.fw, out.year);
  return out;
}
function pathOf_(fw, year) {
  if (fw === 'mahat') return year === '1' ? 'mahat1' : 'mahat23';
  if (fw === 'moe') return year === 'yd' ? 'yd' : 'yg';
  return 'all';
}

// ---- מרצים ----
function lectStatus_(email) {
  const L = lectRow_(email);
  return L ? L.status : '';
}
function lectOk_(email, token) {
  return lectTokOk_(email, token) && lectStatus_(norm_(email)) === LECT_OK;
}

// ---- כיתות ----
const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
// "a@x.com:חשמל; b@y.com:ADAS" → [{ email, subject }]
function parseLects_(v) {
  return String(v || '').split(';').map(function (x) {
    const i = x.indexOf(':');
    const e = norm_(i < 0 ? x : x.slice(0, i));
    return { email: e, subject: i < 0 ? '' : x.slice(i + 1).trim() };
  }).filter(function (x) { return EMAIL_RE.test(x.email); });
}
function joinLects_(list) {
  return list.map(function (x) { return x.email + (x.subject ? ':' + x.subject.replace(/[;:]/g, ' ') : ''); }).join('; ');
}
function classRow_(r) {
  return { code: String(r[0]), name: String(r[1]), email: norm_(r[2]), teacher: String(r[3]), created: iso_(r[4]), active: r[5] === true,
    fw: fwId_(r[6]), year: String(r[7] || ''), exams: String(r[8] || '').split(/[,\s]+/).filter(String), hv: r[9] === true,
    extra: parseLects_(r[10]), join: String(r[11] || '') };
}
function allClasses_() {
  return tabRows_(CODES, CODES_HEAD).map(classRow_);
}
function classCode_(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!code) return null;
  return allClasses_().filter(function (c) { return c.code === code && c.active; })[0] || null;
}
// מרצה של הכיתה: האחראי או אחד המרצים הנוספים
function teaches_(c, email) {
  return c.email === email || c.extra.some(function (x) { return x.email === email; });
}
// שמות המרצים (לסטודנטים ולמסכים): האחראי ואחריו הנוספים, עם המקצוע
function lectNames_() {
  const n = {};
  tabRows_(LECTS, LECTS_HEAD).forEach(function (r) { n[norm_(r[0])] = String(r[1]); });
  return n;
}
function staffOf_(c, names) {
  return [{ email: c.email, name: names[c.email] || c.teacher, subject: '', main: true }].concat(c.extra.map(function (x) {
    return { email: x.email, name: names[x.email] || x.email, subject: x.subject, main: false };
  }));
}
function teacherText_(c, names) {
  return staffOf_(c, names).map(function (s) { return s.name + (s.subject ? ' (' + s.subject + ')' : ''); }).join(', ');
}
// הגדרות הכיתה מהטופס, מנוקות
function settings_(req) {
  const fw = FW_LABEL[req.fw] ? req.fw : '';
  return {
    fw: fw, year: fw === 'other' ? '' : clip_(req.year, 10),
    exams: (Array.isArray(req.exams) ? req.exams : []).map(String).filter(function (x) { return /^\d{5,6}$/.test(x); }).slice(0, 12),
    hv: !!req.hv,
  };
}
function newClass_(name, lecEmail, lecName, st) {
  const all = allClasses_().map(function (c) { return c.code; });
  let code = '';
  do { code = ''; for (let i = 0; i < 6; i++) code += CODE_ABC.charAt(Math.floor(Math.random() * CODE_ABC.length)); } while (all.indexOf(code) >= 0);
  tab_(CODES, CODES_HEAD).appendRow([code, name, lecEmail, lecName, new Date(), true, FW_LABEL[st.fw] || '', st.year, st.exams.join(', '), st.hv, '', joinKey_()]);
  return code;
}
// עדכון כיתה: שם, הגדרות, פעילה/מבוטלת, ומרצה אחראי (רק המנהל מעביר)
function setClass_(code, req, lec) {
  upsertRow_(CODES, CODES_HEAD, code, function (r) {
    if (lec) {
      r[2] = lec.email; r[3] = lec.name;
      r[10] = joinLects_(parseLects_(r[10]).filter(function (x) { return x.email !== lec.email; }));
    }
    if (req.name != null && clip_(req.name, 60).trim()) r[1] = clip_(req.name, 60).trim();
    if (req.active != null) r[5] = !!req.active;
    if (req.fw != null) { const st = settings_(req); r[6] = FW_LABEL[st.fw] || ''; r[7] = st.year; r[8] = st.exams.join(', '); r[9] = st.hv; }
    return r;
  });
}
// הוספה או הסרה של מרצה נוסף לכיתה. lect חייב להיות מרצה מאושר
function setCoLect_(c, req) {
  const e = norm_(req.lect);
  if (req.a === 'addlect') {
    if (lectStatus_(e) !== LECT_OK) return 'no-lect';
    if (e === c.email) return 'is-main';
  }
  upsertRow_(CODES, CODES_HEAD, c.code, function (r) {
    const list = parseLects_(r[10]).filter(function (x) { return x.email !== e; });
    if (req.a === 'addlect') list.push({ email: e, subject: clip_(req.subject, 30).trim() });
    r[10] = joinLects_(list.slice(0, 12));
    return r;
  });
  return '';
}

// ---- קישור הצטרפות ----
function joinKey_() {
  let k = '';
  for (let i = 0; i < 10; i++) k += CODE_ABC.charAt(Math.floor(Math.random() * CODE_ABC.length));
  return k;
}
// op: 'new' (קישור חדש, הישן מפסיק לעבוד) או 'off' (כיבוי)
function setJoin_(code, op) {
  upsertRow_(CODES, CODES_HEAD, code, function (r) { r[11] = op === 'off' ? '' : joinKey_(); return r; });
}
// הכיתה של קישור הצטרפות, אם הקישור פעיל ונכון
function joinClass_(code, key) {
  const c = classCode_(code);
  key = String(key || '').toUpperCase();
  return c && c.join && c.join === key ? c : null;
}
const BY_LINK = 'קישור הצטרפות';

// ---- רשימות כיתה ----
// שורה שנוספה "קוד": הסטודנט הצטרף לבד עם קוד, לפני שהקודים בוטלו. שורות אחרות: מרצה או המנהל הכניסו אותו
const BY_CODE = 'קוד';
function memberRows_() {
  return tabRows_(MEMBERS, MEMBERS_HEAD);
}
function registered_() {
  const set = {};
  tabRows_(STUDENTS, STUDENTS_HEAD).forEach(function (r) { set[norm_(r[0])] = String(r[1]); });
  return set;
}
// מי שמרצה או המנהל הכניסו לרשימה כלשהי: { email: [קודי כיתה] }
function listedMap_(rows) {
  const out = {};
  rows.forEach(function (r) {
    if (String(r[4]) === BY_CODE) return;
    const e = norm_(r[1]);
    (out[e] = out[e] || []).push(String(r[0]));
  });
  return out;
}
function listedIn_(email) {
  return listedMap_(memberRows_())[email] || [];
}
// המיילים של כיתה: מהרשימה, ובנוסף מי שהצטרף פעם עם הקוד. הצטרפות עם קוד לא נחשבת אם המרצים כבר הכניסו
// את הסטודנט לרשימה של כיתה אחרת (כך מתוקנים סטודנטים שבחרו לעצמם כיתה לא נכונה)
function membersOf_(code) {
  const reg = registered_();
  const rows = memberRows_();
  const listed = listedMap_(rows);
  const byCodeOk = function (e) { return !listed[e]; };
  const out = {};
  rows.forEach(function (r) {
    if (String(r[0]) !== code) return;
    const e = norm_(r[1]);
    if (String(r[4]) === BY_CODE && !byCodeOk(e)) return;
    out[e] = { email: e, name: String(r[2]) || reg[e] || '', added: iso_(r[3]), by: String(r[4]), registered: e in reg };
  });
  tabRows_(STUDENTS, STUDENTS_HEAD).forEach(function (r) {
    const e = norm_(r[0]);
    if (String(r[7]) === code && !out[e] && byCodeOk(e)) out[e] = { email: e, name: String(r[1]), added: iso_(r[8]), by: BY_CODE, registered: true };
  });
  return Object.keys(out).map(function (k) { return out[k]; }).sort(function (a, b) { return a.name.localeCompare(b.name) || a.email.localeCompare(b.email); });
}
// השם שהמרצה כתב ברשימה (לסטודנט שנכנס בפעם הראשונה בלי למלא שם)
function rosterName_(email) {
  const r = memberRows_().filter(function (x) { return norm_(x[1]) === email && String(x[2]).trim(); })[0];
  return r ? String(r[2]).trim() : '';
}
// list: [{ email, name }]. מוסיף רק מיילים תקינים שעוד לא ברשימה של הכיתה
function addMembers_(code, list, by) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const have = {};
    memberRows_().forEach(function (r) { if (String(r[0]) === code) have[norm_(r[1])] = 1; });
    const rows = [];
    let bad = 0;
    (list || []).slice(0, 500).forEach(function (m) {
      const e = norm_(m && m.email);
      if (!EMAIL_RE.test(e) || e.length > 100) { bad++; return; }
      if (have[e]) return;
      have[e] = 1;
      rows.push([code, e, clip_(m.name, 60), new Date(), clip_(by, 60), '']);
    });
    if (rows.length) {
      const sh = tab_(MEMBERS, MEMBERS_HEAD);
      sh.getRange(sh.getLastRow() + 1, 1, rows.length, MEMBERS_HEAD.length).setValues(rows);
    }
    return { added: rows.length, bad: bad };
  } finally {
    lock.releaseLock();
  }
}
function delMember_(code, email) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = tab_(MEMBERS, MEMBERS_HEAD);
    const rows = memberRows_();
    for (let i = rows.length - 1; i >= 0; i--) if (String(rows[i][0]) === code && norm_(rows[i][1]) === email) sh.deleteRow(i + 2);
  } finally {
    lock.releaseLock();
  }
  // מי שהצטרף פעם עם הקוד: מנתקים גם את הקוד מההרשמה שלו
  const st = studentRow_(email);
  if (st && st.cls === code) upsertRow_(STUDENTS, STUDENTS_HEAD, email, function (r) { r[7] = ''; return r; });
}
// הכיתות של סטודנט (פעילות בלבד), לשיוך ולמילוי מראש. teacher: כל מרצי הכיתה
function classesOf_(email) {
  const rows = memberRows_();
  const listed = listedMap_(rows)[email];
  const codes = {};
  if (listed) listed.forEach(function (c) { codes[c] = 1; });
  else {
    rows.forEach(function (r) { if (norm_(r[1]) === email) codes[String(r[0])] = 1; });
    const st = studentRow_(email);
    if (st && st.cls) codes[st.cls] = 1;
  }
  const names = lectNames_();
  return allClasses_().filter(function (c) { return c.active && codes[c.code]; })
    .map(function (c) { return { code: c.code, name: c.name, teacher: teacherText_(c, names), fw: c.fw, year: c.year, exams: c.exams, hv: c.hv }; });
}
// איחוד כיתה כפולה לתוך כיתה ראשית: הסטודנטים והמרצים עוברים, והכפולה מבוטלת
function mergeClass_(from, into) {
  addMembers_(into.code, membersOf_(from.code).map(function (m) { return { email: m.email, name: m.name }; }), 'איחוד מ־' + from.name);
  const names = lectNames_();
  upsertRow_(CODES, CODES_HEAD, into.code, function (r) {
    const list = parseLects_(r[10]);
    [{ email: from.email, subject: '' }].concat(from.extra).forEach(function (x) {
      if (x.email !== into.email && !list.some(function (y) { return y.email === x.email; }) && names[x.email] != null) list.push(x);
    });
    r[10] = joinLects_(list.slice(0, 12));
    return r;
  });
  setClass_(from.code, { active: false });
}

// הזמנות במייל בוטלו (מכסת Gmail נשמרת לקישורי הכניסה). הטריגר השעתי הישן נשאר רק לניקוי קישורים שפג תוקפם
function setupInvites() {
  stopInvites();
  ScriptApp.newTrigger('inviteDaily').timeBased().everyHours(1).create();
  inviteDaily();
}
function stopInvites() {
  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === 'inviteDaily'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
}
function inviteDaily() {
  try { linkCleanup_(); } catch (e) { console.error('link cleanup: ' + e); }
}

// פעולות על כיתה אחת, אחרי שבדקו שהמבקש רשאי (מרצה של הכיתה או המנהל). by: מי הוסיף לרשימה
function classOps_(req, c, by) {
  if (req.a === 'members') return { ok: true, members: membersOf_(c.code) };
  if (req.a === 'addmembers') {
    const r = addMembers_(c.code, req.list, by);
    return { ok: true, added: r.added, bad: r.bad, members: membersOf_(c.code) };
  }
  if (req.a === 'delmember') { delMember_(c.code, norm_(req.member)); return { ok: true, members: membersOf_(c.code) }; }
  if (req.a === 'report') return Object.assign({ ok: true }, classReport_(c.code));
  return null;
}

// ---------------- מסך המרצה ----------------
// כל בקשה: אסימון תקף של המרצה (סיסמה), והמייל מאושר בלשונית "מרצים".
// הכיתות של מרצה: שהוא אחראי עליהן, ושהוא מרצה נוסף בהן. main: רק האחראי משנה הגדרות, מבטל ומוסיף מרצים
function codesOf_(email) {
  const count = {};
  memberRows_().forEach(function (r) { count[String(r[0])] = (count[String(r[0])] || 0) + 1; });
  const names = lectNames_();
  return allClasses_().filter(function (c) { return c.active && teaches_(c, email); })
    .map(function (c) {
      return { code: c.code, name: c.name, created: c.created, fw: c.fw, year: c.year, exams: c.exams, hv: c.hv, members: count[c.code] || 0,
        main: c.email === email, staff: staffOf_(c, names), join: c.join };
    });
}
function teacher_(req) {
  const email = norm_(req.email);
  if (!lectOk_(email, req.token)) return json_({ ok: false, err: 'auth' });
  const name = (lectRow_(email) || {}).name || '';
  if (req.a === 'codes') return json_({ ok: true, codes: codesOf_(email) });
  if (req.a === 'newcode') {
    const cname = clip_(req.name, 60).trim();
    if (!cname) return json_({ ok: false, err: 'bad' });
    if (codesOf_(email).length >= 30) return json_({ ok: false, err: 'too-many' });
    newClass_(cname, email, name, settings_(req));
    return json_({ ok: true, codes: codesOf_(email) });
  }
  // התוכנית השנתית של המרצה (/teacher/yearplan/): JSON אחד לכל מרצה, בלשונית "תוכניות שנתיות"
  // בשלב הבדיקה פתוח רק לבעל האתר: החשבון שהסקריפט רץ בשמו, ועוד מיילים במאפיין YPLAN_OWNERS (מופרדים בפסיק)
  if ((req.a === 'yplan' || req.a === 'yplan-save') && !yplanOpen_(email)) return json_({ ok: false, err: 'closed' });
  if (req.a === 'yplan') {
    const r = tabRows_(YPLANS, YPLANS_HEAD).filter(function (x) { return norm_(x[0]) === email; })[0];
    let plan = null;
    try { plan = r ? JSON.parse(String(r[3] || 'null')) : null; } catch (e) { plan = null; }
    return json_({ ok: true, plan: plan });
  }
  if (req.a === 'yplan-save') {
    const text = JSON.stringify(req.plan || null);
    if (!req.plan || req.plan.v !== 1 || text.length > 45000) return json_({ ok: false, err: 'bad' });
    upsertRow_(YPLANS, YPLANS_HEAD, email, function () { return [email, name, new Date(), text]; });
    return json_({ ok: true });
  }
  const c = classCode_(req.code);
  if (!c || !teaches_(c, email)) return json_({ ok: false, err: 'bad' });
  const main = c.email === email;
  if (req.a === 'delcode' || req.a === 'setcode' || req.a === 'addlect' || req.a === 'dellect') {
    if (!main) return json_({ ok: false, err: 'not-main' });
    if (req.a === 'delcode') setClass_(c.code, { active: false });
    else if (req.a === 'setcode') setClass_(c.code, req);
    else { const e = setCoLect_(c, req); if (e) return json_({ ok: false, err: e }); }
    return json_({ ok: true, codes: codesOf_(email) });
  }
  // קישור ההצטרפות: כל מרצי הכיתה יכולים ליצור קישור חדש או לכבות אותו
  if (req.a === 'joinlink') { setJoin_(c.code, req.op === 'off' ? 'off' : 'new'); return json_({ ok: true, codes: codesOf_(email) }); }
  // מרצה נוסף שעוזב כיתה
  if (req.a === 'leave') { if (!main) setCoLect_(c, { a: 'dellect', lect: email }); return json_({ ok: true, codes: codesOf_(email) }); }
  const r = classOps_(req, c, name || email);
  return json_(r || { ok: false, err: 'bad' });
}

// דוח כיתה: כל מי שברשימה (גם מי שעוד לא נכנס), הפעילות, הציונים, הנושאים החלשים וההערות.
// last: הכניסה האחרונה (לפי "כניסה אחרונה" בהרשמה, או הפעילות האחרונה בגיליון, המאוחרת מביניהן)
function classReport_(code) {
  const studs = {};
  const roster = membersOf_(code);
  roster.forEach(function (m) {
    if (m.registered) studs[m.email] = { name: m.name, email: m.email, group: '', exams: '', joined: m.added, last: null, days: {}, week: 0, practice: 0, first: [], quiz: {}, quizN: 0 };
  });
  tabRows_(STUDENTS, STUDENTS_HEAD).forEach(function (r) {
    const s = studs[norm_(r[0])];
    if (s) { s.name = String(r[1]) || s.name; s.group = String(r[2]); s.exams = String(r[5]); if (r[10] instanceof Date) s.last = r[10]; }
  });
  const waiting = roster.filter(function (m) { return !m.registered; }).map(function (m) { return { email: m.email, name: m.name }; });
  const mine = function (r) { return studs[norm_(r[2])]; };
  const weekAgo = Date.now() - 7 * 864e5;
  const tz = Session.getScriptTimeZone();
  const touch = function (s, t) { if (!(t instanceof Date)) return; if (!s.last || t > s.last) s.last = t; s.days[Utilities.formatDate(t, tz, 'yyyy-MM-dd')] = 1; };
  const titles = {}, topics = {};
  const T = function (id) { return topics[id] || (topics[id] = { first: [], best: {} }); };
  rows_('visit').forEach(function (r) { const s = mine(r); if (s) touch(s, r[0]); });
  rows_('lesson').forEach(function (r) { const s = mine(r); if (s) { touch(s, r[0]); if (r[4]) titles[r[4]] = titles[r[4]] || String(r[5]); } });
  rows_('practice').forEach(function (r) {
    const s = mine(r);
    if (!s) return;
    touch(s, r[0]);
    s.practice++;
    if (r[0] instanceof Date && r[0].getTime() > weekAgo) s.week++;
    if (r[10] !== true || !r[4]) return;
    const v = r[8] === 'good' ? 1 : r[8] === 'partial' ? 0.5 : 0;
    s.first.push(v);
    T(r[4]).first.push(v);
  });
  rows_('quiz').forEach(function (r) {
    const s = mine(r);
    if (!s || !r[4]) return;
    touch(s, r[0]);
    titles[r[4]] = titles[r[4]] || String(r[5]).replace(/^בחינת התמצאות:\s*/, '');
    const sc = Number(r[6]) || 0;
    s.quiz[r[4]] = Math.max(s.quiz[r[4]] == null ? -1 : s.quiz[r[4]], sc);
    s.quizN++;
    T(r[4]).best[s.email] = Math.max(T(r[4]).best[s.email] == null ? -1 : T(r[4]).best[s.email], sc);
  });
  const avg = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; };
  const students = Object.keys(studs).map(function (k) {
    const s = studs[k];
    const f = avg(s.first);
    return { name: s.name, email: s.email, group: s.group, exams: s.exams, joined: s.joined, last: iso_(s.last), days: Object.keys(s.days).length,
      week: s.week, practice: s.practice, success: f == null ? null : Math.round(f * 100), quizN: s.quizN, quiz: s.quiz };
  }).sort(function (a, b) { return (b.last || '').localeCompare(a.last || ''); });
  const weak = Object.keys(topics).map(function (id) {
    const t = topics[id];
    const f = avg(t.first), q = avg(Object.keys(t.best).map(function (k) { return t.best[k]; }));
    const score = f == null ? q : q == null ? f * 100 : (f * 100 + q) / 2;
    return { topic: id, title: titles[id] || '', practice: f == null ? null : Math.round(f * 100), tries: t.first.length,
      quiz: q == null ? null : Math.round(q), quizzed: Object.keys(t.best).length, score: score == null ? null : Math.round(score) };
  }).filter(function (t) { return t.score != null && (t.tries >= 3 || t.quizzed >= 1); })
    .sort(function (a, b) { return a.score - b.score; }).slice(0, 15);
  const comments = rows_('comment').filter(function (r) { return mine(r); }).map(function (r) {
    return { time: iso_(r[0]), name: String(r[1]), heading: String(r[5]), type: String(r[6]), text: String(r[7]), link: String(r[8]), done: r[9] === true };
  }).sort(function (a, b) { return b.time.localeCompare(a.time); }).slice(0, 60);
  return { students: students, waiting: waiting, weak: weak, titles: titles, comments: comments };
}

// הלוח האישי של סטודנט: כל הפעילות שלו מהגיליון, מכל המכשירים.
// topics: לכל נושא – תרגול (סה"כ, ניסיון ראשון: כמה ובאיזו הצלחה), בוחן (הציון הגבוה, כמה פעמים), שיעור (השלב הגבוה מתוך).
// days: הימים שבהם היה פעיל (לרצף ולמפת הפעילות). weeks: פעילות בכל שבוע, 16 שבועות אחרונים
function activity_(email) {
  const tz = 'Asia/Jerusalem';
  const day = function (t) { return Utilities.formatDate(t, tz, 'yyyy-MM-dd'); };
  const st = tabRows_(STUDENTS, STUDENTS_HEAD).filter(function (r) { return norm_(r[0]) === email; })[0];
  const topics = {}, days = {}, weeks = {};
  const T = function (id) { return topics[id] || (topics[id] = { n: 0, f: 0, fs: 0, q: null, qn: 0, ls: 0, lo: 0, last: '' }); };
  const W = function (t) { const k = weekStartKey_(t); return weeks[k] || (weeks[k] = { practice: 0, lessons: 0, quizzes: 0, days: {} }); };
  let first = null, lastVisit = null;
  const times = [];
  const mine = function (r) { return norm_(r[2]) === email && r[0] instanceof Date; };
  const touch = function (t) { times.push(t.getTime()); days[day(t)] = 1; W(t).days[day(t)] = 1; if (!first || t < first) first = t; };
  rows_('visit').forEach(function (r) { if (!mine(r)) return; touch(r[0]); if (!lastVisit || r[0] > lastVisit) lastVisit = r[0]; });
  rows_('practice').forEach(function (r) {
    if (!mine(r)) return;
    touch(r[0]); W(r[0]).practice++;
    if (!r[4]) return;
    const t = T(String(r[4]));
    t.n++;
    if (iso_(r[0]) > t.last) t.last = iso_(r[0]);
    if (r[10] === true) { t.f++; t.fs += r[8] === 'good' ? 1 : r[8] === 'partial' ? 0.5 : 0; }
  });
  rows_('lesson').forEach(function (r) {
    if (!mine(r)) return;
    touch(r[0]); W(r[0]).lessons++;
    if (!r[4]) return;
    const t = T(String(r[4]));
    const of = Number(r[7]) || 0, step = Math.min(Number(r[6]) || 0, of || 99);
    if (of) t.lo = Math.max(t.lo, of);
    t.ls = Math.max(t.ls, step);
    if (iso_(r[0]) > t.last) t.last = iso_(r[0]);
  });
  quizRows_(mine).forEach(function (r) {
    touch(r[0]); W(r[0]).quizzes++;
    if (!r[4]) return;
    const t = T(String(r[4]));
    t.q = Math.max(t.q == null ? -1 : t.q, Number(r[6]) || 0);
    t.qn++;
    if (iso_(r[0]) > t.last) t.last = iso_(r[0]);
  });
  const now = Date.now();
  const wk = [];
  for (let i = 15; i >= 0; i--) {
    const k = weekStartKey_(now - i * 7 * 864e5);
    const w = weeks[k] || { practice: 0, lessons: 0, quizzes: 0, days: {} };
    wk.push({ week: k, practice: w.practice, lessons: w.lessons, quizzes: w.quizzes, days: Object.keys(w.days).length });
  }
  Object.keys(topics).forEach(function (id) { const t = topics[id]; t.fs = Math.round(t.fs * 10) / 10; });
  return {
    login: st && st[10] instanceof Date ? iso_(st[10]) : iso_(lastVisit),
    joined: st && st[8] instanceof Date ? iso_(st[8]) : iso_(first),
    days: Object.keys(days).sort(), weeks: wk, topics: topics,
    minutes: usage_(times).minutes,
  };
}

// הגשות של בחינות התמצאות, בלי הגשה שנרשמה פעמיים (לחיצה כפולה: אותו נושא, אותו ציון ואותן טעויות בתוך 2 דקות)
const SAME_QUIZ_MS = 120e3;
function quizRows_(mine) {
  const last = {};
  return rows_('quiz').filter(mine).sort(function (a, b) { return a[0] - b[0]; }).filter(function (r) {
    const k = r[4] + '|' + r[6] + '|' + r[9], t = r[0].getTime();
    const dup = last[k] != null && t - last[k] < SAME_QUIZ_MS;
    if (!dup) last[k] = t;
    return !dup;
  });
}

// העבודה של סטודנט אחד, לשחזור באתר. רק תוצאות: בלי שם, כיתה או פרטים אחרים.
// marks: שאלה ← [זמן, הסימון האחרון, 'q' אם נענתה רק בבחינת התמצאות]. quizzes: נושא ← [זמן, ציון].
// lessons: נושא ← [השלב הרחוק, מתוך]. labs: משימה במעבדה ← good/bad. days: כמה סימונים בכל יום
function history_(email) {
  const now = Date.now();
  const marks = {}, quizzes = {}, lessons = {}, labs = {}, days = {};
  const mine = function (r) { return norm_(r[2]) === email && r[0] instanceof Date; };
  // שעון של מכשיר שמקדים לא ייצור תאריכים בעתיד
  const at = function (r) { return Math.min(r[0].getTime(), now); };
  const bump = function (t, n) { const k = Utilities.formatDate(new Date(t), 'Asia/Jerusalem', 'yyyy-MM-dd'); days[k] = (days[k] || 0) + n; };
  const put = function (id, t, res, quiz) {
    const old = marks[id];
    const onlyQuiz = quiz && (!old || old[2] === 'q');
    // הסימון המאוחר קובע. שאלה שתורגלה פעם אחת נשארת "תורגלה", גם אם אחר כך הופיעה בבחינה
    const win = !old || t >= old[0] ? [t, res] : [old[0], old[1]];
    if (onlyQuiz) win.push('q');
    marks[id] = win;
  };
  const seen = {};
  rows_('practice').forEach(function (r) {
    if (!mine(r) || !r[5]) return;
    const id = String(r[5]), res = String(r[8]), t = at(r);
    if (['good', 'partial', 'bad'].indexOf(res) < 0) return;
    const k = id + '|' + r[0].getTime() + '|' + res;
    if (seen[k]) return; // אותה תשובה שנשלחה פעמיים
    seen[k] = 1;
    if (id.indexOf('lab/') === 0) { if (labs[id] !== 'good') labs[id] = res === 'good' ? 'good' : 'bad'; return; }
    if (id.indexOf('english/') === 0) return;
    put(id, t, res, false);
    bump(t, 1);
  });
  quizRows_(mine).forEach(function (r) {
    if (!r[4]) return;
    const t = at(r), id = String(r[4]);
    (quizzes[id] = quizzes[id] || []).push([t, Number(r[6]) || 0]);
    String(r[9] || '').split(' ').filter(String).forEach(function (q) { put(q, t, 'bad', true); });
    String(r[11] || '').split(' ').filter(String).forEach(function (q) { put(q, t, 'good', true); });
    bump(t, Number(r[8]) || 0);
  });
  rows_('lesson').forEach(function (r) {
    if (!mine(r) || !r[4]) return;
    const id = String(r[4]), of = Number(r[7]) || 0, step = Math.min(Number(r[6]) || 0, of);
    if (of && (!lessons[id] || step / of > lessons[id][0] / lessons[id][1])) lessons[id] = [step, of];
  });
  return { marks: marks, quizzes: quizzes, lessons: lessons, labs: labs, days: days };
}

// להריץ פעם אחת מהעורך: רושם כמאומתים את כל המיילים שיש להם כניסה מאומתת בלשונית "כניסות"
function backfillVerified() {
  const sh = ss_().getSheetByName(SHEETS.visit.name);
  if (!sh || sh.getLastRow() < 2) return console.log('אין כניסות');
  const head = SHEETS.visit.head, iMail = head.indexOf('דוא"ל'), iOk = head.indexOf('מאומת');
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getValues();
  const seen = {};
  rows.forEach(function (r) { const m = norm_(r[iMail]); if (m && r[iOk] === true) seen[m] = 1; });
  Object.keys(seen).forEach(function (m) { if (!isVerified_(m)) markVerified_(m); });
  console.log('נרשמו כמאומתים: ' + Object.keys(seen).length);
}

// מוחק את רשימת המאומתים (למשל בתחילת שנה). אחרי זה כל סטודנט יתבקש שוב קוד פעם אחת
function resetVerified() {
  const p = PropertiesService.getScriptProperties();
  Object.keys(p.getProperties()).filter(function (k) { return k.indexOf('v:') === 0; }).forEach(function (k) { p.deleteProperty(k); });
  console.log('רשימת המאומתים נמחקה');
}

// ---------------- משוב שבועי במייל ----------------
// רץ פעם ביום (טריגר מ-setupWeekly). כל סטודנט מקבל מייל לכל היותר פעם ב-7 ימים, ורק אם:
// המייל שלו אומת, הוא היה פעיל באתר ב-28 הימים האחרונים, והוא לא ביקש להפסיק (קישור בסוף המייל).
// שומרים 20 מיילים ביום לקודי אימות. מי שלא קיבל היום בגלל המכסה – יקבל מחר.
const WEEK_MS = 7 * 864e5, ACTIVE_DAYS = 28, KEEP_FOR_CODES = 20;
const SITE_HOME = SITE + '/exam-prep-site/';

// לשונית "מועדי בחינות": המרצה ממלא תאריך לכל שאלון (אפשר כמה שורות לאותו שאלון, למשל מועד א ומועד ב).
// המייל מציג לכל סטודנט את הבחינה הקרובה מבין השאלונים שהוא תרגל בהם, וכמה ימים נשארו.
const DATES = 'מועדי בחינות';
const DATES_HEAD = ['קוד שאלון', 'שם השאלון', 'גוף', 'תאריך הבחינה', 'הערה (למשל מועד א)'];
const EXAM_LIST = [
  ['97006', 'מדע וטכנולוגיה ברכב', 'מה"ט'],
  ['97007', 'אבחון תקלות במנוע וברכב', 'מה"ט'],
  ['773701', 'מבחן מעבר', 'משרד החינוך'],
  ['737001', 'הנדסת תחבורה ט (יג)', 'משרד החינוך'],
  ['737003', 'הנדסת תחבורה ה (יד)', 'משרד החינוך'],
  ['737911', 'מערכות אוטוטק ט (יג)', 'משרד החינוך'],
  ['737913', 'מערכות אוטוטק ה (יד)', 'משרד החינוך'],
  ['737921', 'הנדסת אוטוטק ט (יג)', 'משרד החינוך'],
  ['737923', 'הנדסת אוטוטק ה (יד)', 'משרד החינוך'],
  ['737919', 'הסמכה ל־HVE03', ''],
];

// יוצר את הלשונית בפעם הראשונה, עם כל השאלונים ועמודת תאריך ריקה
function ensureDatesSheet_() {
  let sh = ss_().getSheetByName(DATES);
  if (sh) return sh;
  sh = ss_().insertSheet(DATES);
  sh.setRightToLeft(true);
  sh.getRange(1, 1, 1, DATES_HEAD.length).setValues([DATES_HEAD]).setFontWeight('bold').setBackground('#dbe8fb');
  sh.getRange(2, 1, EXAM_LIST.length, 3).setValues(EXAM_LIST);
  sh.getRange(2, 4, EXAM_LIST.length, 1).setNumberFormat('d.M.yyyy');
  sh.setFrozenRows(1);
  return sh;
}

function toDate_(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  const m = String(v || '').trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
  if (!m) return null;
  const y = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
  return new Date(y, Number(m[2]) - 1, Number(m[1]));
}

// קוד שאלון ← רשימת מועדים עתידיים, מהקרוב לרחוק
function examDates_() {
  const sh = ss_().getSheetByName(DATES);
  const out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  sh.getRange(2, 1, sh.getLastRow() - 1, DATES_HEAD.length).getValues().forEach(function (r) {
    // עמודה E: תאריך = מועד ב; טקסט אחר (למשל שעות הבחינה) = הערה
    const code = String(r[0]).trim(), d = toDate_(r[3]), b = toDate_(r[4]);
    if (!code) return;
    const base = { code: code, name: String(r[1]), body: String(r[2]) };
    const add = function (date, extra) { if (date && date >= today) (out[code] = out[code] || []).push(Object.assign({ date: date }, base, extra)); };
    if (b) {
      add(d, { note: 'מועד א', later: b >= today ? b : null });
      add(b, { note: 'מועד ב' });
    } else add(d, { note: '', time: String(r[4] || '').trim() });
  });
  Object.keys(out).forEach(function (k) { out[k].sort(function (a, b) { return a.date - b.date; }); });
  return out;
}

// הבחינה הקרובה מבין השאלונים שהסטודנט תרגל בהם
function nextExam_(s, dates) {
  let best = null;
  Object.keys(s.exams).forEach(function (code) {
    const d = (dates[code] || [])[0];
    if (d && (!best || d.date < best.date)) best = d;
  });
  if (!best) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  best.days = Math.round((best.date - today) / 864e5);
  return best;
}

function rowsOf_(kind) {
  const sh = ss_().getSheetByName(SHEETS[kind].name);
  if (!sh || sh.getLastRow() < 2) return [];
  const head = SHEETS[kind].head;
  return sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getValues().map(function (r) {
    const o = {};
    head.forEach(function (h, i) { o[h] = r[i]; });
    o.t = new Date(o['זמן']).getTime() || 0;
    o.email = norm_(o['דוא"ל']);
    return o;
  });
}

// אוסף לכל סטודנט את הפעילות של השבוע האחרון ושל השבוע שלפניו
function collectFeedback_() {
  const now = Date.now(), weekAgo = now - WEEK_MS, twoWeeks = now - 2 * WEEK_MS, active = now - ACTIVE_DAYS * 864e5;
  const titles = {}; // מזהה נושא ← שם הנושא (מתוך כותרות דפי הנושא בלשונית "לימוד")
  const S = {};
  const st = function (r) {
    if (!S[r.email]) S[r.email] = { email: r.email, name: '', last: 0, q: 0, good: 0, partial: 0, bad: 0, prevQ: 0, quizzes: [], steps: 0, weak: {}, exams: {} };
    const s = S[r.email];
    if (r['שם']) s.name = String(r['שם']);
    if (r.t > s.last) s.last = r.t;
    const code = String(r['נושא'] || '').split('/')[0];
    if (code) s.exams[code] = (s.exams[code] || 0) + 1;
    return s;
  };
  rowsOf_('lesson').forEach(function (r) {
    if (!r.email) return;
    if (r['נושא'] && r['כותרת']) titles[r['נושא']] = String(r['כותרת']);
    const s = st(r);
    if (r.t >= weekAgo) s.steps++;
  });
  rowsOf_('practice').forEach(function (r) {
    if (!r.email) return;
    const s = st(r);
    if (r.t >= weekAgo) {
      s.q++;
      const res = String(r['תוצאה']);
      if (res === 'good') s.good++;
      else if (res === 'partial') s.partial++;
      else if (res === 'bad') s.bad++;
      if (res === 'bad' || res === 'partial') s.weak[r['נושא']] = (s.weak[r['נושא']] || 0) + (res === 'bad' ? 2 : 1);
    } else if (r.t >= twoWeeks) s.prevQ++;
  });
  rowsOf_('quiz').forEach(function (r) {
    if (!r.email) return;
    const s = st(r);
    if (r.t >= weekAgo) {
      const score = Number(r['ציון']) || 0;
      s.quizzes.push({ topic: r['נושא'], score: score });
      if (score < 75) s.weak[r['נושא']] = (s.weak[r['נושא']] || 0) + 2;
    }
  });
  const dates = examDates_();
  const plans = plansByEmail_();
  return Object.keys(S).map(function (k) { return S[k]; }).filter(function (s) { return s.last >= active; }).map(function (s) {
    s.next = nextExam_(s, dates);
    // יש תוכנית: הבחינה במייל היא מהתוכנית, ומתווסף היעד השבועי
    const pl = plans[s.email];
    if (pl) {
      const n = planNext_(pl.plan);
      s.goal = Number(pl.row['יעד שבועי']) || 0;
      if (n) s.next = { code: n.code, name: n.name, body: '', note: n.sitting && n.sitting !== 'אחר' ? 'מועד ' + n.sitting : '', date: new Date(n.date + 'T00:00:00'), days: n.days };
    }
    s.weakList = Object.keys(s.weak).filter(String).sort(function (a, b) { return s.weak[b] - s.weak[a]; }).slice(0, 3)
      .map(function (id) { return { id: id, title: titles[id] || id }; });
    return s;
  });
}

function esc_(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// בונה את המייל לסטודנט אחד
function feedbackMail_(s) {
  const first = esc_((s.name || '').trim().split(/\s+/)[0] || 'שלום');
  const pct = s.q ? Math.round((s.good / s.q) * 100) : 0;
  const avgQuiz = s.quizzes.length ? Math.round(s.quizzes.reduce(function (a, b) { return a + b.score; }, 0) / s.quizzes.length) : 0;
  let opening, tip;
  if (!s.q && !s.quizzes.length && !s.steps) {
    opening = 'השבוע לא תרגלת באתר. זה בסדר – כל אחד צריך הפסקה לפעמים. אבל הבחינות מתקרבות, ו־15 דקות ביום עושות הבדל גדול.';
    tip = 'הצעה לשבוע הקרוב: בחרו נושא אחד, קראו את הסיכום ופתרו 5 שאלות. רק זה.';
  } else if (s.q >= 40 || s.quizzes.length >= 3) {
    opening = 'שבוע מצוין! תרגלת הרבה, וזה בדיוק מה שמביא להצלחה בבחינה.';
    tip = 'כדי להפיק את המקסימום: חזרו על השאלות שסימנתם "לא הצלחתי", ונסו בחינת התמצאות בנושא שעוד לא ניסיתם.';
  } else {
    opening = 'יפה שתרגלת השבוע. כל שאלה שפתרת מקרבת אותך לבחינה.';
    tip = 'הצעה לשבוע הקרוב: קצת כל יום עדיף על הרבה ביום אחד. נסו להגיע ל־10 שאלות ביום.';
  }
  let trend = '';
  if (s.q && s.prevQ) trend = s.q > s.prevQ ? ' (יותר מהשבוע הקודם 👏)' : s.q < s.prevQ ? ' (פחות מהשבוע הקודם)' : '';
  const row = function (label, value) { return '<tr><td style="padding:6px 10px;border-bottom:1px solid #e5e7eb">' + label + '</td><td style="padding:6px 10px;border-bottom:1px solid #e5e7eb;font-weight:bold">' + value + '</td></tr>'; };
  let stats = '';
  if (s.q || s.quizzes.length || s.steps) {
    stats = '<table style="border-collapse:collapse;margin:12px 0;font-size:15px">' +
      row('שאלות שתרגלת', s.q + trend) +
      (s.q ? row('הצלחתי / חלקית / לא הצלחתי', s.good + ' / ' + s.partial + ' / ' + s.bad + ' (' + pct + '% הצלחה)') : '') +
      (s.quizzes.length ? row('בחינות התמצאות', s.quizzes.length + ', ציון ממוצע ' + avgQuiz) : '') +
      (s.steps ? row('שלבים בשיעורים', s.steps) : '') +
      '</table>';
  }
  let exam = '', examText = '';
  if (s.next) {
    const n = s.next, when = Utilities.formatDate(n.date, 'Asia/Jerusalem', 'd.M.yyyy');
    const left = n.days === 0 ? 'היום!' : n.days === 1 ? 'מחר!' : 'עוד ' + n.days + ' ימים';
    const push = n.days <= 14 ? 'זה הזמן לחזרה ממוקדת: בחינה מלאה מהשנים הקודמות, ובדיקה מול הפתרון.'
      : n.days <= 45 ? 'כדאי לבנות לוח זמנים: כמה נושאים בכל שבוע, ובחינה מלאה אחת לפני הסוף.'
      : 'יש עוד זמן, וזה בדיוק היתרון: מי שמתרגל קצת כל שבוע מגיע רגוע.';
    exam = '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px 14px;margin:14px 0">' +
      '<div style="font-size:14px;color:#1e3a8a">📅 הבחינה הקרובה שלך' + (n.body ? ' (' + esc_(n.body) + ')' : '') + '</div>' +
      '<div style="font-size:18px;font-weight:bold;margin:4px 0">' + esc_(n.name) + ' – שאלון ' + esc_(n.code) + (n.note ? ', ' + esc_(n.note) : '') + '</div>' +
      '<div>' + when + (n.time ? ', ' + esc_(n.time) : '') + ' · <b style="color:#b91c1c">' + left + '</b></div>' +
      (n.later ? '<div style="font-size:14px;color:#475569">מועד ב: ' + Utilities.formatDate(n.later, 'Asia/Jerusalem', 'd.M.yyyy') + '</div>' : '') +
      '<div style="margin-top:6px;font-size:15px">' + push + '</div></div>';
    examText = 'הבחינה הקרובה שלך: ' + n.name + ' (שאלון ' + n.code + ') ב־' + when + ', ' + left + '\n';
  }
  let goalHtml = '', goalText = '';
  if (s.goal) {
    const daily = Math.ceil(s.goal / 6);
    const nextWeek = s.q >= s.goal ? 'עמדת ביעד! בשבוע הבא אותו קצב: ' + s.goal + ' שאלות, בערך ' + daily + ' ביום.'
      : 'בשבוע הבא היעד הוא ' + s.goal + ' שאלות, בערך ' + daily + ' ביום. המשימה של כל יום מחכה ב"המסלול שלי".';
    goalHtml = '<p style="margin:12px 0 4px"><b>היעד השבועי: ' + s.q + ' מתוך ' + s.goal + '</b></p><p style="margin:0 0 12px">' + nextWeek + '</p>';
    goalText = 'היעד השבועי: ' + s.q + ' מתוך ' + s.goal + '. ' + nextWeek + '\n';
  }
  let weak = '';
  if (s.weakList.length) {
    weak = '<p style="margin:16px 0 6px"><b>נושאים שכדאי לחזק:</b></p><ul style="margin:0;padding-right:20px">' +
      s.weakList.map(function (w) { return '<li><a href="' + SITE_HOME + 'topic/' + encodeURI(w.id) + '/">' + esc_(w.title) + '</a></li>'; }).join('') + '</ul>';
  }
  const unsub = ScriptApp.getService().getUrl() + '?unsub=' + encodeURIComponent(s.email) + '&sig=' + sign_('unsub|' + s.email);
  const html = '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#0f172a;max-width:560px">' +
    '<p>היי ' + first + ',</p>' + exam + '<p>' + opening + '</p>' + goalHtml + stats + weak +
    '<p style="margin-top:16px">' + tip + '</p>' +
    '<p style="margin:20px 0"><a href="' + SITE_HOME + '" style="background:#1d4ed8;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:bold">להמשך התרגול באתר</a></p>' +
    '<p>בהצלחה! 💪<br>מוטיטק – הדרך הבטוחה להצלחה</p>' +
    '<p style="font-size:12px;color:#64748b;margin-top:24px">המייל נשלח פעם בשבוע לסטודנטים שמתרגלים באתר. <a href="' + unsub + '" style="color:#64748b">להפסקת המיילים</a></p></div>';
  const text = 'היי ' + first + ',\n' + opening + '\nשאלות השבוע: ' + s.q + '. ' + tip + '\n' + SITE_HOME + '\nלהפסקת המיילים: ' + unsub;
  let subject = s.q || s.quizzes.length ? 'המשוב השבועי שלך במוטיטק: ' + s.q + ' שאלות השבוע' : 'מתגעגעים אליך במוטיטק 👋';
  if (s.next && s.next.days <= 60) subject += ' · ' + (s.next.days <= 1 ? 'הבחינה כבר כאן' : 'עוד ' + s.next.days + ' ימים לבחינה');
  return { subject: subject, html: html, text: examText + goalText + text };
}

// הטריגר היומי
function weeklyFeedback() {
  const p = PropertiesService.getScriptProperties();
  const now = Date.now();
  let sent = 0, skipped = 0;
  collectFeedback_().forEach(function (s) {
    if (!isVerified_(s.email) || p.getProperty('u:' + s.email) !== null) return;
    if (now - Number(p.getProperty('w:' + s.email) || 0) < WEEK_MS - 3600e3) return;
    if (MailApp.getRemainingDailyQuota() <= KEEP_FOR_CODES) { skipped++; return; }
    const m = feedbackMail_(s);
    MailApp.sendEmail({ to: s.email, name: 'מוטיטק', subject: m.subject, body: m.text, htmlBody: m.html });
    p.setProperty('w:' + s.email, String(now));
    sent++;
  });
  console.log('נשלחו: ' + sent + (skipped ? ', נדחו למחר בגלל המכסה: ' + skipped : ''));
}

// בדיקה מהעורך: שולח אליך (לבעל הסקריפט) דוגמה של המייל, לפי הנתונים של הסטודנט הפעיל ביותר השבוע. לא שולח לסטודנטים
function testWeeklyFeedback() {
  ensureDatesSheet_();
  const list = collectFeedback_().sort(function (a, b) { return b.q - a.q; });
  const me = Session.getEffectiveUser().getEmail();
  if (!list.length) return console.log('אין סטודנטים פעילים ב-' + ACTIVE_DAYS + ' הימים האחרונים');
  const m = feedbackMail_(list[0]);
  MailApp.sendEmail({ to: me, name: 'מוטיטק (בדיקה)', subject: '[בדיקה] ' + m.subject, body: m.text, htmlBody: m.html });
  console.log('נשלחה דוגמה אל ' + me + '. סטודנטים שיקבלו מייל: ' + list.filter(function (s) { return isVerified_(s.email); }).length);
}

// להריץ פעם אחת מהעורך כדי להפעיל את המשוב השבועי (טריגר יומי ב-17:00). כדי לעצור: stopWeekly
function setupWeekly() {
  ensureDatesSheet_();
  stopWeekly();
  ScriptApp.newTrigger('weeklyFeedback').timeBased().everyDays(1).atHour(17).create();
  console.log('המשוב השבועי הופעל');
}
function stopWeekly() {
  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === 'weeklyFeedback'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
}

// בדיקה מהעורך: מראה כמה מיילים נשארו היום (לא שולח כלום)
function checkMail() {
  console.log('מיילים שנשארו היום: ' + MailApp.getRemainingDailyQuota());
}

// בדיקה מהדפדפן: פתיחת כתובת ה-/exec צריכה להחזיר "ok"
// עם ?unsub=<email>&sig=<חתימה>: הסרה מהמשוב השבועי (הקישור בסוף כל מייל)
function doGet(e) {
  const q = (e && e.parameter) || {};
  if (q.unsub) {
    const email = norm_(q.unsub);
    const ok = q.sig === sign_('unsub|' + email);
    if (ok) PropertiesService.getScriptProperties().setProperty('u:' + email, String(Date.now()));
    return HtmlService.createHtmlOutput('<div dir="rtl" style="font-family:Arial;font-size:18px;padding:24px">' +
      (ok ? 'הוסרת מרשימת המשוב השבועי. אפשר להמשיך לתרגל באתר כרגיל.' : 'הקישור לא תקין.') + '</div>');
  }
  // ?a=dates: מועדי הבחינות מהלשונית "מועדי בחינות", לאתר (התוכנית האישית ואשף "הבחינה שלי")
  if (q.a === 'dates') {
    const all = examDates_(), out = {};
    Object.keys(all).forEach(function (code) {
      out[code] = all[code].map(function (d) {
        return { date: Utilities.formatDate(d.date, 'Asia/Jerusalem', 'yyyy-MM-dd'), label: d.note || d.time || '', name: d.name };
      });
    });
    return json_({ ok: true, dates: out });
  }
  // ?a=pgroups: קבוצות פרויקט הגמר שמוצגות לסטודנטים (לוח זמנים ותנאי ההתחייבות, בלי פרטים אישיים)
  if (q.a === 'pgroups') return json_({ ok: true, groups: pgroups_(false) });
  // ?a=board&code=XXXX: טבלת כיתה. רק מי שהסכים בתוכנית האחרונה שלו: שם פרטי ושבועות שהושלמו, בלי מיילים ובלי ציונים
  if (q.a === 'board') {
    const code = String(q.code || '').trim();
    const list = planStats_().filter(function (p) { return p.board && p.codes.indexOf(code) >= 0; })
      .map(function (p) { return { name: String(p.name || '').trim().split(/\s+/)[0], weeks: p.weeksDone }; });
    return json_({ ok: true, list: list });
  }
  return ContentService.createTextOutput('ok');
}

// להריץ פעם אחת מהעורך: יוצר את הלשוניות, בונה דוחות ומפעיל רענון אוטומטי כל 30 דקות
function setup() {
  Object.keys(SHEETS).forEach(function (k) {
    const sh = sheet_(k), head = SHEETS[k].head;
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#dbe8fb');
  });
  if (!ss_().getSheetByName(ALLOW)) {
    const sh = ss_().insertSheet(ALLOW);
    sh.setRightToLeft(true);
    sh.getRange(1, 1, 1, 2).setValues([['דוא"ל', 'הערה']]).setFontWeight('bold').setBackground('#dbe8fb');
    sh.getRange(2, 2).setValue('ריק = כל אחד יכול לקבל קוד. כתובת אחת בכל שורה בעמודה A = רק הכתובות האלה.');
  }
  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === 'buildReports'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('buildReports').timeBased().everyMinutes(30).create();
  const old = ss_().getSheetByName('סטודנטים'); // הגרסה הקודמת של הסיכום, הוחלפה ב"דוח סטודנטים"
  if (old) old.setName('סטודנטים (ישן)');
  buildReports();
}

// ---------------- תוכנית אישית ----------------
// לעדכן יחד עם PLAN ב-src/data/learning.ts באתר
const PLAN_SERVER = { behindRatio: 0.6, inactiveDays: 7 };
const EXAM_NAME = {};
EXAM_LIST.forEach(function (r) { EXAM_NAME[r[0]] = r[1]; });

// התוכנית האחרונה של כל סטודנט: דוא"ל ← { row, plan }
function plansByEmail_() {
  const out = {};
  rowsOf_('plan').forEach(function (r) {
    if (!r.email) return;
    let p = null;
    try { p = JSON.parse(String(r['נתוני תוכנית'] || '')); } catch (e) { p = null; }
    if (!p || !p.exams) return;
    if (!out[r.email] || r.t >= out[r.email].row.t) out[r.email] = { row: r, plan: p };
  });
  return out;
}
function lastPlan_(email) {
  const x = plansByEmail_()[norm_(email)];
  return x ? x.plan : null;
}
const tzKey_ = function (t) { return Utilities.formatDate(new Date(t), 'Asia/Jerusalem', 'yyyy-MM-dd'); };
// יום ראשון של השבוע (שעון ישראל) של היום
function weekStartKey_(t) {
  const k = tzKey_(t);
  const d = new Date(k + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.toISOString().slice(0, 10);
}
// הבחינה הקרובה מתוך התוכנית
function planNext_(plan) {
  const today = tzKey_(Date.now());
  const list = (plan.exams || []).filter(function (e) { return e.date && e.date >= today; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  if (!list.length) return null;
  const e = list[0];
  const days = Math.round((Date.parse(e.date + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 864e5);
  return { code: e.code, name: EXAM_NAME[e.code] || e.code, date: e.date, sitting: e.sitting, days: days };
}

// לכל סטודנט עם תוכנית: התרגול השבוע, ב-7 הימים האחרונים, שבועות שעמד ביעד, הצלחה בניסיון ראשון, נושאים חלשים ומצב
function planStats_() {
  const plans = plansByEmail_();
  const me = norm_(Session.getEffectiveUser().getEmail());
  const now = Date.now(), weekKey = weekStartKey_(now), weekAgo = now - WEEK_MS;
  const per = {}; // דוא"ל ← מונים
  const P = function (email) { return per[email] || (per[email] = { byDay: {}, week: 0, last7: 0, first: [], weak: {}, last: 0 }); };
  rowsOf_('practice').forEach(function (r) {
    if (!plans[r.email]) return;
    const x = P(r.email), k = tzKey_(r.t);
    x.byDay[k] = (x.byDay[k] || 0) + 1;
    if (k >= weekKey) x.week++;
    if (r.t >= weekAgo) {
      x.last7++;
      const res = String(r['תוצאה']);
      if (res === 'bad' || res === 'partial') x.weak[r['נושא']] = (x.weak[r['נושא']] || 0) + (res === 'bad' ? 2 : 1);
    }
    if (r['ניסיון ראשון'] === true) x.first.push(r['תוצאה'] === 'good' ? 1 : r['תוצאה'] === 'partial' ? 0.5 : 0);
    if (r.t > x.last) x.last = r.t;
  });
  rowsOf_('quiz').forEach(function (r) {
    if (!plans[r.email]) return;
    const x = P(r.email);
    if (r.t >= weekAgo && (Number(r['ציון']) || 0) < 75) x.weak[r['נושא']] = (x.weak[r['נושא']] || 0) + 2;
    if (r.t > x.last) x.last = r.t;
  });
  rowsOf_('visit').forEach(function (r) {
    if (!plans[r.email]) return;
    const x = P(r.email);
    if (r.t > x.last) x.last = r.t;
  });
  return Object.keys(plans).filter(function (e) { return e !== me; }).map(function (email) {
    const pr = plans[email], x = P(email), goal = Number(pr.row['יעד שבועי']) || 0;
    // שבועות מלאים מאז יצירת התוכנית שבהם עמד ביעד
    let weeksDone = 0;
    const start = new Date(weekStartKey_(pr.plan.created || pr.row.t) + 'T12:00:00Z');
    for (let w = start; w.toISOString().slice(0, 10) < weekKey; w.setUTCDate(w.getUTCDate() + 7)) {
      let sum = 0;
      for (let i = 0; i < 7; i++) { const d = new Date(w); d.setUTCDate(d.getUTCDate() + i); sum += x.byDay[d.toISOString().slice(0, 10)] || 0; }
      if (goal && sum >= goal) weeksDone++;
    }
    const inactive = !x.last || now - x.last > PLAN_SERVER.inactiveDays * 864e5;
    const status = inactive ? 'לא פעיל' : x.last7 < PLAN_SERVER.behindRatio * goal ? 'מאחר' : 'במסלול';
    const first = x.first.length ? x.first.reduce(function (a, b) { return a + b; }, 0) / x.first.length : null;
    return {
      email: email, name: pr.row['שם'], group: pr.row['כיתה'], plan: pr.plan, codes: (pr.plan.exams || []).map(function (e) { return e.code; }),
      sitting: pr.row['מועד'], next: planNext_(pr.plan), goal: goal, week: x.week, last7: x.last7, weeksDone: weeksDone,
      first: first, weak: Object.keys(x.weak).filter(String).sort(function (a, b) { return x.weak[b] - x.weak[a]; }).slice(0, 3),
      last: x.last ? new Date(x.last) : '', status: status, board: !!pr.plan.board,
    };
  });
}

// לשונית "מעקב תוכניות" (נבנית מ-buildReports)
function planReport_(titleOf) {
  const order = { 'לא פעיל': 0, 'מאחר': 1, 'במסלול': 2 };
  const list = planStats_().sort(function (a, b) { return order[a.status] - order[b.status] || (a.next ? a.next.days : 999) - (b.next ? b.next.days : 999); });
  const rows = list.map(function (p) {
    return [p.status, p.name, p.group, p.codes.join(', '), p.sitting, p.next ? p.next.days : 'עברה', p.week + ' / ' + p.goal, p.weeksDone,
      pct100_(p.first), p.weak.map(titleOf).join(' · '), p.last];
  });
  const head = ['מצב', 'שם', 'כיתה', 'שאלון', 'מועד', 'ימים לבחינה', 'השבוע (נעשה / יעד)', 'שבועות שהושלמו', 'הצלחה בניסיון ראשון %', '3 נושאים חלשים', 'כניסה אחרונה'];
  const sh = writeTable_('מעקב תוכניות', head, rows, {
    index: 0, frozenCols: 2, scoreCols: [9],
    note: 'סטודנטים עם תוכנית אישית. מאחר = ב־7 הימים האחרונים פחות מ־' + Math.round(PLAN_SERVER.behindRatio * 100) + '% מהיעד השבועי. לא פעיל = בלי פעילות ' + PLAN_SERVER.inactiveDays + ' ימים. עודכן: ' + Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'dd/MM HH:mm'),
  });
  if (rows.length) {
    const color = { 'לא פעיל': '#f3f4f6', 'מאחר': '#fde2e2', 'במסלול': '#dcfce7' };
    sh.getRange(3, 1, rows.length, 1).setBackgrounds(rows.map(function (r) { return [color[r[0]]]; })).setFontWeight('bold');
  }
  // סיכום לכל שאלון
  const by = {};
  list.forEach(function (p) {
    p.codes.forEach(function (c) {
      const x = by[c] || (by[c] = { n: 0, ok: 0, behind: 0, off: 0 });
      x.n++;
      if (p.status === 'במסלול') x.ok++; else if (p.status === 'מאחר') x.behind++; else x.off++;
    });
  });
  const sum = Object.keys(by).sort().map(function (c) { const x = by[c]; return [c, EXAM_NAME[c] || '', x.n, x.ok, x.behind, x.off]; });
  if (sum.length) {
    const r0 = rows.length + 4;
    sh.getRange(r0, 1, 1, 6).setValues([['שאלון', 'שם', 'סטודנטים עם תוכנית', 'במסלול', 'מאחרים', 'לא פעילים']]).setFontWeight('bold').setBackground('#dbe8fb');
    sh.getRange(r0 + 1, 1, sum.length, 6).setValues(sum);
  }
}

// ---------------- דוחות למרצה ----------------

// זמן למידה משוער מתוך זמני הפעולות: פער של עד USAGE_IDLE דקות בין שתי פעולות נספר כזמן למידה,
// פער גדול יותר פותח ביקור חדש. לכל ביקור נוספת דקה (הקריאה אחרי הפעולה האחרונה).
const USAGE_IDLE = 15;
function usage_(times) {
  const a = times.filter(function (x) { return x > 0; }).sort(function (x, y) { return x - y; });
  let ms = 0, visits = 0;
  for (let i = 0; i < a.length; i++) {
    const gap = i ? a[i] - a[i - 1] : Infinity;
    if (gap <= USAGE_IDLE * 6e4) ms += gap; else { visits++; ms += 6e4; }
  }
  return { minutes: Math.round(ms / 6e4), visits: visits };
}

function rows_(kind) {
  const sh = ss_().getSheetByName(SHEETS[kind].name);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, SHEETS[kind].head.length).getValues();
}

// מזהה סטודנט: הדוא"ל, ואם אין – השם
function key_(r) {
  return String(r[2] || r[1] || '').trim().toLowerCase();
}

function writeTable_(name, head, data, opts) {
  opts = opts || {};
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name, opts.index || 0);
  const flt = sh.getFilter();
  if (flt) flt.remove();
  sh.clear();
  sh.clearConditionalFormatRules();
  sh.setRightToLeft(true);
  const note = opts.note ? [[opts.note].concat(new Array(head.length - 1).fill(''))] : [];
  const all = note.concat([head]).concat(data);
  sh.getRange(1, 1, all.length, head.length).setValues(all);
  const hr = note.length + 1;
  if (note.length) sh.getRange(1, 1).setFontColor('#5a6579').setFontStyle('italic');
  sh.getRange(hr, 1, 1, head.length).setFontWeight('bold').setBackground('#dbe8fb').setWrap(true).setVerticalAlignment('middle');
  sh.setFrozenRows(hr);
  if (opts.frozenCols) sh.setFrozenColumns(opts.frozenCols);
  if (data.length && opts.scoreCols) {
    const rules = opts.scoreCols.map(function (c) {
      return SpreadsheetApp.newConditionalFormatRule()
        .setGradientMinpointWithValue('#f8d7d7', SpreadsheetApp.InterpolationType.NUMBER, '40')
        .setGradientMidpointWithValue('#fff4cc', SpreadsheetApp.InterpolationType.NUMBER, '70')
        .setGradientMaxpointWithValue('#cdeccf', SpreadsheetApp.InterpolationType.NUMBER, '100')
        .setRanges([sh.getRange(hr + 1, c, data.length, opts.scoreSpan || 1)])
        .build();
    });
    sh.setConditionalFormatRules(rules);
  }
  if (data.length) sh.getRange(hr, 1, data.length + 1, head.length).createFilter();
  sh.autoResizeColumns(1, head.length);
  return sh;
}

function pct100_(x) {
  return x == null ? "" : Math.round(x * 100);
}

function pct_(x) {
  return x == null || isNaN(x) ? '' : Math.round(x);
}

function buildReports() {
  // עמודת הזמן בגיליונות הפעילות: תאריך ושעה (ולא תאריך בלבד)
  ['visit', 'quiz', 'comment', 'practice', 'lesson', 'plan'].forEach(function (k) {
    const sh = ss_().getSheetByName(SHEETS[k].name);
    if (sh && sh.getRange(2, 1).getNumberFormat() !== 'dd/MM/yyyy HH:mm') sh.getRange('A2:A').setNumberFormat('dd/MM/yyyy HH:mm');
  });
  const visits = rows_('visit');
  const quizzes = rows_('quiz');
  const practice = rows_('practice');
  const lessons = rows_('lesson');
  const tz = Session.getScriptTimeZone();
  const day = function (d) { return Utilities.formatDate(new Date(d), tz, 'yyyy-MM-dd'); };

  const students = {}; // key → פרטים ומונים
  const S = function (r) {
    const k = key_(r);
    if (!k) return null;
    if (!students[k]) students[k] = { name: r[1], email: r[2], group: r[3], last: null, days: {}, times: [], views: 0, lessons: {}, first: [], quiz: {}, quizN: 0, lastQuiz: null };
    const s = students[k];
    s.name = r[1] || s.name;
    s.group = r[3] || s.group;
    if (!s.last || r[0] > s.last) s.last = r[0];
    s.days[day(r[0])] = 1;
    if (r[0] instanceof Date) s.times.push(r[0].getTime());
    return s;
  };
  const titles = {}; // נושא → כותרת
  const topics = {}; // נושא → מונים
  const T = function (id) {
    if (!topics[id]) topics[id] = { started: {}, finished: {}, practiced: {}, first: [], quizBest: {}, quizN: 0 };
    return topics[id];
  };

  visits.forEach(function (r) {
    const s = S(r);
    if (s) s.views++;
  });

  lessons.forEach(function (r) {
    const s = S(r);
    const id = r[4];
    if (!s || !id) return;
    titles[id] = titles[id] || r[5];
    const l = s.lessons[id] || (s.lessons[id] = { step: 0, of: r[7] });
    l.step = Math.max(l.step, r[6]);
    l.of = r[7] || l.of;
    const t = T(id);
    t.started[key_(r)] = 1;
    if (l.of && l.step >= l.of) t.finished[key_(r)] = 1;
  });

  const qstat = {}; // שאלה → ניסיונות ראשונים
  practice.forEach(function (r) {
    const s = S(r);
    const id = r[4];
    if (!s || !id) return;
    T(id).practiced[key_(r)] = 1;
    if (r[10] !== true) return; // רק ניסיון ראשון נכנס לאחוז ההצלחה
    const v = r[8] === 'good' ? 1 : r[8] === 'partial' ? 0.5 : 0;
    s.first.push(v);
    T(id).first.push(v);
    const q = qstat[r[5]] || (qstat[r[5]] = { title: r[6], topic: id, n: 0, wrong: 0 });
    q.n++;
    if (v < 1) q.wrong++;
  });

  quizzes.forEach(function (r) {
    const s = S(r);
    const id = r[4];
    if (!s || !id) return;
    titles[id] = titles[id] || String(r[5]).replace(/^בחינת התמצאות:\s*/, '');
    const score = Number(r[6]) || 0;
    s.quiz[id] = Math.max(s.quiz[id] == null ? -1 : s.quiz[id], score);
    s.quizN++;
    if (!s.lastQuiz || r[0] >= s.lastQuiz.t) s.lastQuiz = { t: r[0], score: score };
    const t = T(id);
    t.quizN++;
    t.quizBest[key_(r)] = Math.max(t.quizBest[key_(r)] == null ? -1 : t.quizBest[key_(r)], score);
  });

  const avg = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; };
  const vals = function (o) { return Object.keys(o).map(function (k) { return o[k]; }); };
  const titleOf = function (id) { return titles[id] || id; };
  const keys = Object.keys(students).sort(function (a, b) { return students[b].last - students[a].last; });

  // ---- דוח סטודנטים ----
  const tot = { users: 0, visits: 0, minutes: 0 };
  const stuRows = keys.map(function (k) {
    const s = students[k];
    const ls = vals(s.lessons);
    const done = ls.filter(function (l) { return l.of && l.step >= l.of; }).length;
    const best = vals(s.quiz);
    let weak = '';
    Object.keys(s.quiz).forEach(function (id) { if (!weak || s.quiz[id] < s.quiz[weak]) weak = id; });
    const u = usage_(s.times);
    tot.users++; tot.visits += u.visits; tot.minutes += u.minutes;
    return [
      s.name, s.email, s.group, s.last, Object.keys(s.days).length, u.visits, Math.round(u.minutes / 6) / 10, s.views,
      ls.length, done, s.first.length, pct100_(avg(s.first)),
      s.quizN, pct_(avg(best)), s.lastQuiz ? s.lastQuiz.score : '', weak && s.quiz[weak] < 70 ? titleOf(weak) + ' (' + s.quiz[weak] + ')' : '',
    ];
  });
  writeTable_('דוח סטודנטים',
    ['שם', 'דוא"ל', 'כיתה', 'פעילות אחרונה', 'ימי פעילות', 'ביקורים', 'שעות למידה (משוער)', 'צפיות בדפים', 'נושאים שהתחילו ללמוד', 'נושאים שסיימו ללמוד', 'שאלות תרגול', 'הצלחה בתרגול %', 'בחינות שנעשו', 'ממוצע בחינות (הגבוה בכל נושא)', 'ציון אחרון', 'נושא לחיזוק (מתחת ל־70)'],
    stuRows,
    { index: 0, note: 'מתעדכן אוטומטית כל 30 דקות. עודכן: ' + Utilities.formatDate(new Date(), tz, 'dd/MM HH:mm') + '. הצלחה בתרגול = ניסיון ראשון בכל שאלה (חלקית = חצי). סה"כ: ' + tot.users + ' משתמשים, ' + tot.visits + ' ביקורים, כ־' + Math.round(tot.minutes / 60) + ' שעות למידה (משוער: ביקור נגמר אחרי ' + USAGE_IDLE + ' דקות בלי פעולה).', frozenCols: 1, scoreCols: [12, 14, 15] });

  // ---- דוח נושאים ----
  const topRows = Object.keys(topics).sort().map(function (id) {
    const t = topics[id];
    const best = vals(t.quizBest);
    return [id, titleOf(id), Object.keys(t.started).length, Object.keys(t.finished).length, Object.keys(t.practiced).length,
      pct100_(avg(t.first)), best.length, pct_(avg(best)), t.quizN];
  });
  writeTable_('דוח נושאים',
    ['נושא', 'כותרת', 'התחילו ללמוד', 'סיימו ללמוד', 'תרגלו', 'הצלחה בתרגול %', 'עשו בחינה', 'ממוצע בחינה (הגבוה לכל סטודנט)', 'מספר בחינות'],
    topRows,
    { index: 1, note: 'לפי נושא: כמה סטודנטים למדו, תרגלו ונבחנו, ואיך הלך להם.', scoreCols: [6, 8] });

  // ---- מפת ציונים: סטודנט × נושא ----
  const tids = Object.keys(topics).filter(function (id) { return vals(topics[id].quizBest).length || Object.keys(topics[id].started).length; }).sort();
  const mapRows = keys.map(function (k) {
    const s = students[k];
    return [s.name, s.group].concat(tids.map(function (id) {
      if (s.quiz[id] != null) return s.quiz[id];
      const l = s.lessons[id];
      return l ? '📖 ' + l.step + '/' + l.of : '';
    }));
  });
  if (tids.length) {
    writeTable_('מפת ציונים', ['שם', 'כיתה'].concat(tids.map(titleOf)), mapRows,
      { index: 2, note: 'מספר = הציון הגבוה בבחינת ההתמצאות. 📖 = עדיין לומד (שלב מתוך סה"כ). ריק = לא התחיל.', frozenCols: 2, scoreCols: [3], scoreSpan: tids.length });
  }

  // ---- שאלות קשות ----
  const hard = Object.keys(qstat)
    .map(function (id) { const q = qstat[id]; return [titleOf(q.topic), q.title, id, q.n, pct_((q.wrong / q.n) * 100)]; })
    .filter(function (r) { return r[3] >= 3; })
    .sort(function (a, b) { return b[4] - a[4] || b[3] - a[3]; })
    .slice(0, 60);
  writeTable_('שאלות קשות', ['נושא', 'שאלה', 'מזהה', 'ניסיונות ראשונים', 'טעו %'], hard,
    { index: 3, note: 'שאלות שלפחות 3 סטודנטים ניסו, לפי אחוז הטעויות בניסיון הראשון. שווה לחזור עליהן בכיתה.' });

  // ---- מעקב תוכניות ----
  planReport_(titleOf);
}

// ---------------- פרויקט גמר: קבוצות ולוחות זמנים ----------------
// הלשונית "קבוצות פרויקט" נערכת מהמסך /admin/project/ באתר. סטודנטים קוראים ממנה (?a=pgroups) רק קבוצות שמסומנות "מוצג".
// הכניסה למסך: קוד חד־פעמי שנשלח תמיד למייל של בעל הסקריפט (Session.getEffectiveUser), כך שאף מייל לא כתוב בקוד האתר.
const PGROUPS = 'קבוצות פרויקט';
const PGROUPS_HEAD = ['מזהה', 'שם הקבוצה', 'סוג', 'הגשה סופית', 'מוצג לסטודנטים', 'עודכן', 'נתונים'];


function owner_() {
  return norm_(Session.getEffectiveUser().getEmail());
}
function pgSheet_() {
  let sh = ss_().getSheetByName(PGROUPS);
  if (sh) return sh;
  sh = ss_().insertSheet(PGROUPS);
  sh.setRightToLeft(true);
  sh.getRange(1, 1, 1, PGROUPS_HEAD.length).setValues([PGROUPS_HEAD]).setFontWeight('bold').setBackground('#dbe8fb');
  sh.setFrozenRows(1);
  return sh;
}
function pgroups_(all) {
  const sh = pgSheet_();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, PGROUPS_HEAD.length).getValues()
    .map(function (r) { try { return JSON.parse(r[6]); } catch (e) { return null; } })
    .filter(function (g) { return g && g.id && (all || g.active); });
}
const ISO_ = /^\d{4}-\d{2}-\d{2}$/;
function cleanGroup_(g) {
  g = g || {};
  const d = function (v) { v = String(v || ''); return ISO_.test(v) ? v : ''; };
  return {
    id: /^[a-z0-9]{6,40}$/.test(String(g.id || '')) ? String(g.id) : rand_().slice(0, 12),
    name: clip_(g.name, 80) || 'קבוצה',
    type: g.type === 'practicum' ? 'practicum' : 'college',
    active: !!g.active,
    college: clip_(g.college, 80), head: clip_(g.head, 60), coord: clip_(g.coord, 60),
    fee: Math.max(0, Math.min(100000, Number(g.fee) || 0)),
    milestones: (Array.isArray(g.milestones) ? g.milestones : []).slice(0, 25)
      .map(function (m) { return { t: clip_(m && m.t, 200), d: d(m && m.d) }; })
      .filter(function (m) { return m.t; }),
    final: d(g.final), internal: d(g.internal), external: d(g.external),
  };
}
// כניסת מנהל: סיסמה (נשמרת כ-hash, כמו של מרצים). המכשיר זוכר את הכניסה שנה, עד שמתנתקים.
// בפעם הראשונה, או כששכחת: קישור לקביעת סיסמה נשלח למייל של בעל האתר (החשבון שמריץ את ה-Apps Script)
function adminTokOk_(t) {
  return staffTokOk_('admin', owner_(), t);
}
function adminToken_(v) {
  return staffToken_('admin', owner_(), v);
}
function admin_(req) {
  if (req.a === 'login') {
    if (tooMany_('admin')) return json_({ ok: false, err: 'too-many' });
    if (!pwGet_('@admin')) return json_({ ok: false, err: 'nopass' });
    if (!pwOk_('@admin', req.pass)) { failed_('admin'); return json_({ ok: false, err: 'wrong-pass' }); }
    return json_({ ok: true, token: adminToken_(pwGet_('@admin').v) });
  }
  if (req.a === 'reset') {
    const cache = CacheService.getScriptCache();
    const n = Number(cache.get('ar') || 0);
    if (n >= 3) return json_({ ok: false, err: 'too-many' });
    cache.put('ar', String(n + 1), BLOCK_MIN * 60 * 6);
    const nonce = rand_();
    linkPut_(nonce, { kind: 'apw' }, PWLINK_HOURS * 36e5);
    buttonMail_(owner_(), 'קביעת סיסמת מנהל למוטיטק', 'שלום,',
      ['לקביעת סיסמה חדשה למסכי הניהול של מוטיטק לחצו על הכפתור. הקישור תקף ' + PWLINK_HOURS + ' שעות, לשימוש אחד.',
        'אחרי קביעת הסיסמה, כל המכשירים שהיו מחוברים למסכי הניהול יתנתקו.'],
      'קביעת סיסמה', safeBack_(req.back) + '#apw=' + nonce, 'אם לא ביקשת, מישהו לחץ על "שכחתי סיסמה" במסך הניהול. אפשר להתעלם מהמייל: הסיסמה הקיימת נשארת.');
    return json_({ ok: true });
  }
  if (req.a === 'setpw') {
    if (!pwValid_(req.pass)) return json_({ ok: false, err: 'weak' });
    const t = String(req.t || '');
    const who = /^[0-9a-f]{40}$/.test(t) && linkTake_(t);
    if (!who || who.kind !== 'apw') return json_({ ok: false, err: 'link-expired' });
    return json_({ ok: true, token: adminToken_(pwSet_('@admin', req.pass)) });
  }
  if (!adminTokOk_(req.token)) return json_({ ok: false, err: 'auth' });
  if (req.a === 'list') return json_({ ok: true, groups: pgroups_(true) });
  // מרצים: רשימת הבקשות, ואישור או דחייה. מרצה שאושר מקבל מייל
  const lects = function () {
    const n = {};
    allClasses_().forEach(function (c) {
      if (!c.active) return;
      [c.email].concat(c.extra.map(function (x) { return x.email; })).forEach(function (e) { n[e] = (n[e] || 0) + 1; });
    });
    return tabRows_(LECTS, LECTS_HEAD).map(function (r) {
      const e = norm_(r[0]);
      return { email: e, name: String(r[1]), inst: String(r[2]), status: String(r[3]),
        asked: r[4] instanceof Date ? r[4].toISOString() : '', codes: n[e] || 0, haspw: !!pwGet_(e) };
    });
  };
  if (req.a === 'lecturers') return json_({ ok: true, lecturers: lects() });
  // כיתות: המנהל פותח כיתה ומשייך אותה למרצה אחראי, מוסיף מרצים נוספים, מעביר, מאחד כיתות כפולות ומנהל את רשימת הכיתה
  const classes = function () {
    const count = {};
    memberRows_().forEach(function (r) { count[String(r[0])] = (count[String(r[0])] || 0) + 1; });
    const names = lectNames_();
    return allClasses_().map(function (c) { return Object.assign(c, { students: count[c.code] || 0, staff: staffOf_(c, names) }); });
  };
  const byCode = function (code) { return allClasses_().filter(function (x) { return x.code === String(code || ''); })[0]; };
  if (req.a === 'addlect' || req.a === 'dellect') {
    const c = byCode(req.code);
    if (!c) return json_({ ok: false, err: 'bad' });
    const e = setCoLect_(c, req);
    if (e) return json_({ ok: false, err: e });
    return json_({ ok: true, classes: classes(), lecturers: lects().filter(function (l) { return l.status === LECT_OK; }) });
  }
  if (req.a === 'mergeclass') {
    const from = byCode(req.from), into = byCode(req.into);
    if (!from || !into || from.code === into.code) return json_({ ok: false, err: 'bad' });
    mergeClass_(from, into);
    return json_({ ok: true, classes: classes(), lecturers: lects().filter(function (l) { return l.status === LECT_OK; }) });
  }
  const approved = function () { return lects().filter(function (l) { return l.status === LECT_OK; }); };
  if (req.a === 'classes') return json_({ ok: true, classes: classes(), lecturers: approved() });
  if (req.a === 'newclass' || req.a === 'setclass') {
    const lec = req.email == null ? null : approved().filter(function (l) { return l.email === norm_(req.email); })[0];
    if (req.email != null && !lec) return json_({ ok: false, err: 'bad' });
    if (req.a === 'newclass') {
      const cname = clip_(req.name, 60).trim();
      if (!cname || !lec) return json_({ ok: false, err: 'bad' });
      newClass_(cname, lec.email, lec.name, settings_(req));
    } else {
      if (!allClasses_().some(function (c) { return c.code === String(req.code || ''); })) return json_({ ok: false, err: 'bad' });
      setClass_(String(req.code), req, lec);
    }
    return json_({ ok: true, classes: classes(), lecturers: approved() });
  }
  if (['members', 'addmembers', 'delmember', 'report'].indexOf(req.a) >= 0) {
    const c = allClasses_().filter(function (x) { return x.code === String(req.code || ''); })[0];
    if (!c) return json_({ ok: false, err: 'bad' });
    return json_(classOps_(req, c, 'מנהל'));
  }
  if (req.a === 'setlect') {
    const email = norm_(req.email);
    const st = req.status === 'ok' ? LECT_OK : req.status === 'no' ? LECT_NO : LECT_WAIT;
    const old = lectStatus_(email);
    if (!old) return json_({ ok: false, err: 'bad' });
    upsertRow_(LECTS, LECTS_HEAD, email, function (r) { r[3] = st; r[5] = new Date(); return r; });
    if (st === LECT_OK && old !== LECT_OK) {
      try {
        MailApp.sendEmail({ to: email, name: 'מוטיטק', subject: 'אושרת כמרצה במוטיטק',
          body: 'שלום,\nהבקשה שלך להיכנס למוטיטק כמרצה אושרה.\nלכניסה: ' + SITE_HOME + ' ← בחלון הכניסה בוחרים "אני מרצה" ומקלידים את המייל והסיסמה שבחרת. המכשיר יזכור אותך.\n' +
            'אחרי הכניסה, בכפתור עם השם שלך למעלה יש "מסך המרצה": שם פותחים כיתה ומדביקים את רשימת המיילים של הסטודנטים. סטודנט שהמייל שלו ברשימה משויך לכיתה לבד כשהוא נכנס.' });
      } catch (e) { console.error('mail lecturer: ' + e); }
    }
    return json_({ ok: true, lecturers: lects() });
  }
  if (req.a === 'save' || req.a === 'delete') {
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sh = pgSheet_();
      const ids = sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]); });
      if (req.a === 'delete') {
        const i = ids.indexOf(String(req.id || ''));
        if (i >= 0) sh.deleteRow(i + 2);
      } else {
        const g = cleanGroup_(req.group);
        const row = [g.id, g.name, g.type === 'practicum' ? 'פרקטיקום' : 'פרויקט במכללה', g.final, g.active, new Date(), JSON.stringify(g)];
        const i = ids.indexOf(g.id);
        sh.getRange(i >= 0 ? i + 2 : sh.getLastRow() + 1, 1, 1, row.length).setValues([row]);
      }
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true, groups: pgroups_(true) });
  }
  return json_({ ok: false, err: 'bad' });
}
