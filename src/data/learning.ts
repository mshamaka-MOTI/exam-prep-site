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

// תוכנית תרגול אישית עד הבחינה (src/lib/plan.ts). המספרים כאן בלבד.
// את behindRatio ו-inactiveDays יש לעדכן גם ב-feedback/apps-script.gs (PLAN_SERVER), שם נבנה "מעקב תוכניות".
export const PLAN = {
  intensity: { light: 10, regular: 15, intense: 20 }, // שאלות ביום, 6 ימים בשבוע (יום חופש אחד, כמו DAILY.freeDaysPerWeek)
  practiceDays: 6, // ימי תרגול בשבוע לחישוב היעד השבועי
  topicTarget: 8, // יעד שאלות מוצלחות לנושא; נושא עם weight גבוה מקבל עד פי 1.5
  weightBoost: 1.5, // נושא שחוזר הכי הרבה בבחינות (weight = 1) מקבל יעד גבוה פי 1.5
  phases: { build: 28, final: 14 }, // ימים לבחינה: מעל 28 בנייה, 28–15 חיזוק, 14–1 לפני הבחינה
  mix: { weak: 0.6, review: 0.3, mixed: 0.1 }, // הרכב המשימה היומית
  reviewGoodDays: 7, // "הצלחתי" חוזרת לחזרה אחרי 7 ימים (REVIEW.intervals[2]); טעות/חלקית לפי REVIEW
  fullExamDone: 0.8, // מבחן מלא נחשב "נעשה" כשסומנו לפחות 80% מהשאלות שלו
  fullExamEveryDays: 7, // בשלב "לפני הבחינה": מבחן מלא אחד בשבוע
  readinessBaseWeight: 0.25, // משקל מינימלי לנושא במוכנות, גם אם לא הופיע בבחינות העבר
  proficientMinDone: 3, // אבן הדרך "כל הנושאים בקיאים" סופרת נושא רק אחרי 3 שאלות לפחות
  behindRatio: 0.6, // פחות מ-60% מהיעד השבועי = "מאחר"
  inactiveDays: 7,
  milestones: [25, 50, 75, 100], // אחוזי כיסוי
  board: false, // טבלת כיתה כבויה עד שהמרצה מחליט
  datesRefreshHours: 24, // רענון מועדי הבחינות מהגיליון
  defaultHour: '18:00',
  defaultDays: [0, 1, 2, 3, 4, 5], // א–ו; שבת יום חופש
  tz: 'Asia/Jerusalem', // "היום" וגבולות השבוע לפי שעון ישראל; שבוע מתחיל ביום ראשון
};

// ציון ומשוב לנושא (src/lib/grade.ts). ההצעה: תרגול ובחינת התמצאות שווים במשקל, ותיקון טעות מעלה את הציון.
export const GRADE = {
  practiceWeight: 0.5, // המשקל של התרגול בציון הנושא; השאר: בחינת ההתמצאות (הציון הגבוה)
  minPractice: 10, // נושא "הושלם" אחרי 10 שאלות תרגול (או כל השאלות, אם יש פחות) ובחינת התמצאות
  minForGrade: 3, // ציון ביניים מתרגול בלבד: רק אחרי 3 שאלות
  gap: 15, // הפרש בנקודות בין התרגול לבחינה שמצדיק הערה במשוב
  bands: [
    { min: 90, title: 'מצוין!', text: 'אתם שולטים בנושא. אפשר לעבור לנושא הבא.' },
    { min: 75, title: 'טוב מאוד', text: 'הבסיס חזק. פתרו שוב את השאלות שטעיתם בהן, והציון יעלה.' },
    { min: 55, title: 'עובר, ויש מה לחזק', text: 'חזרו בשיעור על החלקים שטעיתם בהם, פתרו שוב את השאלות האלה, ואז נסו בחינה חדשה.' },
    { min: 0, title: 'כדאי לחזור על הנושא', text: 'קראו שוב את השיעור, תרגלו כמה שאלות עם הפתרון, ורק אז נסו בחינה חדשה.' },
  ],
};

// שחזור העבודה מהשרת (src/lib/sync.ts)
export const SYNC = {
  everyMinutes: 10, // לא מבקשים שוב מהשרת לפני שעברו 10 דקות (חוץ מכניסה חדשה)
  loginWaitMs: 8000, // כמה מחכים לשחזור בזמן הכניסה, לפני שממשיכים בלעדיו
  sameQuizMs: 120e3, // אותו ציון באותו נושא בתוך 2 דקות = אותה הגשה שנשלחה פעמיים
};
