---
title: "הבנת הנקרא: בדיקת חיישן מהירות גלגל אקטיבי"
exam: "97007"
topic: "97007/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: closed
type: הסבר
difficulty: 2
order: 933
options:
  - "כי ההתנגדות שלו גבוהה מדי לאוהממטר רגיל."
  - "כי האלקטרוניקה שבתוכו עלולה להיפגע, והקריאה חסרת משמעות."
  - "כי צריך למדוד אותו רק כשהגלגל מסתובב."
  - "כי ה־ABS יירשום קוד תקלה C0035."
answer: 2
---

קראו את הקטע וענו על השאלה.

<div class="en-text">

**Active Wheel Speed Sensor – Inspection**

(1) The active wheel speed sensor is supplied with 12 V by the ABS module and sends a current signal.
(2) The signal alternates between 7 mA (low) and 14 mA (high). The frequency increases with wheel speed.
(3) Do not measure the sensor resistance with an ohmmeter: the internal electronics can be damaged,
(4) and the reading has no meaning.
(5) Check 1: Ignition ON, sensor disconnected. Measure the supply voltage on the harness side: 11–13 V.
(6) Check 2: Connect the sensor through a breakout box with a 100 Ω resistor in the signal line.
(7) Turn the wheel slowly by hand and measure the voltage across the resistor with an oscilloscope.
(8) Expected signal: square wave, 0.7 V low / 1.4 V high.
(9) Air gap between the sensor and the magnetic encoder ring: 0.3–1.2 mm (not adjustable).
(10) If DTC C0035 is stored and the signal is correct, check the encoder ring in the wheel bearing
(11) for damage or metal particles.

</div>

למה הקטע אוסר למדוד את החיישן האקטיבי באוהממטר?

<!-- solution -->

**התשובה הנכונה: ב.**

שורות 3–4: **the internal electronics can be damaged, and the reading has no meaning**.
