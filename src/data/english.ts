// מרכז תרגול אנגלית טכנית: 5 יחידות, ובכל אחת אוצר מילים, סדר פעולות, קטע קריאה בסגנון הבחינה ומסמך אינטראקטיבי.
// כל הקטעים, המסמכים והנתונים נכתבו במיוחד לאתר. הנתונים במסמכים בדויים (דוגמה), לא של רכב או יצרן מסוים.
// המבנה (פתיחה, אוצר מילים, קריאה, משימת סיום) בהשראת ספרי לימוד לאנגלית מקצועית, בלי להעתיק מהם תוכן.

export type Level = 'basic' | 'adv';
export type MC = { q: string; opts: string[]; ok: number; why: string };
export type Vocab = { kind: 'vocab'; id: string; title: string; level: Level; pairs: [string, string][] };
export type Order = { kind: 'order'; id: string; title: string; level: Level; intro: string; steps: [string, string][] }; // [אנגלית, עברית] בסדר הנכון
export type Reading = {
  kind: 'reading'; id: string; title: string; level: Level; en: string;
  lines: string[]; // **מונח** מודגש
  terms: [string, string, string[]][]; // מונח, תרגום נכון, מסיחים
  tf: [string, boolean, number, string][]; // היגד בעברית, נכון?, מספר שורה, הסבר
  qs: MC[];
};
export type Doc = { kind: 'doc'; id: string; title: string; level: Level; intro: string; html: string; qs: MC[] };
export type Task = Vocab | Order | Reading | Doc;
export type Unit = { id: string; title: string; en: string; icon: string; intro: string; starter: string; tasks: Task[] };

export const LEVEL: Record<Level, string> = { basic: 'בסיסי', adv: 'מתקדם' };
export const KIND: Record<Task['kind'], string> = { vocab: 'אוצר מילים', order: 'סדר פעולות', reading: 'קטע קריאה', doc: 'מסמך אמיתי' };

// ---------- מסמכים (HTML ו־SVG מקוריים) ----------
const wiring = `<svg viewBox="0 0 640 330" class="eng-svg" role="img" aria-label="Wiring diagram of a radiator cooling fan circuit">
<style>.w{fill:none;stroke-width:3}.l{font:13px ui-monospace,Consolas,monospace;fill:#0f172a}.c{font:600 13px system-ui,sans-serif;fill:#0f172a}.s{font:12px system-ui,sans-serif;fill:#475569}</style>
<rect x="1" y="1" width="638" height="328" fill="#fff" stroke="#cbd5e1"/>
<text x="16" y="24" class="c">COOLING FAN CIRCUIT (example)</text>
<rect x="30" y="60" width="60" height="70" rx="4" fill="#f1f5f9" stroke="#334155"/><text x="60" y="90" text-anchor="middle" class="c">BATT</text><text x="60" y="108" text-anchor="middle" class="s">12 V</text>
<path d="M90 75 H150" class="w" stroke="#dc2626"/><text x="96" y="68" class="l">RD 4.0</text>
<rect x="150" y="62" width="60" height="26" rx="3" fill="#fef9c3" stroke="#a16207"/><text x="180" y="80" text-anchor="middle" class="l">F12 30A</text>
<path d="M210 75 H330 V110" class="w" stroke="#dc2626"/><text x="236" y="68" class="l">RD 2.5</text>
<rect x="300" y="110" width="110" height="90" rx="4" fill="#f8fafc" stroke="#334155" stroke-dasharray="5 3"/><text x="355" y="128" text-anchor="middle" class="c">K3 FAN RELAY</text>
<text x="322" y="150" class="l">30</text><text x="384" y="150" class="l">87</text><text x="322" y="192" class="l">85</text><text x="384" y="192" class="l">86</text>
<path d="M330 154 L370 140" stroke="#334155" stroke-width="2"/><rect x="345" y="160" width="20" height="26" fill="#e2e8f0" stroke="#334155"/>
<path d="M390 154 V75 H500 V110" class="w" stroke="#16a34a"/><text x="420" y="68" class="l">GN 2.5</text>
<circle cx="500" cy="140" r="28" fill="#f1f5f9" stroke="#334155"/><text x="500" y="146" text-anchor="middle" class="c">M</text><text x="540" y="138" class="s">M4</text><text x="540" y="154" class="s">FAN MOTOR</text>
<path d="M500 168 V270" class="w" stroke="#111"/><text x="508" y="230" class="l">BK 2.5</text>
<path d="M486 270 H514 M490 276 H510 M495 282 H505" stroke="#111" stroke-width="2"/><text x="500" y="300" text-anchor="middle" class="l">G101</text>
<path d="M326 196 V250 H210" class="w" stroke="#ca8a04"/><text x="236" y="244" class="l">YE 0.5</text>
<path d="M390 196 V230 H430" class="w" stroke="#7c3aed"/><text x="396" y="246" class="l">VT 0.5</text>
<rect x="430" y="215" width="40" height="30" rx="3" fill="#fef9c3" stroke="#a16207"/><text x="450" y="234" text-anchor="middle" class="l">F7</text><text x="450" y="260" text-anchor="middle" class="s">IGN 10A</text>
<rect x="90" y="225" width="120" height="50" rx="4" fill="#eff6ff" stroke="#2563eb"/><text x="150" y="246" text-anchor="middle" class="c">ECM</text><text x="150" y="264" text-anchor="middle" class="l">pin 54</text>
<text x="16" y="318" class="s">RD=red  BK=black  GN=green  YE=yellow  VT=violet · 2.5 = wire size in mm²</text>
</svg>`;

