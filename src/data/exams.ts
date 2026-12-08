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
  sittings?: { id: string; label: string }[]; // מבחנים מלאים שהועברו לאתר
};

export type TrackId = 'mahat' | 'college' | 'school';

export const tracks: { id: TrackId; name: string; audience: string }[] = [
  { id: 'mahat', name: 'מה"ט – הנדסאי רכב', audience: 'סטודנטים במכללות מה"ט, בחינות גמר ממלכתיות' },
  { id: 'college', name: 'מכללה (יד)', audience: 'תחבורה מתקדמת ואוטוטק, בחינות משרד החינוך' },
  { id: 'school', name: 'תיכון (יג)', audience: 'מדעי התחבורה, בחינות משרד החינוך' },
];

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
    ],
    courses: [
      { id: 'method', name: 'שיטות אבחון ומדידות' },
      { id: 'engine', name: 'אבחון מנוע' },
      { id: 'electrical', name: 'אבחון מערכות חשמל' },
      { id: 'vehicle', name: 'אבחון מרכב ותמסורת' },
    ],
  },
  { code: '97010', name: 'רכב חשמלי – מעשי ועיוני', track: 'mahat', active: false, officialUrl: MAHAT_BANK },
  { code: '773701', name: 'שאלון השלמה', track: 'college', active: false },
  { code: '737001', name: 'תחבורה מתקדמת ט', track: 'college', active: false },
  { code: '737003', name: 'תחבורה מתקדמת ה', track: 'college', active: false },
  { code: '737911', name: 'מערכות אוטוטק ט', track: 'college', active: false },
  { code: '737913', name: 'מערכות אוטוטק ה', track: 'college', active: false },
  { code: '737921', name: 'הנדסת אוטוטק ט', track: 'college', active: false },
  { code: '737923', name: 'הנדסת אוטוטק ה', track: 'college', active: false },
  { code: '776381', name: 'מדעי התחבורה', track: 'school', active: false },
  { code: '776282', name: 'מדעי התחבורה', track: 'school', active: false },
];

export const OLD_SITE = 'https://sites.google.com/view/transp-exams';

export const difficultyLabel = (d: number) => '★'.repeat(d) + '☆'.repeat(3 - d);
