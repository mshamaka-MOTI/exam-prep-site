---
title: "קריאה ושליפת מידע: סליל הצתה על המצת: נתונים וצורת גל"
exam: "97007"
topic: "97007/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: open
type: אבחון
difficulty: 2
points: 10
order: 936
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

<div class="en-text">

**Ignition Coil (Coil-on-Plug) – Specifications and Waveform**

| Parameter | Specification |
|:-|:-|
| Primary resistance (20 °C) | 0.5–0.8 Ω |
| Secondary resistance (20 °C) | 6–9 kΩ |
| Dwell time at idle | 2.5–3.5 ms |
| Firing voltage at idle | 8–12 kV |
| Spark duration | 1.2–2.0 ms |

(1) Measure the resistances only with the coil at room temperature.
(2) A firing voltage above 15 kV at idle indicates high resistance in the secondary circuit,
(3) for example a worn spark plug or a large electrode gap.
(4) A short spark duration (below 1.0 ms) together with a high firing voltage confirms a wide plug gap or a lean mixture.
(5) A low firing voltage (below 5 kV) indicates a fouled spark plug or a leak to ground in the boot.
(6) Never disconnect a coil while the engine is running: the open secondary can damage the coil and the ECM.

**Measured at idle:** cylinders 1, 2, 4: 10 kV, 1.6 ms. Cylinder 3: **17 kV, 0.8 ms**.

</div>

- **א.** מה ההתנגדות התקינה של **הסליל הראשוני** ושל **המשני**, ובאיזה תנאי מודדים?
- **ב.** נתחו את התוצאות של **צילינדר 3**. מה התקלה הסבירה? (מספרי שורות)
- **ג.** בצילינדר אחר נמדד מתח הצתה של **4 kV**. מה זה מראה?
- **ד.** למה **אסור לנתק סליל** כשהמנוע פועל?

<!-- solution -->

**א.** ראשוני **0.5–0.8 Ω**, משני **6–9 kΩ**, ב־**20 °C**: מודדים רק כשהסליל **בטמפרטורת החדר** (שורה 1).

**ב.** מתח ההצתה **17 kV** (מעל 15 kV) מראה **התנגדות גבוהה במעגל המשני** (שורות 2–3). משך הניצוץ **0.8 ms** קצר (מתחת ל־1.0 ms), וזה מאשר **מרווח מצת גדול** או **תערובת דלה** (שורה 4). כיוון שזה רק בצילינדר אחד, הסיבה הסבירה היא **מצת שחוק עם מרווח גדול**.

**ג.** מתח נמוך (מתחת ל־5 kV) מראה **מצת מפויח** או **זליגה לאדמה בכיפת הסליל** (שורה 5).

**ד.** המעגל המשני נשאר **פתוח**, והמתח עולה בלי גבול. זה עלול **להרוס את הסליל ואת ה־ECM** (שורה 6).

<!-- model-answer -->

השוואת מדידות לטבלת מפרט, ושימוש בכללי האבחון שבטקסט כדי להגיע למסקנה.
