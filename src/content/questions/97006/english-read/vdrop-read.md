---
title: "קריאה ושליפת מידע: בדיקת מפלי מתח במעגל ההתנעה"
exam: "97006"
topic: "97006/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: open
type: חישוב
difficulty: 2
points: 15
order: 912
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

<div class="en-text">

**Starter Circuit – Voltage Drop Test** (example data)

(1) Use this test when the starter turns slowly but the battery is fully charged.
(2) First check that the battery voltage at rest is above 12.4 V.
(3) Disable the ignition or the fuel system, so that the engine does not start during the test.
(4) Connect the voltmeter between the battery positive terminal and the starter B+ terminal, and crank the engine for no more than 10 seconds.
(5) Specification: **maximum** 0.5 V on the positive side.
(6) Then connect the voltmeter between the battery negative terminal and the starter housing, and crank again.
(7) Specification: maximum 0.3 V on the ground side.
(8) A higher reading indicates a loose or **corroded** connection. Clean or replace the cable, and test again.

**Measured during cranking (starter current 150 A):** positive side 0.9 V · ground side 0.2 V

</div>

- **א. (3 נק׳)** באיזה מצב משתמשים בבדיקה הזאת, ומה בודקים לפני שמתחילים?
- **ב. (3 נק׳)** למה מנטרלים את ההצתה או את מערכת הדלק לפני הבדיקה?
- **ג. (4 נק׳)** לפי המדידה, איזה צד במעגל תקין ואיזה לא? נמקו לפי הערכים בקטע.
- **ד. (5 נק׳)** חשבו את ההתנגדות של הכבל החיובי לפי המדידה, וכתבו מה עושים לפי הקטע.

<!-- solution -->

**א.** כש**המתנע מסתובב לאט** והמצבר **טעון** (שורה 1). קודם בודקים שמתח המצבר במנוחה **מעל 12.4 V** (שורה 2).

**ב.** כדי ש**המנוע לא יתניע** בזמן הבדיקה (שורה 3), וכך אפשר להפעיל את המתנע ולמדוד בזמן ההתנעה.

**ג.** הצד **החיובי לא תקין**: נמדדו 0.9 V, יותר מהמרבי 0.5 V (שורה 5). צד **ההארקה תקין**: נמדדו 0.2 V, פחות מהמרבי 0.3 V (שורה 7).

**ד.**
9614R = \frac{\Delta U}{I} = \frac{0.9\ V}{150\ A} = 0.006\ \Omega9614
לפי שורה 8, מפל גבוה מעיד על **מגע רופף או חלוד** (corroded). **מנקים או מחליפים את הכבל, ובודקים שוב.**

<!-- model-answer -->

שליפת תנאים וערכים מנוהל בדיקה, השוואה בין מדידה לערך התקין, וחישוב התנגדות ממפל מתח כמו בשיעור מערכת ההתנעה.
