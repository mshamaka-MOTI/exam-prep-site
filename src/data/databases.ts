// מאגרי מידע לרכב ולתחבורה – מתוך המסמך של המרצה (עודכן לדצמבר 2026)
// cost: free = חינם, part = חינם חלקית / עם הרשמה, paid = בתשלום

export type Cost = 'free' | 'part' | 'paid';
export interface Db {
  n: string; u: string; d: string; cat: string; cost: Cost;
  gray?: boolean; vin?: boolean; video?: boolean; brands?: string[]; k?: string;
}

export const CATS: { id: string; t: string; need: string; intro: string }[] = [
  { id: 'parts', t: 'איתור מק"ט לפי מספר שלדה', need: 'מק"ט לפי VIN', intro: 'קטלוגי חלקים מקוריים (EPC) עם שרטוטי פיצוץ ומספרי OEM. מזינים VIN ומקבלים את הקונפיגורציה המדויקת של הרכב.' },
  { id: 'vin', t: 'פענוח VIN, נתוני יצרן וריקולים', need: 'פענוח VIN וריקולים', intro: 'נתונים רשמיים שהיצרנים מגישים לרשויות: מפרט טכני, ריקולים, עלוני שירות (TSB) ותלונות.' },
  { id: 'manuals', t: 'ספרי שירות, תרשימי חשמל ותרשימי זרימה', need: 'ספר שירות ותרשים חשמל', intro: 'נהלי פירוק, תרשימי חשמל, מיקומי מחברים ועצי אבחון.' },
  { id: 'dtc', t: 'דיאגנוסטיקה וקודי תקלה', need: 'קוד תקלה', intro: 'פענוח קודי OBD-II גנריים וקודים של יצרן, עם סיבות אפשריות וכיווני בדיקה.' },
  { id: 'scope', t: 'בדיקות סקופ ואותות ייחוס', need: 'סקופ ואותות תקינים', intro: 'אותות תקינים (Known Good), בדיקות מודרכות לחיישנים ולמפעילים, וחקרי מקרה של אבחון עם אוסצילוסקופ.' },
  { id: 'ai', t: 'מאגרים וכלי אבחון מבוססי AI', need: 'כלי AI לאבחון', intro: 'עוזרי אבחון שמקבלים קוד תקלה, תסמין או VIN ומחזירים סיבות מדורגות ובדיקות מומלצות. הם מציעים, לא קובעים: מאמתים במדידה.' },
  { id: 'oem', t: 'פורטלי מידע רשמיים של היצרנים', need: 'פורטל יצרן רשמי', intro: 'לפי רגולציית RMI באירופה כל יצרן חייב למכור למוסכים עצמאיים גישה למידע תיקון. ברוב הפורטלים אפשר לקנות גישה לשעה, ליום או לחודש.' },
  { id: 'china', t: 'יצרנים סיניים המיובאים לישראל', need: 'יצרן סיני', intro: 'הפורטלים הרשמיים למידע תיקון. כשאין פורטל אירופי פתוח מופיע הפורטל האוסטרלי: המבנה דומה, אבל המפרט עשוי להיות שונה מהדגם הישראלי.' },
  { id: 'ssp', t: 'חוברות SSP של פולקסווגן ואאודי', need: 'חוברות SSP (VAG)', intro: 'Self-Study Programmes: חוברות ההדרכה הפנימיות של קבוצת VW, עם הסבר מערכות, עקרונות פעולה וסכמות חשמל.' },
  { id: 'suppliers', t: 'יצרני רכיבים וחיישנים', need: 'יצרני רכיבים', intro: 'יצרני הרכיבים (OE) מפרסמים מידע חינמי: עקרונות פעולה, שיטות בדיקה, עלוני תקלות, הוראות התקנה והצלבות.' },
  { id: 'gov', t: 'מאגרי מידע ממשלתיים בישראל', need: 'מאגרים ממשלתיים', intro: 'מאגרים רשמיים של משרד התחבורה, בעברית: חיפוש לפי מספר רישוי, מפרט, היסטוריה, ריקולים ומוסכים מורשים.' },
  { id: 'ev', t: 'רכב חשמלי ומתח גבוה', need: 'רכב חשמלי ומתח גבוה', intro: 'דפי חילוץ שמראים היכן הסוללה, הכבלים ונקודות הניתוק, מדריכי חירום, ספרי שירות ונתוני סוללות.' },
];

