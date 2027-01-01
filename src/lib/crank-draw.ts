// זרוע ארכובה עם משקל נגדי, במבט לאורך הגל. ראשית הצירים במרכז הגל, הפין למעלה ב־(0, -R). מסובבים עם transform="rotate(θ)".
// משמש את המעבדות valve-timing ו־compression-ratio, בבנייה ובדפדפן.
/** R מהלך חצי, rp רדיוס האוזן סביב הפין, rj רדיוס סביב הגל, Rw רדיוס המשקל הנגדי */
export const crankWeb = (R: number, rp: number, rj: number, Rw: number) => {
  const s = (62 * Math.PI) / 180, wx = (Rw * Math.sin(s)).toFixed(1), wy = (Rw * Math.cos(s)).toFixed(1);
  return `M${-rp} ${-R}A${rp} ${rp} 0 0 1 ${rp} ${-R}L${rj} ${-rj * 0.4}L${wx} ${wy}A${Rw} ${Rw} 0 0 1 ${-Number(wx)} ${wy}L${-rj} ${-rj * 0.4}Z`;
};
/** מצב מנגנון הארכובה: פין, ומרכז פין הבוכנה. הזווית במעלות, 0 = נמ"ע, עם כיוון השעון */
export const crankPos = (deg: number, cx: number, cy: number, R: number, L: number) => {
  const a = (deg * Math.PI) / 180, px = cx + R * Math.sin(a), py = cy - R * Math.cos(a);
  return { px, py, wy: py - Math.sqrt(L * L - (px - cx) ** 2) };
};
