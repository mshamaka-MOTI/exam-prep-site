---
title: "אנגלית טכנית: מונחי מתח גבוה והוראות בטיחות"
exam: "737919"
course: english
order: 13
labs: ["tech-reading"]
mustKnow:
  - "להבחין בין DANGER, WARNING, CAUTION ו־NOTE בתווית ובהוראה, ובין must, never ו־at least"
  - "לתרגם מונחי בטיחות: high voltage, PPE, insulating gloves, service plug, absence of voltage, thermal runaway"
  - "לתרגם מונחי מערכת ובדיקות: BMS, SOC, SOH, main contactors, HVIL, IMD, insulation resistance, equipotential bonding"
  - "לתרגם מונחי הנעה: inverter, resolver, derating, regenerative braking, heat pump"
---

## רקע: למה עובד מתח גבוה צריך אנגלית

התוויות על רכיבי המתח הגבוה, ספרי השירות של היצרנים והמסכים של הסורק והמגר כתובים כמעט תמיד באנגלית. בשלב המעשי של הבחינה עובדים עם **סורק, אוסילוסקופ, מגר ורב־מודד**, ומי שקורא נכון את ההוראה ואת התצוגה עובד בבטחה.

> ⚠️ **ספק:** לא מצאנו עדות לכך שיש שאלות באנגלית בבחינה העיונית של 737919. הפרק נועד לקריאת התוויות, ההוראות והמסכים שפוגשים בעבודה ובשלב המעשי.

> 🔤 **תרגול נוסף:** ב[מרכז התרגול באנגלית טכנית](../../../english/instructions/), ביחידה "הוראות יצרן", יש קטע על בטיחות לפני עבודה ברכב היברידי.

> הפרק הזה הוא **תרגול משלים** של מוטיטק. המונחים והערכים לקוחים מהשיעורים של 737919, ולכל טבלה יש קישור לשיעור שבו הם נלמדים.

## איך קוראים הוראת בטיחות באנגלית

| מילה | מה היא אומרת |
|:-|:-|
| **DANGER** | סכנת חיים. מופיעה על תוויות המתח הגבוה |
| **WARNING** | סכנה לאדם (פציעה) |
| **CAUTION** | סכנה לרכב או לציוד (נזק) |
| **NOTE** | הערה, מידע נוסף |
| **must** / **shall** | חובה |
| **never** / **do not** | אסור |
| **at least** / **maximum** | לפחות / לכל היותר |
| **before** / **after** / **until** | לפני / אחרי / עד ש־ |
| **verify** / **confirm** | לוודא |

**שלושה כללים:**
1. קוראים את כל ה־**WARNING** וה־**CAUTION** **לפני** השלב הראשון.
2. שלבים ממוספרים מבצעים **לפי הסדר**. מילים כמו **before**, **after** ו־**until** קובעות את הסדר.
3. מספרים ויחידות מעתיקים בדיוק: **15 minutes**, **500 V**, **0.1 Ω**, **10 MΩ**.

<div class="check" data-ok="2">

**על כיסוי הסוללה כתוב: CAUTION: Do not use a pressure washer on the battery cover. מה זה אומר?**

- המלצה בלבד
- אסור לשטוף את כיסוי הסוללה במכונת לחץ, כי זה עלול לגרום נזק
- חובה לשטוף את הכיסוי במכונת לחץ לפני העבודה

do not = אסור. CAUTION מזהירה מנזק לרכב או לציוד. WARNING ו־DANGER מזהירות מפגיעה באדם.

</div>

## בטיחות ונוהל 146

| אנגלית | עברית |
|:-|:-|
| high voltage (HV) / voltage class B | מתח גבוה / "מחלקת מתח B" (מתח גבוה ברכב) |
| electric shock / arc flash | התחשמלות / קשת חשמלית |
| thermal runaway | בריחה תרמית: תגובת שרשרת בתא ליתיום |
| PPE (Personal Protective Equipment) | ציוד מגן אישי |
| insulating gloves / face shield | כפפות בידוד / מגן פנים |
| service plug / MSD (Manual Service Disconnect) | תקע השירות |
| wait time | זמן ההמתנה אחרי הניתוק |
| absence of voltage (0 V) | העדר מתח |
| voltage tester (two-pole) | מד מתח דו־קוטבי |
| qualified person | אדם מוסמך |
| MSDS (Material Safety Data Sheet) | גיליון בטיחות של חומר |
| CPR / AED | החייאה / דפיברילטור |

