// בדיקת איכות אוטומטית לאתר הבנוי: נגישות (axe-core) וצילומי מסך של עמוד הסגנון.
// משתמש ב־Chrome שמותקן במחשב (playwright-core), בלי להוריד דפדפן.
//
// הרצה, אחרי בנייה:
//   npm run build            (או בנייה עם BASE_PATH=/exam-prep-site/ לתיקייה אחרת, ואז --dist <תיקייה>)
//   npm run qa               דגימה של עמוד אחד מכל סוג, במצב בהיר ובמצב כהה
//   npm run qa -- --all      כל העמודים (איטי)
//   npm run qa -- --update   שמירת צילומי המסך הנוכחיים כבסיס להשוואה
//   npm run qa -- --shots    רק צילומי המסך (מהיר)
//
// פלט: qa/report.md (סיכום בעברית), qa/report.json, qa/screens/*.png.
// יוצא עם קוד 1 אם נמצאו בעיות נגישות חמורות (serious/critical) או שצילום השתנה מעבר לסף.
import { createServer } from 'node:http';
import { readFile, readdir, mkdir, writeFile, stat, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const DIST = opt('--dist', join(HERE, '..', 'dist'));
const ALL = flag('--all');
const UPDATE = flag('--update');
const SHOTS_ONLY = flag('--shots'); // רק צילומי עמוד הסגנון, בלי בדיקת נגישות
const SHOT_LIMIT = 0.5; // אחוז הפיקסלים שמותר להשתנות לפני שמסמנים "השתנה"

// הבנייה עם BASE_PATH מוסיפה תיקייה עליונה (למשל exam-prep-site/). מזהים אותה לבד.
async function findRoot(dir) {
  if (existsSync(join(dir, 'index.html'))) return { root: dir, base: '/' };
  for (const d of await readdir(dir)) {
    if (existsSync(join(dir, d, 'index.html'))) return { root: join(dir, d), base: `/${d}/` };
  }
  throw new Error(`לא נמצא index.html תחת ${dir}. קודם בונים את האתר.`);
}

async function listPages(root) {
  const out = [];
  async function walk(d) {
    for (const e of await readdir(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) { if (!['_astro', 'figures', 'labs', 'docs', 'icons'].includes(e.name)) await walk(p); }
      else if (e.name === 'index.html') out.push(relative(root, d).split(sep).join('/'));
    }
  }
  await walk(root);
  return out.map((r) => (r ? r + '/' : ''));
}

// עמוד אחד מכל "סוג" (המקטע הראשון בכתובת, ועוד מקטע שני לנושאים ולבחינות)
function sample(pages) {
  const seen = new Map();
  for (const p of pages.sort()) {
    const parts = p.split('/').filter(Boolean);
    const key = parts.length ? parts[0] + (parts.length > 2 ? '/*/*' : parts.length > 1 ? '/*' : '') : '';
    if (!seen.has(key)) seen.set(key, p);
  }
  return [...seen.values()];
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.pdf': 'application/pdf' };
function serve(root, base) {
  return new Promise((res) => {
    const srv = createServer(async (req, rsp) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (!p.startsWith(base)) { rsp.writeHead(404).end(); return; }
      p = join(root, p.slice(base.length));
      try {
        if ((await stat(p)).isDirectory()) p = join(p, 'index.html');
        rsp.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }).end(await readFile(p));
      } catch { rsp.writeHead(404).end(); }
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}

const AXE = await readFile(join(HERE, '..', 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function check(ctx, url, dark) {
  const page = await ctx.newPage();
  await page.addInitScript((d) => {
    try { localStorage.setItem('rp:a11y', JSON.stringify(d ? { dark: true } : {})); } catch {}
    // service worker לא נדרש לבדיקה, ומפריע לטעינה נקייה
    try { Object.defineProperty(navigator, 'serviceWorker', { value: undefined }); } catch {}
  }, dark);
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(400);
  // חלון הכניסה נפתח מחדש כשסוגרים אותו, ולכן מסירים אותו: בודקים את הדף עצמו
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => { d.close(); d.remove(); }));
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async (tags) => {
    // @ts-ignore
    const res = await axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] });
    return res.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, url: v.helpUrl, nodes: v.nodes.length, sample: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }));
  }, TAGS);
  await page.close();
  return r;
}

async function shots(ctx, url) {
  await mkdir(join(HERE, 'screens'), { recursive: true });
  await mkdir(join(HERE, 'baseline'), { recursive: true });
  const sharp = (await import('sharp')).default;
  const res = [];
  for (const [w, h] of [[1280, 900], [375, 812]]) for (const dark of [false, true]) {
    const name = `styleguide-${w}-${dark ? 'dark' : 'light'}.png`;
    const page = await ctx.newPage();
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((d) => { try { localStorage.setItem('rp:a11y', JSON.stringify(d ? { dark: true } : {})); } catch {} }, dark);
    await page.goto(url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => { d.close(); d.remove(); }));
    const file = join(HERE, 'screens', name);
    await page.screenshot({ path: file, fullPage: true, animations: 'disabled' });
    await page.close();
    const basef = join(HERE, 'baseline', name);
    if (UPDATE || !existsSync(basef)) { await copyFile(file, basef); res.push({ name, diff: null, note: 'נשמר כבסיס' }); continue; }
    const [a, b] = await Promise.all([file, basef].map((f) => sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true })));
    if (a.info.width !== b.info.width || a.info.height !== b.info.height) { res.push({ name, diff: 100, note: `גודל השתנה: ${b.info.width}×${b.info.height} → ${a.info.width}×${a.info.height}` }); continue; }
    let n = 0;
    for (let i = 0; i < a.data.length; i += 4) {
      if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 30) n++;
    }
    res.push({ name, diff: +(100 * n / (a.info.width * a.info.height)).toFixed(2), note: '' });
  }
  return res;
}

