// המסלולים והשאלונים באתר.
// שאלון עם active: true מקבל דף שאלון מלא; השאר מוצגים כ"בקרוב".

export type Course = { id: string; name: string };

export type Exam = {
  code: string;
  name: string;
  track: TrackId;
  active: boolean;
  duration?: string;
  structure?: { part: string; format: string; points: string }[];
  courses?: Course[];
  officialUrl?: string;
  officialName?: string; // שם המקור הרשמי; ברירת מחדל: מאגר בחינות הגמר של מה"ט
  rule?: string; // כלל הבחירה בשאלון המלא, למשל 'עונים על 10 מתוך 16'
  sittings?: { id: string; label: string; rule?: string }[]; // מבחנים מלאים שהועברו לאתר
};

export type TrackId = 'mahat' | 'college' | 'hv';

export const tracks: { id: TrackId; name: string; audience: string }[] = [
  { id: 'mahat', name: 'מה"ט – הנדסאי רכב', audience: 'סטודנטים במכללות מה"ט, בחינות גמר ממלכתיות' },
  { id: 'college', name: 'מכללה – משרד החינוך, הנדסאים (יג–יד)', audience: 'תחבורה מתקדמת ואוטוטק, בחינות משרד החינוך' },
  { id: 'hv', name: 'רכב מתח גבוה', audience: 'הסמכה לעבודה על רכב חשמלי והיברידי (HVE03), עיוני ומעשי' },
];

const OLD_SITE_737921 = 'https://sites.google.com/view/transp-exams/%D7%9E%D7%9B%D7%9C%D7%9C%D7%94/737921-%D7%94%D7%A0%D7%93%D7%A1%D7%AA-%D7%90%D7%95%D7%98%D7%95%D7%98%D7%A7-%D7%98';
const MAHAT_BANK = 'https://data.labor.gov.il/Mahat/mahat_tests_search.aspx';

