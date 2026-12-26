---
title: "אנגלית טכנית: ADAS, רכב חשמלי ותקשורת"
exam: "737923"
course: english
order: 11
labs: ["tech-reading"]
mustKnow:
  - "לקרוא הוראת כיול של מצלמה או מכ\"ם באנגלית ולזהות את התנאים המקדימים"
  - "לתרגם מונחי מתח גבוה: high voltage, service disconnect, contactor, insulation resistance, PPE"
  - "לתרגם מונחי רשת: CAN bus, node, gateway, terminating resistor, OTA update"
  - "להבחין בין must, should ו־may בהוראות היצרן"
---

## רקע: ספרי השירות של הרכב החדש כתובים באנגלית

הוראות כיול של מערכות **ADAS**, נהלי עבודה על **מתח גבוה** ותיעוד של **רשתות התקשורת** ברכב מגיעים מהיצרן כמעט תמיד באנגלית. הנדסאי צריך לקרוא אותם בדיוק, כי טעות בכיול או בנוהל ניתוק היא טעות בטיחותית.

> 🔤 **תרגול נוסף:** ב[מרכז התרגול באנגלית טכנית](../../../english/) יש משימות על תרשימי חשמל, הוראות יצרן, חיישנים, נתוני סורק ומאגרי מידע.

> הפרק הזה הוא **תרגול משלים** של מוטיטק, ולא חלק מהשאלון הרשמי.

## איך עונים על שאלה באנגלית

1. **קוראים את השאלות לפני הקטע**, כדי לדעת מה מחפשים.
2. עונים **בעברית**, ו**רק לפי מה שכתוב בקטע**, גם אם אתם יודעים יותר.
3. כשמבקשים **מספר שורה** או **ציטוט**, מציינים אותו.
4. שמים לב למילים שמשנות משמעות: **not**, **only**, **before / after**, **unless**, **must / should / may**.
5. מספרים ויחידות לא מתרגמים: **5 V**, **10 Ω**, **20 N·m** נשארים כמו שהם.

<div class="check" data-ok="2">

**שאלה באנגלית על קטע מספר שירות. איך עונים?**

- באנגלית, ולפי מה שאתם יודעים מהמוסך
- בעברית, ורק לפי מה שכתוב בקטע
- בעברית, ומתרגמים גם את היחידות

עונים בעברית ורק לפי הקטע, גם אם יודעים יותר. מספרים ויחידות כמו 5 V נשארים כמו שהם.

</div>

| מילה בהוראה | מה היא אומרת לכם |
|:-|:-|
| **must** / **shall** | חובה |
| **should** / **it is recommended** | מומלץ |
| **may** / **might** | ייתכן, אפשרי |
| **do not** / **never** | אסור |
| **unless** | אלא אם כן |
| **prior to** / **before** | לפני |
| **then** / **after that** | אחר כך (שלב הבא) |
| **if ... , go to step 5** | אם... עוברים לשלב 5 (עץ אבחון) |

<div class="check" data-ok="1">

**בהוראה כתוב: "You should replace the gasket". מה זה אומר?**

- מומלץ להחליף את האטם
- חובה להחליף את האטם
- אסור להחליף את האטם

should פירושו מומלץ. חובה נכתבת must או shall, ואיסור נכתב do not או never.

</div>

## מונחי ADAS

| אנגלית | עברית |
|:-|:-|
| ADAS (Advanced Driver Assistance Systems) | **מערכות סיוע מתקדמות לנהג** |
| forward-facing camera | **מצלמה קדמית** (מאחורי השמשה) |
| radar / lidar / ultrasonic sensor | **מכ"ם** / **לידאר** / **חיישן על־קולי** |
| field of view | **שדה ראייה** של החיישן |
| static calibration | **כיול סטטי**: ברכב עומד, מול מטרה (target) |
| dynamic calibration | **כיול דינמי**: בנסיעה, לפי הוראות הכלי |
| target / calibration board | **מטרת כיול** |
| alignment / thrust angle | **כיוון גלגלים** / **זווית הדחף** |
| AEB (Autonomous Emergency Braking) | **בלימת חירום אוטונומית** |
| LKA / LDW | **שמירה על נתיב** / **התראת סטייה מנתיב** |
| ACC (Adaptive Cruise Control) | **בקרת שיוט מסתגלת** |
| BSM (Blind Spot Monitoring) | **ניטור שטח מת** |
| sensor fusion | **מיזוג חיישנים** |

<div class="check" data-ok="3">

**מה פירוש static calibration בהוראת כיול של מצלמה קדמית?**

- כיול בזמן נסיעה
- כיול זווית הדחף
- כיול ברכב עומד, מול מטרת כיול

static calibration הוא כיול ברכב עומד מול target. כיול בנסיעה הוא dynamic calibration.

</div>

## מונחי מתח גבוה

| אנגלית | עברית |
|:-|:-|
| high voltage (HV) battery | **סוללת מתח גבוה** |
| orange cables | **כבלים כתומים**: מסמנים מתח גבוה |
| service disconnect / service plug | **תקע שירות** (מנתק את הסוללה) |
| contactor / relay | **ממסר ראשי** (מגען) |
| precharge circuit | **מעגל טעינה מקדימה** |
| inverter / DC-DC converter | **מהפך** / **ממיר DC/DC** |
| onboard charger (OBC) | **מטען מובנה** |
| insulation resistance | **התנגדות בידוד** (בודקים במגר) |
| absence of voltage | **העדר מתח** |
| PPE (Personal Protective Equipment) | **ציוד מגן אישי**: כפפות מבודדות, מגן פנים |
| lockout / tagout | **נעילה וסימון**: שאף אחד לא יחבר את המערכת |
| thermal runaway | **בריחה תרמית** של תא בסוללה |
| state of charge (SOC) | **מצב טעינה** |

