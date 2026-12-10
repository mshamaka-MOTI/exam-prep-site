// הגדרות הלמידה במקום אחד: מרווחי חזרות, ספי שליטה, הצטמצמות התמיכה ויעד יומי.
// כל המספרים כאן הם ברירות מחדל שאפשר לכוונן בלי לגעת בקוד אחר.

// M2: שליפה לפני פתרון
export const RETRIEVAL = {
  minChars: 20, // כמה תווים צריך לכתוב ב"התשובה שלי" לפני שהפתרון נפתח
};

// M2: דירוג ביטחון
export const CONFIDENCE = [
  { id: 'sure', label: 'בטוח' },
  { id: 'fairly', label: 'די בטוח' },
  { id: 'guess', label: 'ניחשתי' },
] as const;
export type Confidence = (typeof CONFIDENCE)[number]['id'];

// M3: רמות שליטה בנושא
export const MASTERY = {
  levels: ['לא התחיל', 'מכיר', 'בקיא', 'שולט'] as const,
  proficient: 0.7, // מ-70% הצלחה: בקיא
  master: 0.9, // מ-90% הצלחה: שולט
  minForMaster: 6, // "שולט" רק אחרי 6 שאלות לפחות
  partialWeight: 0.5, // "חלקית" נספרת כחצי הצלחה
};

// M4: חזרה מרווחת (בימים)
export const REVIEW = {
  intervals: [1, 3, 7, 21, 60],
  failDays: 1, // "לא הצלחתי": מחר
  shakyDays: 3, // "חלקית", או הצלחה עם "ניחשתי": בעוד 3 ימים
};

// M5/M6/M9: כמה תמיכה מוצגת לפי רמת השליטה בנושא
export const FADING = {
  מכיר: { arabic: 'shown', frame: 'full', english: 'marked' },
  בקיא: { arabic: 'on-click', frame: 'openers', english: 'on-click' },
  שולט: { arabic: 'hidden', frame: 'none', english: 'none' },
} as const;

// M8: יעד יומי ורצף
export const DAILY = {
  goals: [10, 15, 20],
  defaultGoal: 10,
  freeDaysPerWeek: 1,
};
