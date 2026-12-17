---
title: "קריאה ושליפת מידע: בדיקת חיישן מהירות גלגל אקטיבי"
exam: "97007"
topic: "97007/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: open
type: אבחון
difficulty: 2
points: 10
order: 932
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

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

- **א.** מה **ערכי הזרם** של אות החיישן, ומה משתנה כשהגלגל מסתובב מהר יותר?
- **ב.** למה **אסור** למדוד את החיישן באוהממטר? (שתי סיבות)
- **ג.** מה **מתח ההזנה** התקין, ואיפה מודדים אותו?
- **ד.** הראו בחישוב שערכי המתח בשורה 8 מתאימים לזרמים בשורה 2 ולנגד של 100 Ω.
- **ה.** הקוד **C0035** שמור, אבל האות תקין. מה בודקים?

<!-- solution -->

**א.** בין **7 mA** (נמוך) ל־**14 mA** (גבוה). כשהגלגל מסתובב מהר יותר, **התדר** של האות עולה (שורה 2).

**ב.** **האלקטרוניקה שבתוך החיישן עלולה להיפגע**, ו**הקריאה חסרת משמעות** (שורות 3–4): חיישן אקטיבי הוא מעגל אלקטרוני, לא סליל.

**ג.** **11–13 V**, בצד **הרתמה** כשהחיישן מנותק וההצתה ON (שורה 5).

**ד.** לפי חוק אוהם, $U = I \cdot R$:
$$U_{low} = 0.007 \cdot 100 = 0.7\ V \qquad U_{high} = 0.014 \cdot 100 = 1.4\ V$$

**ה.** את **טבעת המקודד** (encoder ring) שבמיסב הגלגל: **פגיעה** או **שבבי מתכת** (שורות 10–11).

<!-- model-answer -->

קריאת נוהל בדיקה, הבנת אזהרה, וחיבור בין נתוני הטקסט לחוק אוהם.
