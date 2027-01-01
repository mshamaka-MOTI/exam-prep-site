// סידור האנימציות לפי נושאים בדף האנימציות (src/pages/animations.astro).
// אנימציה יכולה להופיע בכמה נושאים. אנימציה שלא מופיעה כאן נכנסת לנושא "עוד", כך שאנימציה חדשה לא נעלמת:
// כשמוסיפים מעבדה, מוסיפים את המזהה שלה לנושאים המתאימים כאן.
export type LabCategory = { id: string; title: string; blurb: string; labs: string[] };

export const LAB_CATEGORIES: LabCategory[] = [
  {
    id: 'engine', title: 'מנוע', blurb: 'מנוע בעירה: מחזור, הזרקה ודלק, תזמון, סיכה וקירור, פליטה וטורבו.',
    labs: ['engine-3d', 'compression-ratio', 'piston-kin', 'bore-stroke', 'wankel', 'crank-forces', 'stress-strain', 'coolant', 'combustion', 'valve-timing', 'vvt', 'vvl-rocker', 'ckp-3d', 'misfire', 'knock-sensor', 'flow-walk',
      'fuel-intro', 'common-rail', 'venturi', 'turbo', 'turbo-3d', 'oil-system', 'oil-wedge', 'inertia-orders', 'water-pump',
      'cat-chem', 'cat-eff', 'dpf', 'crank-current', 'thermo-pv', 'otto-diesel'],
  },
  {
    id: 'vehicle', title: 'רכב: שלדה והעברת כוח', blurb: 'מצמד, תיבות הילוכים, דיפרנציאל וגלי הינע, בלמים, היגוי, מתלים ומרכב.',
    labs: ['clutch-3d', 'tc-3d', 'gearbox-3d', 'gear-saw', 'planetary-3d', 'differential', 'differential-3d', 'cv-joint', 'ev-reduction',
      'brakes', 'brake-booster', 'airbrake-3d', 'abs-3d', 'ev-brake-blend', 'steering-geo', 'alignment', 'eps-3d',
      'suspension', 'suspension-types', 'spring-rate', 'road-load', 'leaf-3d', 'susp-active', 'lift-hydraulic', 'defog', 'ebs-flow', 'engineer-calc'],
  },
  {
    id: 'electric', title: 'חשמל ואלקטרוניקה', blurb: 'מעגלים, מדידות וסקופ, רכיבים, התנעה וטעינה, חיישנים ותקשורת ברכב.',
    labs: ['ohm-power', 'resistor-net', 'rlc', 'rlc-ac', 'wiring', 'circuit-diag', 'fault-sim', 'voltage-drop', 'scope', 'vref', 'comp-circuit', 'pn-junction', 'logic-gates', 'control-loop',
      'lead-acid', 'battery-sp-3d', 'starter', 'crank-current', 'alternator', 'ckp-3d', 'knock-sensor', 'abs-3d', 'network-topo', 'cyber-gateway', 'obd-dlc', 'eps-3d', 'headlight-level', 'srs-airbag', 'can-arb', 'starter-solenoid', 'motor-types', 'em-wave', 'em-spectrum', 'em-mains'],
  },
  {
    id: 'ev', title: 'רכב חשמלי והיברידי', blurb: 'סוללה ובטיחות במתח גבוה, מנוע ומהפך, טעינה, בלימה רגנרטיבית, ניהול חום ותחבורה חכמה.',
    labs: ['ev-3d', 'ev-drive', 'motor-3d', 'inverter', 'resolver', 'resolver-service', 'battery-lithium', 'battery-next', 'battery-sp-3d', 'smr-3d', 'hv-disconnect', 'insulation', 'hv-bonding', 'handshake-ac', 'handshake-dc', 'charging',
      'dc-charge-3d', 'hybrid-flow', 'planetary-3d', 'ev-reduction', 'ev-brake-blend', 'ev-thermal-3d', 'ev-hvac-jam', 'body-current', 'hv-roles', 'em-mains', 'radiation', 'motor-types', 'smart-mobility'],
  },
  {
    id: 'adas', title: 'ADAS ומערכות עזר לנהג', blurb: 'בקרת שיוט ושמירה על נתיב, חיישני תנועה, בקרה בחוג סגור, היגוי ומתלים חכמים.',
    labs: ['adas-3d', 'imu-3d', 'control-loop', 'abs-3d', 'eps-3d', 'susp-active', 'network-topo', 'cyber-gateway', 'ml-learn', 'xil-v', 'sae-levels', 'can-arb', 'v2x-junction'],
  },
  {
    id: 'thermo', title: 'תרמודינמיקה, מיזוג וזורמים', blurb: 'מחזורים תרמודינמיים, מיזוג אוויר ומשאבת חום, קירור, זרימה ולחות.',
    labs: ['thermo-pv', 'otto-diesel', 'combustion', 'compression-ratio', 'turbo', 'mollier', 'ev-thermal-3d', 'ev-hvac-jam', 'defog', 'water-pump', 'coolant', 'venturi', 'oil-wedge', 'lift-hydraulic', 'fluid-symbols'],
  },
  {
    id: 'chem', title: 'מבוא לכימיה', blurb: 'אטומים ויסודות, שריפה וגזי פליטה.',
    labs: ['periodic-table', 'battery-volta', 'battery-lead', 'battery-lithium', 'battery-next', 'combustion', 'cat-chem'],
  },
  {
    id: 'garage', title: 'ניהול מוסך, חוק ואנגלית טכנית', blurb: 'הקמת מוסך, ניהול שירות, הצעות מחיר ומלאי, עסק וכספים, דיני עבודה וקריאת ספר שירות באנגלית.',
    labs: ['garage-setup', 'service-mgmt', 'pareto-abc', 'business-fin', 'law-cases', 'tech-reading'],
  },
];

/** נושא לאנימציות שעוד לא שובצו בנושא. */
export const OTHER_CATEGORY: Omit<LabCategory, 'labs'> = { id: 'other', title: 'עוד', blurb: 'אנימציות שעוד לא שובצו בנושא.' };
