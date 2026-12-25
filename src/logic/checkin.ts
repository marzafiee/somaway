// Earlier days: one day pill on the check-in card (Today, Yesterday, Other day).
// Nothing counts days in a row. Any day you add counts the same.
import { addDays, dayDiff, dLabel, dNum, FULL, wdOf } from './dates';
import { BL, entsOf, rollUp } from './body';
import type { BodyDay, Entry } from './types';

/** How many days before today (0 = today) */
export function daysAgo(ti: string, iso: string) { return dayDiff(iso, ti); }
/** "Thursday" for the last week, "Thu 12 Nov" before that */
export function dayName(ti: string, iso: string) { return daysAgo(ti, iso) < 7 ? FULL[wdOf(iso)] : dLabel(iso); }
/** Words for a card title: "yesterday", "Thursday" or "Thu 12 Nov" */
export function dayWord(ti: string, iso: string) { return iso === addDays(ti, -1) ? 'yesterday' : dayName(ti, iso); }
/** What the day pill says */
export function pillLabel(ti: string, iso: string | null) { return !iso || iso === ti ? 'Today' : iso === addDays(ti, -1) ? 'Yesterday' : `${wdOf(iso)} ${dNum(iso)}`; }
/** Which day? sheet: six days a page, starting the day before yesterday */
export function whichDays(ti: string, page: number) { return [0, 1, 2, 3, 4, 5].map((i) => addDays(ti, -(2 + i + 6 * page))); }
/** The energy saved for a day, if any */
export function savedEn(b: BodyDay | null) { return b && b.en != null ? b.en : null; }

/** One tap on a past day. A day with check-ins gets its last one changed, so nothing is added twice. */
export function withEnergy(b: BodyDay | null, en: number): BodyDay {
  const E: Entry[] = entsOf(b).map((e) => ({ ...e, tg: e.tg.slice(), fw: e.fw.slice() }));
  if (E.length) E[E.length - 1] = { ...E[E.length - 1], en };
  else E.push({ t: '', en, tg: [], fw: [], note: '' });
  return rollUp(b ? b.sl : null, E);
}
/** Toast after one tap on a past day */
export function pastToast(ti: string, iso: string, en: number, had: boolean) { return `${had ? 'Changed' : 'Saved'} for ${dayName(ti, iso)} · ${BL[en]}`; }
/** Line under the card title for a past day */
export function pastSub(iso: string, b: BodyDay | null) { const e = savedEn(b); return `${dLabel(iso)}. ${e != null ? `You saved ${BL[e]}. Tap to change it.` : 'One tap saves it.'}`; }
/** Line on a past day in Week */
export function feelSub(b: BodyDay | null) { const e = savedEn(b); return e != null ? `You saved ${BL[e]}. Tap to change it.` : 'One tap saves it. You can add more later.'; }

/** Quick check-in toasts on Today and in the + menu */
export function quickToast(r: 'new' | 'changed' | 'same' | 'added', en: number, from?: string, to?: string) {
  const m = r === 'new' ? `Checked in · ${BL[en]}` : r === 'changed' ? `Energy changed to ${BL[en]}` : r === 'same' ? `Still ${BL[en]}. Saved.` : `Check-in added · ${BL[en]}`;
  return from && to && from !== to ? `${m}. Today went from ${from} to ${to}` : m;
}
/** The line under the quick check-in title once you've checked in today. `t` is the time, already formatted, or '' if there is none. */
export function lastLine(en: number, t: string) { return `Your last check-in was ${BL[en]}${t ? `, at ${t}` : ''}. Tap a battery if it changed.`; }
/** The line under "Check-in time" on the check-in page. A new check-in is set to now until you change the time. */
export function timeSub(isNew: boolean, changed: boolean) { return isNew && !changed ? 'Now · Tap to change' : 'Tap to change'; }

/** Naps on the full check-in, in minutes */
export const NAPS = [20, 30, 45, 60, 90];
export const RESTED = ['Not really', 'A bit', 'Yes'];
/** Sleep plus a nap, in minutes */
export function withNap(slH: number, napM: number | null | undefined) { return Math.round(slH * 60) + (napM || 0); }
