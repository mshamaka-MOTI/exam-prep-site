// @ts-check
import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeAnimFigures from './src/lib/anim-figures.mjs';

// ב-GitHub Pages האתר יושב בתת-תיקייה בשם המאגר. ה-workflow מגדיר את BASE_PATH ו-SITE_URL.
export default defineConfig({
  site: process.env.SITE_URL,
  base: process.env.BASE_PATH || '/',
  markdown: {
    remarkPlugins: [remarkMath],
    // איורים מונפשים נכנסים לדף כ־SVG, כדי שאפשר יהיה לעצור אותם ולקדם צעד (src/lib/figures.ts)
    rehypePlugins: [rehypeKatex, rehypeAnimFigures],
  },
});