const service = `<article class="eng-doc">
<header><b>SERVICE PROCEDURE 06-21</b> · Brake fluid replacement (example)</header>
<p class="eng-box eng-warn"><b>WARNING:</b> Brake fluid is poisonous. Wear eye protection and gloves. If fluid gets into your eyes, rinse with clean water and get medical help.</p>
<p class="eng-box eng-caution"><b>CAUTION:</b> Brake fluid damages paint. Clean any spills immediately with water.</p>
<p class="eng-box eng-note"><b>NOTE:</b> Use only new fluid from a sealed container. Specification: DOT 4 LV.</p>
<ol>
<li>Switch off the ignition and connect the diagnostic tool.</li>
<li>Remove the fluid from the reservoir with a suction tool. Do not let the reservoir become empty during bleeding.</li>
<li>Fill the reservoir to the MAX mark.</li>
<li>Bleed the brakes in this order: right rear, left rear, right front, left front.</li>
<li>Open the bleeder screw and let the fluid flow until it is clear and has no air bubbles.</li>
<li>Tighten the bleeder screw to <b>9 N·m</b>.</li>
<li>For vehicles with ESC: run the "ESC hydraulic unit bleeding" function on the diagnostic tool.</li>
<li>Check the pedal feel. The pedal must be firm. Road test the vehicle.</li>
</ol>
<footer>Fluid capacity: approx. 0.9 L · Replacement interval: every 2 years</footer>
</article>`;

const ect = `<article class="eng-doc">
<header><b>DATA SHEET</b> · Engine Coolant Temperature (ECT) sensor (example)</header>
<p>Type: NTC thermistor, 2-pin. Supply: 5 V reference from the ECM through a fixed resistor. The ECM reads the voltage at the signal pin.</p>
<table class="eng-tbl"><thead><tr><th>Coolant temp. (°C)</th><th>Resistance (Ω)</th><th>Signal voltage (V)</th></tr></thead>
<tbody><tr><td>−20</td><td>15,000</td><td>4.5</td></tr><tr><td>0</td><td>5,800</td><td>3.9</td></tr><tr><td>20</td><td>2,500</td><td>3.2</td></tr><tr><td>40</td><td>1,150</td><td>2.4</td></tr><tr><td>80</td><td>330</td><td>1.0</td></tr><tr><td>100</td><td>190</td><td>0.6</td></tr></tbody></table>
<p><b>Fault codes:</b> P0117 – circuit low (below 0.1 V). P0118 – circuit high (above 4.9 V).</p>
<p><b>Test:</b> Disconnect the connector. Measure the resistance between the two sensor pins and compare it with the table.</p>
</article>`;

const scan = `<article class="eng-doc eng-scan">
<header><b>SCAN TOOL REPORT</b> · Engine control module (example)</header>
<table class="eng-tbl"><thead><tr><th>DTC</th><th>Description</th><th>Status</th></tr></thead>
<tbody><tr><td>P0171</td><td>System too lean (Bank 1)</td><td>Confirmed · MIL ON</td></tr><tr><td>P0101</td><td>MAF sensor range/performance</td><td>Pending</td></tr></tbody></table>
<p><b>Freeze frame – P0171</b></p>
<table class="eng-tbl"><tbody>
<tr><td>Engine speed</td><td>2,450 rpm</td><td>Coolant temp.</td><td>88 °C</td></tr>
<tr><td>Vehicle speed</td><td>72 km/h</td><td>Calculated load</td><td>34 %</td></tr>
<tr><td>Short term fuel trim B1</td><td>+9 %</td><td>Long term fuel trim B1</td><td>+18 %</td></tr>
<tr><td>MAF</td><td>6.2 g/s</td><td>Intake air temp.</td><td>31 °C</td></tr>
<tr><td>Fuel system status</td><td>Closed loop</td><td>Distance since MIL ON</td><td>146 km</td></tr>
</tbody></table>
</article>`;

const specs = `<article class="eng-doc">
<header><b>TECHNICAL DATA</b> · Compact hatchback 1.4 L petrol, engine code K14X (example data)</header>
<table class="eng-tbl"><tbody>
<tr><th colspan="2">Engine</th></tr>
<tr><td>Engine oil capacity – with filter</td><td>3.8 L</td></tr>
<tr><td>Oil specification</td><td>SAE 0W-20, API SP</td></tr>
<tr><td>Spark plug gap</td><td>0.8 – 0.9 mm</td></tr>
<tr><td>Idle speed</td><td>700 ± 50 rpm</td></tr>
<tr><th colspan="2">Tightening torques</th></tr>
<tr><td>Oil drain plug</td><td>35 N·m</td></tr>
<tr><td>Spark plugs</td><td>20 N·m</td></tr>
<tr><td>Wheel nuts</td><td>110 N·m</td></tr>
<tr><th colspan="2">Tyres</th></tr>
<tr><td>185/65 R15 – pressure front / rear</td><td>2.3 / 2.1 bar</td></tr>
<tr><td>Full load – front / rear</td><td>2.5 / 2.8 bar</td></tr>
</tbody></table>
<p class="eng-box eng-note"><b>TSB 22-014:</b> Rough idle after cold start. Cause: software. Action: update the ECM software to version 4.2 or later. Applies to VIN from …K14X0001 to …K14X5800.</p>
</article>`;

