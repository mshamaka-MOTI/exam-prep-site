---
title: "קריאה ושליפת מידע: תיקוני דלק (Fuel Trim): פירוש נתונים חיים"
exam: "737001"
topic: "737001/technical-english"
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

**Fuel Trim – Diagnostic Information**

(1) Short-term fuel trim (STFT) is the immediate correction of the injection time by the ECM,
(2) based on the upstream oxygen sensor. Long-term fuel trim (LTFT) is the learned correction stored in memory.
(3) A positive value means that the ECM adds fuel because the mixture was lean.
(4) A negative value means that the ECM removes fuel because the mixture was rich.
(5) Normal range: total fuel trim (STFT + LTFT) between −10 % and +10 %.
(6) If the total fuel trim is above +25 %, DTC P0171 (System too lean) is set; below −25 %, DTC P0172 (System too rich).
(7) If the lean condition appears at idle but disappears at 2500 rpm, look for a vacuum leak.
(8) If the lean condition appears at all engine speeds, check the fuel pressure and the MAF sensor.

**Live data, warm engine:**

| | STFT | LTFT |
|:-|:-|:-|
| Idle | +6 % | +18 % |
| 2500 rpm | +2 % | +3 % |

</div>

- **א.** מה ההבדל בין **STFT** ל־**LTFT**?
- **ב.** מה אומר ערך **חיובי** של תיקון דלק?
- **ג.** חשבו את **תיקון הדלק הכולל** בסרק וב־2500 סל"ד. האם הוא בתחום התקין? האם נרשם קוד?
- **ד.** לפי הנתונים, מה **התקלה הסבירה**? ציינו את השורה שעליה אתם מסתמכים.

<!-- solution -->

**א.** **STFT** הוא התיקון **המיידי** של זמן ההזרקה לפי חיישן החמצן הקדמי. **LTFT** הוא התיקון **הנלמד**, שנשמר בזיכרון (שורות 1–2).

**ב.** **התערובת הייתה דלה**, וה־ECM **מוסיף דלק** (שורה 3).

**ג.** בסרק: $6 + 18 = +24\%$: **מחוץ לתחום התקין** (±10%), אבל **עוד לא נרשם קוד**, כי הסף הוא +25% (שורות 5–6). ב־2500 סל"ד: $2 + 3 = +5\%$: **תקין**.

**ד.** **דליפת ואקום** (יניקת אוויר "פראי"): התערובת דלה **בסרק** ומתקנת את עצמה **בסל"ד גבוה** (שורה 7). בסל"ד גבוה זרימת האוויר גדולה, והדליפה הקטנה כמעט לא משפיעה.

<!-- model-answer -->

קריאת הגדרות, חישוב סכום מתוך טבלה, השוואה לטווח ולסף הקוד, ושימוש בעץ ההחלטה שבטקסט.
