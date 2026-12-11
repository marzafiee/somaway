// Time picker rules from the v7 prototype: reading typed times, guessing AM or PM,
// and the short hints under a start and end time. Pure, so it can be tested.
import { DAYS, durM, fmtH, fmtR, fromKey, pad, tkey, type Day } from './dates';

export type AP = 'AM' | 'PM';
export interface TParts { h: number | null; m: number | null; ap: AP | null }

/** Quick times under the clock */
export const ST_PRE = ['7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '12:00 PM', '2:00 PM', '4:00 PM', '6:00 PM'];
export const EN_PRE = ['11:00 AM', '12:00 PM', '1:00 PM', '3:00 PM', '4:30 PM', '5:00 PM', '6:00 PM', '8:00 PM'];
export const DUE_PRE = ['9:00 AM', '12:00 PM', '5:00 PM', '11:59 PM'];

/** "4:30 PM" -> { h: 4, m: 30, ap: 'PM' }. Empty -> all null. */
export function tparts(v?: string | null): TParts {
  const t = v ? tkey(v) : null;
  if (t == null) return { h: null, m: null, ap: null };
  const H = Math.floor(t / 60) % 24;
  return { h: H % 12 || 12, m: t % 60, ap: H >= 12 ? 'PM' : 'AM' };
}

/** h is 1 to 12. Gives "4:30 PM". */
export function tpOut(h: number, m: number, ap: AP) { return `${h}:${pad(m)} ${ap}`; }

/**
 * AM or PM for an hour picked on the clock. With a start time (for an end time),
 * pick the half that makes the shortest stretch after the start. Otherwise 7 to 11 is morning.
 */
export function tpGuess(h: number, m: number | null, pair?: string | null): AP {
  const s = pair ? tkey(pair) : null;
  const at = (ap: AP) => ((h % 12) + (ap === 'PM' ? 12 : 0)) * 60 + (m || 0);
  if (s != null) {
    const dA = (at('AM') - s + 1440) % 1440 || 1440, dP = (at('PM') - s + 1440) % 1440 || 1440;
    return dA <= dP ? 'AM' : 'PM';
  }
  return h >= 7 && h <= 11 ? 'AM' : 'PM';
}

export type TRead = { h: null; err?: undefined } | { err: string } | { h: number; m: number; ap: AP; err?: undefined };
/** Read what was typed in the hour and minute boxes. 0 is 12 AM, 13 to 23 are PM. */
export function tpRead(th: string, tm: string, ap: AP | null, pair?: string | null): TRead {
  if (!th && !tm) return { h: null };
  if (!th) return { err: 'Type an hour' };
  // whole numbers only: no signs, dots or letters
  if (!/^\d{1,2}$/.test(th)) return { err: 'Hours go from 1 to 12' };
  if (tm !== '' && !/^\d{1,2}$/.test(tm)) return { err: 'Minutes go from 00 to 59' };
  let h = +th, a = ap;
  const m = tm === '' ? 0 : +tm;
  if (h > 23) return { err: 'Hours go from 1 to 12' };
  if (m > 59) return { err: 'Minutes go from 00 to 59' };
  if (h === 0) { h = 12; a = 'AM'; } else if (h > 12) { h -= 12; a = 'PM'; }
  return { h, m, ap: a || tpGuess(h, m, pair) };
}

/**
 * Where a touch on the clock dial lands. x and y are measured from the centre, r is how far out the numbers sit.
 * Hours give 1 to 12. Minutes: a tap on a number gives that number (5 minute steps),
 * a drag (exact) or a tap between the numbers gives the exact minute. null for the middle of the dial.
 */
export function dialPick(x: number, y: number, mode: 'h' | 'm', exact: boolean, r: number): number | null {
  if (Math.hypot(x, y) < 28) return null;
  let a = (Math.atan2(x, -y) * 180) / Math.PI; if (a < 0) a += 360;
  const i = Math.round(a / 30) % 12;
  if (mode === 'h') return i || 12;
  const t = (i * Math.PI) / 6;
  return !exact && Math.hypot(x - r * Math.sin(t), y + r * Math.cos(t)) <= 22 ? i * 5 : Math.round(a / 6) % 60;
}

/** The "In 5 min" quick time: n minutes after d, like "4:35 PM". null when that falls after midnight. */
export function soonT(d: Date, n = 5): string | null {
  const k = d.getHours() * 60 + d.getMinutes() + n;
  return k < 1440 ? fromKey(k) : null;
}

/** Typed hour digits that already settle AM or PM: 0 is AM, 13 to 23 are PM */
export function tpTypedAP(th: string): AP | null {
  if (!th) return null;
  const n = +th;
  return n === 0 ? 'AM' : n > 12 && n < 24 ? 'PM' : null;
}

/** The quick time label: "7:00 AM" -> "7 AM" */
export function preLabel(t: string) { return t.replace(':00 ', ' '); }

/** Hint under a start and end time: "4h 30m each shift". warn when they are the same. */
export function durHint(a: string, b: string, noun?: string): { text: string; warn: boolean } | null {
  const m = durM(a, b);
  if (m == null) return null;
  if (!m) return { text: 'It ends when it starts. Pick a different end time.', warn: true };
  const next = (tkey(b) as number) < (tkey(a) as number);
  return { text: `${fmtH(m / 60)}${noun ? ' ' + noun : ''}${next ? ', ending the next day' : ''}${m > 12 * 60 ? '. Check AM and PM.' : ''}`, warn: false };
}

/** What to fix before saving a start and end. '' when it's fine. */
export function rangeErr(a: string, b: string, what: string) {
  const pl = what.endsWith('classes');
  if (!a || !b) return `Pick when ${what} start${pl ? '' : 's'} and end${pl ? '' : 's'}`;
  return tkey(a) === tkey(b) ? 'Pick an end time after the start' : '';
}

/** "Mon–Fri" for a run of 3 or more days, else "Mon, Wed" */
export function dayList(ds: Day[]) {
  const ix = ds.map((d) => DAYS.indexOf(d)).sort((a, b) => a - b);
  const run = ix.length >= 3 && ix.every((v, j) => !j || v === ix[j - 1] + 1);
  return run ? `${DAYS[ix[0]]}–${DAYS[ix[ix.length - 1]]}` : ix.map((i) => DAYS[i]).join(', ');
}

/** "Mon–Fri · 8:00–11:00 AM", or "None added" */
export function clsSum(c: { days: Day[]; start: string; end: string } | null) {
  return c && c.days && c.days.length ? `${dayList(c.days)} · ${fmtR(c.start, c.end)}` : 'None added';
}
