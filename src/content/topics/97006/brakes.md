---
quizFrom: ["97007/brakes-abs"]
title: "מערכת הבלימה וחישובי בלמים"
exam: "97006"
course: vehicle
chapters: "12, 15"
order: 5
draft: true
mustKnow:
  - "להגדיר מקדם חיכוך ולהבחין בין חיכוך סטטי לדינמי"
  - "לחשב תאוטה, כוח בלימה, דרך בלימה ודרך עצירה"
  - "להסביר ABS: חיישנים, מודולטור ובקר, ושלבי הלחץ"
  - "להכיר מערכת הידראולית, מגבר בלם, EBD ובלמי אוויר דחוס"
---

## רקע: בלימה היא שאלה של חיכוך ואנרגיה

רכב שנוסע מחזיק **אנרגיה קינטית**. כדי לעצור, הבלמים צריכים להפוך את כולה ל**חום** – ובמהירות כפולה יש פי ארבעה אנרגיה. אבל הבלמים רק עוצרים את **הגלגל**. את **הרכב** עוצר **החיכוך בין הצמיג לכביש**, ולכן מקדם החיכוך קובע את הבלימה המרבית.

מערכת הבלמים בנויה בשרשרת: **הנהג** (כוח רגל) → **מגבר** (מגדיל את הכוח) → **מערכת הידראולית** (מעבירה את הלחץ לגלגלים) → **רפידות ודיסקים** (חיכוך וחום). מעליה יש אלקטרוניקה: **ABS** שמונע נעילה ו־**EBD** שמחלק את הכוח. הנושא מתחבר ל**צמיגים** (אחיזה), ל**דינמיקת הרכב** (העברת משקל) ול־**ESC**.

## בלימה היא חיכוך

$$\mu = \frac{F_{friction}}{N}$$

- **חיכוך סטטי:** הכוח המרבי לפני שמתחילה החלקה.
- **חיכוך דינמי:** הכוח בזמן החלקה. הוא קטן מהסטטי, ולכן **גלגל נעול בולם פחות טוב**, ו**אי אפשר לנווט**.

<a class="yt-link" href="https://www.youtube.com/watch?v=mx7NYrUXDB0" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/mx7NYrUXDB0/mqdefault.jpg" alt="" loading="lazy" width="120" height="68"><span><b>▶ סרטון ביוטיוב (באנגלית)</b>Understanding Friction</span></a>

<a class="yt-link" href="https://www.youtube.com/watch?v=qdQMte5v_tc" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/qdQMte5v_tc/mqdefault.jpg" alt="" loading="lazy" width="120" height="68"><span><b>▶ סרטון ביוטיוב (באנגלית)</b>Principles of braking</span></a>

## הנוסחאות שחוזרות

| מה מחשבים | נוסחה |
|---|---|
| תאוטה מרבית | $a = \mu \cdot g$ |
| כוח בלימה | $F = m \cdot a$ |
| דרך תגובה | $s_r = v \cdot t_r$ |
| דרך בלימה | $s_b = \dfrac{v^2}{2a}$ |
| דרך עצירה | $s = v \cdot t_r + \dfrac{v^2}{2a}$ |
| מומנט בלימה | $M_B = F_B \cdot R_d$ |

**יחידות:** קמ"ש חלקי 3.6 נותן m/s. לדוגמה, 72 קמ"ש הם 20 m/s.

**דרך עצירה = דרך תגובה + דרך בלימה.** בזמן התגובה הרכב ממשיך **במהירות מלאה**. דרך הבלימה גדלה **בריבוע** המהירות.

## המערכת ההידראולית

<a class="yt-link" href="https://www.youtube.com/watch?v=_imyybhZV80" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/_imyybhZV80/mqdefault.jpg" alt="" loading="lazy" width="120" height="68"><span><b>▶ סרטון ביוטיוב (באנגלית)</b>The hydraulic brake system</span></a>

<a class="yt-link" href="https://www.youtube.com/watch?v=KJ0koDXk6PY" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/KJ0koDXk6PY/mqdefault.jpg" alt="" loading="lazy" width="120" height="68"><span><b>▶ סרטון ביוטיוב (באנגלית)</b>How car brakes work</span></a>

<a class="yt-link" href="https://www.youtube.com/watch?v=MAuVDB-G-HQ" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/MAuVDB-G-HQ/mqdefault.jpg" alt="" loading="lazy" width="120" height="68"><span><b>▶ סרטון ביוטיוב (באנגלית)</b>How Disc Brakes Work – Part 1</span></a>

<a class="yt-link" href="https://www.youtube.com/watch?v=ApuBEn2zct8" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/ApuBEn2zct8/mqdefault.jpg" alt="" loading="lazy" width="120" height="68"><span><b>▶ סרטון ביוטיוב (באנגלית)</b>How do drum brakes work? (3D animation)</span></a>

### תפקיד
להעביר את כוח הרגל לארבעת הגלגלים, ולהגדיל אותו.

### מבנה
דוושה, **מגבר בלם** (ואקום, או iBooster חשמלי), **משאבה ראשית** (בדרך כלל כפולה – שני מעגלים נפרדים, לבטיחות), צינורות, וצילינדרים או אוכפים בגלגלים.

### אופן פעולה
- **המגבר** משתמש בהפרש לחצים (ואקום מול אוויר) כדי להוסיף כוח לרגל.
- **חוק פסקל:** הלחץ זהה בכל המערכת, והכוח בכל בוכנה הוא $F = p \cdot A$. לכן בוכנה גדולה בגלגל נותנת כוח גדול.
- **שני מעגלים**: אם צינור אחד נקרע, המעגל השני עדיין בולם.

### אוכף צף
בוכנה בצד אחד, והאוכף מחליק על פינים ומושך את הרפידה השנייה. **פינים תקועים** = בלאי לא אחיד של הרפידות.

## ABS

<a class="yt-link" href="https://www.youtube.com/watch?v=98DXe3uKwfc" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/98DXe3uKwfc/mqdefault.jpg" alt="" loading="lazy" width="120" height="68"><span><b>▶ סרטון ביוטיוב (באנגלית)</b>Understanding Anti-lock Braking System (ABS)</span></a>

### תפקיד
למנוע **נעילת גלגלים** בבלימה חזקה, כדי שהנהג **יוכל לנווט** ושהגלגל יישאר ליד **שיא האחיזה**.

### מבנה
חיישני מהירות בגלגלים, **בקר** ו**מודולטור** הידראולי (שסתומים ומשאבה).

### אופן פעולה
כשגלגל מתחיל להינעל (המהירות שלו יורדת הרבה מתחת למהירות הרכב), המודולטור עובר בין שלושה מצבים, כמה פעמים בשנייה:
1. **בנייה:** לחץ עולה.
2. **החזקה:** הלחץ נשמר.
3. **שחרור:** הלחץ יורד, והגלגל חוזר להסתובב.

### מערכות נוספות
- **EBD:** מחלק את כוח הבלימה בין הסרנים לפי העומס, כדי שהאחוריים לא יינעלו (בבלימה המשקל עובר קדימה).
- **רכב כבד:** בלמי **אוויר דחוס** – **קפיץ** בולם כשאין לחץ, ולחץ האוויר **משחרר** אותו. אם האוויר נגמר, הרכב נבלם (בטוח). **מאט** (Retarder) אלקטרומגנטי בירידות ארוכות חוסך את הבלמים ומונע התחממות.
