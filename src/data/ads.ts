// פרסומות באתר. כל פרסומת מוצגת בכרטיס שמסומן "פרסום", והקישורים שלה מסומנים rel="sponsored".
// כדי להוריד את הפרסומת מדף הנחיתה: active: false.
// הטקסטים נלקחו מעלון המפרסם, כמו שהם. לא להוסיף טענות שאין בעלון.

export type Ad = {
  id: string;
  active: boolean;
  title: string;
  lead: string;
  points: string[];
  /** תמונת העלון: גרסה רגילה וגרסה כפולה למסכים חדים */
  image: { src: string; src2x: string; width: number; height: number; alt: string };
  /** הקישור היחיד שיש בעלון */
  cta: { label: string; href: string };
};

export const landingAd: Ad = {
  id: 'adas-2026-12',
  active: true,
  title: 'הכשרה מקצועית במערכות ADAS',
  lead: 'כיול מצלמות ורדארים ברכב. הפרקטיקה המעשית בגרמניה, במכללה מוכרת על ידי משרד התחבורה.',
  points: [
    'כיול מצלמות קדמיות לאחר החלפת שמשה',
    'כיול רדארים לאחר תאונה או תיקון פגוש',
    'בלימה אוטונומית, שמירת נתיב, שיוט אדפטיבי',
    'עבודה מעשית עם ציוד כיול מקצועי',
    'תעודת הסמכה בסיום',
  ],
  image: {
    src: '/ads/adas-flyer-480.webp',
    src2x: '/ads/adas-flyer-960.webp',
    width: 480,
    height: 601,
    alt: 'עלון הפרסום: רכב עם מצלמה ורדאר קדמיים מול לוח כיול, והכיתוב "הכשרה מקצועית במערכות ADAS, כיול מצלמות ורדארים ברכב"',
  },
  cta: { label: 'לקבוצת הוואטסאפ: שאלות ומידע', href: 'https://chat.whatsapp.com/DFb3RMMKZrVB33KZo8Hap7' },
};
