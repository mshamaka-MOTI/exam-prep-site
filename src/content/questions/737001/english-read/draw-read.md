---
title: "קריאה ושליפת מידע: בדיקת צריכת זרם במנוחה (Parasitic Draw)"
exam: "737001"
topic: "737001/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: open
type: אבחון
difficulty: 2
points: 10
order: 934
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

<div class="en-text">

**Parasitic Draw Test**

(1) A parasitic draw is the current that the vehicle takes from the 12 V battery when the ignition is OFF.
(2) Close all doors, switch off all consumers and lock the vehicle.
(3) Keep the hood latch closed with a screwdriver, so that the alarm system stays active.
(4) Connect an ammeter (or a clamp meter with 0.1 mA resolution) in series with the negative battery cable.
(5) Wait until all modules enter sleep mode: up to 45 minutes on vehicles with a telematics unit.
(6) Specification after sleep mode: maximum 50 mA.
(7) If the current is higher, remove the fuses one at a time and note the fuse at which the current drops.
(8) Do not open a door during the test: the modules wake up and the waiting time starts again.

</div>

- **א.** מה זה **parasitic draw**?
- **ב.** מה **הערך המרבי** שמותר, ואחרי **כמה זמן** מודדים?
- **ג.** למה **נועלים את תפס מכסה המנוע** במברג?
- **ד.** נמדד זרם של **300 mA**. חשבו בעוד כמה **ימים** מצבר של **70 Ah** יגיע לחצי מהקיבולת שלו.
- **ה.** איך **מאתרים** את הצרכן שגורם לזרם הגבוה?

<!-- solution -->

**א.** הזרם שהרכב **צורך מהמצבר כשההצתה כבויה** (שורה 1).

**ב.** **50 mA** לכל היותר (שורה 6), אחרי שכל היחידות נכנסו **למצב שינה**: עד **45 דקות** ברכב עם יחידת טלמטיקה (שורה 5).

**ג.** כדי שהרכב "יחשוב" שמכסה המנוע סגור, ו**מערכת האזעקה תישאר פעילה** כמו ברכב חונה (שורה 3).

**ד.** חצי קיבולת = 35 Ah:
$$t = \frac{35\ Ah}{0.3\ A} \approx 117\ h \approx 4.9\ \text{days}$$
כ־**5 ימים**, ואחרי זה הרכב כנראה לא יתניע.

**ה.** **מוציאים נתיכים אחד אחד**, ומחפשים את הנתיך שכשמוציאים אותו **הזרם יורד** (שורה 7).

<!-- model-answer -->

שליפת נוהל ומפרט, הבנת הסיבה לכל שלב, וחישוב זמן פריקה מנתון בטקסט.
