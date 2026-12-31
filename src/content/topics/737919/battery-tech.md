---
title: "טכנולוגיית הסוללה: כימיה, אנרגיה, BMS וקירור"
exam: "737919"
course: tech
order: 9
labs: ["battery-volta", "battery-lead", "battery-lithium", "battery-next"]
quizFrom: ["737919/hybrid-types", "737919/electric-motors", "737919/charging", "737919/hv-system"]
mustKnow:
  - "המדדים: מתח, קיבולת (Ah), אנרגיה (kWh), הספק (kW), SOC ו־SOH"
  - "חישוב אנרגיה וטווח: E = U·C"
  - "סוגי הסוללות: NiMH, ליתיום־יון (NMC, LFP) והתכונות שלהן"
  - "חיבור בטור ובמקביל, ולמה צריך איזון תאים"
  - "טעינה בזרם קבוע ובמתח קבוע (CC-CV), ולמה הטעינה מאטה בסוף"
  - "ניהול תרמי: טווח הטמפרטורה, קירור באוויר ובנוזל, והזדקנות הסוללה"
---

## המדדים של הסוללה

| מדד | סימון | יחידה | מה הוא אומר |
|:-|:-:|:-:|:-|
| **מתח** | U | V | הפרש הפוטנציאל בין ההדקים |
| **קיבולת** | C | Ah | כמה מטען הסוללה אוגרת |
| **אנרגיה** | E | kWh | כמה עבודה אפשר להפיק: קובעת את **הטווח** |
| **הספק** | P | kW | כמה מהר אפשר להוציא או להכניס אנרגיה: קובע **תאוצה** ו**מהירות טעינה** |
| **מצב טעינה** | SOC | % | כמה אנרגיה נשארה, ביחס לקיבולת המלאה |
| **מצב בריאות** | SOH | % | כמה הסוללה "התעייפה", ביחס לחדשה |

**אנרגיה = מתח × קיבולת:**

$$E = U \cdot C$$

<div class="sym-key">

| סימן | משמעות | יחידה להצבה |
|:-:|:-|:-:|
| $E$ | האנרגיה שהסוללה אוגרת | יוצא ב־Wh (חלקי 1000 ל־kWh) |
| $U$ | המתח הנומינלי של הסוללה | V |
| $C$ | הקיבולת (כמה זרם לכמה זמן) | Ah |

**בחיבור תאים:** בטור **המתח** מתחבר, במקביל **הקיבולת** מתחברת. האנרגיה גדלה בשני המקרים.

</div>

דוגמה: סוללה של 355 V ו־50 Ah:

$$E = 355 \cdot 50 = 17{,}750\ Wh \approx 17.8\ kWh$$

**טווח**: לפי בוש, רכב פרטי חשמלי צורך בממוצע כ־**20 kWh ל־100 ק"מ** (בין 13 ל־27, תלוי ברכב, בנהיגה ובמזג האוויר). כלומר בערך **5 ק"מ לכל kWh**. סוללה של 60 kWh נותנת אם כך כ־300 ק"מ. בחורף ובקיץ הטווח קצר יותר, כי חימום ומיזוג צורכים אנרגיה מהסוללה.

## חיבור בטור ובמקביל

<figure class="fig"><img src="../../../figures/lessons/cells-series-parallel.svg" alt="חיבור תאים בטור ובמקביל, דוגמה 4s2p: ארבע קבוצות בטור, ובכל קבוצה שני תאים במקביל. בטור המתחים מתחברים: 4 כפול 3.7 וולט שווה 14.8 וולט. במקביל הקיבולות מתחברות: 2 כפול 60 אמפר־שעה שווה 120 אמפר־שעה. סוללת רכב 96s2p בנויה באותה שיטה" width="780" height="330" loading="lazy"></figure>

- **בטור**: המתחים **מתחברים**, והקיבולת נשארת של תא אחד. כך מגיעים למתח של מאות וולטים.
- **במקביל**: הקיבולות **מתחברות**, והמתח נשאר של תא אחד. כך מגדילים את האנרגיה בלי להעלות מתח.

סימון מקובל: **96s2p** פירושו 96 קבוצות **בטור**, ובכל קבוצה 2 תאים **במקביל**. עם תאים של 3.7 V ו־60 Ah:

$$U = 96 \cdot 3.7 \approx 355\ V \qquad C = 2 \cdot 60 = 120\ Ah$$

$$E = 355 \cdot 120 \approx 42.6\ kWh$$

## סוגי הסוללות

