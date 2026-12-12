---
quizFrom: ["97007/brakes-abs"]
title: "מערכת הבלימה וחישובי בלמים"
exam: "97006"
course: vehicle
chapters: "12, 15"
order: 5
draft: true
labs: ["brakes"]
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

**מקדם החיכוך** $\mu$ (מיו) אומר כמה "נדבקים" שני משטחים: כמה כוח צריך כדי להזיז גוף, ביחס לכוח שלוחץ אותו למשטח.

$$\mu = \frac{F_{friction}}{N}$$

<div class="sym-key">

| סימן | משמעות | יחידה להצבה |
|:-:|:-|:-:|
| $\mu$ | מקדם חיכוך | בלי יחידות (צמיג על אספלט יבש: בערך 0.8–1; רטוב: 0.4–0.6; קרח: 0.1) |
| $F_{friction}$ | כוח החיכוך | N |
| $N$ | הכוח הניצב (שלוחץ את הגוף למשטח), בדרך כלל המשקל $m \cdot g$ | N |

</div>

**דוגמה:** גלגל נושא 4000 N, ו־$\mu = 0.8$. כוח הבלימה המרבי שהגלגל יכול להעביר לכביש: $F = 0.8 \cdot 4000 = 3200\ N$. אם הבלם "מבקש" יותר, הגלגל ננעל ומחליק.

- **חיכוך סטטי:** הכוח המרבי לפני שמתחילה החלקה.
- **חיכוך דינמי:** הכוח בזמן החלקה. הוא קטן מהסטטי, ולכן **גלגל נעול בולם פחות טוב**, ו**אי אפשר לנווט**.

<div class="yt" data-yt="mx7NYrUXDB0"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Understanding Friction"><img src="https://i.ytimg.com/vi/mx7NYrUXDB0/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">19:03</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 19:03 דק׳ · באנגלית</span><span class="yt-title">Understanding Friction</span><span class="yt-note"><b>על מה לשים לב:</b> סרטון ארוך: התמקדו בהבדל בין חיכוך סטטי לדינמי, ולמה גלגל נעול בולם פחות טוב.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=mx7NYrUXDB0" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="qdQMte5v_tc"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Principles of braking"><img src="https://i.ytimg.com/vi/qdQMte5v_tc/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">3:13</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 3:13 דק׳ · באנגלית</span><span class="yt-title">Principles of braking</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב לאנרגיה: הבלמים הופכים את האנרגיה הקינטית לחום.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=qdQMte5v_tc" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

## הנוסחאות שחוזרות

| מה מחשבים | נוסחה |
|---|---|
| תאוטה מרבית | $a = \mu \cdot g$ |
| כוח בלימה | $F = m \cdot a$ |
| דרך תגובה | $s_r = v \cdot t_r$ |
| דרך בלימה | $s_b = \dfrac{v^2}{2a}$ |
| דרך עצירה | $s = v \cdot t_r + \dfrac{v^2}{2a}$ |
| מומנט בלימה | $M_B = F_B \cdot R_d$ |

<div class="sym-key">

