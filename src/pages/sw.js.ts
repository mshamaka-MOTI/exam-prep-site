// בונה את /sw.js מתוך src/lib/sw-source.js, עם נתיב הבסיס של האתר וגרסה חדשה בכל בנייה
import source from '../lib/sw-source.js?raw';

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');
const VERSION = new Date().toISOString().replace(/\D/g, '').slice(0, 14);

export const GET = () =>
  new Response(source.replace("'__BASE__'", JSON.stringify(BASE)).replace("'__VERSION__'", JSON.stringify(VERSION)), {
    headers: { 'Content-Type': 'application/javascript; charset=utf-8' },
  });
