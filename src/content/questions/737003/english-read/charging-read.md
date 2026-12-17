---
title: "קריאה ושליפת מידע: מפרט טעינה של רכב חשמלי"
exam: "737003"
topic: "737003/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: open
type: הסבר
difficulty: 2
points: 10
order: 930
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

<div class="en-text">

**Charging Specifications**

| Charging type | Connector | Max. power | Charging time |
|:-|:-|:-|:-|
| AC, single-phase | Type 2 | 7.4 kW | 0–100 % SOC: 11 h |
| AC, three-phase | Type 2 | 11 kW | 0–100 % SOC: 7 h 20 min |
| DC fast | CCS2 | 50 kW | 10–80 % SOC: 73 min |
| DC ultra-fast | CCS2 | 220 kW | 10–80 % SOC: 18 min |

(1) Charging times are measured at a battery temperature of 25 °C.
(2) At battery temperatures below 10 °C, DC charging power is limited to protect the cells.
(3) Use the battery pre-conditioning function before arriving at a DC charger.
(4) The onboard charger (OBC) limits AC charging to 11 kW, even if the station can supply 22 kW.
(5) Above 80 % SOC, DC charging power is reduced to approximately 30 kW.
(6) Do not use extension cords or adapters with the portable charging cable.

</div>

- **א.** מה **ההספק המרבי** בטעינת DC, ובאיזה **מחבר** משתמשים?
- **ב.** לקוח מחובר לעמדת AC של **22 kW**. באיזה הספק הרכב ייטען, ולמה? (מספר שורה)
- **ג.** לקוח מתלונן שבבוקר קר הטעינה המהירה איטית מאוד. הסבירו לפי הקטע, והציעו פתרון.
- **ד.** כמה זמן נמשכת טעינה מ־10% ל־80% בעמדת DC של 50 kW? ולמה כדאי לנתק ב־80% בנסיעה ארוכה?

<!-- solution -->

**א.** **220 kW**, במחבר **CCS2** (שורת DC ultra-fast בטבלה).

**ב.** ב־**11 kW** בלבד. המטען המובנה (**OBC**) מגביל טעינת AC ל־11 kW, גם אם העמדה יכולה לספק 22 kW (שורה 4).

**ג.** מתחת ל־**10 °C** הרכב **מגביל את הספק טעינת ה־DC** כדי להגן על התאים (שורה 2). הפתרון: להפעיל **חימום מקדים של הסוללה** (pre-conditioning) בדרך לעמדה (שורה 3).

**ד.** **73 דקות** (בטבלה). מעל 80% ההספק יורד לכ־**30 kW** (שורה 5), ולכן ה־20% האחרונים איטיים מאוד. בנסיעה ארוכה עדיף לנתק ב־80% ולהמשיך.

<!-- model-answer -->

מבחינים בין AC ל־DC, מזהים את המגבלה של ה־OBC ואת השפעת הטמפרטורה ומצב הטעינה על ההספק.
