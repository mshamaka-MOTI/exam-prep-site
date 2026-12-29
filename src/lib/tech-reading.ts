// נתוני המעבדה "קריאת קטע באנגלית עם מילון צף" (TechReadingLab). בלי DOM.
// הקטעים נכתבו במיוחד לאתר (לא מספרים, לא ממבחנים ולא מהשיעורים), ברמה של קטעי הבחינה.
// התרגומים לקוחים מטבלאות המונחים בשיעורי האנגלית הטכנית (737001, 737003, 7379xx, 97007).
// סימון מונח בטקסט: [[מילה]] או [[מילה|מפתח]]. המפתח (או המילה באותיות קטנות) חייב להופיע ב־terms.

export type Opt = { t: string; ok?: boolean; why: string };
export type Q = { q: string; opts: Opt[] };
export type SetId = 'drive' | 'engine' | 'ev' | 'diag' | 'highvolt';
export type Passage = {
  id: string;
  set: SetId;
  title: string; // כותרת באנגלית
  he: string; // נושא בעברית
  lines: string[]; // משפטים ממוספרים
  terms: Record<string, string>; // מפתח → תרגום והסבר בעברית
  qs: Q[]; // שאלות הבנה בעברית
  word: Q; // "איזו מילה פירושה..."
};

export const SET_NAMES: Record<SetId, string> = {
  drive: 'תמסורת, מתלים ובטיחות',
  engine: 'קירור, ניהול מנוע ופליטות',
  ev: 'ADAS ומתח גבוה',
  diag: 'אבחון וקודי תקלה',
  highvolt: 'מתח גבוה: בטיחות וטעינה',
};

