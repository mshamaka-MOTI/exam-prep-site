// איורים מונפשים (SVG עם SMIL) בסיכומים: בזמן הבנייה מחליפים את ה־<img> בקוד ה־SVG עצמו,
// כדי שהבקר המשותף (src/lib/figures.ts) יוכל לעצור, לקדם צעד ולגלול בזמן.
// איור סטטי נשאר <img>. לכל איור בדף קידומת משלו למזהים ולסגנונות, כדי ששני איורים לא יתנגשו.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const SMIL = /<(animate|animateTransform|animateMotion|set)[\s/>]/;
const IMG = /<img\b[^>]*>/gi;
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? (m[2] ?? m[3]) : undefined;
};
const escAttr = (s) => s.replace(/&(?!(?:[a-z]+|#\d+|#x[0-9a-f]+);)/gi, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const cache = new Map();
/** קורא את קובץ ה־SVG מ־public/figures; מחזיר null אם הוא לא מונפש */
function loadAnimated(publicDir, src) {
  const m = src.match(/(?:^|\/)figures\/(.+\.svg)(?:[?#].*)?$/i);
  if (!m) return null;
  const file = join(publicDir, 'figures', decodeURIComponent(m[1]));
  if (cache.has(file)) return cache.get(file);
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const val = SMIL.test(text) ? text : null;
  cache.set(file, val);
  return val;
}

/** מוסיף קידומת לכל כלל CSS (וגם לשמות keyframes), כדי שהסגנון של האיור לא ידלוף לדף */
export function scopeCss(css, scope, p) {
  const names = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
  for (const n of names) css = css.replace(new RegExp(`(@keyframes\\s+|animation(?:-name)?\\s*:[^;}]*?)\\b${n}\\b`, 'g'), `$1${p}${n}`);
  let out = '', depth = 0, i = 0;
  // מפרק לפי סוגריים: בתוך @keyframes לא נוגעים בבוררים
  const re = /([^{}]*)([{}])/g;
  let m, inKeyframes = -1;
  while ((m = re.exec(css))) {
    const [, head, br] = m;
    if (br === '{') {
      const sel = head.trim();
      if (sel.startsWith('@')) { if (/^@keyframes/.test(sel)) inKeyframes = depth; out += head + '{'; }
      else if (inKeyframes >= 0) out += head + '{';
      else out += sel.split(',').map((s) => `${scope} ${s.trim().replace(/#([\w-]+)/g, `#${p}$1`)}`).join(',') + '{';
      depth++;
    } else {
      out += head + '}';
      depth--;
      if (depth === inKeyframes) inKeyframes = -1;
    }
    i = re.lastIndex;
  }
  return out + css.slice(i);
}

/** מכין SVG להטמעה: קידומת למזהים ולהפניות, סגנון תחום, ושם נגיש מתוך ה־alt */
export function prepareSvg(svg, p, { alt, width } = {}) {
  svg = svg.replace(/<\?xml[^>]*>\s*/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<!DOCTYPE[^>]*>/gi, '').trim();
  const ids = new Set([...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  svg = svg.replace(/(\sid=")([^"]+)"/g, (_, a, id) => `${a}${p}${id}"`);
  svg = svg.replace(/url\(\s*(['"]?)#([^)'"]+)\1\s*\)/g, (s, q, id) => (ids.has(id) ? `url(#${p}${id})` : s));
  svg = svg.replace(/(\s(?:xlink:)?href=")#([^"]+)"/g, (s, a, id) => (ids.has(id) ? `${a}#${p}${id}"` : s));
  // begin="x.end" / end="x.begin+1s" ...
  svg = svg.replace(/(\s(?:begin|end)=")([^"]*)"/g, (_, a, v) =>
    a + v.replace(/(^|[;\s+-])([A-Za-z_][\w-]*)\.(begin|end|repeat|click|mouse\w*)/g, (s, pre, id, ev) => (ids.has(id) ? `${pre}${p}${id}.${ev}` : s)) + '"');
  const scope = `#${p}root`;
  svg = svg.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (_, o, css, c) => o + scopeCss(css, scope, p) + c);
  // תגית השורש
  svg = svg.replace(/<svg\b([^>]*)>/, (_, a) => {
    a = a.replace(/\s(?:width|height)="[^"]*"/g, '').replace(/\sid="[^"]*"/, '');
    const w = width || attr(_, 'width');
    const name = alt ? ` role="img" aria-label="${escAttr(alt)}"` : '';
    return `<svg id="${p}root" class="anim-fig" data-anim=""${w ? ` width="${w}"` : ''}${name}${a}>`;
  });
  return svg;
}

/** תוסף rehype: רץ לפני rehype-raw של Astro, ולכן ה־HTML בסיכום מגיע כצמתי raw (מחרוזות) */
export default function rehypeAnimFigures({ publicDir = 'public' } = {}) {
  return (tree, file) => {
    const fileKey = createHash('sha1').update(String(file?.path ?? '')).digest('hex').slice(0, 4);
    let n = 0;
    const inline = (tag, src, alt, width) => {
      const svg = src && loadAnimated(publicDir, src);
      if (!svg) return null;
      const name = (src.match(/([\w-]+)\.svg/i)?.[1] ?? 'fig').toLowerCase();
      return prepareSvg(svg, `f${fileKey}-${++n}-${name}-`, { alt, width });
    };
    const walk = (node) => {
      if (!node.children) return;
      node.children = node.children.map((ch) => {
        if (ch.type === 'raw' && /<img\b/i.test(ch.value)) {
          ch.value = ch.value.replace(IMG, (tag) => inline(tag, attr(tag, 'src'), attr(tag, 'alt'), attr(tag, 'width')) ?? tag);
          return ch;
        }
        if (ch.type === 'element' && ch.tagName === 'img') {
          const p = ch.properties ?? {};
          const out = inline('', String(p.src ?? ''), p.alt != null ? String(p.alt) : undefined, p.width != null ? String(p.width) : undefined);
          return out ? { type: 'raw', value: out } : ch;
        }
        walk(ch);
        return ch;
      });
    };
    walk(tree);
  };
}