export const exams: Exam[] = [
  {
    code: '97006',
    name: 'מדע וטכנולוגיה ברכב',
    track: 'mahat',
    active: true,
    duration: '4 שעות',
    officialUrl: MAHAT_BANK,
    structure: [
      { part: 'שאלות סגורות', format: '25 שאלות, עונים על 20', points: '2 נק׳ לשאלה (40)' },
      { part: 'שאלות פתוחות', format: '7 שאלות, עונים על 4 (עד 2023: 5 שאלות)', points: '15 נק׳ לשאלה (60), סעיפים 3+3+4+5' },
    ],
    sittings: [
      { id: '2026-summer-b', label: 'קיץ תשפ"ו (2026) מועד ב׳' },
      { id: '2026-summer-a', label: 'קיץ תשפ"ו (2026) מועד א׳' },
      { id: '2026-spring-b', label: 'אביב תשפ"ו (2026) מועד ב׳' },
      { id: '2026-spring-a', label: 'אביב תשפ"ו (2026) מועד א׳' },
      { id: '2025-summer-b', label: 'קיץ תשפ"ה (2025) מועד ב׳' },
      { id: '2025-summer-a', label: 'קיץ תשפ"ה (2025) מועד א׳' },
      { id: '2025-spring-b', label: 'אביב תשפ"ה (2025) מועד ב׳' },
      { id: '2025-spring-a', label: 'אביב תשפ"ה (2025) מועד א׳' },
      { id: '2024-summer-b', label: 'קיץ תשפ"ד (2024) מועד ב׳' },
      { id: '2024-summer-a', label: 'קיץ תשפ"ד (2024) מועד א׳' },
      { id: '2024-spring-b', label: 'אביב תשפ"ד (2024) מועד ב׳' },
      { id: '2024-spring-a', label: 'אביב תשפ"ד (2024) מועד א׳' },
      { id: '2023-summer-b', label: 'קיץ תשפ"ג (2023) מועד ב׳' },
      { id: '2023-summer-a', label: 'קיץ תשפ"ג (2023) מועד א׳' },
      { id: '2022-spring-a', label: 'אביב תשפ"ב (2022) מועד א׳' },
    ],
    courses: [
      { id: 'engine', name: 'תורת המנוע' },
      { id: 'vehicle', name: 'תורת הרכב' },
      { id: 'electrical', name: 'מערכות חשמל ואלקטרוניקה ברכב' },
    ],
  },
  {
    code: '97007',
    name: 'אבחון תקלות במנוע וברכב',
    track: 'mahat',
    active: true,
    duration: '4 שעות',
    officialUrl: MAHAT_BANK,
    structure: [
      { part: 'שאלות סגורות', format: '25 שאלות, עונים על 20', points: '2 נק׳ לשאלה (40)' },
      { part: 'שאלות פתוחות', format: '7 שאלות, עונים על 4', points: '15 נק׳ לשאלה (60)' },
    ],
    sittings: [
      { id: '2026-summer-b', label: 'קיץ תשפ"ו (2026) מועד ב׳' },
      { id: '2026-summer-a', label: 'קיץ תשפ"ו (2026) מועד א׳' },
      { id: '2026-spring-b', label: 'אביב תשפ"ו (2026) מועד ב׳' },
      { id: '2026-spring-a', label: 'אביב תשפ"ו (2026) מועד א׳' },
      { id: '2025-summer-a', label: 'קיץ תשפ"ה (2025) מועד א׳' },
      { id: '2025-spring-b', label: 'אביב תשפ"ה (2025) מועד ב׳' },
      { id: '2025-spring-a', label: 'אביב תשפ"ה (2025) מועד א׳' },
      { id: '2024-summer-b', label: 'קיץ תשפ"ד (2024) מועד ב׳' },
      { id: '2024-summer-a', label: 'קיץ תשפ"ד (2024) מועד א׳' },
      { id: '2024-spring-b', label: 'אביב תשפ"ד (2024) מועד ב׳' },
      { id: '2024-spring-a', label: 'אביב תשפ"ד (2024) מועד א׳' },
      { id: '2023-spring-b', label: 'אביב תשפ"ג (2023) מועד ב׳' },
      { id: '2023-spring-a', label: 'אביב תשפ"ג (2023) מועד א׳' },
      { id: '2022-summer-b', label: 'קיץ תשפ"ב (2022) מועד ב׳' },
      { id: '2022-spring-a', label: 'אביב תשפ"ב (2022) מועד א׳' },
    ],
    courses: [
      { id: 'method', name: 'שיטות אבחון ומדידות' },
      { id: 'engine', name: 'אבחון מנוע' },
      { id: 'electrical', name: 'אבחון מערכות חשמל' },
      { id: 'vehicle', name: 'אבחון מרכב ותמסורת' },
    ],
  },
  { code: '737919', name: 'מבחן הסמכה ל־HVE03 – עיוני ומעשי', track: 'hv', active: false },
  {
    code: '773701',
    name: 'מבחן מעבר (לסטודנטים שלא למדו במגמה בתיכון)',
    track: 'college',
    active: true,
    duration: '3 שעות',
    officialUrl: 'https://sites.google.com/view/transp-exams/%D7%9E%D7%9B%D7%9C%D7%9C%D7%94/773701-%D7%9E%D7%91%D7%97%D7%9F-%D7%94%D7%A9%D7%9C%D7%9E%D7%94',
    officialName: 'השאלונים והמחוונים של משרד החינוך',
    rule: 'שני פרקים. בפרק הראשון 12 שאלות סגורות של 4 נקודות, ואפשר לצבור בו עד 40 נקודות. בפרק השני עונים על 3 מתוך 6 שאלות פתוחות, 20 נקודות לכל אחת. מצורף נוסחאון בהנדסת תחבורה.',
    structure: [
      { part: 'פרק ראשון: שאלות סגורות', format: '12 שאלות, אפשר לענות על כולן', points: '4 נק׳ לשאלה, עד 40 נק׳' },
      { part: 'פרק שני: שאלות פתוחות', format: '6 שאלות, עונים על 3', points: '20 נק׳ לשאלה (60), שני סעיפים של 10' },
    ],
    sittings: [
      { id: '2026-spring', label: 'אביב תשפ"ו (2026)' },
      { id: '2025-spring', label: 'אביב תשפ"ה (2025)' },
      { id: '2024-spring', label: 'אביב תשפ"ד (2024)', rule: 'במועד הזה מותר לענות בפרק השני על כמה שאלות שרוצים, אבל אפשר לצבור בו עד 60 נקודות.' },
      { id: '2023-spring', label: 'אביב תשפ"ג (2023)', rule: 'במועד הזה 15 שאלות: עונים על כל 10 השאלות הסגורות (4 נק׳ לכל אחת) ועל 3 מתוך 5 השאלות הפתוחות 11–15 (20 נק׳ לכל אחת).' },
    ],
    courses: [
      { id: 'electrical', name: 'חשמל, חיישנים ובקרה' },
      { id: 'engine', name: 'מנועים ותרמודינמיקה' },
      { id: 'vehicle', name: 'מערכות הרכב ובטיחות' },
      { id: 'hybrid', name: 'רכב היברידי וחשמלי' },
    ],
  },
  {
    code: '737001',
    name: 'הנדסת תחבורה ט (כיתה יג)',
    track: 'college',
    active: true,
    duration: '4 שעות',
    officialUrl:
      'https://sites.google.com/view/transp-exams/%D7%9E%D7%9B%D7%9C%D7%9C%D7%94/737001-%D7%AA%D7%97%D7%91%D7%95%D7%A8%D7%94-%D7%9E%D7%AA%D7%A7%D7%93%D7%9E%D7%AA-%D7%98',
    officialName: 'השאלונים והמחוונים של משרד החינוך',
    rule: 'שאלון "תחבורה מתקדמת ט". ארבעה פרקים, 16 שאלות. עונים על שאלה אחת מכל פרק ועוד שש לבחירה: סך הכול 10 שאלות, 10 נקודות לכל שאלה. מצורפים נוסחאון ומילון מונחים.',
    structure: [
      { part: 'ארבעה פרקים', format: '16 שאלות, עונים על 10 (לפחות אחת מכל פרק)', points: '10 נק׳ לשאלה (100), שני סעיפים של 5' },
    ],
    sittings: [
      { id: '2026-spring', label: 'אביב תשפ"ו (2026)' },
      { id: '2025-spring', label: 'אביב תשפ"ה (2025)' },
      { id: '2024-spring', label: 'אביב תשפ"ד (2024)', rule: 'במועד הזה מותר לענות על כמה שאלות שרוצים, בלי חובה לענות מכל פרק, אבל אפשר לצבור עד 100 נקודות.' },
      { id: '2023-spring', label: 'אביב תשפ"ג (2023)' },
      { id: '2022-spring', label: 'אביב תשפ"ב (2022)' },
      { id: '2021-spring', label: 'אביב תשפ"א (2021)', rule: 'במועד הזה 24 שאלות בארבעה פרקים, ועונים על 10 לבחירה חופשית מכל השאלון. בחלק מהשאלות הסעיפים מחולקים 4 ו־6 נקודות.' },
    ],
    courses: [
      { id: 'infra', name: 'תשתיות תחבורה וניהול מרכז שירות' },
      { id: 'science', name: 'עקרונות מדעיים בתחבורה מתקדמת' },
      { id: 'systems', name: 'מערכות הנדסיות ואלקטרוניקה' },
      { id: 'english', name: 'אנגלית אוטומטיבית' },
    ],
  },
  {
    code: '737003',
    name: 'הנדסת תחבורה ה (כיתה יד)',
    track: 'college',
    active: true,
    duration: '4 שעות',
    officialUrl:
      'https://sites.google.com/view/transp-exams/%D7%9E%D7%9B%D7%9C%D7%9C%D7%94/737003-%D7%AA%D7%97%D7%91%D7%95%D7%A8%D7%94-%D7%9E%D7%AA%D7%A7%D7%93%D7%9E%D7%AA-%D7%94',
    officialName: 'השאלונים והמחוונים של משרד החינוך',
    rule: 'שאלון "תחבורה מתקדמת ה". ארבעה פרקים, 16 שאלות. עונים על שאלה אחת מכל פרק ועוד שש לבחירה: סך הכול 10 שאלות, 10 נקודות לכל שאלה. מצורפים נוסחאון ומילון מונחים.',
    structure: [
      { part: 'ארבעה פרקים', format: '16 שאלות, עונים על 10 (לפחות אחת מכל פרק)', points: '10 נק׳ לשאלה (100), שני סעיפים של 5' },
    ],
    sittings: [
      { id: '2026-spring', label: 'אביב תשפ"ו (2026)' },
      { id: '2025-spring', label: 'אביב תשפ"ה (2025)' },
      { id: '2024-spring', label: 'אביב תשפ"ד (2024)', rule: 'במועד הזה מותר לענות על כמה שאלות שרוצים, בלי חובה לענות מכל פרק, אבל אפשר לצבור עד 100 נקודות.' },
      { id: '2023-spring', label: 'אביב תשפ"ג (2023)' },
      { id: '2022-spring', label: 'אביב תשפ"ב (2022)' },
    ],
    courses: [
      { id: 'infra', name: 'תשתיות תחבורה וניהול מרכז שירות' },
      { id: 'science', name: 'עקרונות מדעיים בתחבורה מתקדמת' },
      { id: 'systems', name: 'מערכות הנדסיות ואלקטרוניקה' },
      { id: 'english', name: 'אנגלית אוטומטיבית' },
    ],
  },
  {
    code: '737911',
    name: 'מערכות אוטוטק ט (כיתה יג)',
    track: 'college',
    active: true,
    duration: '4 שעות',
    officialUrl:
      'https://sites.google.com/view/transp-exams/%D7%9E%D7%9B%D7%9C%D7%9C%D7%94/737911-%D7%9E%D7%A2%D7%A8%D7%9B%D7%95%D7%AA-%D7%90%D7%95%D7%98%D7%95%D7%98%D7%A7-%D7%98',
    officialName: 'השאלונים והמחוונים של משרד החינוך',
    rule: 'ארבעה פרקים, 16 שאלות. עונים על שאלה אחת מכל פרק ועוד שש לבחירה: סך הכול 10 שאלות, 10 נקודות לכל שאלה. מצורפים נוסחאון ומילון מונחים.',
    structure: [
      { part: 'ארבעה פרקים', format: '16 שאלות, עונים על 10 (לפחות אחת מכל פרק)', points: '10 נק׳ לשאלה (100), שני סעיפים של 5' },
    ],
    sittings: [
      { id: '2026-spring', label: 'אביב תשפ"ו (2026)' },
      { id: '2025-spring', label: 'אביב תשפ"ה (2025)' },
      { id: '2024-spring', label: 'אביב תשפ"ד (2024)', rule: 'במועד הזה עונים על 10 שאלות לבחירה חופשית מתוך 16, בלי חובה לענות מכל פרק.' },
      { id: '2023-spring', label: 'אביב תשפ"ג (2023)' },
      { id: '2022-spring', label: 'אביב תשפ"ב (2022)' },
      { id: '2021-spring', label: 'אביב תשפ"א (2021)', rule: 'במועד הזה 24 שאלות בארבעה פרקים, ועונים על 10 לבחירה חופשית מכל השאלון.' },
    ],
    courses: [
      { id: 'systems', name: 'הנדסת מערכות הרכב ו־ADAS' },
      { id: 'engines', name: 'מנועים ומערכות רכב' },
      { id: 'hybrid', name: 'רכב היברידי ורכב חשמלי' },
      { id: 'comms', name: 'תקשורת, סייבר ומערכות חשמל ממוחשבות' },
    ],
  },
  {
    code: '737913',
    name: 'מערכות אוטוטק ה (כיתה יד)',
    track: 'college',
    active: true,
    duration: '4 שעות',
    officialUrl:
      'https://sites.google.com/view/transp-exams/%D7%9E%D7%9B%D7%9C%D7%9C%D7%94/737913-%D7%9E%D7%A2%D7%A8%D7%9B%D7%95%D7%AA-%D7%90%D7%95%D7%98%D7%95%D7%98%D7%A7-%D7%94',
    officialName: 'השאלונים ודגמי התשובות של משרד החינוך',
    rule: 'ארבעה פרקים, 16 שאלות. עונים על שאלה אחת מכל פרק ועוד שש לבחירה: סך הכול 10 שאלות, 10 נקודות לכל שאלה. מצורפים נוסחאון ומילון מונחים.',
    structure: [
      { part: 'ארבעה פרקים', format: '16 שאלות, עונים על 10 (לפחות אחת מכל פרק)', points: '10 נק׳ לשאלה (100), שני סעיפים של 5' },
    ],
    sittings: [
      { id: '2026-spring', label: 'אביב תשפ"ו (2026)' },
      { id: '2025-spring', label: 'אביב תשפ"ה (2025)' },
      {
        id: '2024-spring',
        label: 'אביב תשפ"ד (2024)',
        rule: 'ארבעה פרקים, 16 שאלות. עונים על 10 שאלות לבחירה מכל השאלון, 10 נקודות לכל שאלה. משך הבחינה: 4 שעות ו־45 דקות.',
      },
      { id: '2023-spring', label: 'אביב תשפ"ג (2023)' },
      { id: '2022-spring', label: 'אביב תשפ"ב (2022)' },
    ],
    courses: [
      { id: 'systems', name: 'הנדסת מערכות הרכב ו־ADAS' },
      { id: 'engines', name: 'מנועים ומערכות להעברת הכוח' },
      { id: 'hybrid', name: 'רכב היברידי ורכב חשמלי' },
      { id: 'comms', name: 'מערכות תקשורת וסייבר' },
    ],
  },
  {
    code: '737921',
    name: 'הנדסת אוטוטק ט (כיתה יג)',
    track: 'college',
    active: true,
    duration: '4 שעות',
    officialUrl: OLD_SITE_737921,
    officialName: 'השאלונים והמחוונים של משרד החינוך',
    rule: 'ארבעה פרקים, 16 שאלות. עונים על שאלה אחת מכל פרק ועוד שש לבחירה: סך הכול 10 שאלות, 10 נקודות לכל שאלה.',
    structure: [
      { part: 'ארבעה פרקים', format: '16 שאלות, עונים על 10 (לפחות אחת מכל פרק)', points: '10 נק׳ לשאלה (100), שני סעיפים של 5' },
    ],
    sittings: [
      { id: '2026-spring', label: 'אביב תשפ"ו (2026)' },
      { id: '2025-spring', label: 'אביב תשפ"ה (2025)' },
      { id: '2024-spring', label: 'אביב תשפ"ד (2024)', rule: 'שלושה פרקים, 16 שאלות של 10 נקודות. אפשר לענות על כל השאלות, אך הציון המרבי הוא 100.' },
    ],
    courses: [
      { id: 'adas', name: 'הנדסת מערכות הרכב ו־ADAS' },
      { id: 'engines', name: 'מנועים ומערכות להעברת הכוח' },
      { id: 'hybrid', name: 'רכב היברידי וחשמלי, תקשורת וסייבר' },
      { id: 'robotics', name: 'רובוטיקה ברכב האוטונומי' },
    ],
  },
  {
    code: '737923',
    name: 'הנדסת אוטוטק ה (כיתה יד)',
    track: 'college',
    active: true,
    duration: '4 שעות',
    officialUrl:
      'https://sites.google.com/view/transp-exams/%D7%9E%D7%9B%D7%9C%D7%9C%D7%94/737923-%D7%94%D7%A0%D7%93%D7%A1%D7%AA-%D7%90%D7%95%D7%98%D7%95%D7%98%D7%A7-%D7%94',
    officialName: 'השאלונים והמחוונים של משרד החינוך',
    rule: 'שלושה פרקים, 16 שאלות. עונים על שאלה אחת מכל פרק ועוד שבע לבחירה: סך הכול 10 שאלות, 10 נקודות לכל שאלה.',
    structure: [
      { part: 'שלושה פרקים', format: '16 שאלות, עונים על 10 (לפחות אחת מכל פרק)', points: '10 נק׳ לשאלה (100), שני סעיפים של 5' },
    ],
    sittings: [
      { id: '2026-spring', label: 'אביב תשפ"ו (2026)' },
      { id: '2025-spring', label: 'אביב תשפ"ה (2025)' },
    ],
    courses: [
      { id: 'systems', name: 'הנדסת מערכות הרכב ו־ADAS' },
      { id: 'engines', name: 'מנועים ומערכות להעברת הכוח' },
      { id: 'hybrid', name: 'רכב היברידי וחשמלי' },
      { id: 'comms', name: 'תקשורת וסייבר ברכב' },
      { id: 'robotics', name: 'רובוטיקה ברכב האוטונומי' },
    ],
  },
];

export const OLD_SITE = 'https://sites.google.com/view/transp-exams';

export const difficultyLabel = (d: number) => '★'.repeat(d) + '☆'.repeat(3 - d);
