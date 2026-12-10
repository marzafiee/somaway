// Your name, username and picture. Pure, so the rules can be tested without React Native.
import type { MyAv, State } from './types';

/** First and last name together, or "You" */
export function fullName(s: Pick<State, 'name' | 'lastName'>) {
  return [s.name, s.lastName].map((x) => (x || '').trim()).filter(Boolean).join(' ') || 'You';
}
/** Usernames: lowercase letters, numbers, dots and underscores, up to 24 */
export function cleanUname(t: string) { return t.toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 24); }
/** A username to suggest before you pick one: your first name and the first letter of your last name */
export function suggestUname(s: Pick<State, 'name' | 'lastName'>) {
  const a = (s.name || '').toLowerCase().replace(/[^a-z]/g, ''), b = (s.lastName || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 1);
  return a ? cleanUname(`${a}.${b || 'a'}`) : '';
}
/** The username to show: yours, or the suggestion */
export function unameOf(s: Pick<State, 'name' | 'lastName' | 'username'>) { return s.username || suggestUname(s); }
/** The letter on your initial avatar */
export function initialOf(name: string) { return ((name || '').trim().charAt(0) || 'S').toUpperCase(); }

/* ---------- buddies and colours ---------- */
/** Buddy art, in the order the app icon picker shows them */
export const AICS: [string, string][] = [['sunny', 'Sunny cloud'], ['cloud', 'Cloud buddy'], ['storm', 'Storm and sun'], ['moon', 'Sleepy moon'], ['sun', 'Happy sun'], ['cool', 'Cool sun']];
export function aicName(id: string) { return (AICS.find((x) => x[0] === id) || AICS[0])[1]; }
/** Buddies you can use as your picture, in the order the photo sheet shows them */
export const AV_ART = ['sunny', 'cool', 'sun', 'moon', 'cloud', 'storm'];

/** The theme colours an avatar can use (a theme's preview colours) */
export interface AvPal { btn: string; t: string[] }
/** Colours for "Or use your initial". Slot 0 is the default (no picture picked). */
export function avColors(v: AvPal): string[] { return [v.btn, v.t[3], v.t[2], v.t[1], v.t[0], '#3A3A39']; }
/** Background behind each buddy */
export function artBg(id: string, v: AvPal) {
  const m: Record<string, string> = { sunny: v.btn, cool: v.t[2], sun: v.t[3], moon: v.t[2], cloud: v.t[3], storm: v.t[1] };
  return m[id] || v.btn;
}
/** Relative luminance of a #RRGGBB colour, 0 to 1 */
export function lumi(h: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return 0;
  const n = parseInt(m[1], 16), f = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
}
/** Dark or light text, whichever reads better on this colour */
export function inkOn(bg: string) { return lumi(bg) > 0.2 ? '#1B1B1B' : '#FFFFFF'; }

/** What to draw for your picture */
export type AvLook = { k: 'photo'; uri: string } | { k: 'art'; id: string; bg: string } | { k: 'ini'; text: string; bg: string; ink: string };
export function avLook(a: MyAv | null | undefined, name: string, v: AvPal): AvLook {
  if (a && a.k === 'photo' && a.uri) return { k: 'photo', uri: a.uri };
  if (a && a.k === 'art' && AV_ART.includes(a.id)) return { k: 'art', id: a.id, bg: artBg(a.id, v) };
  const cs = avColors(v), bg = a && a.k === 'ini' ? cs[a.c] || cs[0] : cs[0];
  return { k: 'ini', text: initialOf(name), bg, ink: inkOn(bg) };
}
/** Is this the option that is picked now? (for the photo sheet) */
export function avIs(a: MyAv | null | undefined, o: MyAv | null) {
  if (!o) return !a || (a.k === 'ini' && a.c === 0);
  if (!a) return false;
  return o.k === 'art' ? a.k === 'art' && a.id === o.id : o.k === 'ini' ? a.k === 'ini' && a.c === o.c : a.k === 'photo';
}
