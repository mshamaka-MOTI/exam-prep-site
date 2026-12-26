---
labs: ["motor-3d"]
quizFrom: ["97006/electric-motors","97006/batteries","97007/hybrid-ev","737913/hv-safety"]
title: "רכב היברידי ורכב חשמלי"
exam: "737921"
course: hybrid
order: 7
draft: false
mustKnow:
  - "לסווג רכבים היברידיים לפי דרגת ההיברידיות ושיטת החיבור"
  - "להשוות סוללות NiMH ו־Li-ion"
  - "לחשב מספר מודולים, ואנרגיה זמינה לפי SOH ו־SOC"
  - "להשוות מנוע סינכרוני לאסינכרוני"
---

## רקע: למה משלבים חשמל ובעירה

למנוע בעירה יש **תחום עבודה יעיל** צר, והוא מבזבז אנרגיה בסרק, בפקקים ובבלימה. למנוע חשמלי יש **נצילות גבוהה** (מעל 90%), **מומנט מלא מאפס סל"ד**, והוא יכול **להחזיר אנרגיה** בבלימה. **רכב היברידי** משלב את שניהם: כל מנוע עושה את מה שהוא טוב בו. **רכב חשמלי** מוותר לגמרי על מנוע הבעירה.

כדי להבין רכב כזה צריך להכיר: **כמה היברידי** הוא (קבוצות), **איך המנועים מחוברים** (טורי, מקבילי, משולב), **ממה בנויה הסוללה** ואיך מודדים את מצבה, ו**איזה מנוע חשמלי** מניע אותו. הנושא קשור ל**מחזור אטקינסון** (המנוע של ההיברידי) ול**בטיחות מתח גבוה** (נוהל 146).

## קבוצות הרכב ההיברידי

### תפקיד
לסווג את הרכב לפי **כמה** החשמל משתתף בהנעה.

| קבוצה | יכולת | מתח טיפוסי |
|---|---|---|
| **מייקרו** | Start-Stop בלבד, מעט החזר אנרגיה | 12 V |
| **מיילד** (למשל 48 V) | **מסייע** למנוע בתאוצה ובולם רגנרטיבית. לא נוסע לבד על חשמל | 48 V |
| **מלא** | נוסע **חשמלי בלבד** למרחק קצר במהירות נמוכה | מאות וולט |
| **Plug-in** | סוללה גדולה, **טעינה מהרשת**, עשרות ק"מ חשמליים | מאות וולט |

<div class="check" data-ok="2">

**רכב מיילד היברידי של 48 V. מה הוא יכול לעשות?**

- לנסוע על חשמל בלבד למרחק קצר
- לסייע למנוע בתאוצה ולבלום רגנרטיבית
- להיטען מהרשת

מיילד מסייע ובולם רגנרטיבית, אבל לא נוסע לבד על חשמל. נסיעה חשמלית קצרה היא של היברידי מלא, וטעינה מהרשת של Plug-in.

</div>

## שיטות חיבור

<figure class="fig"><img src="../../../figures/lessons/hybrid-architectures.svg" alt="שלושה מבני הנעה היברידית. טורי: מנוע הבעירה מסובב רק גנרטור, ורק המנוע החשמלי מניע את הגלגלים. מקבילי: שני המנועים מחוברים מכנית לגלגלים. משולב: ממסרה פלנטרית מחלקת את כוח מנוע הבעירה בין הגלגלים לגנרטור. קווים כתומים הם העברה מכנית וכחולים הם חשמל" width="840" height="500" loading="lazy"></figure>

<div class="yt" data-yt="i7Rq0bN8eig"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Hybrid vehicles introduction: Series, parallel"><img src="https://i.ytimg.com/vi/i7Rq0bN8eig/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">9:56</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 9:56 דק׳ · באנגלית</span><span class="yt-title">Hybrid vehicles introduction: Series, parallel</span><span class="yt-note"><b>על מה לשים לב:</b> השוו בין טורי למקבילי: מי מסובב את הגלגלים בכל מבנה, ואיפה נמצא הגנרטור.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=i7Rq0bN8eig" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="Jh7YZfOH7gk"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: What are the different types of hybrid vehicles?"><img src="https://i.ytimg.com/vi/Jh7YZfOH7gk/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">2:41</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 2:41 דק׳ · באנגלית</span><span class="yt-title">What are the different types of hybrid vehicles?</span><span class="yt-note"><b>על מה לשים לב:</b> סקירה קצרה של סוגי ההיברידי: נסו לסווג כל סוג לפי הטבלה בסיכום (מיקרו, מתון, מלא, נטען).</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=Jh7YZfOH7gk" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

