// Reminder timings on a shift, deadline or activity: presets, and times you pick on the clock.
// Pure, so the reminder list, the forms and the tests share them.
import { fmtT } from './dates';
import type { Item, Rem, RemAt } from './types';

/** Short labels for the presets */
export const REMC: Record<Exclude<Rem, RemAt>, string> = { none: 'None', start: 'At start', '10m': '10 min before', '30m': '30 min before', '1h': '1 hour before', morning: 'Morning of', '1d': '1 day before', '2d': '2 days before' };
/** The presets on the add and edit forms, in order */
export const REM_PRE: Rem[] = ['start', '10m', '30m', '1h', '1d'];

/** A time you picked, read back: "-1@7:30 PM" is { back: 1, t: "7:30 PM" } */
export function remAt(r: Rem): { back: number; t: string } | null {
  const m = /^(-1)?@(.+)$/.exec(r);
  return m ? { back: m[1] ? 1 : 0, t: m[2] } : null;
}
export function makeRemAt(t: string, dayBefore: boolean): RemAt { return dayBefore ? `-1@${t}` : `@${t}`; }

/** Every reminder on an item. Items saved before 1.2.0 have a single `rem`. */
export function remsOf(i: Pick<Item, 'rem' | 'rems'>): Rem[] {
  return (Array.isArray(i.rems) ? i.rems : i.rem ? [i.rem] : []).filter((r) => r && r !== 'none');
}
/** Change reminder n (its place in remsOf) to r. 'none' removes it, and a timing it already has is kept once. */
export function swapRem(i: Pick<Item, 'rem' | 'rems'>, n: number, r: Rem): Pick<Item, 'rem' | 'rems'> {
  const rems = remsOf(i).map((x, k) => (k === n ? r : x)).filter((x, k, a) => x !== 'none' && a.indexOf(x) === k);
  return { rem: rems[0] || 'none', rems };
}
/** "1 hour before", "7:30 PM that day" or "7:30 PM the day before". On a deadline, start is when it's due. */
export function remLabel(r: Rem, type?: Item['type']): string {
  const c = remAt(r);
  if (c) return `${fmtT(c.t)} ${c.back ? 'the day before' : 'that day'}`;
  return r === 'start' && type === 'deadline' ? "When it's due" : REMC[r as Exclude<Rem, RemAt>] || r;
}
