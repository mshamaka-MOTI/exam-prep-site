---
title: "קריאה ושליפת מידע: דף נתונים של חיישן מכ\"ם קדמי"
exam: "737923"
topic: "737923/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: open
type: הסבר
difficulty: 2
points: 10
order: 936
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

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

- **א.** מה **תחום התדר** ומה **טווח הזיהוי** של החיישן?
- **ב.** אחרי תאונה קלה מדדתם סטייה של **0.8° אופקית** ו־**0.6° אנכית**. האם החיישן בתוך התחום המותר? נמקו לכל כיוון.
- **ג.** ציינו **שלושה מקרים** שבהם חובה לכייל את המכ"ם.
- **ד.** לפי שורה 3, חשבו את הסטייה הצידית במרחק 100 m כשהחיישן סוטה ב־**0.5°**. למה זה מסוכן?
- **ה.** מה קורה כשהחיישן מכוסה בבוץ?

<!-- solution -->

**א.** **76–77 GHz**, טווח זיהוי **0.2–200 m**.

**ב.** **אופקית: לא תקין.** הסבולת היא **±0.5°**, ו־0.8° גדול ממנה. **אנכית: תקין.** הסבולת היא **±1.0°**. צריך לכייל את החיישן.

**ג.** אחרי **החלפת החיישן**, **החלפת כיסוי הפגוש**, או **החלפת התושבת** (שורה 1).

**ד.** 1° נותן כ־1.7 m, ולכן 0.5° נותן כ־**0.85 m** במרחק 100 m. זה בערך חצי רוחב נתיב: המכ"ם עלול "לראות" רכב בנתיב הסמוך כאילו הוא לפנינו, או לפספס רכב שבאמת לפנינו.

**ה.** מוצגת ההודעה **"Radar blocked"**, ו־**ACC** ו־**AEB** מנוטרלות זמנית (שורות 4–5).

<!-- model-answer -->

קריאת טבלת נתונים, השוואה לסבולת, וחישוב פשוט לפי נתון בטקסט.
