// Service worker של מוטיטק. נבנה ל־/sw.js על ידי src/pages/sw.js.ts, שמחליף את __BASE__ ו־__VERSION__.
// דפים: קודם רשת (תמיד התוכן העדכני), ובלי חיבור – העותק השמור.
// קבצים (CSS, JS, תמונות, גופנים): קודם מהמטמון, כי השמות שלהם משתנים כשהתוכן משתנה.
const BASE = '__BASE__';
const VERSION = '__VERSION__';
const PAGES = 'mt-pages';
const STATIC = 'mt-static';
const CORE = 'mt-core-' + VERSION;
const OFFLINE = BASE + 'offline/';
// דפי האזורים: דף הבית מעביר לאזור, ולכן גם הם צריכים להיפתח בלי אינטרנט
const CORE_URLS = [BASE, BASE + 'mahat/', BASE + 'college/', BASE + 'hs/', BASE + 'teach/', OFFLINE, BASE + 'manifest.webmanifest', BASE + 'favicon.svg', BASE + 'icons/icon-192.png'];
const SWR_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'i.ytimg.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CORE).then((c) => c.addAll(CORE_URLS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('mt-core-') && k !== CORE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const isPage = (req, url) => req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html') || url.pathname.endsWith('/');

const withTimeout = (p, ms) => new Promise((ok, fail) => {
  const t = setTimeout(() => fail(new Error('timeout')), ms);
  p.then((r) => { clearTimeout(t); ok(r); }, (err) => { clearTimeout(t); fail(err); });
});

async function pageFirstNetwork(req) {
  const cache = await caches.open(PAGES);
  try {
    const res = await withTimeout(fetch(req), 6000);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    const hit = (await cache.match(req, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true }));
    return hit || (await caches.match(OFFLINE)) || Response.error();
  }
}

async function cacheFirst(req) {
  const hit = await caches.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(STATIC)).put(req, res.clone());
  return res;
}

// מעבדות תלת־ממד ב־public/labs/: שמות הקבצים לא משתנים כשהתוכן משתנה (אין hash), ולכן קודם רשת,
// ובלי חיבור – העותק השמור. כך תיקון במודל מגיע מיד, ועדיין עובד בלי אינטרנט אחרי ביקור אחד.
// רק תשובה מלאה (200) נשמרת: קובצי קול נטענים בחלקים (206), ואת אלה אי אפשר לשמור במטמון.
async function labNetworkFirst(req) {
  const cache = await caches.open(STATIC);
  try {
    const res = await withTimeout(fetch(req), 8000);
    if (res.status === 200) cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req, { ignoreSearch: true })) || Response.error();
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  const net = fetch(req).then((res) => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (!url.pathname.startsWith(BASE) || url.pathname === BASE + 'sw.js') return;
    if (url.pathname.startsWith(BASE + 'labs/')) e.respondWith(labNetworkFirst(req));
    else e.respondWith(isPage(req, url) ? pageFirstNetwork(req) : cacheFirst(req));
  } else if (SWR_HOSTS.includes(url.hostname)) {
    e.respondWith(staleWhileRevalidate(req));
  }
  // כל השאר (מעקב ההתקדמות, יוטיוב) עובר ישר לרשת
});

// ---- שמירת שאלון שלם לשימוש בלי אינטרנט ----
// הדף שולח { type: 'save', start, prefixes }. עוברים על הדפים עד עומק 2, רק בתוך הקידומות,
// ושומרים כל דף וכל קובץ שהוא צריך (CSS, JS, תמונות, גופנים מתוך ה־CSS).
const ATTR = /(?:src|href)\s*=\s*"([^"#]+)"/g;
const CSSURL = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g;

async function saveAll(start, prefixes, report) {
  const pages = await caches.open(PAGES);
  const stat = await caches.open(STATIC);
  const seenPages = new Set();
  const seenFiles = new Set();
  const files = [];
  let queue = [start];
  let done = 0, bytes = 0, failed = 0;
  const inScope = (u) => u.origin === self.location.origin && u.pathname.startsWith(BASE);
  const isPagePath = (p) => p.endsWith('/') || p.endsWith('.html');
  const wanted = (p) => prefixes.some((x) => p.startsWith(x));

  for (let depth = 0; depth < 3 && queue.length; depth++) {
    const next = [];
    for (const href of queue) {
      if (seenPages.has(href)) continue;
      seenPages.add(href);
      try {
        const res = await fetch(href, { cache: 'no-cache' });
        if (!res.ok) { failed++; continue; }
        const html = await res.clone().text();
        bytes += html.length;
        await pages.put(href, res);
        for (const m of html.matchAll(ATTR)) {
          let u;
          try { u = new URL(m[1].replace(/&amp;/g, '&'), href); } catch { continue; }
          if (!inScope(u)) continue;
          u.hash = '';
          const k = u.href;
          if (isPagePath(u.pathname)) { if (wanted(u.pathname) && !seenPages.has(k)) next.push(k); }
          else if (!seenFiles.has(k)) { seenFiles.add(k); files.push(k); }
        }
      } catch { failed++; }
      done++;
      report({ phase: 'pages', done, total: seenPages.size + next.length, bytes });
    }
    queue = next;
  }

  // קבצים: בכמה ערוצים במקביל. CSS נסרק לגופנים ולתמונות שהוא טוען.
  let i = 0, fdone = 0;
  const worker = async () => {
    while (i < files.length) {
      const href = files[i++];
      try {
        let res = await stat.match(href);
        if (!res) {
          res = await fetch(href);
          if (!res.ok) { failed++; fdone++; continue; }
          bytes += (await res.clone().arrayBuffer()).byteLength;
          await stat.put(href, res.clone());
        }
        // גם CSS שכבר היה שמור נסרק, כדי לא לפספס את הגופנים שלו. מספיק woff2: כל הדפדפנים החדשים משתמשים בו.
        if (href.endsWith('.css')) {
          const css = await res.text();
          for (const m of css.matchAll(CSSURL)) {
            if (m[1].startsWith('data:') || /\.(woff|ttf|eot)(\?|$)/.test(m[1])) continue;
            try {
              const u = new URL(m[1], href);
              if (inScope(u) && !seenFiles.has(u.href)) { seenFiles.add(u.href); files.push(u.href); }
            } catch {}
          }
        }
      } catch { failed++; }
      fdone++;
      if (fdone % 5 === 0 || fdone === files.length) report({ phase: 'files', done: fdone, total: files.length, bytes });
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return { pages: seenPages.size, files: files.length, bytes, failed };
}

self.addEventListener('message', (e) => {
  const d = e.data || {};
  const port = e.ports && e.ports[0];
  if (d.type !== 'save' || !port) return;
  e.waitUntil(
    saveAll(d.start, d.prefixes || [], (p) => port.postMessage({ type: 'progress', ...p }))
      .then((r) => port.postMessage({ type: 'done', ...r }))
      .catch((err) => port.postMessage({ type: 'error', message: String(err) }))
  );
});