| סימן | משמעות | יחידה להצבה |
|:-:|:-|:-:|
| $a$ | תאוטה (כמה מהר המהירות יורדת) | m/s² |
| $\mu$ | מקדם החיכוך בין הצמיג לכביש | – |
| $g$ | תאוצת הכובד | 9.81 m/s² |
| $F$ | כוח הבלימה של כל הרכב | N |
| $m$ | מסת הרכב | kg |
| $v$ | מהירות הרכב בתחילת הבלימה | **m/s** (קמ"ש חלקי 3.6) |
| $t_r$ | זמן התגובה של הנהג (מהרגע שראה ועד שלחץ) | s (בדרך כלל כ־1 s) |
| $s_r$ | דרך התגובה | m |
| $s_b$ | דרך הבלימה | m |
| $s$ | דרך העצירה הכוללת | m |
| $M_B$ | מומנט הבלימה בגלגל | N·m |
| $F_B$ | כוח החיכוך של הרפידות על הדיסק | N |
| $R_d$ | הרדיוס האפקטיבי של הדיסק (ממרכז הגלגל למרכז הרפידה) | m |

**הטעות הנפוצה:** להציב קמ"ש במקום m/s. לדוגמה, 72 קמ"ש הם $72 / 3.6 = 20\ m/s$.

</div>

**דרך עצירה = דרך תגובה + דרך בלימה.** בזמן התגובה הרכב ממשיך **במהירות מלאה**, כי הנהג עוד לא לחץ על הבלם. דרך הבלימה גדלה **בריבוע** המהירות: במהירות כפולה, דרך הבלימה גדלה פי ארבעה.

**דוגמה:** רכב במשקל 1200 kg נוסע ב־72 קמ"ש על כביש יבש ($\mu = 0.8$). זמן התגובה 1 s.

1. מהירות: $v = 72 / 3.6 = 20\ m/s$.
2. תאוטה מרבית: $a = 0.8 \cdot 9.81 \approx 7.85\ m/s^2$.
3. כוח הבלימה: $F = 1200 \cdot 7.85 \approx 9420\ N$.
4. דרך התגובה: $s_r = 20 \cdot 1 = 20\ m$.
5. דרך הבלימה: $s_b = \frac{20^2}{2 \cdot 7.85} \approx 25.5\ m$.
6. דרך העצירה: $s = 20 + 25.5 = 45.5\ m$.

שימו לב: כמעט חצי מדרך העצירה עבר **לפני** שהבלמים התחילו לפעול.

## המערכת ההידראולית

<figure class="fig"><img src="../../../figures/lessons/brake-hydraulics.svg" alt="מערכת בלמים הידראולית: הרגל לוחצת על הדוושה, המגבר מוסיף כוח, ובוכנה קטנה במשאבה הראשית יוצרת לחץ. הלחץ זהה בכל המערכת (חוק פסקל), ולכן הבוכנה הגדולה באוכף מפעילה כוח גדול F = p · A ולוחצת את הרפידות על הדיסק" width="760" height="360" loading="lazy"></figure>

<div class="yt" data-yt="_imyybhZV80"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: The hydraulic brake system"><img src="https://i.ytimg.com/vi/_imyybhZV80/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">5:34</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 5:34 דק׳ · באנגלית</span><span class="yt-title">The hydraulic brake system</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב איך לחץ קטן במשאבה הראשית הופך לכוח גדול בבוכנות (חוק פסקל).</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=_imyybhZV80" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="KJ0koDXk6PY"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: How car brakes work"><img src="https://i.ytimg.com/vi/KJ0koDXk6PY/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">2:40</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 2:40 דק׳ · באנגלית</span><span class="yt-title">How car brakes work</span><span class="yt-note"><b>על מה לשים לב:</b> סקירה קצרה של כל המערכת, מהדוושה עד הגלגל.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=KJ0koDXk6PY" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="MAuVDB-G-HQ"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: How Disc Brakes Work – Part 1"><img src="https://i.ytimg.com/vi/MAuVDB-G-HQ/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">4:48</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 4:48 דק׳ · באנגלית</span><span class="yt-title">How Disc Brakes Work – Part 1</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב למבנה האוכף והרפידות, ולמה בלם דיסק מתקרר טוב יותר.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=MAuVDB-G-HQ" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

<div class="yt" data-yt="ApuBEn2zct8"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: How do drum brakes work? (3D animation)"><img src="https://i.ytimg.com/vi/ApuBEn2zct8/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">3:20</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 3:20 דק׳ · באנגלית</span><span class="yt-title">How do drum brakes work? (3D animation)</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב לנעליים, לקפיץ ההחזרה ולתוף, והשוו לבלם הדיסק.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=ApuBEn2zct8" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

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

## חישוב הידראולי: מהרגל עד הדיסק

הכוח עובר ארבעה שלבים, ובכל שלב מחשבים משהו אחר:

| שלב | מה קורה | נוסחה |
|:-|:-|:-|
| **דוושה** | מנוף מגדיל את כוח הרגל | $F_{rod} = F_{foot} \cdot i_{pedal}$ |
| **מגבר** | מוסיף כוח | $F_{mc} = F_{rod} \cdot i_{booster}$ |
| **משאבה ראשית** | הופכת כוח ללחץ | $p = \dfrac{F_{mc}}{A_{mc}}$ |
| **בוכנת האוכף** | הופכת לחץ בחזרה לכוח | $F_{clamp} = p \cdot A_{caliper}$ |

<div class="sym-key">

| סימן | משמעות | יחידה להצבה |
|:-:|:-|:-:|
| $F_{foot}$ | כוח הרגל של הנהג על הדוושה | N |
| $i_{pedal}$ | יחס המנוף של הדוושה (זרוע ארוכה חלקי זרוע קצרה) | – (למשל 4 עבור 4:1) |
| $F_{rod}$ | הכוח במוט הדוושה, אחרי המנוף | N |
| $i_{booster}$ | פי כמה המגבר מגדיל את הכוח | – |
| $F_{mc}$ | הכוח על בוכנת המשאבה הראשית | N |
| $A_{mc}$ | שטח בוכנת המשאבה הראשית, $\frac{\pi d^2}{4}$ | mm² |
| $p$ | הלחץ בנוזל הבלמים | N/mm² (‏1 N/mm² = 10 bar) |
| $A_{caliper}$ | שטח בוכנת האוכף | mm² |
| $F_{clamp}$ | הכוח שבוכנת האוכף לוחצת על הרפידה | N |

כשמציבים כוח ב־N ושטח ב־mm², הלחץ יוצא ב־N/mm². כדי לעבור ל־bar כופלים ב־10.

</div>

### דוגמה פתורה
הנהג לוחץ על הדוושה ב־**200 N**. יחס המנוף של הדוושה **4:1**, המגבר מגדיל פי **4**. קוטר בוכנת המשאבה הראשית **22 mm**, קוטר בוכנת האוכף **54 mm**. מקדם החיכוך של הרפידות **0.4**, והרדיוס האפקטיבי של הדיסק **0.11 m**.

**1. הכוח על בוכנת המשאבה הראשית:**

$$F_{mc} = 200 \cdot 4 \cdot 4 = 3200\ N$$

**2. הלחץ במערכת:**

$$A_{mc} = \frac{\pi \cdot d^2}{4} = \frac{\pi \cdot 22^2}{4} \approx 380\ mm^2$$

$$p = \frac{3200}{380} \approx 8.4\ N/mm^2 = 84\ bar$$

**3. כוח הלחיצה של בוכנת האוכף** (אותו לחץ, לפי חוק פסקל):

$$A_{caliper} = \frac{\pi \cdot 54^2}{4} \approx 2290\ mm^2$$

$$F_{clamp} = 8.4 \cdot 2290 \approx 19\,300\ N$$

**4. כוח החיכוך ומומנט הבלימה בגלגל.** יש **שתי** רפידות, אחת מכל צד של הדיסק:

$$F_{friction} = 2 \cdot \mu \cdot F_{clamp} = 2 \cdot 0.4 \cdot 19\,300 \approx 15\,400\ N$$

$$M_B = F_{friction} \cdot r = 15\,400 \cdot 0.11 \approx 1700\ Nm$$

**המשמעות**: 200 N של רגל הפכו לכמעט 19,300 N בכל אוכף. היחס בין השטחים ($2290 / 380 \approx 6$) הוא **הגברה הידראולית**.

<div data-lab-slot="brakes"></div>

### מה משלמים על ההגברה: דרך
הנוזל לא נדחס, ולכן **הנפח** שיוצא מהמשאבה הראשית שווה לנפח שנכנס לאוכפים:

$$A_{mc} \cdot s_{mc} = A_{caliper} \cdot s_{caliper}$$

<div class="sym-key">

| סימן | משמעות | יחידה להצבה |
|:-:|:-|:-:|
| $A_{mc}$ | שטח בוכנת המשאבה הראשית | mm² |
| $s_{mc}$ | הדרך שבוכנת המשאבה הראשית עוברת | mm |
| $A_{caliper}$ | שטח בוכנת האוכף (או סכום השטחים של כל הבוכנות שהמשאבה מזינה) | mm² |
| $s_{caliper}$ | הדרך שבוכנת האוכף עוברת | mm |

</div>

אם בוכנת המשאבה זזה 20 mm ומזינה אוכף אחד:

$$s_{caliper} = \frac{380 \cdot 20}{2290} \approx 3.3\ mm$$

**כוח גדול = דרך קטנה**. לכן **אוויר במערכת** מסוכן: אוויר נדחס, ה"נפח" של מהלך הדוושה הולך על דחיסת האוויר, והדוושה "שוקעת" לפני שהרפידות לוחצות.

### אותו עיקרון במוסך: מגבה הידראולית
משאבת שמן נותנת **150 bar** (15 N/mm²) לבוכנה בקוטר **80 mm**:

$$A = \frac{\pi \cdot 80^2}{4} \approx 5030\ mm^2 \qquad F = 15 \cdot 5030 \approx 75\,400\ N$$

זה מספיק להרים כ־7.5 טון. כדי שהבוכנה תעלה ב־**0.05 m/s**, המשאבה צריכה ספיקה:

$$Q = A \cdot v = 0.00503 \cdot 0.05 \approx 0.00025\ m^3/s = 15\ L/min$$

וההספק ההידראולי:

$$P = p \cdot Q = 15 \cdot 10^6 \cdot 0.00025 \approx 3800\ W$$

<div class="sym-key">

| סימן | משמעות | יחידה להצבה |
|:-:|:-|:-:|
| $Q$ | ספיקה: כמה נפח נוזל עובר בכל שנייה | m³/s (‏1 L/min = 1/60,000 m³/s) |
| $A$ | שטח הבוכנה | m² |
| $v$ | מהירות הבוכנה | m/s |
| $p$ | לחץ השמן | Pa (‏1 bar = 10⁵ Pa, ‏1 N/mm² = 10⁶ Pa) |
| $P$ | הספק הידראולי | W |

בחישוב ההספק חייבים יחידות SI: לחץ ב־**Pa** וספיקה ב־**m³/s**. אז ההספק יוצא ב־W.

</div>

> **להעמקה** (בהולנדית): [Hydraulische cilinders](https://www.mvwautotechniek.nl/hydraulische-cilinders/) · [Hydropomp](https://www.mvwautotechniek.nl/hydropomp/)

## ABS

<figure class="fig"><img src="../../../figures/lessons/abs-cycle.svg" alt="מחזור ABS: מהירות הרכב יורדת בהדרגה. כשהגלגל מתחיל להינעל ומהירותו יורדת מתחת למהירות הרכב, המודולטור עובר בין שלושה מצבים כמה פעמים בשנייה: בניית לחץ, החזקת לחץ ושחרור לחץ, והגלגל חוזר להסתובב" width="780" height="400" loading="lazy"></figure>

<div class="yt" data-yt="98DXe3uKwfc"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Understanding Anti-lock Braking System (ABS)"><img src="https://i.ytimg.com/vi/98DXe3uKwfc/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">6:48</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 6:48 דק׳ · באנגלית</span><span class="yt-title">Understanding Anti-lock Braking System (ABS)</span><span class="yt-note"><b>על מה לשים לב:</b> עקבו אחרי שלבי הלחץ: בנייה, החזקה ושחרור, ולמה ABS שומר על יכולת היגוי.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=98DXe3uKwfc" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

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
