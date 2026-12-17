---
title: "הבנת הנקרא: סליל הצתה על המצת: נתונים וצורת גל"
exam: "97007"
topic: "97007/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: closed
type: הסבר
difficulty: 2
order: 937
options:
  - "מצת מפויח."
  - "זליגה לאדמה בכיפת הסליל."
  - "מצת שחוק או מרווח אלקטרודות גדול."
  - "זמן טעינה (dwell) ארוך מדי."
answer: 3
---

קראו את הקטע וענו על השאלה.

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

בצילינדר 3 נמדדו **17 kV** ו־**0.8 ms**. לפי הקטע, מה הסיבה הסבירה?

<!-- solution -->

**התשובה הנכונה: ג.**

שורות 2–4: מתח הצתה **מעל 15 kV** עם ניצוץ **קצר מ־1.0 ms** = התנגדות גבוהה במשני, כמו **worn spark plug or a large electrode gap**. מצת מפויח וזליגה (שורה 5) נותנים מתח **נמוך**.
