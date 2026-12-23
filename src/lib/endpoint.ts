// כתובת השרת (Apps Script). בהרצה מקומית (localhost) אין שרת: המסכים משתמשים בנתונים מדומים בדפדפן (MOCK).
// לבדיקה מלאה מקומית אפשר להפנות לשרת בדיקה שמריץ את קוד ה-Apps Script:
// localStorage.setItem('rp:dev-endpoint', 'http://127.0.0.1:4420')
import { feedback } from '../data/site';

export const LOCAL = typeof location !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const dev = LOCAL ? localStorage.getItem('rp:dev-endpoint') || '' : '';
export const ENDPOINT = dev || feedback.endpoint;
export const MOCK = LOCAL && !dev;

// בקשה לשרת שמחזירה JSON. Apps Script מקבל text/plain כדי שלא תהיה בקשת CORS מקדימה
export async function callServer<T>(body: unknown, keepalive = false): Promise<T> {
  try {
    const r = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      keepalive,
    });
    return (await r.json()) as T;
  } catch {
    return { ok: false, err: 'network' } as T;
  }
}
