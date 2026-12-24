// Small pure helpers for the web version of SomaWay. Kept free of React Native so they can be tested.

/** Longest side of a profile photo kept in the browser, in pixels */
export const AVATAR_MAX = 320;
/** Longest side of a moment photo kept in the browser, in pixels */
export const MOMENT_MAX = 720;
/** JPEG quality for photos shrunk in the browser */
export const PHOTO_QUALITY = 0.7;

/**
 * The size a photo should be shrunk to so its longest side fits in max.
 * Never makes a photo bigger. null when the sizes make no sense.
 */
export function fitSize(w: number, h: number, max: number): { w: number; h: number } | null {
  if (![w, h, max].every((n) => Number.isFinite(n) && n > 0)) return null;
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/** true when the browser's share sheet was closed without sharing. Browsers report that as an AbortError. */
export function shareClosed(e: unknown): boolean {
  return typeof e === 'object' && e !== null && (e as { name?: unknown }).name === 'AbortError';
}

/** One line of text for the browser's yes or no box, which has no separate title */
export const confirmText = (title: string, msg: string) => (msg ? `${title}\n\n${msg}` : title);

/** What gets shared from the web version, where there is no code picture to save */
export const usernameText = (u: string) => `Add me on SomaWay. My username is @${u.replace(/^@+/, '')}.`;

/** The text to copy when a browser has no share sheet: the message, then the link if it isn't in the message already */
export function shareText(message?: string, url?: string): string {
  const m = (message ?? '').trim(), u = (url ?? '').trim();
  if (!u || u.startsWith('data:') || m.includes(u)) return m;
  return m ? `${m}\n${u}` : u;
}
