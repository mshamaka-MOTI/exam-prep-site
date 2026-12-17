---
title: "הבנת הנקרא: תיקוני דלק (Fuel Trim): פירוש נתונים חיים"
exam: "737003"
topic: "737003/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: closed
type: הסבר
difficulty: 2
order: 933
options:
  - "לחץ דלק נמוך."
  - "דליפת ואקום."
  - "חיישן MAF תקול."
  - "מזרק דולף (תערובת עשירה)."
answer: 2
---

קראו את הקטע וענו על השאלה.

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

לפי הנתונים החיים והקטע, מה התקלה הסבירה?

<!-- solution -->

**התשובה הנכונה: ב.**

התערובת דלה בסרק (+24%) ותקינה ב־2500 סל"ד (+5%). שורה 7: **If the lean condition appears at idle but disappears at 2500 rpm, look for a vacuum leak.** לחץ דלק ו־MAF (שורה 8) מתאימים לתערובת דלה **בכל** הסל"ד.