const { root, base } = await findRoot(DIST);
const all = await listPages(root);
const pages = ALL ? all : sample(all);
const srv = await serve(root, base);
const origin = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext({ locale: 'he-IL', serviceWorkers: 'block' });

const results = [];
let i = 0;
for (const p of SHOTS_ONLY ? [] : pages) {
  for (const dark of [false, true]) {
    try { results.push({ page: p, dark, violations: await check(ctx, origin + base + p, dark) }); }
    catch (e) { results.push({ page: p, dark, error: String(e.message || e).split('\n')[0] }); }
  }
  process.stdout.write(`\r${++i}/${pages.length}`);
}
process.stdout.write('\n');
const sg = all.includes('styleguide/') ? await shots(ctx, origin + base + 'styleguide/') : [];
await browser.close();
srv.close();

// ---- סיכום ----
const byRule = new Map();
for (const r of results) for (const v of r.violations ?? []) {
  const k = v.id;
  const e = byRule.get(k) ?? { ...v, pages: new Set(), nodes: 0, modes: new Set() };
  e.pages.add(r.page || '/'); e.nodes += v.nodes; e.modes.add(r.dark ? 'כהה' : 'בהיר');
  byRule.set(k, e);
}
const order = { critical: 0, serious: 1, moderate: 2, minor: 3 };
const rules = [...byRule.values()].sort((a, b) => order[a.impact] - order[b.impact] || b.pages.size - a.pages.size);
const HE = { critical: 'קריטי', serious: 'חמור', moderate: 'בינוני', minor: 'קל' };
const bad = rules.filter((r) => r.impact === 'critical' || r.impact === 'serious');
const changed = sg.filter((s) => s.diff !== null && s.diff > SHOT_LIMIT);
const errors = results.filter((r) => r.error);

let md = `# דוח בדיקת איכות\n\nנבדקו ${pages.length} עמודים${ALL ? '' : ' (דגימה: אחד מכל סוג)'}, כל אחד במצב בהיר ובמצב כהה. תקן: WCAG 2.2 AA (axe-core).\n\n`;
md += rules.length ? `## בעיות נגישות: ${rules.length} סוגים, מתוכם ${bad.length} חמורים\n\n| חומרה | בעיה | עמודים | מופעים | מצב | דוגמה |\n|---|---|---|---|---|---|\n` +
  rules.map((r) => `| ${HE[r.impact] ?? r.impact} | [${r.help}](${r.url}) \`${r.id}\` | ${r.pages.size} | ${r.nodes} | ${[...r.modes].join(', ')} | \`${(r.sample[0] ?? '').replace(/\|/g, '\\|').slice(0, 80)}\` |`).join('\n') + '\n\n' : '## בעיות נגישות: לא נמצאו\n\n';
md += rules.length ? '### באילו עמודים\n\n' + rules.map((r) => `- \`${r.id}\`: ${[...r.pages].slice(0, 8).join(', ')}${r.pages.size > 8 ? ` ועוד ${r.pages.size - 8}` : ''}`).join('\n') + '\n\n' : '';
if (sg.length) md += `## צילומי מסך של עמוד הסגנון\n\n| צילום | שינוי מהבסיס |\n|---|---|\n` + sg.map((s) => `| ${s.name} | ${s.diff === null ? s.note : s.diff + '%' + (s.diff > SHOT_LIMIT ? ' (השתנה)' : '') + (s.note ? ' ' + s.note : '')} |`).join('\n') + '\n\n';
if (errors.length) md += `## עמודים שלא נטענו\n\n` + errors.map((e) => `- ${e.page || '/'} (${e.dark ? 'כהה' : 'בהיר'}): ${e.error}`).join('\n') + '\n\n';
md += `בדיקה אוטומטית תופסת רק חלק מבעיות הנגישות. כדאי להשלים במעבר עם מקלדת בלבד ועם קורא מסך (NVDA).\n`;

await writeFile(join(HERE, 'report.md'), md);
await writeFile(join(HERE, 'report.json'), JSON.stringify({ pages, results, screenshots: sg }, null, 1));
if (SHOTS_ONLY) console.log('(רק צילומים, בלי בדיקת נגישות)');
console.log(`נגישות: ${rules.length} סוגי בעיות (${bad.length} חמורים) · צילומים שהשתנו: ${changed.length} · שגיאות טעינה: ${errors.length}`);
console.log('הדוח: qa/report.md');
process.exit(bad.length || changed.length ? 1 : 0);
