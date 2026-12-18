/**
 * Vite の base（例: GitHub Pages では "/eitango2/"）から末尾スラッシュを除いた値。
 * ルート配信では空文字になる。
 */
export const APP_BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
