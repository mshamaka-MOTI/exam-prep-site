// שאלות שהוצאו זמנית מהאתר (תרגול, מבחנים מלאים, מחולל הבחינות, המסלול שלי), כי הנספח המקורי חסר ואי אפשר לענות עליהן.
// הקבצים עצמם נשארים ב־src/content/questions. src/content.config.ts מדלג על כל מזהה שברשימה.
// להחזרת שאלה: מוסיפים את הנספח לקובץ השאלה (figure), מוחקים ממנו את ההערה "הנספח המקורי לא צורף", ומוחקים את השורה מכאן.
export const HELD_QUESTIONS: readonly string[] = [
  // 97007 אביב 2023 מועד א׳
  '97007/2023-spring-a/q03',
  '97007/2023-spring-a/q05', // בהחזרה: להוסיף שוב קישור ב"תרגול אחרי המעבדה" ב־topics/97007/fuel-injection.md
  '97007/2023-spring-a/q07',
  '97007/2023-spring-a/q23',
  '97007/2023-spring-a/q29',
  // 97007 אביב 2023 מועד ב׳
  '97007/2023-spring-b/q01',
  '97007/2023-spring-b/q04',
  '97007/2023-spring-b/q06',
  '97007/2023-spring-b/q11',
  '97007/2023-spring-b/q12',
  '97007/2023-spring-b/q29',
  '97007/2023-spring-b/q30',
];

export const isHeld = (id: string) => HELD_QUESTIONS.includes(id);

/** מספרי השאלות שהוצאו ממועד מסוים, לפי הסדר */
export const heldNumbers = (exam: string, sitting: string) =>
  HELD_QUESTIONS.filter((id) => id.startsWith(`${exam}/${sitting}/q`)).map((id) => Number(id.split('/q').pop()));
