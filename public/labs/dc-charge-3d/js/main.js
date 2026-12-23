import { createSheet } from 'inkworks/sheet.js';
import mech from './mechanisms/dccharge3d.js';

// בדף הזה יש מנגנון אחד בלבד (טעינה מהירה). בלי WebGL מציגים הודעה במקום המודל.
const gl = document.createElement('canvas');
if (!(gl.getContext('webgl2') || gl.getContext('webgl'))) {
  document.body.insertAdjacentHTML('afterbegin', '<p class="nojs">הדפדפן הזה לא תומך בגרפיקה תלת־ממדית (WebGL), ולכן אי אפשר להציג את המודל.</p>');
} else {
  createSheet(mech);
}