export const DBS: Db[] = [
  // איתור מק"ט
  { cat: 'parts', n: '7zap', u: 'https://7zap.com/en/catalog/cars/', cost: 'free', vin: true, d: 'קטלוג OEM עם שרטוטי פיצוץ ומפענח VIN. הכיסוי הרחב ביותר בין האתרים החינמיים: כ־70 מותגים.' },
  { cat: 'parts', n: 'PartSouq', u: 'https://partsouq.com/', cost: 'free', vin: true, d: 'קטלוג EPC לפי VIN לעשרות מותגים, חזק ביפניים, קוריאניים וגרמניים. מציג מספרים מקוריים ומחלופים.' },
  { cat: 'parts', n: 'Amayama', u: 'https://www.amayama.com/en', cost: 'free', vin: true, brands: ['Toyota', 'Honda', 'Nissan', 'Mazda', 'Mitsubishi', 'Subaru', 'Suzuki', 'Hyundai', 'Kia'], d: 'חלקים מקוריים ליצרנים יפניים וקוריאניים, עם חיפוש לפי VIN ומספר פריים יפני.' },
  { cat: 'parts', n: 'MegaZip', u: 'https://www.megazip.net/', cost: 'free', vin: true, brands: ['Toyota', 'Honda', 'Nissan', 'Mitsubishi', 'Subaru', 'Suzuki'], d: 'שרטוטי חלקים מקוריים ל־Toyota, Lexus, Honda, Nissan, Subaru, Mitsubishi, Suzuki ועוד. התאמה לפי VIN או מספר מנוע.' },
  { cat: 'parts', n: 'RealOEM', u: 'https://www.realoem.com/', cost: 'free', vin: true, brands: ['BMW'], d: 'הקטלוג המקובל ל־BMW ו־MINI: פענוח 7 התווים האחרונים של ה־VIN ושרטוטי ETK מלאים.' },
  { cat: 'parts', n: 'RockAuto', u: 'https://www.rockauto.com/', cost: 'free', d: 'חלקי אפטרמרקט לפי שנה, דגם ומנוע, עם הצלבה ממספרי OEM לחלופות של מאות יצרנים.', k: 'הצלבה' },

  // VIN וריקולים
  { cat: 'vin', n: 'NHTSA vPIC VIN Decoder', u: 'https://vpic.nhtsa.dot.gov/decoder/', cost: 'free', vin: true, d: 'המאגר הרשמי של רשות הבטיחות האמריקאית: מפענח VIN למנוע, תיבה, מרכב ומפעל. כולל API פתוח.' },
  { cat: 'vin', n: 'NHTSA Recalls & TSBs', u: 'https://www.nhtsa.gov/recalls', cost: 'free', vin: true, d: 'ריקולים לפי VIN, וגם עלוני שירות טכניים (TSB), חקירות ותלונות לפי דגם ושנה.', k: 'TSB ריקול' },
  { cat: 'vin', n: 'VinDecoder.site', u: 'https://www.vindecoder.site/', cost: 'free', vin: true, d: 'ממשק נוח מעל נתוני NHTSA: מפרט, ריקולים, דירוגי בטיחות, תלונות ו־TSB בעמוד אחד.' },
  { cat: 'vin', n: 'FuelEconomy.gov', u: 'https://www.fueleconomy.gov/feg/findacar.shtml', cost: 'free', d: 'נתוני יצרן רשמיים על מנועים, תיבות, צריכת דלק ופליטות לכל דגם שנמכר בארה"ב.' },

  // ספרי שירות
  { cat: 'manuals', n: 'Operation CHARM', u: 'https://charm.li/', cost: 'free', gray: true, d: 'ספרי שירות מלאים לעשרות אלפי דגמים משנים 1982–2013, כולל Repair and Diagnosis ותרשימי חשמל. בלי הרשמה.' },
  { cat: 'manuals', n: 'LEMON Manuals', u: 'https://lemon-manuals.la/', cost: 'free', gray: true, d: 'ההמשך של CHARM: כל התוכן שלו ועוד דגמים חדשים יותר, לפי המפעילים עד 2025. ממוקד בשוק ארה"ב וקנדה.' },
  { cat: 'manuals', n: 'ספרייה ציבורית (ALLDATA / Chilton / EBSCO)', u: 'https://ricksfreeautorepairadvice.com/how-to-find-accurate-free-wiring-diagrams-for-any-vehicle/', cost: 'part', d: 'ספריות רבות מנויות ל־ALLDATA, Chilton או EBSCO, עם תרשימי חשמל של היצרן. גישה חינמית עם כרטיס קורא. הקישור מסביר איך לבדוק.' },
  { cat: 'manuals', n: 'YOUCANIC', u: 'https://www.youcanic.com/', cost: 'free', d: 'מדריכי תיקון ואבחון צעד אחר צעד, ורשימה מעודכנת של מקורות חינמיים לספרי שירות.' },
  { cat: 'manuals', n: 'ManualsLib', u: 'https://www.manualslib.com/brand/', cost: 'free', d: 'ספריית PDF גדולה של ספרי נהג ומדריכים טכניים, כולל חלק מספרי השירות ותרשימי החשמל לדגמים ישנים.' },

  // קודי תקלה
  { cat: 'dtc', n: 'OBD-Codes.com', u: 'https://www.obd-codes.com/', cost: 'free', d: 'המאגר הוותיק לקודי P, B, C, U: משמעות, תסמינים, סיבות ושלבי אבחון, ופורום פעיל.', k: 'OBD' },
  { cat: 'dtc', n: 'Engine-Codes.com', u: 'https://www.engine-codes.com/', cost: 'free', d: 'קודי תקלה לפי יצרן, עם הגדרות ייעודיות לעשרות מותגים.' },
  { cat: 'dtc', n: 'DTC Lookup (STAR EnviroTech)', u: 'https://www.dtclookup.com/', cost: 'free', d: 'כ־12,000 קודים, כולל קודים של 45 יצרנים. נוח בטלפון.' },
  { cat: 'dtc', n: "Rick's Free Auto Repair Advice", u: 'https://ricksfreeautorepairadvice.com/', cost: 'free', d: 'מאמרי אבחון מעמיקים של טכנאי ותיק, כולל סיכומי TSB ותקלות נפוצות לפי דגם.' },

  // סקופ
  { cat: 'scope', n: 'PicoScope Guided Tests', u: 'https://www.picoauto.com/library/automotive-guided-tests', cost: 'free', d: 'יותר מ־160 בדיקות מודרכות עם אותות לדוגמה והגדרות סקופ: התנעה וטעינה, חיישנים, מפעילים, הצתה, תקשורת ורכב חשמלי.', k: 'חיישן הצתה CAN' },
  { cat: 'scope', n: 'PicoScope Waveform Library', u: 'https://picoauto.com/library/waveform-library', cost: 'free', d: 'אלפי אותות של משתמשים מכל העולם, לפי רכב ורכיב, להשוואה מול המדידה שלך. הגישה המלאה דרך תוכנת PicoScope.' },
  { cat: 'scope', n: 'PicoScope Case Studies', u: 'https://www.picoauto.com/library/case-studies', cost: 'free', d: 'מאות חקרי מקרה מהשטח: התקלה, מה נמדד, איך נראה האות ומה הפתרון.' },
  { cat: 'scope', n: 'PicoScope Knowledge Base & Training', u: 'https://www.picoauto.com/library/picoscope-automotive-training/knowledge-base', cost: 'free', d: 'עקרונות מדידה, מתמרי לחץ, אבחון רשתות CAN והדרכות שימוש בתוכנה.', k: 'CAN' },
  { cat: 'scope', n: 'PicoScope Application Notes', u: 'https://www.picoauto.com/library/application-notes', cost: 'free', d: 'הערות יישום טכניות על שיטות מדידה ובדיקות מערכת.' },
  { cat: 'scope', n: 'TaT Known Good Scan & Scope Data', u: 'https://www.tat.net.au/scandata/scandata-public.php', cost: 'part', d: 'לייב־דאטה, אותות סקופ ומדידות רכיבים מכ־1,500 רכבים תקינים של 57 יצרנים. עיון חופשי, הורדה למנויים.', k: 'לייב דאטה' },
  { cat: 'scope', n: 'PicoScope Automotive (YouTube)', u: 'https://www.youtube.com/c/PicoScopeAutomotive', cost: 'free', video: true, d: 'הערוץ הרשמי של Pico: הדגמות מדידה ואבחון תקלות אמיתיות.' },
  { cat: 'scope', n: 'ScannerDanner (YouTube)', u: 'https://www.youtube.com/@ScannerDanner', cost: 'free', video: true, d: 'ערוץ ההדרכה הפופולרי לאבחון חשמלי עם סקופ ומולטימטר, ממקרים אמיתיים במוסך ובכיתה.' },

  // AI
  { cat: 'ai', n: 'MECH AI', u: 'https://mechai.app/', cost: 'part', d: 'צ\'אט AI למכונאים: סיבות מדורגות לקודי OBD2, עצי אבחון, ניתוח תמונות, ו־TSB וריקולים מנתוני NHTSA. ספריית הקודים פתוחה בלי הרשמה.' },
  { cat: 'ai', n: 'TorqueBot', u: 'https://torquebot.io/', cost: 'part', d: 'אבחון AI לפי דגם הרכב, כולל זיהוי נורות אזהרה מתמונה. לא צריך מתאם OBD. בשכבה החינמית מספר ההודעות מוגבל.' },
  { cat: 'ai', n: 'OBDAI', u: 'https://obdai.app/', cost: 'part', d: 'אפליקציית סורק OBD2 עם סוכן AI שקורא נתונים חיים ומציע סיבות. דורשת מתאם OBD2 אלחוטי.' },
  { cat: 'ai', n: 'DiagTech.AI', u: 'https://www.diagtech.ai/', cost: 'paid', d: 'עוזר אבחון לטכנאים: VIN או תסמין, ומקבלים סיבות אפשריות, שלבי בדיקה וניסוח לכרטיס העבודה. יש תקופת ניסיון.' },
  { cat: 'ai', n: 'ALLDATA Diagnostic Intelligence', u: 'https://www.alldata.com/', cost: 'paid', d: 'מקוד תקלה או תסמין לסיבות מדורגות, תיקונים מוכרים, נהלי היצרן וקישור ל־TSB ולתרשימי חשמל. למנויי ALLDATA.' },
  { cat: 'ai', n: 'Bosch ESI[tronic] AI Assistant', u: 'https://www.bosch-presse.de/pressportal/de/en/efficiently-find-the-right-repair-solution-ai-assistant-optimizes-esitronic-diagnostic-software-from-bosch-283840.html', cost: 'paid', d: 'עוזר AI בתוכנת האבחון של Bosch (חבילות Advanced ו־Master): מנתח תבניות תקלה ומציע פתרון או מסמך.' },
  { cat: 'ai', n: 'Mitchell 1 ProDemand + SureTrack', u: 'https://mitchell1.com/prodemand/', cost: 'paid', d: 'מידע תיקון של היצרן יחד עם נתונים מתיקונים אמיתיים בשטח. מדרג סיבות ומציע בדיקות מודרכות.' },
  { cat: 'ai', n: 'Identifix Direct-Hit', u: 'https://www.identifix.com/', cost: 'paid', d: 'יותר מ־3 מיליון תיקונים שטכנאים אישרו, לצד ספרי יצרן, תרשימי חשמל וזמני עבודה.' },
  { cat: 'ai', n: 'THINKCAR Tyler AI', u: 'https://www.thinkcar.com/', cost: 'paid', d: 'סוכן אבחון קולי בטאבלט THINKTOOL: מפרש קודים ומציע גורם שורש ותוכנית תיקון.' },
  { cat: 'ai', n: 'NotebookLM', u: 'https://notebooklm.google.com/', cost: 'free', d: 'מעלים ספרי שירות, חוברות SSP או עלוני יצרן ב־PDF ושואלים עליהם. כל תשובה מפנה לעמוד במקור.' },
  { cat: 'ai', n: 'Claude', u: 'https://claude.ai/', cost: 'part', d: 'עוזר כללי: מעלים PDF, צילום תרשים או צילום לייב־דאטה ומבקשים הסבר או תוכנית בדיקה. לא מכיר נתוני יצרן: בודקים ערכים ופינים מול המקור.' },
  { cat: 'ai', n: 'ChatGPT', u: 'https://chatgpt.com/', cost: 'part', d: 'עוזר כללי, באותו אופן. גם כאן בודקים כל ערך מול ספר השירות.' },

  // פורטלים רשמיים
  { cat: 'oem', n: 'VW Group erWin', u: 'https://erwin.vwgroup-datahub.com/', cost: 'paid', brands: ['VW', 'Audi', 'Skoda', 'SEAT / Cupra'], d: 'פורטל אחד ל־8 מותגים: VW, VW מסחרי, Audi, Škoda, SEAT, Cupra, Bentley ו־Lamborghini. מידע תיקון, תחזוקה ואבחון ODIS, וגם חוברות SSP רשמיות. רישיון משעה ועד שנה.' },
  { cat: 'oem', n: 'BMW Group AOS', u: 'https://aos.bmwgroup.com/', cost: 'paid', brands: ['BMW'], d: 'Aftersales Online System של BMW ו־MINI: מידע תיקון, תרשימי חשמל, עלונים, אבחון ותכנות.' },
  { cat: 'oem', n: 'Mercedes-Benz B2B Connect', u: 'https://b2bconnect.mercedes-benz.com/', cost: 'paid', brands: ['Mercedes'], d: 'גישה ל־XENTRY WIS: ספרי עבודה, תרשימי חשמל ונתונים טכניים, ולמערכות האבחון.' },
  { cat: 'oem', n: 'Porsche PCSS', u: 'https://pcss-tsi.porsche.com/landing/static/BE/start', cost: 'paid', brands: ['Porsche'], d: 'פורטל המידע הטכני של פורשה למוסכים עצמאיים.' },
  { cat: 'oem', n: 'Stellantis Service Box (PSA / Opel)', u: 'https://public.servicebox-parts.com/', cost: 'paid', brands: ['Peugeot / Citroën / DS', 'Opel'], d: 'Peugeot, Citroën, DS ו־Opel: מידע תיקון, תרשימי חשמל וקטלוג חלקים.' },
  { cat: 'oem', n: 'Stellantis – Fiat Technical Information', u: 'https://www.technicalinformation.fiat.com/', cost: 'paid', brands: ['Fiat / Alfa Romeo'], d: 'Fiat, Fiat Professional, Abarth, Alfa Romeo ו־Lancia.' },
  { cat: 'oem', n: 'Stellantis TechAuthority', u: 'https://stellantisiop.com/', cost: 'paid', brands: ['Jeep / Chrysler / RAM'], d: 'המידע הטכני למותגים האמריקאיים של Stellantis: Jeep, Chrysler, Dodge ו־RAM.' },
  { cat: 'oem', n: 'Renault New Dialogys', u: 'https://newdialogys.renault.com/', cost: 'paid', brands: ['Renault / Dacia'], d: 'Renault ו־Dacia: ספרי שירות, תרשימי חשמל ועלונים טכניים.' },
  { cat: 'oem', n: 'Ford Service Info', u: 'https://www.fordserviceinfo.com/', cost: 'paid', brands: ['Ford'], d: 'פורטל Ford of Europe: ספרי עבודה, תרשימי חשמל ואבחון.' },
  { cat: 'oem', n: 'Toyota Tech (TIS)', u: 'https://www.toyota-tech.eu/', cost: 'paid', brands: ['Toyota'], d: 'Toyota Motor Europe: ספרי שירות, תרשימי חשמל (EWD), עלונים טכניים ואבחון Techstream.' },
  { cat: 'oem', n: 'Lexus Tech', u: 'https://www.lexus-tech.eu/', cost: 'paid', brands: ['Toyota'], d: 'אותו פורטל, למותג Lexus.' },
  { cat: 'oem', n: 'Honda Techinfo Europe', u: 'https://www.techinfo.honda-eu.com/', cost: 'paid', brands: ['Honda'], d: 'מידע תיקון ותרשימי חשמל של Honda באירופה.' },
  { cat: 'oem', n: 'Nissan Europe', u: 'https://eu.nissan.biz/', cost: 'paid', brands: ['Nissan'], d: 'פורטל המידע הטכני של Nissan למוסכים עצמאיים (נדרשת הרשמה).' },
  { cat: 'oem', n: 'Hyundai Service', u: 'https://service.hyundai-motor.com/', cost: 'paid', brands: ['Hyundai'], d: 'מידע שירות, תרשימי חשמל ועלונים טכניים של Hyundai.' },
  { cat: 'oem', n: 'Kia Global Service Way', u: 'https://www.kia-hotline.com/euro5/login.tiles', cost: 'paid', brands: ['Kia'], d: 'פורטל המידע הטכני של Kia למוסכים עצמאיים באירופה, על אותה מערכת של Hyundai.' },
  { cat: 'oem', n: 'Mitsubishi Techinfo Europe', u: 'https://www.mitsubishitechinfo.eu/', cost: 'paid', brands: ['Mitsubishi'], d: 'פורטל המידע הטכני של Mitsubishi באירופה.' },
  { cat: 'oem', n: 'Volvo Workshop Support Platform', u: 'https://gold.volvocars.biz/', cost: 'paid', brands: ['Volvo'], d: 'פורטל התיקון הרשמי של Volvo Cars למוסכים עצמאיים: נהלי עבודה, חלפים ומידע אבחון. נדרשת הרשמה.' },
  { cat: 'oem', n: 'Jaguar TOPIx', u: 'https://topix.jaguar.jlrext.com/', cost: 'paid', brands: ['Jaguar / Land Rover'], d: 'ספרי שירות, תרשימי חשמל ואבחון Pathfinder של Jaguar.' },
  { cat: 'oem', n: 'Land Rover TOPIx', u: 'https://topix.landrover.jlrext.com/', cost: 'paid', brands: ['Jaguar / Land Rover'], d: 'אותו פורטל, ל־Land Rover ו־Range Rover.' },
  { cat: 'oem', n: 'ACEA – רשימת כל פורטלי היצרנים', u: 'https://www.acea.auto/fact/rmi-service-information/', cost: 'free', d: 'הרשימה הרשמית של כתובות פורטלי RMI לכל יצרני הרכב והמשאיות באירופה, כולל Ferrari, Iveco, MAN, Scania, DAF ו־Volvo Trucks.' },
  { cat: 'oem', n: 'OEM1Stop (ארה"ב)', u: 'https://www.oem1stop.com/', cost: 'free', brands: ['Mazda', 'Subaru', 'Suzuki', 'Kia'], d: 'קישורים לפורטלי כל היצרנים בשוק האמריקאי, כולל Kia, Mazda, Subaru, Suzuki ו־GM.' },
  { cat: 'oem', n: 'HaynesPro WorkshopData', u: 'https://www.haynespro.com/', cost: 'paid', d: 'פלטפורמה רב־מותגית: תרשימי חשמל, נהלי תיקון, ערכים טכניים ועצי אבחון. נפוצה במוסכים עצמאיים.' },
  { cat: 'oem', n: 'Autodata', u: 'https://www.autodata-group.com/', cost: 'paid', d: 'פלטפורמה רב־מותגית: תרשימי חשמל, ערכי כיוון, מומנטים, מיקומי רכיבים ומידע אבחון.' },

  // סיניים
  { cat: 'china', n: 'BYD Europe RMI', u: 'https://eurmi.byd.com/home', cost: 'paid', brands: ['BYD'], d: 'פורטל המידע הרשמי של BYD לרכבים פרטיים באירופה. לרכב מסחרי יש פורטל נפרד.' },
  { cat: 'china', n: 'MG Motor Europe RMI', u: 'https://rmi.mgmotor.eu/', cost: 'paid', brands: ['MG / Maxus'], d: 'תרשימי חשמל, ספרי שירות, עלונים, עדכוני תוכנה, נהלי פחחות וזמני עבודה. גישה גם לפי שעה. מתאים גם ל־Maxus (SAIC).' },
  { cat: 'china', n: 'XPENG TIS', u: 'https://tis.xpeng.com/#/home', cost: 'paid', brands: ['XPENG'], d: 'מערכת ספרי התיקון של XPENG, מתוך עמוד השירות הרשמי.' },
  { cat: 'china', n: 'Leapmotor (דרך Stellantis)', u: 'https://www.technicalinformation.fiat.com/tech-info-web/web/index.do', cost: 'paid', brands: ['Leapmotor'], d: 'Leapmotor International היא מיזם עם Stellantis, ולכן המידע הטכני שלה נמצא בפורטל של Fiat/Stellantis.' },
  { cat: 'china', n: 'Chery MVIS (אוסטרליה)', u: 'https://chery-mvis.com.au/', cost: 'paid', brands: ['Chery / Omoda / Jaecoo'], d: 'פורטל השירות של Chery. Omoda ו־Jaecoo שייכים לקבוצה, אבל הפורטל לא מזכיר אותם במפורש.' },
  { cat: 'china', n: 'Geely RMI (אוסטרליה)', u: 'https://rmiaus.geely.com/login/#/Login', cost: 'paid', brands: ['Geely / ZEEKR'], d: 'פורטל מידע התיקון הרשמי של Geely. נדרשת הרשמה.' },
  { cat: 'china', n: 'ZEEKR RMI (אוסטרליה)', u: 'https://www.zeekrlife.com/en-au/rmi', cost: 'paid', brands: ['Geely / ZEEKR'], d: 'עמוד הגישה למידע תיקון של ZEEKR.' },
  { cat: 'china', n: 'GWM Service (אוסטרליה)', u: 'https://gwmservice.com.au/', cost: 'paid', brands: ['GWM / Ora / Haval'], d: 'פורטל השירות של Great Wall Motor: Ora, Haval ו־Tank.' },
  { cat: 'china', n: 'Deepal – Right 2 Repair', u: 'https://www.right-2-repair.com.au/deepal', cost: 'paid', brands: ['Deepal'], d: 'מידע תיקון ל־Deepal (Changan). האתר של צד שלישי ולא של היצרן: לבדוק לפני שמסתמכים.' },
  { cat: 'china', n: 'NIO – מדריכי רכב רשמיים', u: 'https://www.nio.com/vehicle/guide/es8-user-manual', cost: 'free', brands: ['NIO'], d: 'ל־NIO אין פורטל RMI פתוח למוסכים. באתר הרשמי יש ספרי נהג מלאים ל־ES8, EL6, EL7, EL8, ET5 ו־ET7, כולל רשימת נורות האזהרה (למשל תקלת טעינת מצבר 12V). החומר הטכני העמוק עובר דרך היבואן. למרצה יש חומר הדרכה פנימי ל־ES8 מהשתלמות היבואן (ארכיטקטורת חשמל ובקרה, התנעת עזר, רשימת קיצורים), שסומן כחסוי, ולכן אינו מקושר כאן.' },
  { cat: 'china', n: '17vin – NIO', u: 'https://en.17vin.com/automotive_repair_manual_wiring_diagrams/NIO/7585.html', cost: 'paid', brands: ['NIO'], d: 'ספר תיקון ותרשימי חשמל ל־NIO ET5 (2022) מהשוק הסיני. האתר של צד שלישי והמפרט עשוי להיות שונה מהדגם הישראלי: לבדוק לפני שמסתמכים.' },
  { cat: 'china', n: 'TaT – OEM Information Resource', u: 'https://www.tat.net.au/scandata/air-public.php', cost: 'part', brands: ['BYD', 'MG / Maxus', 'XPENG', 'Leapmotor', 'Chery / Omoda / Jaecoo', 'Geely / ZEEKR', 'GWM / Ora / Haval', 'Deepal'], d: 'אינדקס לפי יצרן עם קישורים לפורטלי שירות, מכשירי אבחון וריקולים, ל־15 מותגים סיניים. חלק מהפרטים למנויים.' },

  // SSP
  { cat: 'ssp', n: 'Volkspage – SSP 1–100', u: 'https://www.volkspage.net/technik/ssp/index1_eng.php', cost: 'free', gray: true, brands: ['VW', 'Audi', 'Skoda', 'SEAT / Cupra'], d: 'הארכיון הפופולרי של חוברות SSP באנגלית: מנועים, תיבות, מערכות נוחות, CAN-Bus ועוד.', k: 'CAN' },
  { cat: 'ssp', n: 'Volkspage – SSP 101–200', u: 'https://www.volkspage.net/technik/ssp/index2_eng.php', cost: 'free', gray: true, brands: ['VW', 'Audi', 'Skoda', 'SEAT / Cupra'], d: 'המשך הארכיון: חוברות 101–200.' },
  { cat: 'ssp', n: 'Volkspage – SSP 201–300', u: 'https://www.volkspage.net/technik/ssp/index3_eng.php', cost: 'free', gray: true, brands: ['VW', 'Audi', 'Skoda', 'SEAT / Cupra'], d: 'המשך הארכיון: חוברות 201–300.' },
  { cat: 'ssp', n: 'Volkspage – SSP 301–400', u: 'https://www.volkspage.net/technik/ssp/index4_eng.php', cost: 'free', gray: true, brands: ['VW', 'Audi', 'Skoda', 'SEAT / Cupra'], d: 'המשך הארכיון: חוברות 301–400, דגמים ומערכות חדשים יותר.' },
  { cat: 'ssp', n: 'Ross-Tech Wiki', u: 'https://wiki.ross-tech.com/', cost: 'free', brands: ['VW', 'Audi', 'Skoda', 'SEAT / Cupra'], d: 'קודי תקלה של VAG עם סיבות ופתרונות, בלוקי מדידה, קידוד ונהלי התאמה. הבסיס של VCDS.', k: 'קוד תקלה' },

  // יצרני רכיבים
  { cat: 'suppliers', n: 'HELLA TECH WORLD', u: 'https://www.hella.com/techworld/en/', cost: 'free', d: 'מאות עלוני אבחון ותיקון, מדריכי בדיקה לחיישנים ורכיבי חשמל, תאורה, מיזוג וקירור, וסרטוני התקנה. בלי הרשמה.', k: 'חיישן' },
  { cat: 'suppliers', n: 'Bosch Automotive Aftermarket', u: 'https://www.boschaftermarket.com/', cost: 'free', d: 'קטלוג ומידע טכני על חיישנים, הזרקה, הצתה, בלמים ומצברים.' },
  { cat: 'suppliers', n: 'DENSO Aftermarket Europe', u: 'https://www.denso-am.eu/', cost: 'free', d: 'קטלוג ודפי מידע על חיישני למבדה, מצתים, מערכות מנוע ומיזוג.', k: 'למבדה' },
  { cat: 'suppliers', n: 'Continental Aftermarket (Siemens VDO)', u: 'https://www.continental-aftermarket.com/', cost: 'free', d: 'חיישנים, משאבות דלק, מכלולי מצערת, TPMS ומכשירי מחוונים, כולל הוראות בדיקה.' },
  { cat: 'suppliers', n: 'Delphi Technologies (PHINIA)', u: 'https://www.delphiautoparts.com/', cost: 'free', d: 'מערכות דלק ודיזל, הצתה, ניהול מנוע, חיישנים ובלמים.' },
  { cat: 'suppliers', n: 'Schaeffler REPXPERT', u: 'https://www.repxpert.com/', cost: 'part', d: 'LuK, INA, FAG: עלוני תקלות, הוראות התקנה וסרטונים למצמדים, רצועות ומיסבים. חלק דורש הרשמה חינמית.', k: 'מצמד' },
  { cat: 'suppliers', n: 'Motorservice (Pierburg / Kolbenschmidt)', u: 'https://www.ms-motorservice.com/int/en/technical-know-how/technical-information', cost: 'free', d: 'עלוני שירות ומדריכים על שסתומי EGR, משאבות, מדי זרימת אוויר, טורבו ורכיבי מנוע.', k: 'EGR MAF' },
  { cat: 'suppliers', n: 'MAHLE Aftermarket', u: 'https://www.mahle-aftermarket.com/', cost: 'free', d: 'בוכנות, מסננים, ניהול תרמי ומיזוג, כולל עלוני תקלות נפוצות.' },
  { cat: 'suppliers', n: 'ZF Aftermarket (TRW, Lemförder, Sachs)', u: 'https://aftermarket.zf.com/', cost: 'free', d: 'בלמים, היגוי, מתלים, בולמים ותיבות הילוכים.' },
  { cat: 'suppliers', n: 'Valeo Service', u: 'https://www.valeoservice.com/', cost: 'free', d: 'מצמדים, מערכות חשמל, תאורה, מיזוג ומגבים, ואפליקציית עזר טכני.' },

  // ממשלתי
  { cat: 'gov', n: 'מספרי רישוי של כלי רכב פרטיים ומסחריים', u: 'https://www.gov.il/he/departments/dynamiccollectors/private-and-commercial-vehicles', cost: 'free', d: 'מזינים מספר רישוי ומקבלים את המפרט הטכני הרשמי. פרטיים משנת 1996 ומסחריים עד 3,500 ק"ג משנת 1998.' },
  { cat: 'gov', n: 'תוצרים ודגמים של כלי רכב בישראל', u: 'https://www.gov.il/he/departments/dynamiccollectors/car-models', cost: 'free', d: 'נתונים רשמיים לכל דגם פרטי ומסחרי, כולל פליטות WLTP.' },
  { cat: 'gov', n: 'היסטוריית כלי רכב פרטיים', u: 'https://www.gov.il/he/departments/dynamiccollectors/private_vehicle_history_1', cost: 'free', d: 'קילומטראז\' מהטסטים ושינויי מבנה (צבע, צמיג, גפ"מ) משנת 2017, ומעבר למאגר מספר הבעלויות.' },
  { cat: 'gov', n: 'בירור קריאה חוזרת (Recall)', u: 'https://www.gov.il/he/service/recall-vehicle', cost: 'free', d: 'בדיקה אם יש על הרכב קריאה חוזרת. ריקול שלא בוצע תוך חצי שנה עלול לחסום טסט והעברת בעלות.', k: 'ריקול' },
  { cat: 'gov', n: 'מוסכים מורשים ומכוני רישוי', u: 'https://www.gov.il/he/departments/dynamiccollectors/garages-and-licensing-institutes', cost: 'free', d: 'המוסכים ומכוני הרישוי בפיקוח משרד התחבורה, לפי יישוב, סוג ומקצוע.' },
  { cat: 'gov', n: 'מאגר כלי רכב ביבוא אישי', u: 'https://www.gov.il/he/service/personalimport-vehicle-database', cost: 'free', d: 'רכבים ביבוא אישי: דגם, שנה, נתונים טכניים וסטטוס רישוי.' },

  // חשמלי
  { cat: 'ev', n: 'Euro Rescue (Euro NCAP)', u: 'https://rescue.euroncap.com/', cost: 'free', d: 'דפי חילוץ לפי ISO 17840 ליותר מ־1,500 דגמים: מיקום סוללת המתח הגבוה, הכבלים ונקודות הניתוק. גם באפליקציה.', k: 'חילוץ ניתוק' },
  { cat: 'ev', n: 'NIO – דפי חילוץ ומדריכי חירום', u: 'https://www.nio.com/vehicle/guide/es8-rescue-sheet', cost: 'free', brands: ['NIO'], d: 'דף חילוץ (Rescue Sheet) ומדריך חירום (Emergency Response Guide) לכל דגם: מיקום סוללת המתח הגבוה, נקודות ניתוק, הרמה וגרירה. הקישור ל־ES8, ובאותו עמוד יש גם EL6, EL7, EL8, ET5 ו־ET7.', k: 'חילוץ ניתוק' },
  { cat: 'ev', n: 'Tesla Service Manual', u: 'https://service.tesla.com/docs/Model3/ServiceManual/en-us/index.html', cost: 'free', brands: ['Tesla'], d: 'ספרי השירות של Tesla פתוחים בלי הרשמה, כולל מערכת מתח גבוה ונוהלי בדיקה. הקישור ל־Model 3, ויש ספרים גם ל־S, X ו־Y.' },
  { cat: 'ev', n: 'Tesla Electrical Reference', u: 'https://service.tesla.com/docs/Model3/ElectricalReference/', cost: 'free', brands: ['Tesla'], d: 'תרשימי חשמל אינטראקטיביים ומדריך מחברים. מעגלי מתח גבוה מסומנים בקידומת HV_.' },
  { cat: 'ev', n: 'NFPA – EV Quick Reference', u: 'https://www.nfpa.org/downloadable-resources/guides/electric-and-hybrid-vehicle-quick-reference-fire-service-edition', cost: 'free', d: 'כרטיס עזר מהיר לצוותי כיבוי והצלה באירועים עם רכב חשמלי או היברידי.' },
  { cat: 'ev', n: 'AFDC – EV Safety Training', u: 'https://afdc.energy.gov/vehicles/electric_responders.html', cost: 'free', d: 'הדרכות, מדריכי חירום (ERG) של יצרנים ומשאבי בטיחות של משרד האנרגיה האמריקאי.' },
  { cat: 'ev', n: 'EV Database', u: 'https://ev-database.org/', cost: 'free', d: 'מפרט כל הרכבים החשמליים באירופה: סוללה שמישה, צריכה, הספק טעינה, טווח, והשוואה בין דגמים.', k: 'סוללה טעינה' },
];