export const PASSAGES: Passage[] = [
  {
    id: 'gearbox', set: 'drive', title: 'Manual Gearbox and Clutch', he: 'תיבת הילוכים ידנית ומצמד',
    lines: [
      'In a [[manual transmission]], the driver presses the [[clutch pedal]] to disconnect the engine from the [[gearbox]] before changing gear.',
      'Inside the gearbox, pairs of [[gears]] with different numbers of teeth give each gear its own [[gear ratio]].',
      'First gear provides high [[torque]] at low road speed, so it is used for moving off and for steep hills.',
      'A [[synchronizer ring]] matches the speed of the gear to the speed of the shaft, which allows a quiet gear change.',
      'The power then flows through the [[drive shaft]] to the [[differential]], which lets the left and right wheels turn at different speeds in a corner.',
      'On a long downhill road, drivers [[should]] [[downshift]] and use [[engine braking]] instead of coasting in neutral.',
      'This [[reduces]] the load on the brakes and helps [[prevent]] overheating.',
    ],
    terms: {
      'manual transmission': 'תיבת הילוכים ידנית',
      'clutch pedal': 'דוושת המצמד: המצמד מנתק את המנוע מתיבת ההילוכים',
      gearbox: 'תיבת הילוכים (תמסורת)',
      gears: 'גלגלי שיניים',
      'gear ratio': 'יחס העברה',
      torque: 'מומנט',
      'synchronizer ring': 'טבעת סינכרון, מסנכרן (בתיבה ידנית)',
      'drive shaft': 'גל הינע',
      differential: 'דיפרנציאל: מאפשר לגלגלים להסתובב במהירויות שונות',
      should: 'מומלץ (לא חובה)',
      downshift: 'להוריד הילוך',
      'engine braking': 'בלימת מנוע',
      reduces: 'מקטין (לא "מבטל"!)',
      prevent: 'למנוע',
    },
    qs: [
      {
        q: 'לפי שורה 1, מה התפקיד של דוושת המצמד?',
        opts: [
          { t: 'לנתק את המנוע מתיבת ההילוכים לפני החלפת הילוך', ok: true, why: 'נכון. שורה 1: <i>to disconnect the engine from the gearbox before changing gear</i>.' },
          { t: 'לקבוע את יחס ההעברה של כל הילוך', why: 'לפי שורה 2, את יחס ההעברה קובעים זוגות גלגלי השיניים בתוך התיבה.' },
          { t: 'לאפשר לגלגלים להסתובב במהירויות שונות בפנייה', why: 'זה התפקיד של ה־differential (שורה 5), לא של המצמד.' },
        ],
      },
      {
        q: 'לפי שורה 3, למה משתמשים בהילוך ראשון?',
        opts: [
          { t: 'הוא נותן מומנט גבוה במהירות נמוכה: לזינוק ולעלייה תלולה', ok: true, why: 'נכון. שורה 3: <i>high torque at low road speed</i>, ולכן <i>moving off</i> (זינוק) ו־<i>steep hills</i>.' },
          { t: 'הוא חוסך דלק בנסיעה מהירה', why: 'הקטע לא אומר את זה. עונים רק לפי מה שכתוב.' },
          { t: 'הוא מקטין את העומס על הבלמים בירידה', why: 'הקטע מדבר על הורדת הילוך ובלימת מנוע בירידה (שורות 6–7), לא על הילוך ראשון.' },
        ],
      },
      {
        q: 'לפי שורה 7, מה בלימת מנוע עושה לעומס על הבלמים?',
        opts: [
          { t: 'מקטינה אותו', ok: true, why: 'נכון. <i>reduces</i> = מקטין. זו המלכודת הנפוצה בשאלות נכון / לא נכון.' },
          { t: 'מבטלת אותו לחלוטין', why: 'מבטל לחלוטין זה <i>eliminate</i>. בקטע כתוב <i>reduces</i>, כלומר מקטין.' },
          { t: 'מגדילה אותו, ולכן צריך לנסוע בניוטרל', why: 'הפוך: הקטע ממליץ <i>instead of coasting in neutral</i>, כלומר במקום לגלוש בניוטרל.' },
        ],
      },
    ],
    word: {
      q: 'איזו מילה בקטע פירושה <b>מסנכרן (טבעת סינכרון)</b>?',
      opts: [
        { t: 'synchronizer ring', ok: true, why: 'נכון. היא משווה את מהירות גלגל השיניים למהירות הציר (שורה 4).' },
        { t: 'differential', why: 'differential = דיפרנציאל, שמאפשר לגלגלים להסתובב במהירויות שונות.' },
        { t: 'drive shaft', why: 'drive shaft = גל הינע, שמעביר את הכוח אל הדיפרנציאל.' },
        { t: 'clutch pedal', why: 'clutch pedal = דוושת המצמד.' },
      ],
    },
  },
  {
    id: 'strut', set: 'drive', title: 'Replacing a Front Strut', he: 'החלפת תומכן קדמי',
    lines: [
      '[[WARNING]]: Never work under a vehicle that is supported only by a [[jack]].',
      'Raise the vehicle, place [[jack stands]] under the lifting points, and wear [[protective equipment]] such as [[safety goggles]] and [[gloves]].',
      'The front [[strut]] combines the [[shock absorber]] and the [[coil spring]] in one unit.',
      'Before you remove the strut, disconnect the [[sway bar]] link and check the [[control arm]] for [[wear]].',
      'The coil spring is under high load, so it [[must]] be compressed with a [[special tool]] before the top nut is loosened.',
      'After installation, tighten all bolts to the specified [[tightening torque]].',
      'Finally, check the [[wheel alignment]], because a new strut [[may]] change the wheel angles.',
    ],
    terms: {
      warning: 'אזהרה: סכנה לאדם (פציעה)',
      jack: 'מגבה (ג׳ק)',
      'jack stands': 'תומכים (חמורים)',
      'protective equipment': 'ציוד מגן',
      'safety goggles': 'משקפי מגן',
      gloves: 'כפפות',
      strut: 'תומכן: בולם וקפיץ סליל ביחידה אחת (מקפרסון)',
      'shock absorber': 'בולם זעזועים',
      'coil spring': 'קפיץ סליל',
      'sway bar': 'מוט מייצב: מונע הטיית מרכב בפנייה',
      'control arm': 'זרוע (משולש): מחברת את הגלגל לשלדה',
      wear: 'שחיקה, בלאי',
      must: 'חובה',
      'special tool': 'כלי מיוחד',
      'tightening torque': 'מומנט הידוק',
      'wheel alignment': 'כיוון גלגלים',
      may: 'ייתכן, אפשרי',
    },
    qs: [
      {
        q: 'לפי שורה 1, מה אסור לעשות?',
        opts: [
          { t: 'לעבוד מתחת לרכב שנתמך רק במגבה', ok: true, why: 'נכון. <i>Never</i> = אסור, לעולם לא. <i>supported only by a jack</i> = נתמך רק במגבה.' },
          { t: 'להרים את הרכב במגבה', why: 'מותר להרים במגבה. אסור לעבוד מתחתיו כשרק המגבה מחזיק אותו. לכן שמים תומכים (שורה 2).' },
          { t: 'להשתמש בתומכים (jack stands)', why: 'הפוך: שורה 2 אומרת לשים jack stands מתחת לנקודות ההרמה.' },
        ],
      },
      {
        q: 'מה זה strut, לפי שורה 3?',
        opts: [
          { t: 'בולם זעזועים וקפיץ סליל ביחידה אחת', ok: true, why: 'נכון. <i>combines the shock absorber and the coil spring in one unit</i>.' },
          { t: 'מוט מייצב נגד הטיית המרכב', why: 'זה ה־sway bar (שורה 4).' },
          { t: 'זרוע שמחברת את הגלגל לשלדה', why: 'זו ה־control arm (שורה 4).' },
        ],
      },
      {
        q: 'לפי שורה 5, מה חובה לעשות לפני ששחררים את האום העליון?',
        opts: [
          { t: 'לכווץ את הקפיץ בכלי מיוחד', ok: true, why: 'נכון. <i>must be compressed with a special tool before the top nut is loosened</i>. must = חובה.' },
          { t: 'לנתק את מוט המייצב', why: 'זה כתוב בשורה 4, לפני הוצאת התומכן. השאלה שואלת על שורה 5 ועל האום העליון.' },
          { t: 'לבדוק כיוון גלגלים', why: 'את כיוון הגלגלים בודקים בסוף, אחרי ההתקנה (שורה 7).' },
        ],
      },
    ],
    word: {
      q: 'איזו מילה בקטע פירושה <b>מומנט הידוק</b>?',
      opts: [
        { t: 'tightening torque', ok: true, why: 'נכון. מהדקים את הברגים לפי הערך שבנתוני היצרן (שורה 6).' },
        { t: 'wheel alignment', why: 'wheel alignment = כיוון גלגלים.' },
        { t: 'control arm', why: 'control arm = זרוע (משולש).' },
        { t: 'coil spring', why: 'coil spring = קפיץ סליל.' },
      ],
    },
  },
  {
    id: 'cooling', set: 'engine', title: 'Engine Cooling System', he: 'מערכת הקירור',
    lines: [
      'The [[cooling system]] keeps the engine at its best working temperature.',
      'The [[water pump]] moves [[coolant]] through the [[water jackets]] around the cylinders, where the liquid absorbs heat.',
      'When the engine is cold, the [[thermostat]] stays closed, so coolant does not flow to the [[radiator]] and the engine warms up quickly.',
      'As the temperature rises, the thermostat opens, and hot coolant flows to the radiator, which transfers the heat to the outside air.',
      'At low vehicle speed, an electric [[cooling fan]] pulls air through the radiator.',
      'When the coolant expands, the extra liquid flows into the [[overflow reservoir]].',
      '[[Never]] open the radiator cap while the engine is hot.',
    ],
    terms: {
      'cooling system': 'מערכת הקירור',
      'water pump': 'משאבת מים: מזרימה את נוזל הקירור',
      coolant: 'נוזל קירור: סופג חום מהמנוע ומעביר אותו למקרן',
      'water jackets': 'חלוקים (מעברי מים) סביב הצילינדרים',
      thermostat: 'תרמוסטט: סגור כשהמנוע קר, נפתח כשהוא מתחמם',
      radiator: 'מקרן (רדיאטור): מעביר את החום מהנוזל לאוויר',
      'cooling fan': 'מאוורר קירור: מושך אוויר דרך המקרן',
      'overflow reservoir': 'מכל עודפים: קולט את הנוזל שמתפשט בחום',
      never: 'אסור, לעולם לא',
    },
    qs: [
      {
        q: 'לפי שורה 3, מה קורה כשהמנוע קר?',
        opts: [
          { t: 'התרמוסטט סגור, הנוזל לא זורם למקרן, והמנוע מתחמם מהר', ok: true, why: 'נכון. <i>the thermostat stays closed, so coolant does not flow to the radiator</i>.' },
          { t: 'התרמוסטט פתוח, והנוזל זורם למקרן', why: 'זה קורה רק כשהטמפרטורה עולה (שורה 4).' },
          { t: 'מאוורר הקירור מתחיל לעבוד', why: 'לפי שורה 5 המאוורר קשור למהירות נסיעה נמוכה, לא למנוע קר.' },
        ],
      },
      {
        q: 'מתי עובד מאוורר הקירור החשמלי, לפי הקטע?',
        opts: [
          { t: 'במהירות נסיעה נמוכה', ok: true, why: 'נכון. שורה 5: <i>At low vehicle speed</i>.' },
          { t: 'רק כשהמנוע קר', why: 'כשהמנוע קר התרמוסטט סגור (שורה 3). הקטע לא קושר את המאוורר למנוע קר.' },
          { t: 'כל הזמן, בכל מהירות', why: 'הקטע אומר במפורש: במהירות נמוכה (שורה 5).' },
        ],
      },
      {
        q: 'לפי שורה 6, לאן זורם הנוזל כשהוא מתפשט?',
        opts: [
          { t: 'למכל העודפים', ok: true, why: 'נכון. <i>the extra liquid flows into the overflow reservoir</i>.' },
          { t: 'לחלוקים שסביב הצילינדרים', why: 'בחלוקים הנוזל סופג חום (שורה 2). העודף כשהוא מתפשט הולך למכל העודפים.' },
          { t: 'למשאבת המים', why: 'המשאבה מזרימה את הנוזל (שורה 2). היא לא קולטת עודפים.' },
        ],
      },
    ],
    word: {
      q: 'איזו מילה בקטע פירושה <b>חלוקים (מעברי מים סביב הצילינדרים)</b>?',
      opts: [
        { t: 'water jackets', ok: true, why: 'נכון. בהם נוזל הקירור סופג את החום (שורה 2).' },
        { t: 'radiator', why: 'radiator = מקרן, שמעביר את החום לאוויר.' },
        { t: 'overflow reservoir', why: 'overflow reservoir = מכל עודפים.' },
        { t: 'water pump', why: 'water pump = משאבת מים.' },
      ],
    },
  },
  {
    id: 'ems', set: 'engine', title: 'Engine Management and Emissions', he: 'ניהול מנוע ופליטות',
    lines: [
      'The [[Engine Control Unit (ECU)|ecu]] receives signals from many [[sensors]] and sends commands to [[actuators]].',
      'The [[mass air flow sensor]] measures the mass of the air that enters the engine, not its volume.',
      'The [[oxygen sensor]] in the exhaust tells the ECU whether the mixture is [[rich]] or [[lean]].',
      'With this information, the ECU sets the [[injection timing and duration]] of each [[fuel injector]], to keep the mixture close to the [[stoichiometric ratio]].',
      '[[Nitrogen oxides (NOx)|nox]] are formed when the combustion temperature is very high.',
      'Through the [[EGR]] valve, a small part of the exhaust gas is sent back to the intake; this lowers the highest combustion temperature and so [[reduces]] NOx.',
      'Finally, the [[three-way catalyst]] treats CO, HC and NOx in the exhaust.',
    ],
    terms: {
      ecu: 'יחידת בקרת מנוע',
      sensors: 'חיישנים: שולחים מידע אל יחידת הבקרה',
      actuators: 'מפעילים: מקבלים פקודות מיחידת הבקרה',
      'mass air flow sensor': 'חיישן מסת אוויר (לא נפח)',
      'oxygen sensor': 'חיישן חמצן (למדא)',
      rich: 'עשירה (תערובת)',
      lean: 'ענייה, דלה (תערובת)',
      'injection timing and duration': 'תזמון ומשך ההזרקה',
      'fuel injector': 'מזרק דלק (מפעיל)',
      'stoichiometric ratio': 'יחס סטויכיומטרי: בדיוק מספיק אוויר לשריפה מלאה',
      nox: 'תחמוצות חנקן: נוצרות בטמפרטורת בעירה גבוהה',
      egr: 'החזרת גזי פליטה (Exhaust Gas Recirculation)',
      reduces: 'מקטין (לא "מבטל"!)',
      'three-way catalyst': 'ממיר תלת־כיווני: מטפל ב־CO, HC ו־NOx',
    },
    qs: [
      {
        q: 'לפי שורה 2, מה מודד חיישן ה־mass air flow?',
        opts: [
          { t: 'את מסת האוויר שנכנס למנוע, ולא את הנפח', ok: true, why: 'נכון. <i>measures the mass of the air ... not its volume</i>.' },
          { t: 'את נפח האוויר שנכנס למנוע', why: 'הקטע אומר במפורש: <i>not its volume</i>, לא הנפח.' },
          { t: 'את כמות החמצן בגזי הפליטה', why: 'את זה עושה חיישן החמצן (שורה 3).' },
        ],
      },
      {
        q: 'מה מהבאים הוא actuator (מפעיל), לפי הקטע?',
        opts: [
          { t: 'מזרק הדלק (fuel injector)', ok: true, why: 'נכון. יחידת הבקרה שולחת פקודות למפעילים (שורה 1), וקובעת את תזמון ומשך ההזרקה של כל מזרק (שורה 4).' },
          { t: 'חיישן החמצן (oxygen sensor)', why: 'חיישן החמצן שולח מידע <b>אל</b> יחידת הבקרה (שורה 3). זה חיישן, לא מפעיל.' },
          { t: 'חיישן מסת האוויר (mass air flow sensor)', why: 'גם הוא חיישן: הוא מודד ושולח מידע (שורה 2).' },
        ],
      },
      {
        q: 'לפי שורה 6, איך שסתום ה־EGR משפיע על NOx?',
        opts: [
          { t: 'מחזיר מעט גזי פליטה ליניקה, מוריד את טמפרטורת השיא, ומקטין את ה־NOx', ok: true, why: 'נכון. <i>lowers the highest combustion temperature and so reduces NOx</i>.' },
          { t: 'מבטל את ה־NOx לחלוטין', why: 'כתוב <i>reduces</i> = מקטין, לא מבטל (eliminate).' },
          { t: 'מסנן את ה־NOx מגזי הפליטה', why: 'את הטיפול בגזי הפליטה עושה הממיר התלת־כיווני (שורה 7).' },
        ],
      },
    ],
    word: {
      q: 'איזו מילה בקטע פירושה <b>ענייה (תערובת עם עודף אוויר)</b>?',
      opts: [
        { t: 'lean', ok: true, why: 'נכון. lean = ענייה, דלה.' },
        { t: 'rich', why: 'rich = עשירה: יותר מדי דלק.' },
        { t: 'stoichiometric', why: 'stoichiometric = יחס סטויכיומטרי, בדיוק מספיק אוויר.' },
        { t: 'actuator', why: 'actuator = מפעיל.' },
      ],
    },
  },
  {
    id: 'camera', set: 'ev', title: 'Forward Camera Calibration', he: 'כיול מצלמה קדמית',
    lines: [
      'The [[forward-facing camera]] behind the windshield is used by [[AEB]] and by lane keeping assist ([[LKA]]).',
      'A calibration [[must]] be performed after the windshield is replaced or the camera bracket is removed.',
      '[[Prior to]] a [[static calibration]], check the [[wheel alignment]] and make sure the [[thrust angle]] is within [[specification]].',
      'The vehicle must stand on a level floor, with correct tire pressures and no load in the trunk.',
      'Place the [[calibration target]] at the distance and height shown by the scan tool.',
      'If the static calibration cannot be completed, a [[dynamic calibration]] [[may]] be possible: the camera learns while the vehicle is driven on a road with clear lane markings.',
      '[[Do not]] [[clear DTCs|clear]] before the procedure is finished.',
    ],
    terms: {
      'forward-facing camera': 'מצלמה קדמית (מאחורי השמשה)',
      aeb: 'בלימת חירום אוטונומית (Autonomous Emergency Braking)',
      lka: 'שמירה על נתיב (Lane Keeping Assist)',
      must: 'חובה',
      'prior to': 'לפני',
      'static calibration': 'כיול סטטי: ברכב עומד, מול מטרת כיול',
      'wheel alignment': 'כיוון גלגלים',
      'thrust angle': 'זווית הדחף',
      specification: 'ערך תקין (נתוני היצרן). within specification = בטווח התקין',
      'calibration target': 'מטרת כיול',
      'dynamic calibration': 'כיול דינמי: בנסיעה, לפי הוראות הכלי',
      may: 'ייתכן, אפשרי',
      'do not': 'אסור',
      clear: 'למחוק קודי תקלה',
    },
    qs: [
      {
        q: 'לפי שורה 2, מתי חובה לכייל את המצלמה?',
        opts: [
          { t: 'אחרי החלפת השמשה, או אחרי פירוק התושבת של המצלמה', ok: true, why: 'נכון. <i>must be performed after the windshield is replaced or the camera bracket is removed</i>.' },
          { t: 'בכל טיפול תקופתי', why: 'הקטע לא מזכיר טיפול תקופתי. עונים רק לפי הכתוב.' },
          { t: 'רק כשיש קוד תקלה', why: 'הקטע מחייב כיול אחרי החלפת שמשה או פירוק תושבת, בלי קשר לקוד.' },
        ],
      },
      {
        q: 'לפי שורה 3, מה בודקים לפני כיול סטטי?',
        opts: [
          { t: 'כיוון גלגלים, ושזווית הדחף בטווח התקין', ok: true, why: 'נכון. <i>Prior to</i> = לפני. <i>check the wheel alignment ... thrust angle is within specification</i>.' },
          { t: 'שהרכב נוסע בכביש עם סימון נתיבים ברור', why: 'זה תנאי לכיול <b>דינמי</b> (שורה 6), לא לסטטי.' },
          { t: 'שאין קודי תקלה במחשב', why: 'שורה 7 אומרת לא למחוק קודים לפני הסוף. זה לא התנאי שבשורה 3.' },
        ],
      },
      {
        q: 'מה אומרת המילה may בשורה 6?',
        opts: [
          { t: 'ייתכן שאפשר לבצע כיול דינמי', ok: true, why: 'נכון. may = ייתכן, אפשרי. לא חובה ולא איסור.' },
          { t: 'חובה לבצע כיול דינמי', why: 'חובה נכתבת must או shall.' },
          { t: 'אסור לבצע כיול דינמי', why: 'איסור נכתב do not או never.' },
        ],
      },
    ],
    word: {
      q: 'איזו מילה בקטע פירושה <b>מטרת כיול</b>?',
      opts: [
        { t: 'calibration target', ok: true, why: 'נכון. מציבים אותה מול המצלמה בכיול סטטי (שורה 5).' },
        { t: 'thrust angle', why: 'thrust angle = זווית הדחף.' },
        { t: 'specification', why: 'specification = ערך תקין לפי היצרן.' },
        { t: 'forward-facing camera', why: 'forward-facing camera = מצלמה קדמית.' },
      ],
    },
  },
  {
    id: 'hv', set: 'ev', title: 'High-Voltage System: Before You Start', he: 'לפני עבודה על מערכת מתח גבוה',
    lines: [
      'Only qualified technicians are allowed to work on the [[high voltage (HV)|hv]] system.',
      '[[Orange cables]] carry high voltage and must [[never]] be cut or opened while the system is live.',
      'Before you start, put on [[PPE]], including insulated gloves and a face shield.',
      'Switch the vehicle off. The 12 V battery is disconnected [[prior to]] removing the [[service disconnect]], so that the [[contactors|contactor]] cannot close.',
      'Keep the service plug with you, and apply [[lockout / tagout|lockout]].',
      'Wait for the time stated by the manufacturer, then verify the [[absence of voltage]] with a suitable meter.',
      'An [[insulation resistance]] test is done with a megohmmeter, and the result must be above the manufacturer’s minimum.',
    ],
    terms: {
      hv: 'מתח גבוה',
      'orange cables': 'כבלים כתומים: מסמנים מתח גבוה',
      never: 'אסור, לעולם לא',
      ppe: 'ציוד מגן אישי (Personal Protective Equipment): כפפות מבודדות, מגן פנים',
      'prior to': 'לפני',
      'service disconnect': 'תקע שירות: מנתק את הסוללה',
      contactor: 'ממסר ראשי (מגען)',
      lockout: 'נעילה וסימון: שאף אחד לא יחבר את המערכת',
      'absence of voltage': 'העדר מתח',
      'insulation resistance': 'התנגדות בידוד (בודקים במגר)',
    },
    qs: [
      {
        q: 'לפי שורה 4, מה הסדר הנכון?',
        opts: [
          { t: 'קודם מנתקים את מצבר ה־12 V, ואחר כך מוציאים את תקע השירות', ok: true, why: 'נכון. <i>prior to</i> = לפני. כך הממסרים הראשיים (contactors) לא יכולים להיסגר.' },
          { t: 'קודם מוציאים את תקע השירות, ואחר כך מנתקים את מצבר ה־12 V', why: 'הפוך. מצבר ה־12 V מנותק <i>prior to</i>, כלומר לפני, הוצאת תקע השירות.' },
          { t: 'הסדר לא חשוב', why: 'הקטע קובע סדר, ומסביר למה: שהממסרים הראשיים לא ייסגרו.' },
        ],
      },
      {
        q: 'לפי שורה 5, מה המטרה של lockout / tagout?',
        opts: [
          { t: 'לנעול ולסמן, כדי שאף אחד לא יחבר את המערכת בזמן העבודה', ok: true, why: 'נכון. lockout / tagout = נעילה וסימון. גם תקע השירות נשאר אצל הטכנאי.' },
          { t: 'למדוד התנגדות בידוד', why: 'את זה עושים במגר (שורה 7).' },
          { t: 'לבדוק את מצב הטעינה של הסוללה', why: 'הקטע לא עוסק במצב הטעינה. lockout / tagout הוא נעילה וסימון.' },
        ],
      },
      {
        q: 'לפי שורה 6, מה עושים אחרי זמן ההמתנה?',
        opts: [
          { t: 'מוודאים העדר מתח במכשיר מדידה מתאים', ok: true, why: 'נכון. <i>verify the absence of voltage</i> = לוודא שאין מתח.' },
          { t: 'מחזירים את תקע השירות', why: 'הקטע אומר לשמור את התקע אצלכם (שורה 5), לא להחזיר אותו.' },
          { t: 'חותכים את הכבלים הכתומים', why: 'שורה 2: אסור (<i>never</i>) לחתוך או לפתוח אותם כשהמערכת חיה.' },
        ],
      },
    ],
    word: {
      q: 'איזו מילה בקטע פירושה <b>ממסר ראשי (מגען)</b>?',
      opts: [
        { t: 'contactor', ok: true, why: 'נכון. כשמצבר ה־12 V מנותק, הממסרים הראשיים לא יכולים להיסגר (שורה 4).' },
        { t: 'service disconnect', why: 'service disconnect = תקע שירות.' },
        { t: 'insulation resistance', why: 'insulation resistance = התנגדות בידוד.' },
        { t: 'absence of voltage', why: 'absence of voltage = העדר מתח.' },
      ],
    },
  },
  {
    id: 'ect', set: 'diag', title: 'Coolant Temperature Sensor: Circuit High', he: 'חיישן טמפרטורת נוזל קירור: אות גבוה',
    lines: [
      'A “circuit high” [[DTC]] for the [[engine coolant temperature sensor]] means that the ECU sees a [[signal]] close to the 5 V [[reference voltage]].',
      'Check the [[freeze frame]] first: it shows the engine conditions at the moment the code was set.',
      'With the ignition on, [[backprobe]] the signal wire at the sensor [[connector]].',
      'If the reading is about 5 V with the sensor connected, the sensor or its ground [[may]] be [[open|open circuit]].',
      'Measure the [[voltage drop]] on the [[sensor ground]] while the circuit is working; a reading above about 0.2 V is suspect.',
      'If the ground is OK, measure the sensor resistance and [[compare with specification|compare]].',
      'A reading near 0 V would point to a [[short to ground]] instead.',
    ],
    terms: {
      dtc: 'קוד תקלה (Diagnostic Trouble Code)',
      'engine coolant temperature sensor': 'חיישן טמפרטורת נוזל קירור',
      signal: 'אות',
      'reference voltage': 'מתח ייחוס',
      'freeze frame': 'תמונת מצב: הנתונים ברגע שהקוד נרשם',
      backprobe: 'מדידה מאחורי המחבר, בלי לנתק אותו',
      connector: 'מחבר',
      may: 'ייתכן, אפשרי',
      'open circuit': 'נתק במעגל',
      'voltage drop': 'מפל מתח',
      'sensor ground': 'הארקת חיישן',
      compare: 'להשוות לנתוני היצרן',
      'short to ground': 'קצר להארקה',
    },
    qs: [
      {
        q: 'לפי שורה 2, מה מראה ה־freeze frame?',
        opts: [
          { t: 'את תנאי המנוע ברגע שהקוד נרשם', ok: true, why: 'נכון. <i>the engine conditions at the moment the code was set</i>.' },
          { t: 'את רשימת הסיבות האפשריות לקוד', why: 'רשימת הסיבות נקראת Possible causes. freeze frame הוא תמונת מצב.' },
          { t: 'את הנתונים החיים של עכשיו', why: 'נתונים חיים הם live data. freeze frame שומר את הרגע שבו הקוד נרשם.' },
        ],
      },
      {
        q: 'לפי שורה 3, איך מודדים את חוט האות?',
        opts: [
          { t: 'מאחורי המחבר של החיישן, בלי לנתק אותו (backprobe)', ok: true, why: 'נכון. backprobe = מדידה מאחורי המחבר בלי לנתק. כך המעגל ממשיך לעבוד.' },
          { t: 'מנתקים את המחבר ומודדים בפינים', why: 'שורה 4 אומרת במפורש <i>with the sensor connected</i>, כלומר החיישן מחובר.' },
          { t: 'מודדים רציפות כשהמצת כבוי', why: 'שורה 3: <i>With the ignition on</i>, המצת דולק, ומודדים מתח.' },
        ],
      },
      {
        q: 'לפי שורה 5, מתי מפל המתח בהארקת החיישן חשוד?',
        opts: [
          { t: 'כשהוא מעל כ־0.2 V, במדידה בזמן שהמעגל עובד', ok: true, why: 'נכון. <i>above about 0.2 V is suspect</i>, ומודדים <i>while the circuit is working</i>.' },
          { t: 'כשהוא מתחת ל־0.2 V', why: 'above = מעל. מתחת ל־0.2 V זה תקין.' },
          { t: 'רק כשמודדים עם מצת כבוי', why: 'מפל מתח מודדים כשהמעגל עובד (<i>while the circuit is working</i>).' },
        ],
      },
    ],
    word: {
      q: 'איזו מילה בקטע פירושה <b>קצר להארקה</b>?',
      opts: [
        { t: 'short to ground', ok: true, why: 'נכון. קריאה של כמעט 0 V מצביעה עליו (שורה 7).' },
        { t: 'open circuit', why: 'open circuit = נתק במעגל.' },
        { t: 'voltage drop', why: 'voltage drop = מפל מתח.' },
        { t: 'reference voltage', why: 'reference voltage = מתח ייחוס.' },
      ],
    },
  },
  {
    id: 'intermittent', set: 'diag', title: 'Intermittent Misfire Complaint', he: 'תלונה על החטאות הצתה לסירוגין',
    lines: [
      '[[Complaint]]: the [[MIL]] comes on now and then, mostly on rough roads.',
      'There is no [[confirmed]] code, but there is a [[pending code]] for a misfire in cylinder 3.',
      'A pending code means that the fault was detected, but it has not been confirmed yet.',
      'View the [[live data]] and watch the [[misfire counter]] for each cylinder during a [[road test]].',
      'An [[intermittent fault]] is often caused by a loose [[connector]] or a damaged [[harness]].',
      'Perform a [[wiggle test]]: move the harness and the connector of the cylinder 3 ignition coil while the engine is running, and watch the data.',
      'After the repair, [[clear codes]] and complete a [[drive cycle]] to [[verify]] the repair.',
    ],
    terms: {
      complaint: 'תלונה (של הלקוח)',
      mil: 'נורית התקלה במחוון (Check engine)',
      confirmed: 'מאושר (קוד)',
      'pending code': 'קוד ממתין',
      'live data': 'נתונים חיים',
      'misfire counter': 'מונה החטאות הצתה',
      'road test': 'נסיעת מבחן',
      'intermittent fault': 'תקלה לסירוגין',
      connector: 'מחבר',
      harness: 'רתמת חוטים',
      'wiggle test': 'בדיקת הזזת חוטים בזמן מדידה',
      'clear codes': 'מחיקת קודים',
      'drive cycle': 'מחזור נסיעה',
      verify: 'לוודא',
    },
    qs: [
      {
        q: 'לפי שורה 1, מתי נדלקת נורית התקלה?',
        opts: [
          { t: 'מדי פעם, בעיקר בדרכים משובשות', ok: true, why: 'נכון. <i>now and then</i> = מדי פעם, <i>mostly on rough roads</i> = בעיקר בדרכים משובשות.' },
          { t: 'כל הזמן', why: '<i>now and then</i> פירושו מדי פעם, לא כל הזמן. זו תקלה לסירוגין.' },
          { t: 'רק בהתנעה קרה', why: 'הקטע לא מזכיר התנעה קרה. עונים רק לפי הכתוב.' },
        ],
      },
      {
        q: 'לפי שורה 4, מה עוקבים אחריו בנתונים החיים בזמן נסיעת המבחן?',
        opts: [
          { t: 'אחרי מונה החטאות ההצתה של כל צילינדר', ok: true, why: 'נכון. <i>watch the misfire counter for each cylinder</i>.' },
          { t: 'אחרי תמונת המצב (freeze frame)', why: 'freeze frame לא מוזכר בקטע. בשורה 4 כתוב misfire counter.' },
          { t: 'אחרי מתח המצבר', why: 'הקטע לא מזכיר את מתח המצבר.' },
        ],
      },
      {
        q: 'מה עושים ב־wiggle test, לפי שורה 6?',
        opts: [
          { t: 'מזיזים את הרתמה ואת המחבר של סליל ההצתה בצילינדר 3, בזמן שהמנוע עובד, ומסתכלים בנתונים', ok: true, why: 'נכון. <i>move the harness and the connector ... while the engine is running, and watch the data</i>.' },
          { t: 'מחליפים את סליל ההצתה של צילינדר 3', why: 'הקטע לא אומר להחליף. קודם מאתרים את התקלה בבדיקה.' },
          { t: 'מוחקים את הקודים ויוצאים לנסיעה', why: 'מחיקת קודים ומחזור נסיעה באים <b>אחרי</b> התיקון (שורה 7).' },
        ],
      },
    ],
    word: {
      q: 'איזו מילה בקטע פירושה <b>תקלה לסירוגין</b>?',
      opts: [
        { t: 'intermittent fault', ok: true, why: 'נכון. היא נגרמת לרוב ממחבר רופף או מרתמה פגומה (שורה 5).' },
        { t: 'pending code', why: 'pending code = קוד ממתין.' },
        { t: 'drive cycle', why: 'drive cycle = מחזור נסיעה.' },
        { t: 'harness', why: 'harness = רתמת חוטים.' },
      ],
    },
  },
  // 737919: שני קטעים על מתח גבוה בלבד. העובדות מהשיעורים "מערכות הבטיחות ברכב", "טעינת רכב חשמלי" ו"טכנולוגיית הסוללה"
  {
    id: 'hvil', set: 'highvolt', title: 'High-Voltage Safety Systems: HVIL and Insulation Monitoring', he: 'לולאת האינטרלוק וניטור הבידוד',
    lines: [
      'The [[HVIL]] is a low-voltage wire that runs [[in series]] through every HV connector and cover.',
      'When all the connectors are in place, the loop is closed and a small current flows.',
      'If a connector is [[unplugged]] or a cover is removed, the loop opens, and the battery controller opens the [[main contactors]].',
      'The HVIL pin is shorter: it disconnects first, so the current is cut before the [[power pins]] separate.',
      'The [[IMD]] [[continuously]] measures the [[insulation resistance]] between the HV system and the [[vehicle body]].',
      'Moisture or a damaged cable causes [[leakage]] to the vehicle body, and the resistance drops.',
      'The vehicle then turns on a [[warning lamp]] and stores a DTC; in a serious case, it [[may]] [[limit power]] or disconnect the system.',
    ],
    terms: {
      hvil: 'לולאת האינטרלוק (High Voltage Interlock Loop)',
      'in series': 'בטור',
      unplugged: 'מנותק, שוחרר מהמחבר',
      'main contactors': 'הממסרים הראשיים (מגענים)',
      'power pins': 'מגעי ההספק במחבר',
      imd: 'ניטור הבידוד (Insulation / Isolation Monitoring Device)',
      continuously: 'כל הזמן, ברציפות',
      'insulation resistance': 'התנגדות בידוד',
      'vehicle body': 'השלדה (המרכב)',
      leakage: 'זליגה',
      'warning lamp': 'נורית אזהרה',
      may: 'ייתכן, אפשרי',
      'limit power': 'הגבלת הספק (derating)',
    },
    qs: [
      {
        q: 'לפי שורה 3, מה קורה כשמחבר מתח גבוה משתחרר?',
        opts: [
          { t: 'הלולאה נפתחת, ומחשב הסוללה פותח את הממסרים הראשיים', ok: true, why: 'נכון. <i>the loop opens, and the battery controller opens the main contactors</i>. כך המתח מנותק.' },
          { t: 'נדלקת נורית אזהרה בלבד, והרכב ממשיך לנסוע כרגיל', why: 'נורית האזהרה היא התגובה לירידה בבידוד (שורה 7), לא לניתוק מחבר.' },
          { t: 'ה־IMD מודד את התנגדות הבידוד', why: 'זה תפקיד אחר, שמתואר בשורה 5. ניתוק מחבר פותח את לולאת ה־HVIL.' },
        ],
      },
      {
        q: 'לפי שורות 1 ו־5, מה ההבדל בין HVIL ל־IMD?',
        opts: [
          { t: 'HVIL בודקת שהמחברים והמכסים במקום. IMD בודקת שהבידוד לשלדה תקין', ok: true, why: 'נכון. HVIL עוברת <i>through every HV connector and cover</i>. IMD מודד <i>insulation resistance</i>.' },
          { t: 'שתיהן בודקות את התנגדות הבידוד', why: 'רק ה־IMD מודד התנגדות בידוד (שורה 5). HVIL היא לולאה דרך המחברים והמכסים.' },
          { t: 'HVIL פועלת רק בזמן הטעינה', why: 'הקטע לא אומר זאת. הלולאה עוברת דרך כל המחברים והמכסים, וכשהיא נפתחת המתח מנותק.' },
        ],
      },
      {
        q: 'לפי שורה 6, מה גורם לירידה בהתנגדות הבידוד?',
        opts: [
          { t: 'רטיבות או כבל פגום, שגורמים לזליגה לשלדה', ok: true, why: 'נכון. <i>Moisture or a damaged cable causes leakage to the vehicle body</i>.' },
          { t: 'מחבר משוחרר', why: 'מחבר משוחרר פותח את לולאת ה־HVIL (שורה 3). הוא לא מוריד את התנגדות הבידוד.' },
          { t: 'פין האינטרלוק הקצר', why: 'הפין הקצר הוא תכנון מכוון: הוא מתנתק ראשון, כדי שהזרם ייפסק לפני שמגעי ההספק נפרדים (שורה 4).' },
        ],
      },
    ],
    word: {
      q: 'איזו מילה בקטע פירושה <b>בטור</b>?',
      opts: [
        { t: 'in series', ok: true, why: 'נכון. החוט עובר בטור דרך כל המחברים והמכסים (שורה 1).' },
        { t: 'continuously', why: 'continuously = כל הזמן, ברציפות.' },
        { t: 'leakage', why: 'leakage = זליגה.' },
        { t: 'unplugged', why: 'unplugged = מנותק, שוחרר מהמחבר.' },
      ],
    },
  },
  {
    id: 'charging', set: 'highvolt', title: 'Charging the HV Battery: AC and DC', he: 'טעינת הסוללה: AC ו־DC',
    lines: [
      'The HV battery can only be charged with [[direct current (DC)|dc]].',
      'During [[AC charging]], the [[on-board charger (OBC)|obc]] converts the AC from the grid to DC, so the charging power is limited by the OBC.',
      'During [[DC fast charging]], the charger is in the [[charging station]], and DC goes directly to the battery.',
      'Before current flows, the station and the vehicle communicate over the [[control pilot (CP)|cp]] line.',
      'In DC charging, the station performs an [[insulation check]] before the cable is [[energized]].',
      'The battery is charged with a [[constant current]] first, and then with a [[constant voltage]] while the current [[gradually]] drops.',
      'For this reason, fast charging [[slows down]] above about 80% [[SOC]], and many manufacturers recommend fast charging only [[up to]] 80%.',
    ],
    terms: {
      dc: 'זרם ישר (Direct Current)',
      'ac charging': 'טעינת AC: זרם חילופין מהרשת נכנס לרכב',
      obc: 'המטען המובנה ברכב (On-Board Charger): ממיר AC ל־DC',
      'dc fast charging': 'טעינת DC מהירה',
      'charging station': 'עמדת טעינה',
      cp: 'קו ה־Control Pilot: העמדה והרכב "מדברים" בו לפני הטעינה ובזמנה',
      'insulation check': 'בדיקת בידוד (בטעינת DC: השלב CableCheck)',
      energized: 'תחת מתח, חי',
      'constant current': 'זרם קבוע (CC)',
      'constant voltage': 'מתח קבוע (CV)',
      gradually: 'בהדרגה',
      'slows down': 'מאט',
      soc: 'מצב טעינה (State Of Charge)',
      'up to': 'עד',
    },
    qs: [
      {
        q: 'לפי שורה 2, למה ההספק בטעינת AC מוגבל?',
        opts: [
          { t: 'כי המטען המובנה ברכב (OBC) ממיר את ה־AC ל־DC, וההספק מוגבל לפיו', ok: true, why: 'נכון. <i>the charging power is limited by the OBC</i>.' },
          { t: 'כי העמדה ממירה את הזרם', why: 'בטעינת AC המטען נמצא ברכב. המטען בעמדה הוא בטעינת DC (שורה 3).' },
          { t: 'כי הסוללה נטענת ב־AC', why: 'שורה 1: הסוללה נטענת רק ב־DC (<i>direct current</i>).' },
        ],
      },
      {
        q: 'לפי שורה 5, מתי העמדה בודקת את הבידוד בטעינת DC?',
        opts: [
          { t: 'לפני שיש מתח בכבל', ok: true, why: 'נכון. <i>before the cable is energized</i> = לפני שהכבל תחת מתח.' },
          { t: 'אחרי שהטעינה מסתיימת', why: 'הקטע אומר <i>before</i>, לפני. בודקים לפני שיש מתח בכבל.' },
          { t: 'רק כשיש קוד תקלה', why: 'הקטע לא מתנה את הבדיקה בקוד תקלה. היא חלק מכל טעינת DC.' },
        ],
      },
      {
        q: 'לפי שורות 6 ו־7, למה טעינה מהירה מאטה מעל 80% בערך?',
        opts: [
          { t: 'כי בשלב המתח הקבוע הזרם יורד בהדרגה', ok: true, why: 'נכון. בשלב ה־<i>constant voltage</i> הזרם יורד בהדרגה (<i>gradually drops</i>), ו־<i>For this reason</i> (לכן) הטעינה מאטה.' },
          { t: 'כי העמדה מתחממת', why: 'הקטע לא מזכיר את חום העמדה. הסיבה היא שלב המתח הקבוע.' },
          { t: 'כי המטען המובנה (OBC) מגביל את ההספק', why: 'ה־OBC מגביל בטעינת AC (שורה 2). כאן מדובר בטעינה מהירה, DC.' },
        ],
      },
    ],
    word: {
      q: 'איזו מילה בקטע פירושה <b>עמדת טעינה</b>?',
      opts: [
        { t: 'charging station', ok: true, why: 'נכון. בטעינת DC המטען נמצא בעמדת הטעינה (שורה 3).' },
        { t: 'on-board charger', why: 'on-board charger = המטען המובנה ברכב.' },
        { t: 'control pilot', why: 'control pilot = קו התקשורת בין העמדה לרכב.' },
        { t: 'constant current', why: 'constant current = זרם קבוע.' },
      ],
    },
  },
];

