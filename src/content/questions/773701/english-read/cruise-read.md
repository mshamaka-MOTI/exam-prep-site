---
title: "קריאה ושליפת מידע: בקרת שיוט בחוג סגור"
exam: "773701"
topic: "773701/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (לא מתוך ספר של יצרן)"
kind: open
type: הסבר
difficulty: 2
points: 20
order: 912
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

<div class="en-text">

**Cruise Control – A Closed-Loop System**

(1) The driver sets the **desired** speed, for example 90 km/h.
(2) The vehicle speed sensor measures the **actual** speed and sends it back to the control unit. This is called **feedback**.
(3) The control unit compares the two values. The difference is the **error**.
(4) If the actual speed is lower than the desired speed, the control unit opens the throttle more.
(5) If the actual speed is higher, the control unit closes the throttle.
(6) On an uphill road, the speed drops, and the system increases engine power without any action by the driver.
(7) In an open-loop system there is no feedback, so the system cannot correct the result.
(8) The system switches off when the driver presses the brake pedal or the clutch pedal.

</div>

- **א. (10 נק׳)** תרגמו לעברית את **desired**, **actual**, **feedback** ו־**error**. איזה רכיב בקטע הוא החיישן, איזה הבקר ואיזה המפעיל?
- **ב. (10 נק׳)** הנהג בחר 90 קמ"ש, והרכב נוסע בפועל 84 קמ"ש. מה השגיאה, ומה יעשה הבקר? הסבירו לפי שורה 7 למה מערכת בחוג פתוח לא יכולה לתקן את המהירות בעלייה.

<!-- solution -->

**א.** desired = **רצוי**. actual = **בפועל**. feedback = **משוב**. error = **שגיאה** (שורות 1–3).
- **חיישן**: חיישן מהירות הרכב (vehicle speed sensor), שורה 2.
- **בקר**: יחידת הבקרה (control unit), שמשווה בין הערכים, שורה 3.
- **מפעיל**: המצערת (throttle), שהבקר פותח או סוגר, שורות 4–5.

**ב.**
9964e = r - y = 90 - 84 = +6\ \text{km/h}9964
השגיאה **חיובית**: הרכב איטי מהרצוי, ולכן הבקר **פותח את המצערת יותר** (שורה 4). במערכת בחוג פתוח **אין משוב** (שורה 7): היא לא מודדת את המהירות בפועל, ולכן לא "יודעת" שהמהירות ירדה בעלייה ולא מתקנת.

<!-- model-answer -->

תרגום מושגי הבקרה, זיהוי רכיבי החוג בקטע, וחישוב שגיאה כמו בשיעור מערכות בקרה.
