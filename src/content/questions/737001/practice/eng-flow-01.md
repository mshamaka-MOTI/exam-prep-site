---
title: "תרשים זרימה באנגלית: מנוע מסתובב ולא מניע"
exam: "737001"
topic: "737001/technical-english"
source:
  label: "שאלת תרגול של האתר (שאלה מקורית, לא מתוך מבחן רשמי). התרשים והנתונים לדוגמה."
kind: open
type: אבחון
difficulty: 2
points: 10
order: 943
---

לפניכם תרשים זרימה (flow chart) לאבחון, כתוב בשלבים. בכל שלב יש בדיקה, ולפי התשובה (YES / NO) עוברים לשלב הבא.

<div class="en-text">

**Flow chart: Petrol engine cranks but does not start**

**START**

1. Is a DTC stored in the engine control unit?
   - YES → go to the chart of that DTC.
   - NO → go to step 2.
2. Is there a spark at the spark plugs during cranking?
   - NO → check the ignition system (crankshaft position sensor, ignition coils).
   - YES → go to step 3.
3. Is the fuel pressure within specification (3.5–4.0 bar)?
   - NO → check the fuel pump relay and the fuel pump.
   - YES → go to step 4.
4. Is the compression pressure within specification in all cylinders?
   - NO → mechanical repair (valves, piston rings, timing belt).
   - YES → check the immobilizer system.

**END**

</div>

ענו **בעברית**.

- **א. (2 נק׳)** מהי הבדיקה הראשונה בתרשים, ולמה כדאי להתחיל בה?
- **ב. (2 נק׳)** יש ניצוץ, ולחץ הדלק שנמדד הוא 2.1 bar. מה הצעד הבא לפי התרשים?
- **ג. (3 נק׳)** יש ניצוץ, לחץ הדלק תקין, והלחץ בצילינדר 3 נמוך מאוד. מה אומר התרשים, ואילו חלקים יש לבדוק?
- **ד. (3 נק׳)** תרגמו לעברית: cranks, DTC, within specification, immobilizer.

<!-- solution -->

**א.** בודקים אם **שמור קוד תקלה** (DTC, Diagnostic Trouble Code) ביחידת הבקרה של המנוע. הקוד מכוון ישר למערכת התקולה וחוסך בדיקות מיותרות. אם יש קוד, עוברים לתרשים של הקוד.

**ב.** $2.1\ bar$ נמוך מהתחום $3.5$–$4.0\ bar$, ולכן התשובה בשלב 3 היא NO: בודקים את **ממסר משאבת הדלק ואת משאבת הדלק**.

**ג.** בשלב 4 התשובה היא NO, ולכן נדרש **תיקון מכני**: **שסתומים, טבעות בוכנה ורצועת התזמון**. (לחץ נמוך בצילינדר אחד מתאים בדרך כלל לשסתום או לטבעות. רצועת תזמון שקפצה תוריד את הלחץ בכל הצילינדרים.)

**ד.**
- cranks: המנוע **מסתובב** בהתנעה (המתנע מסובב אותו).
- DTC: **קוד תקלה** (Diagnostic Trouble Code).
- within specification: **בתחום הערכים של היצרן**, תקין.
- immobilizer: **משבת מנוע** (מערכת נגד גניבה שמונעת התנעה בלי מפתח מזוהה).
