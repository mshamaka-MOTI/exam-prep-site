---
title: "הבנת הנקרא: עלון שירות (TSB): משאבת קירור של הסוללה"
exam: "737923"
topic: "737923/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: closed
type: הסבר
difficulty: 2
order: 931
options:
  - "להחליף את משאבת הקירור של הסוללה."
  - "למחוק את קודי התקלה ולבצע בדיקת טעינה DC של 10 דקות לפחות."
  - "לנתק את מצבר ה־12 V לחמש דקות."
  - "לרשום 0.6 שעות עבודה ולהזמין חלקים."
answer: 2
---

קראו את הקטע וענו על השאלה.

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

לפי העלון, מה צריך לעשות **מיד אחרי** עדכון התוכנה?

<!-- solution -->

**התשובה הנכונה: ב.**

שורה 9: **clear all DTCs and perform a DC charging test for at least 10 minutes**. העלון אומר במפורש שלא צריך חלקים (שורה 10: Parts required: none).
