import { describe, expect, it } from '@jest/globals';
import { applySeries, seriesOf, type SeriesSave } from '../series';
import { demoState } from '../state';
import type { Item } from '../types';

const base: Item = { id: 0, type: 'shift', title: 'Library', date: '', sup: 's1', rem: '1h', rems: ['1h'] };
const t = { start: '9:00 AM', end: '1:00 PM' };
const save = (items: Item[], x: Partial<SeriesSave>) => {
  const d = { items: items.map((i) => ({ ...i })), nextId: 50 };
  const out = applySeries(d, { base, days: [], repeat: 'weekly', from: '2026-11-24', ids: [], ...x });
  return { d, out };
};
const week = (ids: number[]): Item[] => [
  { ...base, ...t, id: ids[0], date: '2026-11-02', repeat: true, series: 9, skip: ['2026-11-09'] },
  { ...base, ...t, id: ids[1], date: '2026-11-04', repeat: true, series: 9 },
];

describe('adding a plan on more than one day', () => {
  it('repeats every week, starting days that already passed next week', () => {
    const { d, out } = save([], { days: [{ iso: '2026-11-23', ...t }, { iso: '2026-11-25', ...t }, { iso: '2026-11-27', ...t }] });
    expect(out.map((i) => i.date)).toEqual(['2026-11-25', '2026-11-27', '2026-11-30']);
    expect(out.every((i) => i.repeat && i.series === 50 && i.rems?.[0] === '1h')).toBe(true);
    expect(d.nextId).toBe(54);
  });
  it('keeps the exact dates when it happens just these days', () => {
    const { out } = save([], { repeat: 'once', days: [{ iso: '2026-11-23', ...t }, { iso: '2026-11-25', start: '2:00 PM', end: '6:00 PM' }] });
    expect(out.map((i) => [i.date, i.start, i.repeat])).toEqual([['2026-11-23', '9:00 AM', false], ['2026-11-25', '2:00 PM', false]]);
    expect(seriesOf(out, out[1], '2026-11-24').map((i) => i.id)).toEqual([51, 52]);
  });
  it('stops on the last date and skips days after it', () => {
    const { out } = save([], { repeat: 'until', until: '2026-11-28', days: [{ iso: '2026-11-23', ...t }, { iso: '2026-11-27', ...t }] });
    expect(out.map((i) => [i.date, i.until])).toEqual([['2026-11-27', '2026-11-28']]);
  });
  it('needs no series id for one day', () => {
    expect(save([], { days: [{ iso: '2026-11-25', ...t }] }).out[0].series).toBe(undefined);
  });
});

describe('changing a plan on more than one day', () => {
  it('changes days you keep in place, ends days you drop and adds new ones from this week', () => {
    const { d, out } = save(week([1, 2]), { ids: [1, 2], days: [{ iso: '2026-11-23', start: '10:00 AM', end: '2:00 PM' }, { iso: '2026-11-27', ...t }] });
    const mon = d.items.find((i) => i.id === 1), wed = d.items.find((i) => i.id === 2);
    expect([mon?.date, mon?.start, mon?.skip]).toEqual(['2026-11-02', '10:00 AM', ['2026-11-09']]);
    expect(wed?.until).toBe('2026-11-23');
    expect(out.map((i) => [i.id, i.date, i.series])).toEqual([[1, '2026-11-02', 9], [50, '2026-11-27', 9]]);
  });
  it('removes a dropped day that has not started yet', () => {
    const items = [week([1, 2])[0], { ...week([1, 2])[1], date: '2026-11-25' }];
    expect(save(items, { ids: [1, 2], days: [{ iso: '2026-11-23', ...t }] }).d.items.map((i) => i.id)).toEqual([1]);
  });
  it('turns weekly days into one-off days, keeping earlier weeks', () => {
    const { d, out } = save(week([1, 2]), { ids: [1, 2], repeat: 'once', days: [{ iso: '2026-11-23', ...t }, { iso: '2026-11-25', ...t }] });
    expect(d.items.filter((i) => i.repeat).map((i) => i.until)).toEqual(['2026-11-23', '2026-11-23']);
    expect(out.map((i) => [i.id, i.date, i.repeat])).toEqual([[50, '2026-11-25', false]]);
  });
  it('moves one-off days to the week you picked', () => {
    const items: Item[] = [{ ...base, ...t, id: 1, date: '2026-11-23', series: 9 }, { ...base, ...t, id: 2, date: '2026-11-25', series: 9 }];
    const { out } = save(items, { ids: [1, 2], repeat: 'once', days: [{ iso: '2026-11-30', ...t }, { iso: '2026-12-02', ...t }] });
    expect(out.map((i) => [i.id, i.date])).toEqual([[1, '2026-11-30'], [2, '2026-12-02']]);
  });
});

describe('finding the days that go together', () => {
  it('groups weekly items saved before 1.2.0 by name, times and supervisor', () => {
    const s = demoState('sun'), at = (id: number) => s.items.find((i) => i.id === id)!;
    expect(seriesOf(s.items, at(2), '2026-11-22').map((i) => i.id)).toEqual([1, 2]);
    expect(seriesOf(s.items, at(6), '2026-11-22').map((i) => i.id)).toEqual([6]);
    expect(seriesOf(s.items, at(3), '2026-11-22').map((i) => i.id)).toEqual([3]);
  });
  it('leaves out weekly days that ended and one-off copies', () => {
    const items = [...week([1, 2]), { ...week([1, 2])[1], id: 3, date: '2026-11-06', until: '2026-11-20' }, { ...base, ...t, id: 4, date: '2026-11-23', series: 9 }];
    expect(seriesOf(items, items[0], '2026-11-24').map((i) => i.id)).toEqual([1, 2]);
    expect(seriesOf(items, items[3], '2026-11-24').map((i) => i.id)).toEqual([4]);
  });
});
