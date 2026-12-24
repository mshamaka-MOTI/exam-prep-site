---
labs: ["inverter", "motor-3d", "ev-drive"]
title: "מנוע ההנעה החשמלי והמהפך"
exam: "737919"
course: tech
order: 8
quizFrom: ["737919/hybrid-types", "737919/battery-tech", "737919/charging", "737919/hv-system"]
mustKnow:
  - "מבנה המנוע: סטטור, רוטור, שדה מגנטי מסתובב"
  - "סוגי המנועים: סינכרוני עם מגנטים קבועים (PSM), אסינכרוני (ASM), סינכרוני מעורר (ESM)"
  - "מהירות סינכרונית: n = 60·f/p, והקשר בין מומנט, מהירות והספק"
  - "המנוע כגנרטור ובלימה רגנרטיבית"
  - "המהפך: גשר של שישה מתגים (IGBT או SiC), אפנון רוחב פולס (PWM) וחיישן מיקום הרוטור (Resolver)"
---

## איך המנוע עובד

המנוע החשמלי ממיר **אנרגיה חשמלית** ל**סיבוב**. יש בו שני חלקים:

- **סטטור** (החלק הקבוע): סלילי נחושת בשלוש פאזות (U, V, W).
- **רוטור** (החלק המסתובב): מגנטים קבועים, או כלוב מוליכים, או סליל.

**המהפך** מזרים לסטטור **זרם חילופין תלת־פאזי**. שלוש הפאזות, מוזזות ב־120° זו מזו, יוצרות **שדה מגנטי מסתובב**, והשדה "גורר" אחריו את הרוטור.

**מהירות השדה** (המהירות הסינכרונית) תלויה ב**תדר** ובמספר **זוגות הקטבים** $p$:

$$n_s = \frac{60 \cdot f}{p}\quad [rpm]$$

<div class="sym-key">

| סימן | משמעות | יחידה להצבה |
|:-:|:-|:-:|
| $n_s$ | מהירות השדה המסתובב (המהירות הסינכרונית) | יוצא בסל"ד (rpm) |
| $f$ | התדר שהמהפך נותן | Hz |
| $p$ | מספר **זוגות** הקטבים (8 קטבים = 4 זוגות) | – |
| 60 | המרה משניות לדקות | – |

</div>

דוגמה: מנוע עם 4 זוגות קטבים, ותדר 200 Hz מהמהפך:

$$n_s = \frac{60 \cdot 200}{4} = 3000\ rpm$$

לכן **המהפך שולט במהירות דרך התדר**, וב**מומנט** דרך **עוצמת הזרם**.

<div data-lab-slot="motor-3d"></div>

## שלושת סוגי המנועים העיקריים

לפי ספר בוש, אלה הסוגים שמשמשים להנעה:

| סוג | הרוטור | יתרונות | חסרונות |
|:-|:-|:-|:-|
| **סינכרוני עם מגנטים קבועים** (PSM / PMSM) | מגנטים קבועים מעפרות נדירות | קטן, יעילות גבוהה, מומנט גבוה; הנפוץ בהיברידיים | מגנטים יקרים; סכנת **דה־מגנוט** בחום גבוה |
| **אסינכרוני / השראה** (ASM) | "כלוב סנאי" בלי מגנטים | פשוט, חזק וזול | הפסדי חום ברוטור (צריך קירור); הספק יורד מהר במהירות גבוהה |
| **סינכרוני מעורר חשמלית** (ESM / EESM) | סליל שמקבל זרם (דרך טבעות החלקה) | אפשר לשלוט במגנוט, יעילות גבוהה מאוד, בלי עפרות נדירות | מבנה מורכב יותר |

במנוע **סינכרוני** הרוטור מסתובב **בדיוק** במהירות השדה. במנוע **אסינכרוני** הרוטור מסתובב **קצת לאט יותר** מהשדה (**החלקה**). רק ההפרש הזה משרה זרם ברוטור ויוצר מומנט.

**עוד שני סוגים שכדאי להכיר:**
- **ריאלקטנס סינכרוני** (SynRM): ברוטור אין מגנטים ואין סלילים, רק פחי פלדה עם חריצים שיוצרים "מסלולים" נוחים לשטף. הרוטור נמשך להתיישר עם השדה המסתובב. זול וחסון. בגרסה **PM‑assisted** מוסיפים מעט מגנטים (לפעמים פריט זול) כדי לשפר את המומנט.
- **שטף צירי** (Axial flux): רוטור וסטטור שטוחים כמו **דיסקים** זה מול זה, והשטף זורם **במקביל לציר**. מומנט גבוה מאוד ביחס למשקל, ולכן מתאים לרכבי ביצועים ולהיברידיים. הייצור והקירור מורכבים.

**טיפ לזיהוי:** מנוע עם מגנטים קבועים **גורר** ומייצר מתח כשמסובבים אותו ביד. מנוע השראה ומנוע מעורר חשמלית **לא גוררים** כשאין זרם, ולכן משתמשים בהם לעיתים בציר המשני של רכב 4×4 חשמלי.

