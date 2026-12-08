---
quizFrom: ["97006/engine-calculations","97006/thermodynamics","97006/engine-structure"]
title: "חישובי מנוע"
exam: "737913"
course: engines
order: 3
draft: true
mustKnow:
  - "לחשב נפח, יחס דחיסה ושינוי עובי אטם ראש"
  - "לחשב הספק יעיל ואינדיקטורי, נצילות מכנית, כוח משיקי ותצרוכת דלק"
  - "לחשב מעתק, מהירות ותאוצה של הבוכנה ממנגנון ארכובה־טלטל, וכוחות התמדה"
  - "לחשב מאזן חום במערכת הקירור ומהירות גזים בשסתום"
---

## נפחים ויחס דחיסה

$$V_h = \frac{\pi D^2}{4} \cdot S \qquad V_H = z \cdot V_h \qquad \varepsilon = \frac{V_h + V_c}{V_c}$$

גובה חלל השריפה (כ"עובי"): $h_c = \frac{S}{\varepsilon - 1}$. **אטם דק יותר** → $h_c$ קטן → **יחס דחיסה גבוה** יותר.

## הספק ומומנט

$$P_e = \frac{M_e \cdot n}{9550} \qquad \omega = \frac{2\pi n}{60} \qquad F_T = \frac{M}{R}$$

($P$ ב־kW, $M$ ב־N·m, $n$ בסל"ד, $R$ רדיוס הארכובה במטרים.)

**הספק אינדיקטורי** (מהלחץ בצילינדר) במנוע **ארבע־פעימתי** ($p_i$ בבר, $V_H$ בליטרים):

$$P_i = \frac{p_i \cdot V_H \cdot n}{1200} \qquad \eta_m = \frac{P_e}{P_i}$$

במנוע דו־פעימתי מחלקים ב־600 במקום 1200. לחץ אינדיקטורי מהעבודה: $p_i = \frac{W}{V_h}$.

## גמישות המנוע

$$E_k = \frac{n_{P\,max}}{n_{M\,max}} \qquad E_d = \frac{M_{max}}{M_{P\,max}} \qquad E_e = E_d \cdot E_k$$

גמישות גבוהה = פחות החלפות הילוך.

## מנגנון ארכובה־טלטל

$R = \frac{S}{2}$, ויחס הטלטל $\lambda = \frac{R}{L}$:

$$X = R\left[(1 - \cos\alpha) + \frac{\lambda}{4}(1 - \cos 2\alpha)\right]$$



$$v = \omega R \left(\sin\alpha + \frac{\lambda}{2}\sin 2\alpha\right) \qquad v_m = \frac{S \cdot n}{30}$$



$$a_{max} = \omega^2 R (1 + \lambda) \qquad a_{min} = \omega^2 R (1 - \lambda)$$

- התאוצה **הגדולה** ביותר ב**נמ"ע** (נקודה מתה עליונה), והקטנה בנמ"ת.
- **כוח התמדה**: $F_i = m \cdot a$, כשהמסה המתנדנדת היא הבוכנה ועוד כשליש מהטלטל: $m = m_p + \frac{m_{rod}}{3}$.
- **כוח צנטריפוגלי** במסה מסתובבת: $F_c = m \omega^2 R$ (למשל בורג כבד בגלגל התנופה = חוסר איזון).

## דלק וחום

$$B = b_e \cdot P_e \qquad B = \frac{Q}{H_u} \qquad Q = \dot m \cdot c \cdot \Delta T$$

- $B$ תצרוכת לשעה, $b_e$ תצרוכת סגולית (g/kWh), $H_u$ ערך החום של הדלק.
- במים: $c = 4.2$ kJ/kg·K. מהחום שנכנס לקירור מחשבים **ספיקת מים** או **הפרש טמפרטורות**.
- נצילות תרמית: $\eta_t = \frac{Q_1 - Q_2}{Q_1}$.

## מהירות הגזים בשסתום

**רציפות**: מה שהבוכנה דוחפת עובר דרך השסתום:

$$A_N \cdot v_m = A_v \cdot v_g \qquad A_v = \pi \cdot d_v \cdot H \cdot \cos\alpha$$

($H$ הרמת השסתום, $\alpha$ זווית מושב השסתום.) מעבר צר = מהירות גבוהה = הפסדי זרימה.
