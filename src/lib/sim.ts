// מחולל הבחינות: עזרים לזמן הבנייה
import type { CollectionEntry } from 'astro:content';

type Q = CollectionEntry<'questions'>;

/**
 * שאלה סגורה שאסור לערבב בה את סדר התשובות:
 * תשובה שמפנה לתשובות אחרות ("כל התשובות נכונות", "א ו־ב"), או פתרון שמזכיר אות של תשובה אחרת
 * (חוץ מהשורה "התשובה הנכונה: X", שמתעדכנת לבד).
 */
export function fixedOrder(q: Q, solHtml: string): boolean {
  const opts = q.data.options ?? [];
  const optRef = /כל התשובות|אף (אחת|תשובה)|תשוב|אפשרו|(^|[\s(])[אבגד]['׳]?\s*(ו|או|\+|,)\s*-?\s*[אבגד]['׳]?($|[\s.,)])/;
  if (opts.some((o) => optRef.test(o))) return true;
  const text = solHtml.replace(/<[^>]+>/g, ' ');
  return /(תשובה|תשובות|אפשרות|אפשרויות|סעיף)\s+[אבגד]['׳]?($|[\s.,:;)])/.test(text);
}

/** כללי הניקוד של כל חלק בבחינה, מתוך מבנה הבחינה בדף השאלון */
export type Section = { part: string; kind: 'closed' | 'open' | 'any'; take: number | null; pts: number; cap: number | null };
export function sections(structure: { part: string; format: string; points: string }[] = []): Section[] {
  return structure.map((s) => {
    const kind = /סגור/.test(s.part) ? 'closed' : /פתוח/.test(s.part) ? 'open' : 'any';
    const take = Number(s.format.match(/עונים על (\d+)/)?.[1]) || null;
    const pts = Number(s.points.match(/(\d+)\s*נק/)?.[1]) || 0;
    const cap = Number(s.points.match(/עד (\d+)\s*נק/)?.[1]) || null;
    return { part: s.part, kind, take, pts, cap };
  });
}

/** משך הבחינה בדקות, מתוך "4 שעות" */
export function minutes(duration = ''): number | null {
  const h = Number(duration.match(/(\d+)\s*שעות/)?.[1]);
  return h ? h * 60 : null;
}