export const NOTES = [
  'תרשימי חשמל ועצי אבחון של דגמים חדשים זמינים במלואם בעיקר בפורטלים הרשמיים, בתשלום.',
  'חלק מהאתרים מבוססים על השוק האמריקאי. מספרי חלקים לרכבים אירופיים או ישראליים עשויים להיות שונים: עדיף לחפש לפי VIN.',
  'כלי AI מציעים סיבות סבירות ולא קובעים אבחנה. לפני החלפת חלק מאמתים במדידה ומול נתוני היצרן.',
  'אתרים שמסומנים "תחום אפור" מארחים ספרי שירות של יצרנים בלי רישיון מוצהר. הזמינות שלהם עלולה להשתנות.',
  'היבואנים בישראל לא תמיד נותנים גישה דרך הפורטלים האירופיים לרכבים שייבאו. אם יש בעיה, בודקים מול היבואן.',
  'עבודה על מתח גבוה מחייבת הכשרה וציוד מגן. לפני כל עבודה בודקים בספר השירות את נוהל הניתוק ומוודאים העדר מתח במדידה.',
];

// מאגרים מומלצים לכל נושא לימוד: סיומת מזהה הנושא → שמות מאגרים
export const TOPIC_DBS: [RegExp, string[]][] = [
  [/^(battery|batteries|battery-tech|charging|hv-.*|hybrid-.*|electric-motors|thermal-management)$/, ['Euro Rescue (Euro NCAP)', 'EV Database', 'Tesla Service Manual']],
  [/^networks$/, ['PicoScope Knowledge Base & Training', 'PicoScope Guided Tests', 'Volkspage – SSP 1–100']],
  [/^(diagnostic-process|fault-cases|oscilloscope|components-sensors|engine-sensors|sensors-control|wiring-diagrams)$/, ['PicoScope Guided Tests', 'OBD-Codes.com', 'HELLA TECH WORLD']],
  [/^(ignition|fuel-injection|fuel-systems|fuels-injection|engine-management|emissions|intake-turbo|forced-induction)$/, ['PicoScope Guided Tests', 'DENSO Aftermarket Europe', 'Motorservice (Pierburg / Kolbenschmidt)']],
  [/^(adas|autonomous|body-electronics|body-systems|lighting)$/, ['HELLA TECH WORLD', 'Continental Aftermarket (Siemens VDO)', 'NHTSA Recalls & TSBs']],
  [/^(brakes|brakes-abs|brakes-safety|air-brakes|chassis|chassis-body|suspension|steering-alignment|steering-tires-suspension)$/, ['ZF Aftermarket (TRW, Lemförder, Sachs)', 'Schaeffler REPXPERT', 'NHTSA Recalls & TSBs']],
  [/^(drivetrain|transmissions)$/, ['Schaeffler REPXPERT', 'ZF Aftermarket (TRW, Lemförder, Sachs)', 'Valeo Service']],
  [/^(charging-starting|starting)$/, ['PicoScope Guided Tests', 'Bosch Automotive Aftermarket', 'Valeo Service']],
  [/^(air-conditioning|cooling-lubrication)$/, ['MAHLE Aftermarket', 'Valeo Service', 'DENSO Aftermarket Europe']],
  [/^technical-english$/, ['NHTSA Recalls & TSBs', 'OBD-Codes.com', 'PicoScope Case Studies']],
];

export function topicDbs(topicId: string): Db[] {
  const slug = topicId.split('/').pop() || '';
  const hit = TOPIC_DBS.find(([re]) => re.test(slug));
  return hit ? hit[1].map((n) => DBS.find((d) => d.n === n)!).filter(Boolean) : [];
}