| סוג | מתח תא | איפה | תכונות |
|:-|:-:|:-|:-|
| **NiMH** (ניקל־מתכת־הידריד) | 1.2 V | היברידיים ותיקים (למשל פריוס דור 2–3) | עמידה וזולה, צפיפות אנרגיה נמוכה; הרבה תאים בטור |
| **ליתיום־יון NMC** (ניקל־מנגן־קובלט) | כ־3.6–3.7 V | רוב הרכבים החשמליים מחוץ לסין | **צפיפות אנרגיה גבוהה**; רגישה יותר לחום ולטעינת יתר |
| **ליתיום LFP** (ליתיום־ברזל־פוספט) | כ־3.2 V | רכבים חשמליים רבים בשנים האחרונות | **יציבה תרמית** ובטוחה יותר, אורך חיים ארוך, זולה; צפיפות אנרגיה נמוכה יותר |

בליתיום־יון, **יוני ליתיום** נעים בטעינה מהקתודה (תחמוצת מתכת) אל האנודה (גרפיט), ובפריקה חזרה ("כיסא נדנדה"). לפי בוש, תא ליתיום־יון עובד בין כ־**2.8 V** ל־**4.2 V**, ו**לא סובל טעינת יתר**.

**תאים להספק או לאנרגיה**: ברכב היברידי צריך **הספק** גבוה (טעינה ופריקה מהירות, סוללה קטנה). ברכב חשמלי צריך **אנרגיה** (טווח). לפי בוש: תאי הספק מגיעים לכ־5,000 W/kg, ותאי אנרגיה לכ־180 Wh/kg.

<div class="yt" data-yt="VxMM4g2Sk8U"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Lithium-ion battery, How does it work?"><img src="https://i.ytimg.com/vi/VxMM4g2Sk8U/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">10:38</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 10:38 דק׳ · באנגלית</span><span class="yt-title">Lithium-ion battery, How does it work?</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב לתנועת יוני הליתיום בין האנודה לקתודה, בטעינה ובפריקה.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=VxMM4g2Sk8U" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="l81K6o7o6z0"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Everything You Need To Know About Lithium-Ion Batteries"><img src="https://i.ytimg.com/vi/l81K6o7o6z0/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">9:49</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 9:49 דק׳ · באנגלית</span><span class="yt-title">Everything You Need To Know About Lithium-Ion Batteries</span><span class="yt-note"><b>על מה לשים לב:</b> התמקדו בהבדלים בין כימיות הליתיום (NMC, LFP) ובמה שמקצר את חיי הסוללה.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=l81K6o7o6z0" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="Aa647ghOjGw"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Electric Car Batteries – Everything You Need To Know"><img src="https://i.ytimg.com/vi/Aa647ghOjGw/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">14:39</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 14:39 דק׳ · באנגלית</span><span class="yt-title">Electric Car Batteries – Everything You Need To Know</span><span class="yt-note"><b>על מה לשים לב:</b> סרטון ארוך: איך התאים מתחברים למודולים ולמארז, ומה כל חלק במארז עושה.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=Aa647ghOjGw" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

## הכימיה של הסוללות, באנימציה

ארבעה פרקים קצרים עם הסבר קולי, מהסוללה הראשונה ועד הדור הבא. כל פרק הוא שלב משלו:

- **הסוללה של וולטה:** מה קורה בתוך תא, ומאיפה בא המתח.
- **מהמצבר לרכב ההיברידי:** מצבר עופרת וסוללת ניקל־מתכת־הידריד מבפנים.
- **משפחת הליתיום:** תא ליתיום־יון מבפנים, וההבדל בין NMC, NCA ו־LFP.
- **הדור הבא:** סוללת נתרן וסוללת מצב מוצק. בסוף בונים סוללה בעצמכם.

<div data-lab-slot="battery-volta"></div>

<div data-lab-slot="battery-lead"></div>

<div data-lab-slot="battery-lithium"></div>

<div data-lab-slot="battery-next"></div>

## איזון תאים

<figure class="fig"><img src="../../../figures/lessons/cell-balancing.svg" alt="איזון תאים פסיבי: התא שמלא יותר מהאחרים נפרק דרך נגד, והעודף הופך לחום, עד שכל התאים באותו מצב טעינה. בלי איזון, התא המלא עוצר את הטעינה של כל המחרוזת, והתא הריק עוצר את הנסיעה" width="780" height="340" loading="lazy"></figure>

התאים אף פעם לא זהים לגמרי. אחרי הרבה מחזורים חלק מהם מגיעים ל"מלא" או ל"ריק" לפני האחרים. **התא החלש קובע** לכל המחרוזת: כשהוא מלא, ה־BMS עוצר את הטעינה, גם אם האחרים לא מלאים.

**איזון** (Balancing) משווה את מצב הטעינה של התאים:

- **איזון פסיבי**: פורקים את התאים ה"מלאים" מדי דרך **נגד** (האנרגיה הופכת לחום). פשוט וזול, והנפוץ ביותר.
- **איזון אקטיבי**: **מעבירים** אנרגיה מתא מלא לתא ריק. יעיל יותר ויקר יותר.