<div class="check" data-ok="2">

**בנוהל מתח גבוה כתוב: "Verify absence of voltage". מה עושים?**

- מודדים את מצב הטעינה של הסוללה
- בודקים שאין מתח
- מחברים מטען מובנה

absence of voltage הוא העדר מתח. מצב טעינה הוא state of charge (SOC).

</div>

## מונחי תקשורת ורשתות

| אנגלית | עברית |
|:-|:-|
| CAN bus / CAN high / CAN low | **ערוץ CAN** / קו גבוה / קו נמוך |
| node / ECU | **צומת** / יחידת בקרה |
| gateway | **שער**: מחבר בין רשתות שונות ברכב |
| terminating resistor (120 Ω) | **נגד סיום** (120 Ω בכל קצה) |
| baud rate / bit rate | **קצב העברה** |
| twisted pair | **זוג חוטים שזורים** |
| no communication / lost communication | **אין תקשורת** (קודי U) |
| OTA (Over-The-Air) update | **עדכון תוכנה מרחוק** |
| cybersecurity / unauthorized access | **אבטחת סייבר** / **גישה לא מורשית** |

<div class="check" data-ok="1">

**בסורק מופיעה הודעה: "Lost communication with ECU". לאיזו משפחת קודים זה שייך?**

- קודי U
- קודי B
- קודי P

no communication או lost communication פירושו שאין תקשורת עם יחידת בקרה, ואלה קודי U.

</div>

לפני המסמכים הארוכים, מתרגלים קטע קצר עם מילון צף: לוחצים על מונח ורואים תרגום, ועונים על שאלות הבנה.

<div data-lab-slot="tech-reading"></div>

## קריאת מסמך טכני ושליפת מידע

במוסך לא קוראים "טקסט", קוראים **מסמך עם מבנה קבוע**. ברגע שמזהים את סוג המסמך, יודעים איפה מחפשים כל נתון:

| סוג המסמך | איפה המידע החשוב |
|:-|:-|
| **TSB** (Technical Service Bulletin), עלון שירות | **Applies to** (על אילו רכבים), **Condition** (התלונה), **Cause**, **Correction** |
| **DTC page**, דף קוד תקלה | **Description**, **Enable conditions** (מתי נבדק), **Possible causes**, ואחריהם **Steps** |
| **Data sheet / Specifications**, דף נתונים | טבלה: **Parameter** ו־**Value**, עם יחידות וסבולת (±) |
| **Procedure**, נוהל עבודה | **WARNING / CAUTION** בהתחלה, ואחר כך שלבים ממוספרים לפי הסדר |
| **Live data**, נתונים חיים | ערך שנמדד מול **Specification**: בתחום או מחוצה לו? |

<div class="check" data-ok="3">

**קיבלתם TSB ורוצים לדעת אם הוא רלוונטי לרכב שבמוסך. באיזה חלק מחפשים?**

- Cause
- Correction
- Applies to

Applies to אומר על אילו רכבים העלון חל. Cause הוא הסיבה ו־Correction הוא התיקון.

</div>

**שלושה כללים לשליפת מידע:**
1. **מספרים ויחידות מעתיקים בדיוק**: 54–66 Ω, ‏0.6 h, ‏110 N·m. כל ספרה חשובה.
2. **תנאים**: מילים כמו **only**, **before**, **above / below**, **at least**, **unless** משנות את התשובה. סמנו אותן.
3. **עץ החלטה**: "If ... go to Step 3" אומר שהתשובה תלויה בתוצאת המדידה. קראו את התנאי ורק אז את הפעולה.

<div class="check" data-ok="2">

**בדף קוד תקלה כתוב: "If the resistance is below 54 Ω, go to Step 3". מה עושים?**

- עוברים תמיד לשלב 3
- מודדים, ועוברים לשלב 3 רק אם ההתנגדות נמוכה מ־54 Ω
- מחליפים את הנגד ל־54 Ω

זה עץ החלטה: הפעולה תלויה בתוצאת המדידה. below פירושו מתחת, ולכן קודם קוראים את התנאי.

</div>

**מילים שחוזרות במסמכים:**

| אנגלית | עברית |
|:-|:-|
| applies to / affected vehicles | **חל על** / רכבים שנכללים |
| condition / symptom / complaint | **תלונה**, תסמין |
| cause / root cause | **סיבה** |
| correction / repair procedure | **תיקון** |
| enable conditions | **תנאי הפעלה** של בדיקת הקוד |
| specification / tolerance | **ערך תקין** / **סבולת** |
| at least / minimum / maximum | **לפחות** / **מינימום** / **מקסימום** |
| approx. (approximately) | **בערך** |
| labor operation / labor time | **זמן עבודה** (לחיוב) |
| support charger | **מטען תומך** למצבר בזמן תכנות |
| clear DTCs | **למחוק קודי תקלה** |

<div class="check" data-ok="3">

**בנוהל תכנות כתוב: "Connect a support charger". מה זה אומר?**

- לחבר את הרכב לעמדת טעינה מהירה
- למחוק קודי תקלה
- לחבר מטען תומך למצבר בזמן התכנות

support charger הוא מטען תומך שמחזיק את מתח המצבר בזמן תכנות. מחיקת קודים היא clear DTCs.

</div>

בשאלות **"קריאה ושליפת מידע"** בסוף הפרק יש קטעים באורך של מסמך אמיתי. ענו בעברית, וציינו בכל תשובה את **מספר השורה**.
