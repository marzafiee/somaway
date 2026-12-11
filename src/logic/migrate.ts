// Saved data from older versions, brought up to date when the app opens.
// Pure, so it can be tested. When the saved shape changes, bump DV and add a step.
import { remsOf } from './rems';
import type { Item } from './types';

/** The data version this build saves (State.v) */
export const DV = 2;

/** Brings saved state from any older version up to DV. Newer or unknown data is left alone. */
export function migrate<T extends { v?: number; items?: Item[] }>(x: T): T {
  if (!x || typeof x !== 'object' || (x.v || 1) >= DV) return x;
  // 1 to 2: an item can have more than one reminder, so `rem` moves into the `rems` list. `rem` stays for older code.
  const items = Array.isArray(x.items) ? x.items.map((i) => ({ ...i, rems: remsOf(i) })) : x.items;
  return { ...x, items, v: DV };
}