<div class="yt" data-yt="tJ6gcgSoJbI"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: How EV Battery Management Systems Work – BMS Explained"><img src="https://i.ytimg.com/vi/tJ6gcgSoJbI/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">6:04</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 6:04 דק׳ · באנגלית</span><span class="yt-title">How EV Battery Management Systems Work – BMS Explained</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב למה ה־BMS מודד (מתח, זרם, טמפרטורה) ואיך הוא מאזן בין התאים.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=tJ6gcgSoJbI" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="k1N2LyXtK-k"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Electric vehicles, Episode 4 – Battery Management Systems"><img src="https://i.ytimg.com/vi/k1N2LyXtK-k/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">9:33</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 9:33 דק׳ · באנגלית</span><span class="yt-title">Electric vehicles, Episode 4 – Battery Management Systems</span><span class="yt-note"><b>על מה לשים לב:</b> התמקדו באיזון התאים: למה התא החלש קובע לכל המחרוזת, וההבדל בין איזון פסיבי לאקטיבי.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=k1N2LyXtK-k" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

## טעינה: זרם קבוע ואחר כך מתח קבוע (CC-CV)

<figure class="fig"><img src="../../../figures/lessons/cc-cv-charging.svg" alt="טעינה בזרם קבוע ואחר כך במתח קבוע (CC-CV): בשלב הראשון הזרם גבוה וקבוע והמתח עולה, וזה החלק המהיר. כשהתאים מגיעים למתח המרבי, בערך ב־80 אחוז, המתח נשמר קבוע והזרם יורד בהדרגה, ולכן הטעינה מאטה מאוד מעל 80 אחוז" width="780" height="340" loading="lazy"></figure>

1. **זרם קבוע (CC)**: טוענים בזרם גבוה, והמתח עולה בהדרגה. כאן הטעינה הכי מהירה.
2. **מתח קבוע (CV)**: כשהתאים מגיעים למתח המרבי, שומרים על המתח והזרם **יורד** בהדרגה.

לכן **טעינה מהירה מאטה מאוד** מעל כ־80% SOC, והמלצת היצרנים לטעינה מהירה היא בדרך כלל **עד 80%**.

## ניהול תרמי

לסוללה יש טווח טמפרטורה אידיאלי, בערך **20–40°C**:

- **קר מדי**: ההתנגדות הפנימית עולה, ההספק והטווח יורדים, וטעינה מהירה מסוכנת (ציפוי ליתיום על האנודה). ה־BMS מגביל טעינה ובלימה רגנרטיבית, ולכן יש **חימום** לסוללה.
- **חם מדי**: הזדקנות מהירה, ובקיצון סכנת **בריחה תרמית** (מעל כ־100°C בתא, לפי בוש).

**שיטות קירור**:

- **אוויר**: מאוורר שמזרים אוויר מתא הנוסעים. פשוט, מתאים לסוללה קטנה של היברידי. **לא חוסמים** את פתחי האוורור (בדרך כלל ליד המושב האחורי).
- **נוזל**: נוזל קירור עובר בלוחות מתחת למודולים, ולעיתים מקורר דרך **מעגל המזגן** (Chiller). הנפוץ ברכבים חשמליים. **דליפת נוזל קירור בסוללה** היא סימן אזהרה.

<div class="yt" data-yt="R7xPSp9xf8o"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Thermal management in electric and hybrid vehicles"><img src="https://i.ytimg.com/vi/R7xPSp9xf8o/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">4:58</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 4:58 דק׳ · באנגלית</span><span class="yt-title">Thermal management in electric and hybrid vehicles</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב לטווח הטמפרטורה הרצוי, ולהבדל בין קירור באוויר לקירור בנוזל.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=R7xPSp9xf8o" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

## הזדקנות ו־SOH

הסוללה מאבדת קיבולת עם הזמן. מה שמאיץ את זה:

- **מספר מחזורים** ו**עומק הפריקה** (פריקה עמוקה תכופה).
- **טמפרטורה גבוהה**, ושהייה ארוכה ב**SOC גבוה מאוד** (100%).
- הרבה **טעינה מהירה** בזרם גבוה.

**ההתנגדות הפנימית עולה**, ולכן גם ההספק יורד. את ה־**SOH** קוראים בסורק היצרן. סוף החיים ברכב מוגדר בדרך כלל סביב 70–80% מהקיבולת המקורית. אחר כך הסוללה יכולה לעבור ל**שימוש שני** (אגירה נייחת, למשל עם מערכת סולארית) ובסוף ל**מחזור**.

> **מקורות**: Bosch Automotive Handbook, פרקים Batteries for electric and hybrid drives ו־Charging infrastructure; מדריך הקורס "סוללה, מנוע חשמלי וממיר מתח ברכב היברידי וחשמלי".