<div class="yt" data-yt="esUb7Zy5Oio"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Tesla Model 3's motor – The Brilliant Engineering behind it"><img src="https://i.ytimg.com/vi/esUb7Zy5Oio/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">12:08</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 12:08 דק׳ · באנגלית</span><span class="yt-title">Tesla Model 3's motor – The Brilliant Engineering behind it</span><span class="yt-note"><b>על מה לשים לב:</b> מנוע אמיתי מבפנים: שימו לב לסטטור עם שלוש הפאזות, למגנטים ברוטור, ולמה המנוע הזה יעיל במיוחד.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=esUb7Zy5Oio" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="fBnyzqFpliY"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: ZF's New EV Motor – Autoline On The Road"><img src="https://i.ytimg.com/vi/fBnyzqFpliY/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">3:53</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 3:53 דק׳ · באנגלית</span><span class="yt-title">ZF's New EV Motor – Autoline On The Road</span><span class="yt-note"><b>על מה לשים לב:</b> סיור קצר במנוע הנעה של ZF: שימו לב איך המנוע, המהפך ותיבת ההעברה נבנים כיחידה אחת.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=fBnyzqFpliY" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="B0CNZPenCb8"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: What is an Axial Flux motor? – Explainer Animation"><img src="https://i.ytimg.com/vi/B0CNZPenCb8/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">3:47</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 3:47 דק׳ · באנגלית</span><span class="yt-title">What is an Axial Flux motor? – Explainer Animation</span><span class="yt-note"><b>על מה לשים לב:</b> מבנה אחר של מנוע חשמלי: השוו בין זרימת השטף המגנטי כאן לזרימה במנוע רגיל (רדיאלי).</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=B0CNZPenCb8" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="jxlDt2NfP4Y"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Why Axial Flux Motor is Considered the Best Solution for Electrification"><img src="https://i.ytimg.com/vi/jxlDt2NfP4Y/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">2:35</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 2:35 דק׳ · באנגלית</span><span class="yt-title">Why Axial Flux Motor is Considered the Best Solution for Electrification</span><span class="yt-note"><b>על מה לשים לב:</b> המשך לסרטון הקודם: למה מנוע שטף צירי קצר וקל יותר, ואיפה משתמשים בו.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=jxlDt2NfP4Y" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

## מומנט, מהירות והספק

<div data-lab-slot="ev-drive"></div>

$$P = \frac{M \cdot n}{9550}\quad [kW]$$

<div class="sym-key">

| סימן | משמעות | יחידה להצבה |
|:-:|:-|:-:|
| $P$ | הספק | יוצא ב־kW |
| $M$ | מומנט | N·m |
| $n$ | מהירות הסיבוב | סל"ד (rpm) |
| 9550 | קבוע שמאחד את ההמרות ($\frac{60 \cdot 1000}{2\pi}$) | – |

</div>

דוגמה: מנוע שנותן 250 Nm ב־3000 rpm:

$$P = \frac{250 \cdot 3000}{9550} \approx 78.5\ kW$$

**אופי המנוע החשמלי**:

- **מומנט מרבי כבר מאפס סל"ד**, עד "מהירות הבסיס". לכן התאוצה מהמקום חזקה ומיידית.
- מעל מהירות הבסיס **ההספק קבוע** בערך, והמומנט יורד (תחום **החלשת השדה**). הסיבה: ככל שהרוטור מהיר יותר, **הכא"מ הנגדי** (Back‑EMF) שהוא משרה בסלילים גדל ומתקרב למתח הסוללה, ואז אי אפשר לדחוף עוד זרם. המהפך מזרים רכיב זרם ש**מחליש את השטף**, וכך המנוע ממשיך להאיץ, אבל עם פחות מומנט. במנוע מעורר חשמלית פשוט מורידים את זרם הרוטור, ולכן הוא יעיל במיוחד במהירות גבוהה.
- **יעילות** גבוהה, בדרך כלל מעל 90%, לעומת כ־30–40% במנוע בעירה.
- לכן ברכב חשמלי מספיק בדרך כלל **יחס העברה קבוע אחד**, בלי תיבת הילוכים.

## המנוע כגנרטור: בלימה רגנרטיבית

<figure class="fig"><img src="../../../figures/lessons/regen-braking.svg" alt="בלימה רגנרטיבית: בנסיעה הסוללה מזינה דרך הממיר את המנוע החשמלי, והוא מניע את הגלגלים. בבלימה ובהאטה הגלגלים מסובבים את המנוע, הוא עובד כגנרטור ומשרה מתח, הממיר מיישר אותו, והאנרגיה חוזרת לסוללה במקום להפוך לחום בבלמים" width="780" height="330" loading="lazy"></figure>

