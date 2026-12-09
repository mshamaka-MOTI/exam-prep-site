---
title: "דינמיקת רכב: התנגדויות, הספק, בלימה, עומסי סרנים ועקומות"
exam: "737003"
course: science
order: 5
draft: true
mustKnow:
  - "לחשב התנגדות לגלגול, התנגדות אוויר והספק נדרש בגלגלים ובמנוע"
  - "לחשב תאוטה וכוח התמדה בבלימה"
  - "לחשב כוח בלימה ומומנט בלימה לגלגל מתוך הריאקציה ומקדם החיכוך"
  - "לחשב ריאקציות סטטיות על הסרנים לפי מיקום מרכז המסה"
  - "לחשב מהירות מרבית בעקומה בלי להחליק ובלי להתהפך"
---

## רקע: אילו כוחות פועלים על רכב בתנועה

כדי לנסוע במהירות קבועה, המנוע צריך להתגבר על **ההתנגדויות**. כדי לבלום, **החיכוך בין הצמיג לכביש** עוצר את הרכב. כדי לעבור עקומה, החיכוך צריך לספק את **הכוח הצנטריפטלי**. בכל השאלות האלה עובדים עם **ניוטון, מטר ושנייה**, ולכן הצעד הראשון הוא כמעט תמיד **להמיר קמ"ש ל־m/s** (לחלק ב־3.6).

## התנגדויות לתנועה

**התנגדות לגלגול:**

$$F_r = \mu_r \cdot m \cdot g$$

**התנגדות אוויר** (ρ צפיפות האוויר, C_w מקדם גרר, A שטח החזית):

$$F_w = \frac{1}{2} \cdot \rho \cdot C_w \cdot A \cdot v^2$$

**התנגדות שיפוע:** הרכיב של המשקל לאורך הכביש.

$$F_s = m \cdot g \cdot \sin\alpha$$

**סך ההתנגדות** הוא הסכום שלהן.

<div class="yt" data-yt="_S2lyaMgBQ8"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Understanding Rolling Resistance"><img src="https://i.ytimg.com/vi/_S2lyaMgBQ8/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">5:02</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 5:02 דק׳ · באנגלית</span><span class="yt-title">Understanding Rolling Resistance</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב למה גורם להתנגדות הגלגול (עיוות הצמיג) ומה משפיע עליה.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=_S2lyaMgBQ8" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

## הספק

הספק בגלגלים = כוח · מהירות. המנוע צריך לספק יותר, בגלל **הנצילות** של מערכת העברת הכוח:

$$P = F_R \cdot v$$



$$P_{engine} = \frac{P}{\eta_m}$$

**דוגמה:** 1,500 kg, 66 קמ"ש (18.33 m/s), A = 2 m², C_w = 0.31, ρ = 1.22, μ_r = 0.014, η = 0.92:

$$F_w = 0.5 \cdot 1.22 \cdot 0.31 \cdot 2 \cdot 18.33^2 \approx 127\ N$$



$$F_r = 1500 \cdot 9.81 \cdot 0.014 \approx 206\ N$$



$$P = 333 \cdot 18.33 \approx 6.1\ kW$$



$$P_{engine} = \frac{6.1}{0.92} \approx 6.64\ kW$$

## בלימה

**תאוטה** נתונה לעיתים כחלק מ־g, ו**כוח ההתמדה** הוא מסה כפול תאוטה:

$$a = k \cdot g$$



$$F = m \cdot a$$

**כוח בלימה מרבי של גלגל** = מקדם החיכוך · הכוח האנכי על **אותו גלגל**. אם נתונה הריאקציה על **שני** הגלגלים, מחלקים קודם ב־2:

$$F_b = \mu \cdot \frac{F_R}{2}$$

**מומנט בלימה** = כוח הבלימה · הרדיוס הפעיל של הצמיג (במטרים):

$$M_b = F_b \cdot R$$

**כוח הבלימה המרבי של כל הרכב** (ארבעה גלגלים):

$$F_{b,total} = \mu \cdot m \cdot g$$

<div class="yt" data-yt="qdQMte5v_tc"><button type="button" class="yt-play" aria-label="הפעלת הסרטון: Principles of braking"><img src="https://i.ytimg.com/vi/qdQMte5v_tc/mqdefault.jpg" alt="" loading="lazy" width="168" height="94"><span class="yt-dur">3:13</span></button><div class="yt-text"><span class="yt-tag">▶ סרטון · 3:13 דק׳ · באנגלית</span><span class="yt-title">Principles of braking</span><span class="yt-note"><b>על מה לשים לב:</b> שימו לב לאנרגיה: הבלמים הופכים את האנרגיה הקינטית לחום.</span><span class="yt-cc">אין כתוביות בעברית? בנגן: ⚙ הגדרות ← כתוביות ← תרגום אוטומטי ← עברית.</span><a class="yt-ext" href="https://www.youtube.com/watch?v=qdQMte5v_tc" target="_blank" rel="noopener">לפתיחה ביוטיוב ↗</a></div></div>

## ריאקציות סטטיות על הסרנים

ℓ מרחק הסרנים, a המרחק ממרכז המסה **לסרן הקדמי**. ככל שמרכז המסה **קרוב** יותר לסרן, העומס עליו **גדול** יותר:

$$F_{front} = m g \cdot \frac{\ell - a}{\ell}$$



$$F_{rear} = m g \cdot \frac{a}{\ell}$$

בדיקה: סכום שתי הריאקציות שווה למשקל.

## עקומה בכביש מישורי

**בלי להחליק:** החיכוך מספק את הכוח הצנטריפטלי.

$$v = \sqrt{\mu \cdot g \cdot R}$$

**בלי להתהפך:** b רוחב העקבה, h גובה מרכז המסה. ככל שהרכב **גבוה וצר** יותר, המהירות המותרת **נמוכה** יותר:

$$v = \sqrt{\frac{b}{2h} \cdot g \cdot R}$$

המהירות המותרת היא **הקטנה** מבין השתיים. בסוף ממירים חזרה לקמ"ש (כפול 3.6).
