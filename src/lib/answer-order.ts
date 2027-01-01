// סדר התשובות בשאלת הניבוי של המעבדות (Lab3d, Lesson2d). בקבצים התשובה הנכונה כתובה כמעט תמיד ראשונה,
// ולכן מזיזים את הרשימה במעגל לפי מזהה המעבדה: הסדר קבוע לכל מעבדה, והתשובה הנכונה מתפזרת בין המקומות.
export function rotateById<T>(list: T[], id: string): T[] {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const k = (h >>> 4) % list.length;
  return [...list.slice(k), ...list.slice(0, k)];
}
