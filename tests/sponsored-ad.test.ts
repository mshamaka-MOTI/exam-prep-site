import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { landingAd } from '../src/data/ads.ts';

const card = readFileSync(new URL('../src/components/SponsoredAd.astro', import.meta.url), 'utf8');
const welcome = readFileSync(new URL('../src/pages/welcome.astro', import.meta.url), 'utf8');

test('כרטיס הפרסום מסומן "פרסום" בבירור', () => {
  assert.match(card, /<span class="ad-pill">פרסום<\/span>/);
  assert.match(card, /תוכן ממומן/);
  assert.match(card, /<aside class="ad" aria-labelledby=/);
});

test('כל קישור לאתר המפרסם מסומן sponsored ונפתח בחלון חדש', () => {
  const toAdvertiser = [...card.matchAll(/<a [^>]*href=\{ad\.cta\.href\}[^>]*>/g)].map((m) => m[0]);
  assert.ok(toAdvertiser.length >= 1);
  for (const a of toAdvertiser) {
    assert.match(a, /rel="sponsored noopener noreferrer"/);
    assert.match(a, /target="_blank"/);
  }
});

test('הפרסומת בדף הנחיתה: נתונים מלאים ותמונות שקיימות', () => {
  assert.ok(landingAd.title && landingAd.lead && landingAd.points.length > 0);
  assert.match(landingAd.cta.href, /^https:\/\//);
  for (const src of [landingAd.image.src, landingAd.image.src2x]) {
    assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), `חסרה תמונה: ${src}`);
  }
  assert.match(welcome, /\{landingAd\.active && \(/);
  assert.match(welcome, /<SponsoredAd ad=\{landingAd\} \/>/);
});
