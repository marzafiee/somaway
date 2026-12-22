// Saved data from older versions, brought up to date when the app opens.
// Pure, so it can be tested. When the saved shape changes, bump DV and add a step.
import { remsOf } from './rems';
import { trackOf } from './track';
import type { Item, Track } from './types';

/** The data version this build saves (State.v) */
export const DV = 3;

/** Brings saved state from any older version up to DV. Newer or unknown data is left alone. */
export function migrate<T extends { v?: number; items?: Item[]; track?: Track }>(x: T): T {
  if (!x || typeof x !== 'object' || (x.v || 1) >= DV) return x;
  // 1 to 2: an item can have more than one reminder, so `rem` moves into the `rems` list. `rem` stays for older code.
  // On version 2 data this changes nothing: remsOf keeps the list an item already has.
  const items = Array.isArray(x.items) ? x.items.map((i) => ({ ...i, rems: remsOf(i) })) : x.items;
  // 2 to 3: she chooses what she tracks. Mood words stay on like before, movement and water start off.
  return { ...x, items, track: trackOf(x.track), v: DV };
}
