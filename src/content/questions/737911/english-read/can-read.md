---
title: "קריאה ושליפת מידע: דף קוד תקלה: U0100, אובדן תקשורת עם ה־ECM"
exam: "737911"
topic: "737911/technical-english"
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

- **א.** מתי נרשם הקוד? ציינו את **הזמן** ואת **התנאים**.
- **ב.** בין אילו **פינים** במחבר האבחון מודדים התנגדות, ומה **הערך התקין**?
- **ג.** מדדתם **121 Ω**. מה המשמעות, ולאיזה שלב ממשיכים? הסבירו בעזרת החיבור של שני נגדי הסיום.
- **ד.** למה בשלב 1 מנתקים את המצבר **לפני** מדידת ההתנגדות?

<!-- solution -->

**א.** כשה־BCM **לא קיבל אף הודעת CAN** מה־ECM במשך **יותר מ־500 ms** (שורה 1), כשההצתה **ON** ומתח המצבר **בין 10 V ל־16 V** (שורה 2).

**ב.** בין **CAN-H (פין 6)** ל־**CAN-L (פין 14)** במחבר האבחון (DLC). תקין: **54–66 Ω** (שורות 6–7).

**ג.** ברשת יש **שני נגדי סיום של 120 Ω** במקביל, ויחד הם נותנים $\frac{120}{2} = 60\ \Omega$. מדידה של כ־120 Ω אומרת שרואים **רק נגד אחד**: הנגד שב־ECM או החוטים אליו **מנותקים**. ממשיכים ל**שלב 3** (שורות 7, 9).

**ד.** מדידת התנגדות עושים **בלי מתח** במעגל: מתח של הרשת היה משבש את הקריאה של האוהממטר. ההמתנה מאפשרת ליחידות הבקרה **להיכבות** (שורה 5).

<!-- model-answer -->

שליפת תנאי רישום, פינים וערכים מתוך דף DTC, ופירוש מדידה לפי עץ האבחון.
