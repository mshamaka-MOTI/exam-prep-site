---
title: "קריאה ושליפת מידע: עדכון תוכנה מרחוק (OTA): מידע לבעל הרכב"
exam: "737911"
topic: "737911/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (הנתונים לדוגמה, לא מתוך ספר שירות של יצרן)"
kind: open
type: הסבר
difficulty: 2
points: 10
order: 940
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

<div class="en-text">

**Over-the-Air (OTA) Software Update – Owner Information**

(1) Your vehicle can receive software updates wirelessly through the mobile network.
(2) When an update is available, a message appears on the center display. Updates are never installed while driving.
(3) Before installation, park the vehicle in a safe place, shift to P and apply the parking brake.
(4) The 12 V battery must be charged above 60 % and the HV battery above 20 %.
(5) During installation (up to 40 minutes), the vehicle cannot be driven or charged.
(6) Each update package is digitally signed. The gateway checks the signature before any ECU is programmed.
(7) Packages with an invalid signature are rejected.
(8) If the installation fails, the vehicle automatically returns to the previous software version (rollback).
(9) Updates for safety-related systems (brakes, steering, airbags) can only be installed at an authorized service center.

</div>

- **א.** ציינו **שלושה תנאים** שצריכים להתקיים לפני ההתקנה.
- **ב.** מה **אי אפשר לעשות** ברכב בזמן ההתקנה, וכמה זמן היא נמשכת?
- **ג.** איזו יחידה בודקת את **החתימה הדיגיטלית**, ולמה זה חשוב מבחינת **סייבר**?
- **ד.** מה זה **rollback**, ומתי הוא קורה?
- **ה.** אילו עדכונים **אי אפשר** להתקין מרחוק?

<!-- solution -->

**א.** (מספיקים שלושה) הרכב **חונה במקום בטוח**, **בהילוך P** ו**עם בלם חניה** (שורה 3); מצבר 12 V **מעל 60%** וסוללת המתח הגבוה **מעל 20%** (שורה 4).

**ב.** אי אפשר **לנסוע** ואי אפשר **לטעון** (שורה 5). ההתקנה נמשכת **עד 40 דקות**.

**ג.** ה־**gateway** (שורה 6). אם יחידה מקבלת רק חבילות עם חתימה תקינה של היצרן, תוקף לא יכול להכניס לרכב **תוכנה זדונית** ששולטת ביחידות הבקרה.

**ד.** **חזרה אוטומטית לגרסה הקודמת** כשההתקנה נכשלת (שורה 8), כדי שהרכב לא יישאר עם תוכנה חלקית ולא יעבוד.

**ה.** עדכונים למערכות **בטיחות**: **בלמים, היגוי וכריות אוויר**. אותם מתקינים רק **במרכז שירות מורשה** (שורה 9).

<!-- model-answer -->

שליפת תנאים, מגבלות וגורם אחראי מתוך הוראה, וקישור לעקרון אבטחה (חתימה דיגיטלית).
