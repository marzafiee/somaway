// Saved data from older versions, brought up to date when the app opens.
// Pure, so it can be tested. When the saved shape changes, bump DV and add a step.
import { addDays, DAYS } from './dates';
import { remsOf } from './rems';
import { trackOf } from './track';
import type { Classes, Item, Track } from './types';

/** The data version this build saves (State.v) */
export const DV = 4;

/** Class items made from the old class times start on this Monday, long before anyone's first week, so earlier weeks keep their busy hours */
export const CLS_FROM = '2024-01-01';
/** The old class times as one weekly class called Classes on each of its days, all in one series.
 *  The series takes id0 and the days take the ids after it. */
export function classItems(c: Classes, id0: number): Item[] {
  return DAYS.filter((d) => c.days.includes(d)).map((d, k) => ({
    id: id0 + 1 + k, type: 'class', title: 'Classes', date: addDays(CLS_FROM, DAYS.indexOf(d)), start: c.start, end: c.end,
    repeat: true, skip: [], series: id0, rem: 'none', rems: [],
  }));
}

/** Brings saved state from any older version up to DV. Newer or unknown data is left alone. */
export function migrate<T extends { v?: number; items?: Item[]; track?: Track; classes?: Classes | null; nextId?: number; clsMoved?: boolean }>(x: T): T {
  if (!x || typeof x !== 'object' || (x.v || 1) >= DV) return x;
  // 1 to 2: an item can have more than one reminder, so `rem` moves into the `rems` list. `rem` stays for older code.
  // On version 2 data this changes nothing: remsOf keeps the list an item already has.
  const items = Array.isArray(x.items) ? x.items.map((i) => ({ ...i, rems: remsOf(i) })) : x.items;
  // 2 to 3: she chooses what she tracks. Mood words stay on like before, movement and water start off.
  // 3 to 4: the class times in Settings become class items, with ids after every id in use. Your classes says so once.
  const c = x.classes, id0 = Math.max(x.nextId || 1, ...(items || []).map((i) => i.id + 1)), moved = c && Array.isArray(c.days) ? classItems(c, id0) : [];
  const cls = moved.length ? { items: [...(items || []), ...moved], classes: null, nextId: id0 + moved.length + 1, clsMoved: true } : c ? { classes: null } : null;
  return { ...x, items, track: trackOf(x.track), ...cls, v: DV };
}
