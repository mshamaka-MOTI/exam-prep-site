---
title: "קריאה ושליפת מידע: מערכת ניהול הסוללה (BMS)"
exam: "737919"
topic: "737919/technical-english"
source:
  label: "תרגול מוטיטק: קטע מקורי באנגלית טכנית (לא מתוך ספר שירות של יצרן)"
kind: open
type: הסבר
difficulty: 2
order: 912
---

קראו את הקטע, וענו **בעברית**. בכל תשובה ציינו את **מספר השורה** שעליה אתם מסתמכים.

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

- **א.** תרגמו לעברית: **measures**, **calculates**, **balances**, **limits**.
- **ב.** אילו שלושה גדלים ה־BMS מודד, ומה הוא מחשב מהם?
- **ג.** מה עושה ה־BMS כשטמפרטורת תא גבוהה מדי או נמוכה מדי?
- **ד.** נכון או לא נכון: "ה־BMS מאזן את התאים כדי שכולם יגיעו לאותה טמפרטורה". נמקו לפי הקטע.
- **ה.** מה עושה ה־BMS כשהוא מזהה תקלה חמורה, ואיך אפשר לקרוא את קודי התקלה שלו?

<!-- solution -->

**א.** measures = **מודד**. calculates = **מחשב**. balances = **מאזן**. limits = **מגביל** (שורות 1–4).

**ב.** **מתח של כל תא**, **טמפרטורה של המודולים** ו**זרם של המארז** (שורה 1). מהם הוא מחשב את **מצב הטעינה (SOC)** ואת **מצב הבריאות (SOH)** (שורה 2).

**ג.** **מגביל את הספק הטעינה ואת הספק הפריקה** (שורה 4).

**ד.** **לא נכון.** לפי שורה 3 האיזון נועד שכל התאים יגיעו ל**אותו מתח** (the same voltage), לא לאותה טמפרטורה.

**ה.** **פותח את הממסרים הראשיים** (שורה 5). את קודי התקלה קוראים **בסורק** (scan tool), שורה 7.

<!-- model-answer -->

תרגום פעלים שחוזרים בתיאור מערכת, שליפת מידע לפי שורות, והיגד נכון או לא נכון עם נימוק מהקטע.