export const UNITS: Unit[] = [
  {
    id: 'wiring', title: 'תרשימי חשמל', en: 'Wiring diagrams', icon: '⚡',
    intro: 'קריאת תרשים חשמלי באנגלית: סמלים, צבעי חוטים, נתיכים, ממסרים ונקודות הארקה.',
    starter: 'לפני שמתחילים: כמה מילים באנגלית אתם כבר מכירים מהתרשימים במוסך? fuse, relay, ground…',
    tasks: [
      { kind: 'vocab', id: 'v', title: 'רכיבים בתרשים', level: 'basic', pairs: [['fuse', 'נתיך'], ['relay', 'ממסר'], ['ground', 'הארקה'], ['wire', 'חוט'], ['connector', 'מחבר (שקע)'], ['switch', 'מתג'], ['coil', 'סליל'], ['harness', 'צמת חוטים']] },
      {
        kind: 'order', id: 'o', title: 'בדיקת מפל מתח בצד ההארקה', level: 'adv',
        intro: 'סדרו את שלבי הבדיקה לפי הסדר הנכון.',
        steps: [
          ['Find the ground point of the circuit in the wiring diagram.', 'מאתרים בתרשים את נקודת ההארקה של המעגל.'],
          ['Switch on the circuit so that current flows.', 'מפעילים את המעגל כדי שיזרום זרם.'],
          ['Connect the black probe to the battery negative terminal.', 'מחברים את המחט השחורה להדק השלילי של המצבר.'],
          ['Connect the red probe to the ground wire at the component.', 'מחברים את המחט האדומה לחוט ההארקה ליד הרכיב.'],
          ['Read the voltage. More than 0.2 V means a bad ground.', 'קוראים את המתח. מעל 0.2 וולט = הארקה לקויה.'],
        ],
      },
      {
        kind: 'reading', id: 'r', title: 'איך קוראים תרשים חשמלי', level: 'adv', en: 'How to read a wiring diagram',
        lines: [
          'A wiring diagram shows how the electrical **components** of a circuit are connected.',
          'It does not show where the parts are located in the vehicle.',
          'Each wire has a colour code and a size. For example, "RD 2.5" means a red wire of 2.5 mm².',
          'Thicker wires carry higher **current**, so the starter cable is much thicker than a sensor wire.',
          'A **fuse** protects the wire. If the current is too high, the fuse melts and opens the circuit.',
          'A **relay** is an electrical switch. A small current in its coil switches a large current to the load.',
          'This is why the control module only needs a thin wire to operate a powerful fan motor.',
          'The symbol with three horizontal lines is the **ground** point. Every load needs a good ground to work.',
          'Corrosion at a ground point adds resistance, and the load works badly or not at all.',
          'Always check the diagram for the correct model year, because circuits change between versions.',
        ],
        terms: [['components', 'רכיבים', ['מחברים', 'חוטים', 'כלים']], ['current', 'זרם', ['מתח', 'התנגדות', 'הספק']], ['fuse', 'נתיך', ['ממסר', 'מתג', 'סליל']], ['relay', 'ממסר', ['נתיך', 'מצבר', 'חיישן']], ['ground', 'הארקה', ['מתח', 'נתיך', 'מחבר']]],
        tf: [
          ['התרשים מראה איפה כל רכיב נמצא ברכב.', false, 2, 'בשורה 2 כתוב שהתרשים לא מראה את מיקום החלקים ברכב.'],
          ['חוט עבה מוליך זרם גבוה יותר.', true, 4, 'בשורה 4: חוטים עבים מוליכים זרם גבוה יותר, ולכן כבל המתנע עבה.'],
          ['מחשב המנוע צריך חוט עבה כדי להפעיל את מנוע המאוורר.', false, 7, 'בשורה 7: בזכות הממסר מספיק חוט דק.'],
          ['קורוזיה בנקודת הארקה מוסיפה התנגדות.', true, 9, 'בשורה 9: קורוזיה מוסיפה התנגדות, והצרכן עובד חלש או לא עובד.'],
        ],
        qs: [{ q: 'למה חשוב לבדוק את שנת הדגם של התרשים?', opts: ['כי המעגלים משתנים בין גרסאות', 'כי הצבעים דוהים עם השנים', 'כי בדגמים חדשים אין נתיכים', 'כי התרשים מראה את מיקום החלקים'], ok: 0, why: 'בשורה 10: המעגלים משתנים בין גרסאות, ולכן משתמשים בתרשים הנכון לשנת הדגם.' }],
      },
      {
        kind: 'doc', id: 'd', title: 'תרשים מעגל מאוורר הקירור', level: 'adv',
        intro: 'קראו את התרשים (דוגמה) וענו על השאלות.', html: wiring,
        qs: [
          { q: 'איזה רכיב מגן על מעגל ההספק של המאוורר?', opts: ['F12 30A', 'F7 IGN 10A', 'K3', 'G101'], ok: 0, why: 'F12 (30 אמפר) נמצא בין המצבר להדק 30 של הממסר, בקו ההספק של המנוע.' },
          { q: 'באיזה צבע החוט מהמאוורר להארקה?', opts: ['שחור (BK)', 'ירוק (GN)', 'אדום (RD)', 'צהוב (YE)'], ok: 0, why: 'BK = black. החוט יוצא מ־M4 אל נקודת ההארקה G101.' },
          { q: 'מי מפעיל את סליל הממסר K3?', opts: ['מחשב המנוע (ECM), פין 54', 'המצבר ישירות דרך F12', 'מנוע המאוורר', 'נקודת ההארקה G101'], ok: 0, why: 'חוט צהוב דק (YE 0.5) מחבר את הדק 85 לפין 54 של ה־ECM. המחשב סוגר את הסליל להארקה.' },
          { q: 'מה יקרה אם יש קורוזיה ב־G101?', opts: ['המאוורר יסתובב לאט או לא יעבוד', 'הנתיך F7 יישרף', 'המאוורר יעבוד כל הזמן', 'אין השפעה, כי יש ממסר'], ok: 0, why: 'התנגדות בצד ההארקה מקטינה את הזרם במנוע. מודדים מפל מתח בין G101 לשלילי של המצבר.' },
        ],
      },
    ],
  },
  {
    id: 'instructions', title: 'הוראות יצרן', en: 'Manufacturer instructions', icon: '📘',
    intro: 'הוראות עבודה מספר שירות: אזהרות, סדר שלבים, ערכי מומנט ופעלים שחוזרים.',
    starter: 'מה ההבדל בין WARNING, CAUTION ו־NOTE? נחשו לפני שמתחילים.',
    tasks: [
      { kind: 'vocab', id: 'v', title: 'פעלים בהוראות עבודה', level: 'basic', pairs: [['remove', 'לפרק, להסיר'], ['install', 'להרכיב'], ['tighten', 'להדק'], ['loosen', 'לשחרר'], ['replace', 'להחליף'], ['check', 'לבדוק'], ['adjust', 'לכוונן'], ['drain', 'לרוקן']] },
      {
        kind: 'order', id: 'o', title: 'החלפת שמן מנוע', level: 'basic',
        intro: 'סדרו את שלבי החלפת השמן לפי הסדר הנכון.',
        steps: [
          ['Warm up the engine and switch it off.', 'מחממים את המנוע ומכבים אותו.'],
          ['Remove the drain plug and drain the oil.', 'מוציאים את פקק הניקוז ומרוקנים את השמן.'],
          ['Replace the oil filter.', 'מחליפים את מסנן השמן.'],
          ['Install the drain plug with a new washer and tighten it to the specified torque.', 'מרכיבים את פקק הניקוז עם דסקית חדשה ומהדקים למומנט שנקבע.'],
          ['Fill the engine with the specified oil.', 'ממלאים את המנוע בשמן לפי המפרט.'],
          ['Run the engine, then check the oil level and look for leaks.', 'מניעים, ואז בודקים את מפלס השמן ומחפשים נזילות.'],
        ],
      },
      {
        kind: 'reading', id: 'r', title: 'בטיחות לפני עבודה ברכב היברידי', level: 'adv', en: 'Before working on a hybrid vehicle',
        lines: [
          'Hybrid and electric vehicles use a **high voltage** battery of several hundred volts.',
          'High voltage cables are always orange, and you must not cut or open them.',
          'Only a trained technician with the correct **personal protective equipment** may work on the system.',
          'Before you start, switch off the ignition and keep the key at least five metres away from the vehicle.',
          'Then remove the **service plug** and wait for the time given in the repair manual, usually ten minutes.',
          'This time allows the capacitors in the inverter to **discharge**.',
          'Next, use an approved tester to check that there is no voltage in the system.',
          'Never trust a dashboard display to tell you that the system is safe.',
          'Put a warning sign on the vehicle so that nobody switches it on while you are working.',
          'If you are not sure about any step, stop work and **consult** the manufacturer information.',
        ],
        terms: [['high voltage', 'מתח גבוה', ['זרם חזק', 'הספק נמוך', 'מתח נמוך']], ['personal protective equipment', 'ציוד מגן אישי', ['כלי עבודה מבודדים', 'מכשיר אבחון', 'ספר שירות']], ['service plug', 'מנתק שירות', ['שקע טעינה', 'מחבר אבחון', 'נתיך ראשי']], ['discharge', 'להתפרק (מטען)', ['להיטען', 'להתחמם', 'להתנתק']], ['consult', 'להתייעץ, לעיין', ['לתקן', 'לבטל', 'לכבות']]],
        tf: [
          ['כבלי מתח גבוה צבועים בכתום.', true, 2, 'בשורה 2: כבלי מתח גבוה תמיד כתומים.'],
          ['אחרי הוצאת מנתק השירות אפשר להתחיל לעבוד מיד.', false, 5, 'בשורה 5: מחכים את הזמן שבספר, בדרך כלל עשר דקות.'],
          ['אפשר לסמוך על הצג בלוח המחוונים שהמערכת בטוחה.', false, 8, 'בשורה 8: לעולם לא סומכים על הצג. בודקים במכשיר מאושר (שורה 7).'],
          ['שלט אזהרה מונע מאדם אחר להפעיל את הרכב.', true, 9, 'בשורה 9: שמים שלט כדי שאף אחד לא יפעיל את הרכב בזמן העבודה.'],
        ],
        qs: [{ q: 'למה מחכים אחרי הוצאת מנתק השירות?', opts: ['כדי שהקבלים בממיר יתפרקו', 'כדי שהמצבר יתקרר', 'כדי שהמחשב יימחק', 'כדי שהשמן יירד לאגן'], ok: 0, why: 'בשורה 6: הזמן מאפשר לקבלים בממיר (inverter) להתפרק.' }],
      },
      {
        kind: 'doc', id: 'd', title: 'דף הוראות: החלפת נוזל בלמים', level: 'adv',
        intro: 'קראו את דף ההוראות (דוגמה) וענו על השאלות.', html: service,
        qs: [
          { q: 'מה ההבדל בין WARNING ל־CAUTION בדף?', opts: ['WARNING = סכנה לאדם; CAUTION = סכנת נזק לרכב', 'WARNING = נזק לצבע; CAUTION = סכנה לאדם', 'אין הבדל', 'CAUTION חשוב יותר'], ok: 0, why: 'ה־WARNING מדבר על רעל ועל העיניים (סכנה לאדם). ה־CAUTION מדבר על נזק לצבע (נזק לרכב).' },
          { q: 'לאיזה מומנט מהדקים את בורג האוורור?', opts: ['9 N·m', '0.9 N·m', '90 N·m', 'עד שהנוזל צלול'], ok: 0, why: 'בשלב 6: Tighten the bleeder screw to 9 N·m.' },
          { q: 'מאיזה גלגל מתחילים לאוורר?', opts: ['אחורי ימני', 'קדמי שמאלי', 'קדמי ימני', 'אחורי שמאלי'], ok: 0, why: 'בשלב 4: right rear, left rear, right front, left front.' },
          { q: 'מה עושים ברכב עם ESC?', opts: ['מפעילים במחשב האבחון את פונקציית האוורור של היחידה ההידראולית', 'מנתקים את ה־ESC לצמיתות', 'מאווררים רק את הגלגלים הקדמיים', 'אין צורך בשום פעולה נוספת'], ok: 0, why: 'בשלב 7: run the "ESC hydraulic unit bleeding" function on the diagnostic tool.' },
        ],
      },
    ],
  },
  {
    id: 'sensors', title: 'אופן פעולה של חיישנים', en: 'How sensors work', icon: '📡',
    intro: 'תיאור חיישנים באנגלית: מה הם מודדים, איך האות משתנה, ואיך בודקים אותם.',
    starter: 'כמה חיישנים ברכב אתם יכולים למנות באנגלית בדקה אחת?',
    tasks: [
      { kind: 'vocab', id: 'v', title: 'מילים על חיישנים', level: 'basic', pairs: [['sensor', 'חיישן'], ['signal', 'אות'], ['resistance', 'התנגדות'], ['voltage', 'מתח'], ['reference voltage', 'מתח ייחוס'], ['range', 'תחום'], ['output', 'יציאה, פלט'], ['reading', 'קריאה (ערך שנמדד)']] },
      {
        kind: 'order', id: 'o', title: 'בדיקת חיישן גל ארכובה בסקופ', level: 'adv',
        intro: 'סדרו את שלבי הבדיקה לפי הסדר הנכון.',
        steps: [
          ['Find the signal wire of the sensor in the wiring diagram.', 'מאתרים בתרשים את חוט האות של החיישן.'],
          ['Connect the oscilloscope probe to the signal wire and the ground lead to the battery negative.', 'מחברים את מחט הסקופ לחוט האות ואת ההארקה לשלילי של המצבר.'],
          ['Set the voltage and time scale on the oscilloscope.', 'מכוונים בסקופ את סקאלת המתח ואת סקאלת הזמן.'],
          ['Crank the engine and look at the waveform.', 'מסובבים את המנוע במתנע ומסתכלים על צורת האות.'],
          ['Compare the waveform with a known good signal.', 'משווים את האות לאות תקין ידוע.'],
        ],
      },
      {
        kind: 'reading', id: 'r', title: 'איך עובד חיישן החמצן', level: 'adv', en: 'How an oxygen sensor works',
        lines: [
          'The oxygen sensor is installed in the **exhaust pipe**, before the catalytic converter.',
          'It measures the amount of oxygen that is left in the exhaust gas after combustion.',
          'The engine control module uses this information to correct the **air-fuel ratio**.',
          'A traditional zirconia sensor produces its own voltage between 0.1 V and 0.9 V.',
          'A high voltage means a **rich** mixture, and a low voltage means a lean mixture.',
          'When the system works correctly, the signal switches quickly between high and low.',
          'The sensor only works when it is hot, so most sensors have an internal **heater**.',
          'Many modern engines use a wideband sensor, which can measure the exact air-fuel ratio.',
          'A slow or flat signal can be a sign of a contaminated sensor or an exhaust leak.',
          'A second sensor after the converter is used to check the **efficiency** of the converter.',
        ],
        terms: [['exhaust pipe', 'צינור הפליטה', ['סעפת היניקה', 'מסנן האוויר', 'מיכל הדלק']], ['air-fuel ratio', 'יחס אוויר־דלק', ['לחץ הדלק', 'כמות האוויר', 'מהירות המנוע']], ['rich', 'עשירה (יותר מדי דלק)', ['רזה', 'חמה', 'יציבה']], ['heater', 'גוף חימום', ['מצנן', 'מגבר', 'מסנן']], ['efficiency', 'יעילות', ['טמפרטורה', 'גודל', 'מחיר']]],
        tf: [
          ['חיישן החמצן הראשון נמצא אחרי הממיר הקטליטי.', false, 1, 'בשורה 1: הוא נמצא לפני הממיר. החיישן שאחרי הממיר הוא השני (שורה 10).'],
          ['מתח גבוה בחיישן זירקוניה פירושו תערובת עשירה.', true, 5, 'בשורה 5: מתח גבוה = תערובת עשירה, מתח נמוך = רזה.'],
          ['החיישן עובד היטב גם כשהוא קר.', false, 7, 'בשורה 7: החיישן עובד רק כשהוא חם, ולכן יש לו גוף חימום.'],
          ['אות איטי יכול להעיד על נזילה בפליטה.', true, 9, 'בשורה 9: אות איטי או שטוח יכול להעיד על חיישן מזוהם או על נזילה בפליטה.'],
        ],
        qs: [{ q: 'מה תפקיד החיישן שאחרי הממיר?', opts: ['לבדוק את יעילות הממיר', 'לתקן את יחס האוויר־דלק', 'לחמם את הממיר', 'למדוד את טמפרטורת המנוע'], ok: 0, why: 'בשורה 10: החיישן השני בודק את היעילות של הממיר.' }],
      },
      {
        kind: 'doc', id: 'd', title: 'דף נתונים: חיישן טמפרטורת נוזל קירור', level: 'adv',
        intro: 'קראו את דף הנתונים (דוגמה) וענו על השאלות.', html: ect,
        qs: [
          { q: 'מה ההתנגדות של החיישן ב־80°C?', opts: ['330 Ω', '1,150 Ω', '190 Ω', '1.0 Ω'], ok: 0, why: 'בטבלה: 80°C = 330 אוהם (והמתח 1.0 וולט).' },
          { q: 'מה המשמעות של NTC לפי הטבלה?', opts: ['ההתנגדות יורדת כשהטמפרטורה עולה', 'ההתנגדות עולה כשהטמפרטורה עולה', 'ההתנגדות קבועה', 'החיישן מייצר מתח בעצמו'], ok: 0, why: 'מ־15,000 אוהם ב־20°C− ועד 190 אוהם ב־100°C: ההתנגדות יורדת כשהטמפרטורה עולה (Negative Temperature Coefficient).' },
          { q: 'המחשב מודד 5 וולט באות. איזה קוד צפוי?', opts: ['P0118 – circuit high', 'P0117 – circuit low', 'אין קוד: זה מנוע קר מאוד', 'P0171'], ok: 0, why: 'מעל 4.9 וולט = P0118. בדרך כלל זה נתק בחיישן או במחבר, והמתח עולה למתח הייחוס.' },
          { q: 'איך בודקים את החיישן לפי הדף?', opts: ['מנתקים את המחבר ומודדים התנגדות בין שני הפינים', 'מודדים זרם כשהמנוע עובד', 'מחממים את החיישן במבער', 'מחליפים ובודקים אם הנורית כבתה'], ok: 0, why: 'בסעיף Test: Disconnect the connector. Measure the resistance between the two sensor pins.' },
        ],
      },
    ],
  },
  {
    id: 'scan', title: 'נתונים מסורק תקלות', en: 'Scan tool data', icon: '🩺',
    intro: 'קריאת דוח מסורק: קודי תקלה, סטטוס, Freeze frame ונתונים חיים.',
    starter: 'מה ההבדל בין Pending ל־Confirmed? מה אתם חושבים שזה אומר?',
    tasks: [
      { kind: 'vocab', id: 'v', title: 'מונחי מחשב אבחון', level: 'basic', pairs: [['DTC (diagnostic trouble code)', 'קוד תקלה'], ['freeze frame', 'תמונת נתונים ברגע התקלה'], ['live data', 'נתונים חיים'], ['pending', 'ממתין (עוד לא אושר)'], ['MIL (malfunction indicator lamp)', 'נורית בדיקת מנוע'], ['fuel trim', 'תיקון דלק'], ['clear codes', 'מחיקת קודים'], ['readiness monitor', 'בדיקת מוכנות']] },
      {
        kind: 'order', id: 'o', title: 'תהליך אבחון עם סורק', level: 'basic',
        intro: 'סדרו את שלבי האבחון לפי הסדר הנכון.',
        steps: [
          ['Connect the scan tool to the diagnostic connector and switch on the ignition.', 'מחברים את הסורק לשקע האבחון ומדליקים את ההצתה.'],
          ['Read and write down all the DTCs and the freeze frame data.', 'קוראים ורושמים את כל הקודים ואת נתוני ה־freeze frame.'],
          ['Look at the live data and find the cause of the fault.', 'בודקים נתונים חיים ומאתרים את סיבת התקלה.'],
          ['Repair the fault.', 'מתקנים את התקלה.'],
          ['Clear the codes and road test the vehicle.', 'מוחקים את הקודים ויוצאים לנסיעת מבחן.'],
          ['Scan the system again to confirm that the code does not return.', 'סורקים שוב כדי לוודא שהקוד לא חוזר.'],
        ],
      },
      {
        kind: 'reading', id: 'r', title: 'מה זה Freeze frame', level: 'adv', en: 'What is freeze frame data?',
        lines: [
          'When the engine control module sets a **trouble code**, it also saves a freeze frame.',
          'A freeze frame is a "snapshot" of important sensor values at the moment the fault was detected.',
          'It usually includes engine speed, vehicle speed, coolant temperature, load and **fuel trim**.',
          'This information helps the technician to **reproduce** the fault during a road test.',
          'For example, a misfire that only happens at high load will not appear when the engine idles.',
          'If you **clear** the codes, the freeze frame is also deleted.',
          'So, always save or print the report before you clear anything.',
          'A pending code means the fault was seen once, but the module needs to see it again to confirm it.',
          'A confirmed code usually turns on the **malfunction indicator lamp**.',
          'Remember that a code tells you which system has a problem, not which part to replace.',
        ],
        terms: [['trouble code', 'קוד תקלה', ['קוד מפתח', 'קוד צבע', 'קוד מנוע']], ['fuel trim', 'תיקון דלק', ['לחץ דלק', 'צריכת דלק', 'משאבת דלק']], ['reproduce', 'לשחזר', ['לתקן', 'למחוק', 'להחליף']], ['clear', 'למחוק', ['לשמור', 'להדפיס', 'לקרוא']], ['malfunction indicator lamp', 'נורית בדיקת מנוע (תקלה)', ['נורית שמן', 'נורית מצבר', 'נורית ABS']]],
        tf: [
          ['ה־freeze frame נשמר רק כשהנהג לוחץ על כפתור.', false, 1, 'בשורה 1: המחשב שומר אותו בעצמו כשהוא רושם קוד תקלה.'],
          ['מחיקת הקודים מוחקת גם את ה־freeze frame.', true, 6, 'בשורה 6: כשמוחקים קודים, גם ה־freeze frame נמחק.'],
          ['קוד pending תמיד מדליק את נורית בדיקת המנוע.', false, 8, 'בשורות 8–9: קוד pending עוד לא אושר. קוד confirmed הוא שבדרך כלל מדליק את הנורית.'],
          ['קוד תקלה אומר בדיוק איזה חלק להחליף.', false, 10, 'בשורה 10: הקוד מראה איזו מערכת בעייתית, לא איזה חלק להחליף.'],
        ],
        qs: [{ q: 'למה ה־freeze frame עוזר בנסיעת מבחן?', opts: ['הוא מראה באילו תנאים התקלה קרתה, וכך אפשר לשחזר אותה', 'הוא מוחק את התקלה', 'הוא מחליף את הצורך בנתונים חיים', 'הוא מכבה את הנורית'], ok: 0, why: 'בשורות 4–5: בעזרת התנאים (סל"ד, עומס, מהירות) משחזרים את התקלה. תקלה בעומס גבוה לא תופיע בסרק.' }],
      },
      {
        kind: 'doc', id: 'd', title: 'דוח סורק: P0171', level: 'adv',
        intro: 'קראו את הדוח (דוגמה) וענו על השאלות.', html: scan,
        qs: [
          { q: 'מה המשמעות של Long term fuel trim = +18%?', opts: ['המחשב מוסיף הרבה דלק, כי התערובת רזה', 'המחשב מוריד דלק, כי התערובת עשירה', 'המנוע חסכוני ב־18%', 'הסל"ד גבוה ב־18%'], ok: 0, why: 'ערך חיובי = המחשב מוסיף דלק. +18% זה הרבה, ומתאים לקוד P0171 (System too lean).' },
          { q: 'באיזו טמפרטורת מנוע נרשם הקוד?', opts: ['88 °C', '31 °C', '72 °C', '34 °C'], ok: 0, why: 'Coolant temp. = 88 °C: המנוע היה חם. 31 °C זו טמפרטורת אוויר היניקה.' },
          { q: 'מה הסטטוס של P0101?', opts: ['ממתין: נראה פעם אחת ועוד לא אושר', 'מאושר, והנורית דולקת', 'נמחק', 'תקלה קבועה במחשב'], ok: 0, why: 'Status: Pending.' },
          { q: 'בהתחשב בשני הקודים, מה כדאי לבדוק קודם?', opts: ['את מד זרימת האוויר (MAF) ונזילות אוויר אחריו', 'את המצתים', 'את חיישן טמפרטורת המנוע', 'את המצבר'], ok: 0, why: 'P0101 מצביע על ה־MAF. MAF שמודד פחות אוויר ממה שנכנס (או אוויר שנכנס אחריו) גורם לתערובת רזה: P0171.' },
        ],
      },
    ],
  },
  {
    id: 'databases', title: 'מידע ממאגרים דיגיטליים', en: 'Digital service information', icon: '💻',
    intro: 'איתור נתונים במאגר מידע: נתונים טכניים, ערכי מומנט, קיבולות ועלוני שירות (TSB).',
    starter: 'באילו מאגרים או אפליקציות אתם משתמשים במוסך כדי למצוא נתונים?',
    tasks: [
      { kind: 'vocab', id: 'v', title: 'מילים במאגרי מידע', level: 'basic', pairs: [['specification', 'מפרט, ערך נדרש'], ['torque', 'מומנט'], ['capacity', 'קיבולת, כמות'], ['interval', 'מרווח (זמן או ק"מ)'], ['VIN (vehicle identification number)', 'מספר שלדה'], ['engine code', 'קוד מנוע'], ['bulletin (TSB)', 'עלון שירות'], ['recall', 'קריאת שירות (ריקול)']] },
      {
        kind: 'order', id: 'o', title: 'איתור נתון במאגר', level: 'basic',
        intro: 'סדרו את השלבים למציאת ערך מומנט במאגר מידע.',
        steps: [
          ['Enter the VIN or choose the make, model and year.', 'מקלידים מספר שלדה, או בוחרים יצרן, דגם ושנה.'],
          ['Check that the engine code matches the vehicle.', 'בודקים שקוד המנוע מתאים לרכב.'],
          ['Choose the system, for example "Engine" or "Brakes".', 'בוחרים מערכת, למשל "Engine" או "Brakes".'],
          ['Open the "Tightening torques" table.', 'פותחים את טבלת ערכי המומנט.'],
          ['Find the part and write down the value and the unit.', 'מוצאים את החלק ורושמים את הערך ואת היחידה.'],
        ],
      },
      {
        kind: 'reading', id: 'r', title: 'עלון שירות טכני (TSB)', level: 'adv', en: 'Technical service bulletins',
        lines: [
          'Manufacturers publish technical service **bulletins** when they find a common problem in a model.',
          'A bulletin describes the **symptom**, the cause and the repair procedure.',
          'It also lists the vehicles that are **affected**, usually by VIN range or production date.',
          'A bulletin is not the same as a recall.',
          'A recall is for a safety problem, and the repair is free for every owner.',
          'Many bulletins are about software, and the repair is a module **update**.',
          'Before you spend hours on a difficult fault, search the database for bulletins.',
          'Enter the VIN, because the same model can have different parts in different years.',
          'Read the whole bulletin, including the parts list and the labour time.',
          'After the repair, record the bulletin number on the job card for the vehicle **history**.',
        ],
        terms: [['bulletins', 'עלונים', ['ספרים', 'קודים', 'חלקים']], ['symptom', 'תסמין', ['סיבה', 'תיקון', 'מחיר']], ['affected', 'מושפעים, נכללים', ['מתוקנים', 'חדשים', 'נמכרו']], ['update', 'עדכון', ['החלפה', 'ניתוק', 'מחיקה']], ['history', 'היסטוריה (רישום טיפולים)', ['אחריות', 'ביטוח', 'רישוי']]],
        tf: [
          ['עלון שירות וריקול הם אותו דבר.', false, 4, 'בשורה 4: עלון שירות אינו ריקול.'],
          ['ריקול נועד לבעיית בטיחות, והתיקון בחינם.', true, 5, 'בשורה 5: ריקול הוא לבעיית בטיחות, והתיקון חינם לכל בעל רכב.'],
          ['כדאי לחפש עלונים רק אחרי שעות של אבחון.', false, 7, 'בשורה 7: מחפשים עלונים לפני שמשקיעים שעות בתקלה קשה.'],
          ['מומלץ להקליד מספר שלדה, כי לאותו דגם יכולים להיות חלקים שונים.', true, 8, 'בשורה 8: לאותו דגם יכולים להיות חלקים שונים בשנים שונות.'],
        ],
        qs: [{ q: 'מה רושמים בכרטיס העבודה אחרי התיקון?', opts: ['את מספר העלון', 'את מחיר החלקים בלבד', 'את שם היצרן', 'את מספר הטלפון של הלקוח'], ok: 0, why: 'בשורה 10: רושמים את מספר העלון בכרטיס העבודה, להיסטוריית הרכב.' }],
      },
      {
        kind: 'doc', id: 'd', title: 'דף נתונים טכניים ועלון שירות', level: 'adv',
        intro: 'קראו את דף הנתונים (נתונים בדויים לדוגמה) וענו על השאלות.', html: specs,
        qs: [
          { q: 'כמה שמן צריך בהחלפה עם מסנן?', opts: ['3.8 L', '35 L', '0.8 L', '2.3 L'], ok: 0, why: 'Engine oil capacity – with filter: 3.8 L.' },
          { q: 'מה הלחץ בצמיגים האחוריים בעומס מלא?', opts: ['2.8 bar', '2.1 bar', '2.5 bar', '2.3 bar'], ok: 0, why: 'Full load – front / rear: 2.5 / 2.8 bar. הערך השני הוא האחורי.' },
          { q: 'לאיזה מומנט מהדקים את אומי הגלגלים?', opts: ['110 N·m', '35 N·m', '20 N·m', '700 N·m'], ok: 0, why: 'Wheel nuts: 110 N·m.' },
          { q: 'לפי העלון, מה מתקנים בסרק לא יציב אחרי התנעה קרה?', opts: ['מעדכנים את תוכנת מחשב המנוע לגרסה 4.2 ומעלה', 'מחליפים מצתים', 'מכוונים את הסרק ל־700', 'מחליפים את מחשב המנוע'], ok: 0, why: 'TSB 22-014: Cause: software. Action: update the ECM software to version 4.2 or later.' },
        ],
      },
    ],
  },
];
