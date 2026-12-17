---
title: "הבנת הנקרא: דף נתונים של חיישן מכ\"ם קדמי"
exam: "737921"
topic: "737921/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: closed
type: הסבר
difficulty: 2
order: 937
options:
  - "החיישן תקין, הסבולת היא ±1.0°."
  - "החיישן מחוץ לסבולת האופקית (±0.5°), וצריך לכייל אותו."
  - "צריך להחליף את החיישן, כי אי אפשר לכייל סטייה כזאת."
  - "אפשר לפצות על הסטייה בצביעת הפגוש."
answer: 2
---

קראו את הקטע וענו על השאלה.

<div class="en-text">

**Front Radar Sensor – Technical Data**

| Parameter | Value |
|:-|:-|
| Frequency band | 76–77 GHz |
| Detection range | 0.2–200 m |
| Horizontal field of view | ±45° (short range), ±10° (long range) |
| Operating voltage | 9–16 V |
| Operating temperature | −40 to +85 °C |
| Alignment tolerance | ±0.5° horizontal, ±1.0° vertical |
| Communication | CAN FD, 2 Mbit/s |

(1) The radar must be aligned after replacement of the sensor, the bumper cover or the mounting bracket.
(2) Do not paint the bumper area in front of the sensor. Metallic paint reduces the detection range.
(3) A misalignment of 1° causes a lateral error of about 1.7 m at a distance of 100 m.
(4) If the sensor is blocked by snow or mud, the message "Radar blocked" is displayed,
(5) and ACC and AEB are temporarily disabled.

</div>

מדדתם סטייה של **0.8°** בכיוון האופקי. לפי דף הנתונים:

<!-- solution -->

**התשובה הנכונה: ב.**

בטבלה: **Alignment tolerance ±0.5° horizontal, ±1.0° vertical**. ‏0.8° אופקית גדול מ־0.5°, ולכן חובה לכייל. ±1.0° הוא הסבולת **האנכית**.
