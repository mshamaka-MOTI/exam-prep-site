---
title: "הבנת הנקרא: נוהל בדיקת בידוד במגר"
exam: "737919"
topic: "737919/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: closed
type: אבחון
difficulty: 2
order: 911
options:
  - "הקוטב השלילי לא תקין (3 MΩ, פחות מ־10 MΩ), ואסור לחבר את המערכת מחדש"
  - "שני הקטבים תקינים"
  - "רק הקוטב החיובי לא תקין"
  - "אפשר לחבר את המערכת ולבדוק שוב בנסיעה"
answer: 1
optionNotes:
  - "נכון. שורה 7: 10 MΩ or more. שורה 8: Do not reconnect the system."
  - "בקוטב השלילי נמדדו 3 MΩ, פחות מהערך התקין."
  - "בקוטב החיובי נמדדו 250 MΩ, וזה תקין."
  - "שורה 8 אוסרת לחבר מחדש לפני שמאתרים את הרכיב התקול."
---

קראו את הקטע וענו על השאלה.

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

לפי הקטע והמדידה, מה המסקנה?

<!-- solution -->

**התשובה הנכונה: א.**

שורה 7: **Specification: 10 MΩ or more.** בקוטב השלילי נמדדו 3 MΩ, ולכן יש תקלת בידוד. שורה 8: **Do not reconnect the system. Find the faulty component first.**
