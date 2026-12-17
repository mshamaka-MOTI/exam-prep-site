---
title: "קריאה ושליפת מידע: עלון שירות (TSB): משאבת קירור של הסוללה"
exam: "737911"
topic: "737911/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: open
type: אבחון
difficulty: 2
points: 10
order: 930
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

<div class="en-text">

**Technical Service Bulletin No. 24-EV-017**
**Subject: "Reduced Power" warning during DC fast charging**

(1) Applies to: model year 2022–2023 vehicles produced before 15 March 2023.
(2) Condition: The "Reduced Power" warning appears during DC fast charging
(3) when the outside temperature is above 35 °C.
(4) DTC P0C73 (Battery coolant pump control performance) may be stored in the BMS.
(5) Cause: The pump control software reduces the pump speed too early at high battery temperature.
(6) Correction: Update the BMS software to version 3.2 or later with the diagnostic tool.
(7) Before the update, connect a battery support charger (minimum 50 A) to the 12 V battery.
(8) Do not switch the ignition off and do not open any door during the update (approx. 25 minutes).
(9) After the update, clear all DTCs and perform a DC charging test for at least 10 minutes.
(10) Labor operation: 0.6 h. Parts required: none.

</div>

- **א.** באילו **שני תנאים** מופיעה התקלה? (מספרי שורות)
- **ב.** איזה **קוד תקלה** עלול להירשם, ובאיזו יחידת בקרה?
- **ג.** מה **הסיבה** לתקלה, ומה **התיקון**? ציינו את גרסת התוכנה.
- **ד.** ציינו **שני דברים שאסור לעשות** בזמן העדכון, והסבירו למה מחברים מטען למצבר 12 V.
- **ה.** רכב משנת דגם 2023 שיוצר ב־**1 באפריל 2023** מגיע עם אותה תלונה. האם העלון חל עליו? נמקו.

<!-- solution -->

**א.** בזמן **טעינה מהירה DC**, כשהטמפרטורה בחוץ **מעל 35 °C** (שורות 2–3).

**ב.** **P0C73**, תקלה בבקרת משאבת הקירור של הסוללה. הקוד נרשם ב־**BMS** (שורה 4).

**ג.** תוכנת הבקרה **מורידה את מהירות המשאבה מוקדם מדי** כשהסוללה חמה (שורה 5). התיקון: **עדכון תוכנת ה־BMS לגרסה 3.2 ומעלה** (שורה 6).

**ד.** אסור **לכבות את ההצתה** ואסור **לפתוח דלת** (שורה 8). העדכון נמשך כ־25 דקות, ובזמן הזה יחידות הבקרה ערות וצורכות זרם. מטען של 50 A לפחות (שורה 7) שומר על מתח המצבר, כי ירידת מתח באמצע העדכון עלולה להשבית את יחידת הבקרה.

**ה.** **לא.** העלון חל רק על רכבים שיוצרו **לפני 15 במרץ 2023** (שורה 1). צריך לאבחן את הרכב הזה בדרך הרגילה.

<!-- model-answer -->

שליפת מידע לפי שורות: תנאים (2–3), קוד ויחידה (4), סיבה ותיקון (5–6), אזהרות (7–8), תחולה (1).
