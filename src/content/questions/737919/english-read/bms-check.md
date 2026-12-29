---
title: "הבנת הנקרא: מערכת ניהול הסוללה (BMS)"
exam: "737919"
topic: "737919/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (לא מתוך ספר שירות של יצרן)"
kind: closed
type: הסבר
difficulty: 1
order: 913
options:
  - "מגביל את הספק הטעינה ואת הספק הפריקה"
  - "מכבה את הרכב מיד"
  - "מאזן את התאים"
  - "שולח את הנתונים לסורק"
answer: 1
optionNotes:
  - "נכון. שורה 4: the BMS limits the charging power and the discharging power."
  - "limits = מגביל, לא מכבה. את הממסרים הוא פותח רק בתקלה חמורה (שורה 5)."
  - "לפי שורה 3 האיזון קורה בזמן הטעינה, והוא לא התגובה לטמפרטורה."
  - "לפי שורה 6 ה־BMS שולח נתונים ליחידות בקרה אחרות ברשת CAN. זו לא התגובה לטמפרטורה."
---

קראו את הקטע וענו על השאלה.

<div class="en-text">

**Battery Management System (BMS)**

(1) The BMS **measures** the voltage of every cell, the temperature of the modules and the current of the battery pack.
(2) From these values, it **calculates** the state of charge (SOC) and the state of health (SOH).
(3) During charging, the BMS **balances** the cells, so that all the cells reach the same voltage.
(4) If a cell temperature is too high or too low, the BMS **limits** the charging power and the discharging power.
(5) The BMS controls the main contactors, and it opens them if it detects a serious fault.
(6) It sends its data to other control units over the CAN bus.
(7) The BMS also stores fault codes, which can be read with a scan tool.

</div>

לפי הקטע, מה עושה ה־BMS כשטמפרטורת תא גבוהה מדי?

<!-- solution -->

**התשובה הנכונה: א.**

שורה 4: **If a cell temperature is too high or too low, the BMS limits the charging power and the discharging power.** ‏limits = מגביל. ‏discharging = פריקה.