### תפקיד
לקבוע **איך** הכוח של שני המנועים מגיע לגלגלים.

| שיטה | מבנה ואופן פעולה | יתרון |
|---|---|---|
| **טורי** | מנוע הבעירה רק **מסובב גנרטור**. הגלגלים מונעים רק חשמלית | מנוע הבעירה תמיד בסל"ד היעיל |
| **מקבילי** | שני המנועים מחוברים **מכנית** לגלגלים, לבד או יחד | פשוט, פחות הפסדי המרה |
| **משולב (טורי־מקבילי)** | **ממסרה פלנטרית** מחלקת את הכוח בין הגלגלים לגנרטור (למשל טויוטה) | משלב את היתרונות של שניהם |

<div class="check" data-ok="1">

**בהיברידי טורי, מה תפקיד מנוע הבעירה?**

- רק לסובב גנרטור
- להניע את הגלגלים ישירות
- להניע את הגלגלים יחד עם המנוע החשמלי

בטורי הגלגלים מונעים רק חשמלית, ומנוע הבעירה רק מסובב גנרטור – ולכן יכול לעבוד תמיד בסל"ד היעיל.

</div>

## סוללות

### תפקיד
לאגור את האנרגיה החשמלית – ולספק **הספק גבוה** בתאוצה ולקלוט אותו בבלימה.

### מבנה
**תאים** → **מודולים** → **מארז**, עם **BMS** (מערכת ניהול) ו**קירור**. תאים **בטור** מגדילים **מתח**, ובמקביל – **קיבולת**.

| | **NiMH** | **Li-ion** |
|---|---|---|
| מתח לתא | כ־1.2 V | כ־3.6–3.7 V |
| צפיפות אנרגיה | נמוכה | **גבוהה** – קלה וקטנה יותר |
| רגישות | עמידה, זולה, פחות רגישה לחום | דורשת **BMS** מדויק וקירור. סכנת **בריחה תרמית** |
| שימוש | היברידיים ותיקים | רוב הרכבים היום |

<div class="check" data-ok="3">

**מה קורה כשמחברים תאים בטור?**

- הקיבולת גדלה והמתח נשאר
- המתח קטן
- המתח גדל

תאים בטור מגדילים מתח. חיבור במקביל מגדיל קיבולת.

</div>

### BMS
מנטר מתח וטמפרטורה **בכל תא**, מחשב **SOC** ו־**SOH**, **מאזן** בין התאים, מפעיל את הקירור, ומנתק את הסוללה בתקלה.

<div class="yt" data-yt="tJ6gcgSoJbI"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: How EV Battery Management Systems Work – BMS Explained"><img src="https://i.ytimg.com/vi/tJ6gcgSoJbI/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">6:04</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 6:04 דק׳ · באנגלית</span><span class="yt-title">How EV Battery Management Systems Work – BMS Explained</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב למה ה־BMS מודד (מתח, זרם, טמפרטורה) ואיך הוא מאזן בין התאים.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=tJ6gcgSoJbI" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

## מודולים, SOH ו־SOC

### מספר מודולים
**תאים בטור** → מודול. **מודולים בטור** → מתח הסוללה:

$$U_{module} = n_{cells} \cdot U_{cell} \qquad n_{modules} = \frac{U_{pack}}{U_{module}}$$

($U_{cell}$ – מתח תא אחד, ב־V (ליתיום: כ־3.6–3.7). $n_{cells}$ – מספר התאים בטור במודול. $U_{module}$ – מתח המודול, ב־V. $U_{pack}$ – מתח הסוללה כולה, ב־V. $n_{modules}$ – מספר המודולים בטור. **דוגמה:** 12 תאים של 3.7 V = מודול של 44.4 V. לסוללה של 355 V צריך $\frac{355}{44.4} = 8$ מודולים.)

<div class="check" data-ok="2">

**מודול בנוי מ־10 תאים של 3.6 V בטור. כמה מודולים בטור צריך לסוללה של 360 V?**

- 36
- 10
- 100

מתח המודול: 10 · 3.6 = 36 V. מספר המודולים: 360 / 36 = 10.

</div>

### מצב הסוללה
- **SOH** (State of Health): הקיבול שנשאר ביחס לחדש – **בריאות** הסוללה, יורד עם הגיל והשימוש.
- **SOC** (State of Charge): כמה טעון **עכשיו** מתוך הקיבול הקיים – כמו מד דלק.

<div class="check" data-ok="3">

**רכב חשמלי ישן מראה SOC של 100%, אבל הטווח קטן בהרבה מבחדש. מה ירד?**

