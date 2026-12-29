---
title: "קריאה ושליפת מידע: תזמון שסתומים משתנה (VVT)"
exam: "97006"
topic: "97006/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (לא מתוך ספר שירות של יצרן)"
kind: open
type: הסבר
difficulty: 2
points: 15
order: 910
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

<div class="en-text">

**Variable Valve Timing (VVT) – How It Works**

(1) A variable valve timing (VVT) system changes the camshaft position relative to the crankshaft while the engine is running.
(2) The vane phaser is installed on the front of the camshaft. Its housing turns with the timing chain, and its rotor is fixed to the camshaft.
(3) The ECU sends a PWM signal to the oil control valve (OCV).
(4) The OCV directs engine oil under pressure to one side of the vanes, and the rotor turns to **advance** or **retard** the camshaft.
(5) When the **target angle** is reached, the OCV holds the oil on both sides, and the angle stays constant.
(6) The ECU uses the camshaft position (CMP) and crankshaft position (CKP) sensors to measure the actual angle.
(7) A low oil level or the wrong oil **viscosity** can cause a slow response and a fault code.
(8) Always use the engine oil that the manufacturer specifies.

</div>

- **א. (3 נק׳)** תרגמו לעברית: **advance**, **retard**, **target angle**, **viscosity**.
- **ב. (3 נק׳)** איזה חלק של מסובב הפאזה מחובר לגל הזיזים, ואיזה מסתובב עם שרשרת התזמון?
- **ג. (4 נק׳)** איך המחשב יודע מה זווית גל הזיזים בפועל?
- **ד. (5 נק׳)** נכון או לא נכון: "שסתום ה־OCV מסובב את גל הזיזים בעזרת מנוע חשמלי". נמקו לפי הקטע, וציינו שתי סיבות לתגובה איטית של המערכת.

<!-- solution -->

**א.** advance = **הקדמה**. retard = **איחור (השהיה)**. target angle = **הזווית הרצויה** (זווית היעד). viscosity = **צמיגות** (של השמן) (שורות 4, 5, 7).

**ב.** **הרוטור** מחובר לגל הזיזים, ו**הבית** מסתובב עם שרשרת התזמון (שורה 2).

**ג.** לפי **חיישן גל הזיזים (CMP)** ו**חיישן גל הארכובה (CKP)**: המחשב משווה בין שני האותות ומחשב את הזווית בפועל (שורה 6).

**ד.** **לא נכון.** ה־OCV מקבל אות PWM מהמחשב (שורה 3) ו**מכוון שמן בלחץ** לצד אחד של הכנפות, והשמן מסובב את הרוטור (שורה 4). אין בקטע מנוע חשמלי. שתי סיבות לתגובה איטית: **מפלס שמן נמוך** ו**צמיגות שמן לא נכונה** (שורה 7).

<!-- model-answer -->

תרגום מונחים מודגשים, שליפת מידע מתיאור של מערכת, והיגד נכון או לא נכון עם נימוק מהקטע, כמו בשאלת ה־Karman Vortex בבחינה.