כשהנהג מרים רגל או בולם, הגלגלים מסובבים את הרוטור. עכשיו **המכונה מייצרת** זרם חילופין, **המהפך מיישר** אותו ל־DC, והאנרגיה חוזרת ל**סוללה**. הבלימה נעשית בעיקר במנוע החשמלי, והבלמים המכניים משלימים.

**מגבלות**: כשהסוללה **מלאה** או **קרה מאוד**, ה־BMS מגביל את זרם הטעינה, ולכן הבלימה הרגנרטיבית חלשה יותר והבלמים הרגילים עובדים יותר.

**שימו לב בטיחות**: מנוע עם **מגנטים קבועים מייצר מתח בכל פעם שהוא מסתובב**, גם כשהמערכת מנותקת. לכן **לא גוררים** רכב חשמלי או היברידי עם גלגלי ההנעה על הכביש, אלא לפי הוראות היצרן (בדרך כלל על משאית גרר, או עם גלגלי ההנעה מורמים).

## המהפך (Inverter)

המהפך ממיר את **ה־DC מהסוללה** ל**AC תלת־פאזי** למנוע, ובבלימה עושה את ההפך.

**מבנה (גשר B6)**: **שישה מתגים** אלקטרוניים, שניים לכל פאזה: אחד "עליון" (מחובר ל־+) ואחד "תחתון" (מחובר ל־−).

- המתגים הם **טרנזיסטורי הספק**: **IGBT**, ובמהפכים חדשים (במיוחד 800 V) **SiC MOSFET** (סיליקון קרביד), שמאבדים פחות אנרגיה.
- **אסור** ששני המתגים של אותה פאזה יהיו סגורים יחד: זה **קצר ישיר** של הסוללה.
- **קבל DC link** בכניסה מייצב את המתח. הוא אוגר אנרגיה מסוכנת, ולכן יש לו **מעגל פריקה** (לפי בוש: תוך 5 שניות בתקלה).

**אפנון רוחב פולס (PWM)**: המתגים נפתחים ונסגרים **אלפי פעמים בשנייה**. משנים את **רוחב** הפולסים כך שהזרם הממוצע בסלילי המנוע מקבל **צורת סינוס**. תדר הסינוס קובע את המהירות, ועוצמתו את המומנט.

**חיישן מיקום הרוטור (Resolver)**: המהפך חייב לדעת **בדיוק איפה הרוטור** בכל רגע כדי להזרים את הזרם בפאזה הנכונה. תקלה בחיישן הזה מונעת מהרכב לנסוע.

**חיישני זרם**: המהפך מודד את הזרם **בכל שלוש הפאזות**. מבחינה חשמלית מספיקות שתיים (סכום הזרמים הוא אפס), אבל לפי בוש מודדים שלוש **מסיבות בטיחות**.

**קירור**: המהפך והמנוע מקוררים בדרך כלל ב**נוזל קירור** במעגל נפרד ממנוע הבעירה. תקלה בקירור גורמת להגבלת הספק (Derating).

<div class="yt" data-yt="qVeERT4nyz8"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Inverters, How do they work?"><img src="https://i.ytimg.com/vi/qVeERT4nyz8/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">6:56</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 6:56 דק׳ · באנגלית</span><span class="yt-title">Inverters, How do they work?</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב איך המתגים נפתחים ונסגרים לפי סדר, ואיך מתקבל מזה זרם חילופין, וכיצד PWM יוצר צורת סינוס.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=qVeERT4nyz8" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="iIqhAX0I7lI"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Power Inverters Explained – How do they work (IGBT)"><img src="https://i.ytimg.com/vi/iIqhAX0I7lI/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">13:38</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 13:38 דק׳ · באנגלית</span><span class="yt-title">Power Inverters Explained – How do they work (IGBT)</span><span class="yt-note"><b>על מה לשים לב:</b> התמקדו בגשר של שישה מתגים (IGBT): איזה זוג מתגים פועל בכל רגע, וכיוון הזרם בסלילים.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=iIqhAX0I7lI" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div data-lab-slot="inverter"></div>

## תקלות נפוצות ואבחון

- **הגבלת הספק** (Derating): טמפרטורה גבוהה במהפך או במנוע, לפי החיישנים.
- **תקלת Resolver**: הרכב לא עובר ל־READY או לא נוסע.
- **תקלת בידוד בפאזה**: מגר בין כל פאזה (U, V, W) לגוף המנוע (ראו [בדיקות בידוד והארקה](../hv-testing/)).
- **התנגדות סלילים**: מודדים במד מיליאוהם בין הפאזות (U–V, V–W, W–U). שלושת הערכים צריכים להיות **כמעט שווים**. הבדל גדול מעיד על קצר בין כריכות או על חיבור רופף.

> **מקורות**: Bosch Automotive Handbook, פרקים Electrical machines for motor-vehicle propulsion ו־Inverters for electric drives; מדריך הקורס "סוללה, מנוע חשמלי וממיר מתח ברכב היברידי וחשמלי".
