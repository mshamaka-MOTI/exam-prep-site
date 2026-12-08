// קישור פנימי שעובד גם כשהאתר יושב בתת-תיקייה (למשל ב-GitHub Pages)
export const url = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + path;
