// Choose what you track. Sleep and energy are always on because the forecast uses them.
// Mood words start on (as before), movement and water start off. Pure, so it can be tested.
import type { LRow } from './body';
import type { Entry, Move, MoveKind, Track } from './types';

/** What a new student tracks, and what older saved data starts with */
export const TRACK0: Track = { mood: true, move: false, water: false };
/** Fills in anything missing, so older saved data reads the same as before */
export function trackOf(t?: Partial<Track> | null): Track { return { ...TRACK0, ...(t || {}) }; }

export type TrackKey = keyof Track;
/** The rows in set up and in Settings: key, icon, title and the line under it */
export const TRACK_ROWS: [TrackKey, string, string, string][] = [
  ['mood', 'heart', 'Mood and stress', 'The How do you feel? words, like Stressed or Calm'],
  ['move', 'route', 'Exercise and movement', 'What you did and for how long'],
  ['water', 'drop', 'Water', 'How many glasses you drink in a day'],
];
/** The row that can't be turned off */
export const ALWAYS_ON = { title: 'Sleep and energy', sub: 'Always on. Your forecast uses them.' };

/** Movement on the check-in: what, then how long */
export const MOVES: [MoveKind, string][] = [['walk', 'Walk'], ['workout', 'Workout'], ['sport', 'Sport'], ['dance', 'Dance'], ['other', 'Other']];
export const MOVE_MIN = [10, 20, 30, 45, 60];
export const minLabel = (m: number) => (m >= 60 ? '60+ min' : `${m} min`);
/** The tag older check-ins used for moving. A day with it still counts as a day you moved. */
export const EX_TAG = 'Exercised';
/** The tags on the check-in. With movement on, Exercised steps aside unless this check-in already has it. */
export function tagList(tags: string[], t: Track, picked: string[]) { return tags.filter((w) => !(t.move && w === EX_TAG && !picked.includes(w))); }

/** Water on the check-in: glasses, 0 to 12 */
export function stepWater(n: number | null, d: number) { return Math.max(0, Math.min(12, (n ?? 0) + d)); }
export const glasses = (n: number) => `${n} ${n === 1 ? 'glass' : 'glasses'}`;

/** What a check-in saves for movement and water. With an option off, a check-in being edited keeps what it had. */
export function tracked(t: Track, mv: Move | null, wa: number | null, ed?: Entry | null): Pick<Entry, 'mv' | 'wa'> {
  const m = t.move ? mv : ed ? ed.mv : undefined, w = t.water ? wa : ed ? ed.wa : undefined, o: Pick<Entry, 'mv' | 'wa'> = {};
  if (m !== undefined) o.mv = m;
  if (w != null) o.wa = w;
  return o;
}

/** A body day, or a row on the Body tab */
type DayLike = { tg?: string[]; ent?: Entry[] | null } | null;
export interface DayMove { moved: boolean | null; min: number }
/** Did she move that day? true: a movement, or the old Exercised tag. false: she was asked and picked nothing. null: we don't know. */
export function dayMove(b: DayLike): DayMove {
  const E = (b && b.ent) || [], M = E.map((e) => e.mv).filter((m): m is Move => !!m), tag = !!b && (b.tg || []).includes(EX_TAG);
  return { moved: M.length || tag ? true : E.some((e) => e.mv === null) ? false : null, min: M.reduce((a, m) => a + m.min, 0) };
}
/** Glasses of water that day. Each check-in counts the day so far, so the highest one wins. null when none were saved. */
export function dayWater(b: DayLike): number | null {
  const v = ((b && b.ent) || []).map((e) => e.wa).filter((n): n is number => typeof n === 'number');
  return v.length ? Math.max(...v) : null;
}

/** A week on the Body tab: the big number, the words next to it, and one cell a day. null when nothing was logged. */
export interface WeekSum { big: string; line: string; cells: { d: string; t: string }[] }
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
export function moveWeek(rows: LRow[]): WeekSum | null {
  const D = rows.map((r) => ({ r, m: dayMove(r) })), on = D.filter((x) => !x.r.fut && x.m.moved), min = on.reduce((a, x) => a + x.m.min, 0);
  if (!on.length) return null;
  return {
    big: min ? `${min} min` : String(on.length),
    line: min ? `on ${days(on.length)}` : on.length === 1 ? 'day you moved' : 'days you moved',
    cells: D.map(({ r, m }) => ({ d: r.d, t: r.fut ? '' : m.min ? `${m.min}m` : m.moved ? 'Yes' : '–' })),
  };
}
export function waterWeek(rows: LRow[]): WeekSum | null {
  const D = rows.map((r) => ({ r, w: r.fut ? null : dayWater(r) })), got = D.filter((x) => x.w != null).map((x) => x.w as number);
  if (!got.length) return null;
  const a = Math.round(got.reduce((x, y) => x + y, 0) / got.length);
  return { big: String(a), line: `${a === 1 ? 'glass' : 'glasses'} a day on average, from ${days(got.length)}`, cells: D.map(({ r, w }) => ({ d: r.d, t: r.fut ? '' : w == null ? '–' : String(w) })) };
}
