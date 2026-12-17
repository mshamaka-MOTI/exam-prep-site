---
title: "הבנת הנקרא: דף קוד תקלה: U0100, אובדן תקשורת עם ה־ECM"
exam: "737923"
topic: "737923/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: closed
type: הסבר
difficulty: 2
order: 935
options:
  - "יש נתק באחד מנגדי הסיום, ממשיכים לשלב 3."
  - "יש קצר בין CAN-H ל־CAN-L."
  - "ההתנגדות תקינה: שני נגדי הסיום מחוברים."
  - "ה־ECM תקול, צריך להחליף אותו."
answer: 3
---

קראו את הקטע וענו על השאלה.

<div class="en-text">

**DTC U0100 – Lost Communication with ECM/PCM**

(1) Description: The BCM did not receive any CAN message from the ECM for more than 500 ms.
(2) Enable conditions: ignition ON, battery voltage between 10 V and 16 V.
(3) Possible causes: open or short circuit in the CAN-H or CAN-L wire; ECM power or ground fault;
(4) faulty terminating resistor; faulty ECM.
(5) Step 1: Ignition OFF. Disconnect the negative battery cable and wait 2 minutes.
(6) Step 2: Measure the resistance between CAN-H (pin 6) and CAN-L (pin 14) at the DLC.
(7) Specification: 54–66 Ω. If the resistance is approx. 120 Ω, go to Step 3.
(8) If the resistance is below 54 Ω, check for a short circuit between CAN-H and CAN-L.
(9) Step 3: Check the terminating resistor in the ECM and the CAN wires between the DLC and the ECM for an open circuit.
(10) Step 4: Ignition ON. Measure CAN-H and CAN-L to ground.
(11) Specification: CAN-H 2.5–3.5 V, CAN-L 1.5–2.5 V.

</div>

לפי דף הקוד, מדדתם **60 Ω** בין CAN-H ל־CAN-L. מה המסקנה?

<!-- solution -->

**התשובה הנכונה: ג.**

שורה 7: התקין הוא **54–66 Ω**. 60 Ω = שני נגדים של 120 Ω במקביל, כלומר שני נגדי הסיום והחוטים אליהם תקינים. ממשיכים לבדיקות המתח בשלב 4.
