// מי כתב את השאלה: האתר, או מקור רשמי (בחינה, מאגר מה"ט, חוברת או מבחן של קורס).
// שאלה רשמית: אסור לשנות את הנוסח, את האפשרויות או את התשובה (tests/official-wording.test.ts).
// שאלה שנכתבה לאתר: מותר לשפר, למשל לאזן את אורך התשובות.
export const SITE_WRITTEN = /שאלת תרגול של האתר|תרגול מוטיטק|^תרגול[:：]/;

export const isSiteWritten = (label: string) => SITE_WRITTEN.test(label.trim());
