// Moving a block on the Week grid: hold it, drag it to another time or day, or drag its bottom edge to change when it ends.
// Pure, so the rules can be tested without React Native.
import { addDays, dayDiff, dLabel, fromKey, FULL, wdOf } from './dates';
import { oneOff } from './series';
import type { Item, State } from './types';

/** Moves and resizes snap to 15 minutes */
export const SNAP = 15;
/** The latest a block can end: 11:59 PM, since a plan can't run past midnight */
export const LAST = 1439;
export const snap = (m: number) => Math.round(m / SNAP) * SNAP;

/** The block picked up. a and b are minutes after midnight, col is its day's column. */
export interface Grab { a: number; b: number; col: number; mode: 'move' | 'size' }
/** What the grid allows: lo and hi are the minutes it shows, cols its columns, first the first column that takes a drop (today or later) */
export interface Room { lo: number; hi: number; cols: number; first: number }
/** Where a block lands. dm: minutes the finger moved down. dc: columns it moved right. It stays on the grid and never lands on a past day. */
export function dropAt(g: Grab, dm: number, dc: number, r: Room): { a: number; b: number; col: number } {
  const hi = Math.min(r.hi, LAST);
  if (g.mode === 'size') return { a: g.a, b: Math.max(g.a + SNAP, Math.min(snap(g.b + dm), hi)), col: g.col };
  const len = g.b - g.a, a = Math.max(r.lo, Math.min(snap(g.a + dm), hi - len));
  return { a, b: a + len, col: Math.max(r.first, Math.min(g.col + dc, r.cols - 1)) };
}

/** A drop: item id, the day it was on (from), the day and minutes it lands on. sized: its end was dragged. */
export interface Drop { id: number; from: string; iso: string; a: number; b: number; sized: boolean }
/** Just this day, or every week of a repeating item */
export type Scope = 'one' | 'all';
/** What a drop changed, so Undo can put it back: the items as they were, and the ones it added */
export interface Undo { prev: Item[]; added: number[] }

/**
 * Moves an item. One that doesn't repeat just moves.
 * A repeating one moves just that day (a one-day copy, like Just this day in edit), or every week.
 * Every week to another weekday starts the new day from this week, so earlier weeks stay as they were.
 * An item with no end keeps none unless its end was dragged. null when nothing changes.
 */
export function applyDrop(d: Pick<State, 'items' | 'nextId'>, x: Drop, scope: Scope = 'all'): Undo | null {
  const it = d.items.find((i) => i.id === x.id);
  if (!it) return null;
  const start = fromKey(x.a), end = it.end || x.sized ? fromKey(x.b) : it.end;
  if (x.iso === x.from && start === it.start && end === it.end) return null;
  const prev = [{ ...it }], t = { start, end };
  if (!it.repeat) { Object.assign(it, t, { date: x.iso }); return { prev, added: [] }; }
  if (scope === 'one') {
    it.skip = (it.skip || []).concat(x.from);
    const n = oneOff(it, d.nextId++, x.iso, t);
    d.items.push(n);
    return { prev, added: [n.id] };
  }
  if (x.iso === x.from) { Object.assign(it, t); return { prev, added: [] }; }
  const k = dayDiff(x.from, x.iso), moved = (iso?: string) => (iso ? addDays(iso, k) : undefined);
  const skip = (it.skip || []).filter((i) => i >= x.from).map((i) => addDays(i, k));
  if (it.date >= x.from) { Object.assign(it, t, { date: x.iso, skip, until: moved(it.until) }); return { prev, added: [] }; }
  const n: Item = { ...it, ...t, id: d.nextId++, date: x.iso, skip, until: moved(it.until) };
  it.until = addDays(x.from, -1);
  d.items.push(n);
  return { prev, added: [n.id] };
}
/** Puts back what a drop changed */
export function undoDrop(d: Pick<State, 'items'>, u: Undo) {
  d.items = d.items.filter((i) => !u.added.includes(i.id)).map((i) => u.prev.find((p) => p.id === i.id) || i);
}

/** The toast after a drop: "Now ends at 5:00 PM", "Moved to 3:00 PM", "Moved to Thursdays at 3:00 PM" or "Moved to Thu 26 Nov at 3:00 PM" */
export function dropSay(x: Drop, every: boolean) {
  if (x.sized) return `Now ends at ${fromKey(x.b)}`;
  if (x.iso === x.from) return `Moved to ${fromKey(x.a)}`;
  return `Moved to ${every ? FULL[wdOf(x.iso)] + 's' : dLabel(x.iso)} at ${fromKey(x.a)}`;
}
