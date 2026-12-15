// פרטי בעל האתר. שדה ריק לא מוצג.
export const owner = {
  name: 'מוטי מרדכי שמכה',
  role: 'מרצה לרכב ולרכב חשמלי',
  institution: '',
  email: '',
  phone: '',
  about: 'חבר ועדת המקצוע תחבורה מתקדמת במשרד החינוך, ומעריך בכיר לבדיקת מבחני הנדסאים.',
};

// כתובת ה-Web App של Apps Script שכותב לגיליון "כניסות והערות". גיליון: https://docs.google.com/spreadsheets/d/1Z7CoM7LocGFQ5K3rzAG48JZqoX0eKVYs4lfz7fls2nw
export const feedback = {
  endpoint: 'https://script.google.com/macros/s/AKfycbyWXJdRlgxJsM_aR6Vzg7c0_11eYDYpd_r0fCoM6YLGcgbI4hHD6-pvVS17PEhuZlZNug/exec',
  groups: [] as string[], // הצעות לשדה הכיתה; ריק = טקסט חופשי
};

// התקנת האתר כאפליקציה ושמירת שאלון לשימוש בלי אינטרנט. כבוי כרגע מטעמים מסחריים; להחזרה: true
export const app = {
  install: false,
  offline: false,
};
