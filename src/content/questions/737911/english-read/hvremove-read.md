---
title: "קריאה ושליפת מידע: נוהל פירוק סוללת מתח גבוה"
exam: "737911"
topic: "737911/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: open
type: הסבר
difficulty: 2
points: 10
order: 938
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

<div class="en-text">

**High-Voltage Battery – Removal (excerpt)**

**WARNING:** Only qualified HV technicians may perform this procedure.
Wear insulated gloves (Class 0, 1000 V) during steps 3 to 6.

(1) Turn the ignition OFF and keep the smart key at least 2 m away from the vehicle.
(2) Disconnect the negative cable of the 12 V battery.
(3) Remove the service disconnect plug and keep it in your pocket.
(4) Wait at least 5 minutes to allow the capacitors in the inverter to discharge.
(5) Measure the voltage between the HV terminals of the inverter. It must be below 30 V DC.
(6) Disconnect the HV connectors and cover them with insulating caps.
(7) Drain the battery coolant (approx. 6.5 L).
(8) Support the battery with a lifting table and remove the 18 mounting bolts in a crosswise sequence.
(9) Installation: tighten the bolts to 110 N·m in a crosswise sequence.
(10) Then check the insulation resistance of the HV system: minimum 500 Ω/V.

</div>

- **א.** מי רשאי לבצע את הנוהל, ובאיזה **ציוד מגן**? (ציינו את הדרגה ואת המתח)
- **ב.** כמה זמן **ממתינים** אחרי הוצאת תקע השירות, ולמה?
- **ג.** מה **המתח המרבי** שמותר למדוד לפני שמנתקים את מחברי המתח הגבוה?
- **ד.** למה שומרים את **תקע השירות בכיס**?
- **ה.** חשבו את **התנגדות הבידוד המינימלית** למערכת של **400 V**, לפי שורה 10.

<!-- solution -->

**א.** רק **טכנאי מתח גבוה מוסמך**, עם **כפפות מבודדות מדרגה Class 0, ל־1000 V**, בשלבים 3 עד 6.

**ב.** **5 דקות לפחות** (שורה 4), כדי ש**הקבלים במהפך** יתפרקו. גם כשהסוללה מנותקת, הקבלים עלולים להחזיק מתח מסוכן.

**ג.** **פחות מ־30 V DC** בין הדקי המתח הגבוה של המהפך (שורה 5). זו בדיקת **העדר מתח**.

**ד.** כדי ש**אף אחד לא יחזיר את התקע** ויחבר את המתח הגבוה בזמן העבודה (שורה 3).

**ה.**
$$R_{min} = 500\ \Omega/V \cdot 400\ V = 200{,}000\ \Omega = 200\ k\Omega$$

<!-- model-answer -->

שליפת דרישות בטיחות, זמני המתנה וערכי סף מנוהל עבודה, וחישוב לפי יחידה של Ω/V.