הנושאים נלמדים ב[הוראת נוהל 146](../procedure-146/), ב[סכנות המתח הגבוה וגוף האדם](../hv-hazards/) וב[קבלת רכב וניתוק מתח גבוה](../hv-disconnect/).

<div class="check" data-ok="1">

**מה פירוש absence of voltage?**

- העדר מתח: מדדנו ווידאנו שאין מתח (0 V)
- מתח נמוך מ־60 V
- ניתוק תקע השירות

absence of voltage = העדר מתח. לא מספיק לשלוף את תקע השירות: מחכים את זמן ההמתנה ומודדים 0 V במד מתח תקין.

</div>

## מערכת המתח הגבוה ובדיקות

| אנגלית | עברית |
|:-|:-|
| battery pack / module / cell | מארז / מודול / תא |
| BMS (Battery Management System) | מערכת ניהול הסוללה |
| SOC (State Of Charge) / SOH (State Of Health) | מצב טעינה / מצב בריאות |
| balancing | איזון תאים |
| main contactors | הממסרים הראשיים (מגענים) |
| inverter / DC/DC converter | מהפך / ממיר DC/DC |
| OBC (On-Board Charger) | המטען המובנה |
| HVIL (High Voltage Interlock Loop) | לולאת האינטרלוק |
| IMD (Insulation / Isolation Monitoring Device) | ניטור הבידוד |
| pyrofuse | ניתוק פירוטכני (בתאונה) |
| insulation resistance / megohmmeter | התנגדות בידוד / מגר |
| test voltage / leakage current | מתח הבדיקה / זרם זליגה |
| equipotential bonding | השוואת פוטנציאלים (רציפות הארקה) |

הנושאים נלמדים ב[מבנה מערכת המתח הגבוה](../hv-system/), ב[מערכות הבטיחות ברכב](../hv-safety-systems/) וב[בדיקות בידוד, הארקה וחיבור מחדש](../hv-testing/).

<div class="check" data-ok="3">

**מה פירוש SOH?**

- מצב הטעינה: כמה אנרגיה נשארה עכשיו
- מתח הסוללה ברגע הבדיקה
- מצב הבריאות: כמה מהקיבולת נשארה לסוללה ביחס לחדשה

SOH = State Of Health, מצב הבריאות. SOC = State Of Charge, מצב הטעינה. את שניהם מחשבת מערכת ה־BMS.

</div>

## טכנולוגיית ההנעה החשמלית

| אנגלית | עברית |
|:-|:-|
| PMSM (Permanent Magnet Synchronous Motor) | מנוע סינכרוני עם מגנטים קבועים |
| ASM (Asynchronous Motor) | מנוע אסינכרוני (השראה) |
| resolver | חיישן מיקום הרוטור |
| PWM (Pulse Width Modulation) | אפנון רוחב פולס |
| derating | הגבלת הספק |
| regenerative braking / recuperation | בלימה רגנרטיבית / השבת אנרגיה |
| mild / full / plug-in hybrid | היברידי מתון / מלא / נטען |
| BEV / range extender | רכב חשמלי בלבד / מאריך טווח |
| CC-CV charging | טעינה בזרם קבוע ואחר כך במתח קבוע |
| heat pump / preconditioning | משאבת חום / חימום מוקדם |

הנושאים נלמדים ב[מנוע ההנעה החשמלי והמהפך](../electric-motors/), ב[סוגי רכב היברידי וחשמלי](../hybrid-types/), ב[טכנולוגיית הסוללה](../battery-tech/) וב[ניהול תרמי ומשאבת חום](../thermal-management/).

לפני המסמכים, מתרגלים קטע קצר עם מילון צף: לוחצים על מונח ורואים תרגום, ועונים על שאלות הבנה.

<div data-lab-slot="tech-reading"></div>

## קריאת נוהל ומסמך טכני

בשאלות התרגול בסוף הפרק יש שני מסמכים קצרים: **נוהל בדיקת בידוד** ו**תיאור של מערכת ניהול הסוללה (BMS)**.

| סוג המסמך | איפה המידע החשוב |
|:-|:-|
| **Procedure**, נוהל | **WARNING / CAUTION** בהתחלה, **תנאי מוצא** (מה חייב להיות לפני שמתחילים), שלבים ממוספרים ו**ערך היצרן** בסוף |
| **System description**, תיאור מערכת | מה המערכת **מודדת**, מה היא **מחשבת**, ומה היא **עושה** כשמשהו חורג |

בכל תשובה מציינים את **מספר השורה** שעליה מסתמכים.
