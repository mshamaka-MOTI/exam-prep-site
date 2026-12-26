---
title: "אנגלית טכנית באבחון: ספרי שירות, קודי תקלה ונתונים חיים"
exam: "97007"
course: english
order: 22
labs: ["tech-reading"]
mustKnow:
  - "לקרוא הוראת אבחון באנגלית (Diagnostic procedure) ולבצע אותה לפי הסדר"
  - "לתרגם מונחי חשמל ואבחון: open circuit, short to ground, short to voltage, high resistance, voltage drop, continuity"
  - "להבין מסך נתונים חיים ו־Freeze frame באנגלית"
  - "להבחין בין must, should ו־may בהוראות היצרן"
---

## רקע: למה טכנאי אבחון צריך אנגלית

רוב החומר שטכנאי אבחון עובד איתו כתוב באנגלית: **ספר השירות** של היצרן, **תרשימי החשמל**, **מסכי מחשב האבחון**, **עלוני שירות** (TSB) ופורומים מקצועיים. מי שקורא אותם נכון חוסך זמן ולא מחליף חלקים לחינם.

> 🔤 **תרגול נוסף:** ב[מרכז התרגול באנגלית טכנית](../../../english/) יש משימות על תרשימי חשמל, הוראות יצרן, חיישנים, נתוני סורק ומאגרי מידע.

> הפרק הזה הוא **תרגול משלים** של מוטיטק. הוא לא מחליף את חומר הבחינה, אבל עוזר לקרוא חומר טכני אמיתי.

## איך עונים על שאלה באנגלית

1. **קוראים את השאלות לפני הקטע**, כדי לדעת מה מחפשים.
2. עונים **בעברית**, ו**רק לפי מה שכתוב בקטע**, גם אם אתם יודעים יותר.
3. כשמבקשים **מספר שורה** או **ציטוט**, מציינים אותו.
4. שמים לב למילים שמשנות משמעות: **not**, **only**, **before / after**, **unless**, **must / should / may**.
5. מספרים ויחידות לא מתרגמים: **5 V**, **10 Ω**, **20 N·m** נשארים כמו שהם.

<div class="check" data-ok="2">

**איך עונים על שאלה על קטע באנגלית?**

- באנגלית, לפי מה שאתם יודעים
- בעברית, ורק לפי מה שכתוב בקטע
- בתרגום מילה במילה של כל הקטע

עונים בעברית ורק לפי הקטע, גם אם אתם יודעים יותר. קוראים קודם את השאלות כדי לדעת מה מחפשים.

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

<div class="check" data-ok="3">

**בהוראת יצרן כתוב: Do not disconnect the battery unless instructed. מה זה אומר?**

- חובה לנתק את המצבר
- מומלץ לנתק את המצבר
- אסור לנתק את המצבר, אלא אם כן ההוראות אומרות

do not = אסור, unless = אלא אם כן. ההוראה אוסרת לנתק את המצבר חוץ ממקרה שבו ההוראות מבקשות.

</div>

## מבנה של הוראת אבחון

כמעט כל הוראת אבחון בנויה מאותם חלקים:

| כותרת באנגלית | מה כתוב שם |
|:-|:-|
| **DTC description** | שם הקוד, למשל *System Too Lean, Bank 1* |
| **Conditions for setting the DTC** | באילו תנאים המחשב רושם את הקוד |
| **Possible causes** | רשימת הסיבות האפשריות |
| **Diagnostic aids** | עצות ורמזים לפני שמתחילים |
| **Diagnostic procedure / Test steps** | שלבים ממוספרים: *Step 1 ... If OK, go to step 3* |
| **Repair verification** | איך מוודאים שהתיקון הצליח |

<div class="check" data-ok="1">

**באיזה חלק של הוראת אבחון מופיעה רשימת הסיבות האפשריות לקוד?**

- Possible causes
- Conditions for setting the DTC
- Repair verification

Possible causes = הסיבות האפשריות. Conditions for setting = מתי המחשב רושם את הקוד. Repair verification = אימות התיקון.

</div>