- מתח התא
- ה־SOC
- ה־SOH

ה־SOC מראה כמה טעון מתוך הקיבול הקיים. ה־SOH מראה כמה קיבול נשאר ביחס לחדש, והוא יורד עם הגיל.

</div>

שניהם מתייחסים ל**קיבול** (Ah), לא למתח:

$$Q_{now} = Q_{nom} \cdot SOH \cdot SOC \qquad E = U \cdot Q_{now}$$

($Q_{nom}$ – הקיבול הנומינלי של סוללה חדשה, ב־Ah. $SOH$ – מצב הבריאות כשבר (80% = 0.8). $SOC$ – מצב הטעינה כשבר. $Q_{now}$ – הקיבול הזמין עכשיו, ב־Ah. $E$ – האנרגיה הזמינה, ב־Wh. $U$ – מתח הסוללה, ב־V.)

**דוגמה**: סוללה של 50 Ah, SOH 80%, SOC 50% → זמינים 20 Ah. כפול המתח = אנרגיה בוואט־שעה.

<div class="check" data-ok="1">

**סוללה של 60 Ah, SOH 90%, SOC 50%. כמה Ah זמינים עכשיו?**

- 27 Ah
- 30 Ah
- 54 Ah

Q = 60 · 0.9 · 0.5 = 27 Ah. 54 Ah הוא הקיבול הקיים כשהסוללה מלאה, ו־30 Ah מתעלם מה־SOH.

</div>

## מנועים חשמליים

<div class="yt" data-yt="esUb7Zy5Oio"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Tesla Model 3's motor – The Brilliant Engineering behind it"><img src="https://i.ytimg.com/vi/esUb7Zy5Oio/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">12:08</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 12:08 דק׳ · באנגלית</span><span class="yt-title">Tesla Model 3's motor – The Brilliant Engineering behind it</span><span class="yt-note"><b>על מה לשים לב:</b> מנוע אמיתי מבפנים: שימו לב לסטטור עם שלוש הפאזות, למגנטים ברוטור, ולמה המנוע הזה יעיל במיוחד.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=esUb7Zy5Oio" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="B0CNZPenCb8"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: What is an Axial Flux motor? – Explainer Animation"><img src="https://i.ytimg.com/vi/B0CNZPenCb8/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">3:47</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 3:47 דק׳ · באנגלית</span><span class="yt-title">What is an Axial Flux motor? – Explainer Animation</span><span class="yt-note"><b>על מה לשים לב:</b> מבנה אחר של מנוע חשמלי: השוו בין זרימת השטף המגנטי כאן לזרימה במנוע רגיל (רדיאלי).</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=B0CNZPenCb8" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

### תפקיד
להפוך חשמל לתנועה בהנעה, ותנועה לחשמל בבלימה (**גנרטור**).

### מבנה משותף
**סטטור** עם ליפופים תלת־פאזיים, שמקבל זרם חילופין מה**מהפך** ויוצר **שדה מגנטי מסתובב**. ה**רוטור** "נגרר" אחרי השדה.

| | **סינכרוני (מגנטים קבועים)** | **אסינכרוני (השראה)** |
|---|---|---|
| רוטור | מגנטים קבועים, מסתובב **בדיוק** במהירות השדה | כלוב, מסתובב **מעט לאט** מהשדה (החלקה) |
| אופן פעולה | המגנטים "ננעלים" על השדה המסתובב | ההחלקה מַשרה זרם ברוטור, וזה יוצר את השדה שלו |
| יתרונות | נצילות גבוהה, קומפקטי, מומנט גבוה בסל"ד נמוך | זול, **בלי מגנטים** נדירים, עמיד |
| דורש | **חיישן מיקום רוטור** (resolver) | בקרה מורכבת יותר של ההחלקה |

<div class="check" data-ok="2">

**איזה מנוע חשמלי עובד בלי מגנטים נדירים?**

- סינכרוני עם מגנטים קבועים
- אסינכרוני (השראה)
- שניהם צריכים מגנטים

ברוטור של מנוע השראה יש כלוב, וההחלקה משרה בו זרם. המנוע הסינכרוני משתמש במגנטים קבועים.

</div>

המהפך שולט ב**מהירות** דרך **התדר**, וב**מומנט** דרך **הזרם**.

<div class="check" data-ok="1">

**איך המהפך משנה את מהירות המנוע החשמלי?**

- דרך התדר
- דרך הזרם
- דרך מספר התאים

המהפך שולט במהירות דרך התדר, ובמומנט דרך הזרם.

</div>

<div data-lab-slot="motor-3d"></div>
