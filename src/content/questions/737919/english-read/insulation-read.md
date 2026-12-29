---
title: "קריאה ושליפת מידע: נוהל בדיקת בידוד במגר"
exam: "737919"
topic: "737919/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: open
type: חישוב
difficulty: 2
order: 910
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

<div class="en-text">

**Insulation Resistance Test** (example data)

(1) **Preconditions:** the HV system is disconnected, the service plug is removed, the wait time has passed, and 0 V has been measured.
(2) Wear insulating gloves during the whole test.
(3) Set the insulation tester to 500 V, **unless** the manufacturer specifies a different test voltage.
(4) Connect the black EARTH probe to the vehicle body.
(5) Connect the red LINE probe to the HV positive terminal, start the test and wait for a **stable** reading.
(6) Repeat the test on the HV negative terminal, on the battery side and on the inverter side.
(7) Specification: 10 MΩ or more.
(8) A lower value indicates an insulation fault. Do not reconnect the system. Find the faulty component first.

**Measured:** positive terminal 250 MΩ · negative terminal 3 MΩ

</div>

- **א.** אילו ארבעה תנאים חייבים להתקיים לפני שמתחילים את הבדיקה?
- **ב.** לאן מחברים את הפרוב השחור, ולאן את האדום?
- **ג.** לפי הערך התקין, איזה קוטב תקין ואיזה לא?
- **ד.** חשבו את זרם הזליגה בקוטב השלילי במתח בדיקה של 500 V.
- **ה.** מה אסור לעשות אחרי התוצאה הזאת, ומה עושים במקום?

<!-- solution -->

**א.** המערכת **מנותקת**, תקע השירות **שלוף**, **עבר זמן ההמתנה**, ו**נמדד 0 V** (שורה 1).

**ב.** הפרוב השחור (**EARTH**) ל**שלדה** (שורה 4). הפרוב האדום (**LINE**) ל**קוטב החיובי** של המתח הגבוה, ואחר כך גם לשלילי (שורות 5–6).

**ג.** הערך התקין הוא **10 MΩ ומעלה** (שורה 7). הקוטב **החיובי תקין** (250 MΩ). הקוטב **השלילי לא תקין** (3 MΩ).

**ד.**
10287I = \frac{U}{R} = \frac{500\ V}{3 \times 10^6\ \Omega} \approx 1.67 \times 10^{-4}\ A \approx 167\ \mu A10287

**ה.** **אסור לחבר מחדש** את המערכת. קודם **מאתרים את הרכיב התקול** (שורה 8).

<!-- model-answer -->

שליפת תנאי מוצא, חיבורים וערך תקין מנוהל, השוואה למדידה, וחישוב זרם זליגה כמו בשיעור בדיקות בידוד, הארקה וחיבור מחדש.