## מונחי חשמל ומעגלים

| אנגלית | עברית |
|:-|:-|
| open circuit | **נתק** במעגל |
| short to ground | **קצר להארקה** |
| short to voltage / short to battery | **קצר למתח** |
| high resistance | **התנגדות גבוהה** (מגע רופף, חלודה) |
| voltage drop | **מפל מתח** |
| continuity | **רציפות** |
| reference voltage (5 V ref) | **מתח ייחוס** |
| signal / sensor ground | **אות** / **הארקת חיישן** |
| harness / connector / terminal / pin | **רתמת חוטים** / **מחבר** / **הדק** / **פין** |
| backprobe | מדידה **מאחורי המחבר** בלי לנתק אותו |
| intermittent fault | **תקלה לסירוגין** |
| wiggle test | בדיקת **הזזת חוטים** בזמן מדידה |

<div class="check" data-ok="2">

**מה פירוש short to ground?**

- נתק במעגל
- קצר להארקה
- מפל מתח

open circuit = נתק, short to ground = קצר להארקה, voltage drop = מפל מתח.

</div>

## מונחי מחשב אבחון

| אנגלית | עברית |
|:-|:-|
| DTC (Diagnostic Trouble Code) | **קוד תקלה** |
| MIL / Check engine light | **נורית התקלה** במחוון |
| pending / confirmed / permanent code | קוד **ממתין** / **מאושר** / **קבוע** (לא נמחק בכלי) |
| freeze frame | **תמונת מצב**: הנתונים ברגע שהקוד נרשם |
| live data / data stream / PID | **נתונים חיים** / פרמטר |
| short term / long term fuel trim | **תיקון דלק** קצר טווח / ארוך טווח |
| misfire counter | **מונה החטאות הצתה** |
| readiness monitors | **בדיקות מוכנות** של מערכות הפליטה |
| clear codes | **מחיקת קודים** |
| relearn / adaptation / reset | **לימוד מחדש** / **התאמה** / **איפוס** |
| actuator test / output test | **הפעלת מפעיל** מהמחשב |
| road test / drive cycle | **נסיעת מבחן** / **מחזור נסיעה** |

<div class="check" data-ok="3">

**מה פירוש freeze frame?**

- מחיקת קודים
- קוד ממתין
- תמונת מצב: הנתונים ברגע שהקוד נרשם

freeze frame שומר את תנאי העבודה (סל"ד, טמפרטורה, עומס) ברגע שהתקלה נרשמה.

</div>

## פעלים שחוזרים בהוראות

| אנגלית | עברית |
|:-|:-|
| inspect / check | לבדוק (בעין או במכשיר) |
| verify / confirm | לוודא |
| measure | למדוד |
| disconnect / reconnect | לנתק / לחבר מחדש |
| replace / repair | להחליף / לתקן |
| tighten to specification | להדק לפי הערך שבנתוני היצרן |
| compare with specification | להשוות לנתוני היצרן |
| rule out | לשלול (סיבה אפשרית) |

## מה עושים בשאלות

בתרגול שבהמשך יש שלושה סוגים:

1. **קטע הוראת אבחון**: עונים בעברית, לפי השלבים.
2. **מסך נתונים חיים**: מבינים מה כל שורה אומרת, ומסיקים מסקנה.
3. **מונחים**: שאלות אמריקאיות של תרגום והבנה.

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

**שלושה כללים לשליפת מידע:**
1. **מספרים ויחידות מעתיקים בדיוק**: 54–66 Ω, ‏0.6 h, ‏110 N·m. כל ספרה חשובה.
2. **תנאים**: מילים כמו **only**, **before**, **above / below**, **at least**, **unless** משנות את התשובה. סמנו אותן.
3. **עץ החלטה**: "If ... go to Step 3" אומר שהתשובה תלויה בתוצאת המדידה. קראו את התנאי ורק אז את הפעולה.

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

בשאלות **"קריאה ושליפת מידע"** בסוף הפרק יש קטעים באורך של מסמך אמיתי. ענו בעברית, וציינו בכל תשובה את **מספר השורה**.