/** הקבוצה לפי כתובת הדף. null = מחוץ לשיעורי האנגלית (סט מעורב) */
export function setFromPath(pathname: string): SetId | null {
  const m = pathname.match(/\/topic\/(\d+)\/technical-english/);
  if (!m) return null;
  const ex = m[1];
  if (ex === '737001' || ex === '773701') return 'drive';
  if (ex === '737003' || ex === '97006') return 'engine';
  if (ex === '97007') return 'diag';
  if (['737911', '737913', '737921', '737923'].includes(ex)) return 'ev';
  if (ex === '737919') return 'highvolt';
  return null;
}

/** שני קטעים: שני הקטעים של הקבוצה בסדר אקראי, או שניים אקראיים מכל הקבוצות */
export function pickPassages(set: SetId | null, rnd: () => number = Math.random): Passage[] {
  const pool = set ? PASSAGES.filter((p) => p.set === set) : PASSAGES.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, 2);
}

export type Seg = { text: string; key?: string };
/** פירוק שורה למקטעים: טקסט רגיל ומונחים לחיצים */
export function parseLine(line: string): Seg[] {
  const out: Seg[] = [];
  const re = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  let last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    if (m.index > last) out.push({ text: line.slice(last, m.index) });
    out.push({ text: m[1], key: (m[2] ?? m[1]).toLowerCase() });
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push({ text: line.slice(last) });
  return out;
}

/** מספר המילים בקטע (בלי מספרי השורות) */
export const wordCount = (p: Passage) => p.lines.map((l) => parseLine(l).map((s) => s.text).join('')).join(' ').split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
