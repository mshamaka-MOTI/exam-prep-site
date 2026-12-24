---
title: "מעגלים חשמליים: חוק אוהם, טורי ומקבילי, הספק"
exam: "773701"
course: electrical
order: 8
draft: false
labs: ["starter", "alternator", "voltage-drop"]
quizFrom: ["97007/electrical-circuits", "97007/electrical-calcs"]
mustKnow:
  - "לחשב מתח, זרם והתנגדות בחוק אוהם, ומתח כולל במעגל טורי"
  - "להסביר מה קורה לזרם ולמתח כשמוסיפים נגד במקביל (סגירת מתג)"
  - "לחשב הספק חשמלי של צרכן, למשל מתנע"
  - "לדעת איך מחברים מד זרם (בטור) ומד מתח (במקביל) ומה הם מראים"
---

## רקע: החשמל ברכב מתחיל במעגל פשוט

כל מערכת חשמלית ברכב – פנס, מתנע, חיישן או מחשב – בנויה מאותו מעגל בסיסי: **מקור מתח** (המצבר), **מוליכים**, **מתג** ו**צרכן**. כדי להבין מערכות מורכבות צריך קודם לשלוט בשלושה גדלים – **מתח**, **זרם** ו**התנגדות** – ובקשר ביניהם.

בבחינה יש כמעט תמיד שאלה סגורה על מעגל (מה קורה כשסוגרים מתג, מה מראה מד הזרם), ולעיתים שאלה פתוחה עם חישוב. הנושא הוא בסיס ל**רכיבים וחיישנים** (ממסר, דיודה, תרמיסטור), ל**מערכות בקרה** (חיישן שמשנה מתח) ול**רכב היברידי** (מתח גבוה).

## הגדלים הבסיסיים

| גודל | סימן | יחידה | משמעות |
|---|---|---|---|
| **מתח** | $U$ או $V$ | וולט (V) | ה"לחץ" שדוחף את המטענים |
| **זרם** | $I$ | אמפר (A) | כמות המטען שעוברת בשנייה |
| **התנגדות** | $R$ | אוהם (Ω) | עד כמה הרכיב מפריע לזרם |
| **הספק** | $P$ | ואט (W) | קצב צריכת האנרגיה |

<div class="yt" data-yt="mc979OhitAg"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: How ELECTRICITY works – working principle"><img src="https://i.ytimg.com/vi/mc979OhitAg/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">10:10</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 10:10 דק׳ · באנגלית</span><span class="yt-title">How ELECTRICITY works – working principle</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב לשלושת הגדלים: מתח, זרם והתנגדות, ומה כל אחד מהם מתאר.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=mc979OhitAg" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="vN9aR2wKv0U"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Difference between AC and DC Current Explained"><img src="https://i.ytimg.com/vi/vN9aR2wKv0U/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">4:22</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 4:22 דק׳ · באנגלית</span><span class="yt-title">Difference between AC and DC Current Explained</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב להבדל בכיוון הזרם, ולמה ברכב משתמשים בעיקר בזרם ישר (DC).</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=vN9aR2wKv0U" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

## חוק אוהם

<div class="yt" data-yt="HsLLq6Rm5tU"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Ohm's Law Explained – The basics of circuit theory"><img src="https://i.ytimg.com/vi/HsLLq6Rm5tU/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">10:00</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 10:00 דק׳ · באנגלית</span><span class="yt-title">Ohm's Law Explained – The basics of circuit theory</span><span class="yt-note"><b>על מה לשים לב:</b> תרגלו יחד עם הסרטון את U = I·R: מה קורה לזרם כשההתנגדות גדלה.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=HsLLq6Rm5tU" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

### הקשר
$$V = I \cdot R$$

<div class="sym-key">

| סימן | משמעות | יחידה להצבה |
|:-:|:-|:-:|
| $V$ | מתח | V (וולט) |
| $I$ | זרם | A (אמפר) |
| $R$ | התנגדות | Ω (אוהם) |
| $P$ | הספק (בהמשך) | W (ואט) |

</div>

- מתח קבוע והתנגדות גדולה יותר = **זרם קטן** יותר.
- מתח גדול יותר על אותה התנגדות = **זרם גדול** יותר.

## חיבור טורי

<figure class="fig"><img src="../../../figures/lessons/series-parallel.svg" alt="חיבור טורי מול חיבור מקבילי: בטורי יש מסלול אחד, אותו זרם עובר בשתי הנורות והמתח מתחלק ביניהן. במקבילי לכל נורה ענף משלה, על כל אחת אותו מתח, והזרם מתחלק. נקודות זרם נעות במעגלים" width="720" height="360" loading="lazy"></figure>

### מבנה
הרכיבים מחוברים **אחד אחרי השני** – לזרם יש מסלול אחד בלבד.

### כללים
- **הזרם זהה** בכל הרכיבים: $I = I_1 = I_2$
- **המתחים מתחברים**: $V = V_1 + V_2$
- **ההתנגדויות מתחברות**: $R_T = R_1 + R_2$

### דוגמה (בחינה 2023)
$I = 2\ A$, $R_1 = 2\ \Omega$, $R_2 = 4\ \Omega$:

$$V_1 = 2 \cdot 2 = 4\ V \qquad V_2 = 2 \cdot 4 = 8\ V \qquad V = 4 + 8 = 12\ V$$

### מדי זרם בטור
שני מדי זרם באותו מעגל טורי – לפני הנגד ואחריו – מראים **אותו ערך**. הזרם לא "נצרך" בנגד; מה שיורד על הנגד הוא **המתח**.

## חיבור מקבילי

### מבנה
הרכיבים מחוברים **זה לצד זה** לאותן שתי נקודות – לזרם יש כמה מסלולים.

### כללים
- **המתח זהה** על כל הענפים: $V = V_1 = V_2$
- **הזרמים מתחברים**: $I = I_1 + I_2$
- ההתנגדות הכוללת **קטנה** מהקטנה שבהן:

$$\frac{1}{R_T} = \frac{1}{R_1} + \frac{1}{R_2}$$

### סגירת מתג שמוסיף ענף
מוסיפים מסלול נוסף לזרם, ולכן ההתנגדות הכוללת יורדת, ו**הזרם שמספק המקור גדל**. כך גם ברכב: כל צרכן שמדליקים מוסיף ענף במקביל, והזרם מהמצבר גדל.

## הספק חשמלי

$$P = V \cdot I$$

### דוגמה (בחינה 2025): מתנע

<div data-lab-slot="starter"></div>
מתח 12 V, זרם 150 A:

$$P = 12 \cdot 150 = 1800\ W = 1.8\ kW$$

זו הסיבה שכבלי המתנע עבים – הזרם גבוה מאוד.

## מכשירי מדידה

| מכשיר | חיבור | למה |
|---|---|---|
| **מד זרם** (אמפרמטר) | **בטור** – הזרם צריך לעבור דרכו | התנגדות פנימית כמעט אפס |
| **מד מתח** (וולטמטר) | **במקביל** לרכיב | התנגדות פנימית גבוהה מאוד |
| **מד התנגדות** (אוהמטר) | על רכיב **מנותק** מהמתח | הוא מזרים זרם קטן משלו |
