import { describe, expect, it } from '@jest/globals';
import { applyDrop, dropAt, dropSay, LAST, snap, undoDrop, type Drop, type Room } from '../drag';
import type { Item } from '../types';

const MON = '2026-11-23', WED = '2026-11-25', THU = '2026-11-26';
const room: Room = { lo: 7 * 60, hi: 22 * 60, cols: 7, first: 0 };
const shift: Item = { id: 1, type: 'shift', title: 'Ashesi Shop', date: WED, start: '12:00 PM', end: '4:30 PM' };
const weekly: Item = { ...shift, id: 2, date: '2026-11-11', repeat: true, skip: ['2026-12-02'], series: 7 };
const choir: Item = { id: 3, type: 'activity', title: 'Choir', date: WED, start: '7:00 PM' };
const st = (...items: Item[]) => ({ items: items.map((i) => ({ ...i })), nextId: 10 });
const drop = (x: Partial<Drop>): Drop => ({ id: 1, from: WED, iso: WED, a: 720, b: 990, sized: false, ...x });

describe('where a block lands', () => {
  it('snaps to 15 minutes and keeps its length', () => {
    expect([snap(7), snap(8), snap(728), snap(742)]).toEqual([0, 15, 735, 735]);
    expect(dropAt({ a: 720, b: 990, col: 2, mode: 'move' }, 55, 0, room)).toEqual({ a: 780, b: 1050, col: 2 });
    expect(dropAt({ a: 720, b: 990, col: 2, mode: 'move' }, -100, 1, room)).toEqual({ a: 615, b: 885, col: 3 });
  });
  it('stays on the grid and off past days', () => {
    expect(dropAt({ a: 720, b: 990, col: 2, mode: 'move' }, -600, -5, { ...room, first: 1 })).toEqual({ a: 420, b: 690, col: 1 });
    expect(dropAt({ a: 720, b: 990, col: 2, mode: 'move' }, 900, 9, room)).toEqual({ a: 1050, b: 1320, col: 6 });
    expect(dropAt({ a: 1200, b: 1260, col: 0, mode: 'move' }, 600, 0, { ...room, hi: 1440 })).toEqual({ a: 1379, b: LAST, col: 0 });
  });
  it('dragging the bottom edge changes only the end, at least 15 minutes after the start', () => {
    expect(dropAt({ a: 720, b: 990, col: 2, mode: 'size' }, 38, 3, room)).toEqual({ a: 720, b: 1035, col: 2 });
    expect(dropAt({ a: 720, b: 990, col: 2, mode: 'size' }, -500, 0, room)).toEqual({ a: 720, b: 735, col: 2 });
    expect(dropAt({ a: 720, b: 990, col: 2, mode: 'size' }, 900, 0, room).b).toBe(1320);
  });
});

describe('moving an item', () => {
  it('moves one that does not repeat, and undo puts it back', () => {
    const d = st(shift), u = applyDrop(d, drop({ iso: THU, a: 780, b: 1050 }))!;
    expect(d.items[0]).toEqual({ ...shift, date: THU, start: '1:00 PM', end: '5:30 PM' });
    undoDrop(d, u);
    expect(d.items).toEqual([shift]);
  });
  it('does nothing when it lands where it was', () => {
    const d = st(shift);
    expect(applyDrop(d, drop({}))).toBeNull();
    expect(d.items).toEqual([shift]);
  });
  it('keeps no end on an item without one, unless its end was dragged', () => {
    const d = st(choir);
    applyDrop(d, drop({ id: 3, a: 1200, b: 1260 }));
    expect([d.items[0].start, d.items[0].end]).toEqual(['8:00 PM', undefined]);
    applyDrop(d, drop({ id: 3, a: 1200, b: 1290, sized: true }));
    expect(d.items[0].end).toBe('9:30 PM');
  });
  it('just this day: the week is skipped and a one-day copy lands on the new day', () => {
    const d = st(weekly), u = applyDrop(d, drop({ id: 2, iso: THU, a: 780, b: 1050 }), 'one')!;
    expect(d.items[0].skip).toEqual(['2026-12-02', WED]);
    expect(d.items[1]).toEqual({ ...shift, id: 10, date: THU, start: '1:00 PM', end: '5:30 PM', repeat: false, skip: [] });
    expect(d.nextId).toBe(11);
    undoDrop(d, u);
    expect(d.items).toEqual([weekly]);
  });
  it('every week, same day: only the times change, earlier weeks too, like All of them in edit', () => {
    const d = st(weekly);
    applyDrop(d, drop({ id: 2, a: 780, b: 1050 }), 'all');
    expect(d.items).toEqual([{ ...weekly, start: '1:00 PM', end: '5:30 PM' }]);
  });
  it('every week, another day: earlier weeks stay, and the new day starts this week', () => {
    const d = st({ ...weekly, until: '2026-12-16' }), u = applyDrop(d, drop({ id: 2, iso: THU }), 'all')!;
    expect(d.items[0].until).toBe('2026-11-24');
    expect(d.items[1]).toEqual({ ...weekly, id: 10, date: THU, until: '2026-12-17', skip: ['2026-12-03'] });
    undoDrop(d, u);
    expect(d.items).toEqual([{ ...weekly, until: '2026-12-16' }]);
  });
  it('every week, another day, from its first week: it just moves', () => {
    const d = st({ ...weekly, date: WED });
    expect(applyDrop(d, drop({ id: 2, iso: MON, a: 600, b: 870 }), 'all')!.added).toEqual([]);
    expect(d.items).toEqual([{ ...weekly, date: MON, start: '10:00 AM', end: '2:30 PM', skip: ['2026-11-30'], until: undefined }]);
  });
});

describe('the toast', () => {
  it('says where it went', () => {
    expect(dropSay(drop({ a: 780 }), false)).toBe('Moved to 1:00 PM');
    expect(dropSay(drop({ iso: THU, a: 780 }), false)).toBe('Moved to Thu 26 Nov at 1:00 PM');
    expect(dropSay(drop({ iso: THU, a: 780 }), true)).toBe('Moved to Thursdays at 1:00 PM');
    expect(dropSay(drop({ b: 1020, sized: true }), true)).toBe('Now ends at 5:00 PM');
  });
});
