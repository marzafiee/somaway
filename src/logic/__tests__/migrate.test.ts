import { describe, expect, it } from '@jest/globals';
import { addDays, HOL, wdOf } from '../dates';
import { base, clsStart, hours, timeline } from '../forecast';
import { CLS_FROM, DV, migrate, type Classes } from '../migrate';
import { loggedOut, weekToRestore } from '../session';
import { defaults, demoState } from '../state';
import type { Item, State, Track } from '../types';

const old: Item[] = [
  { id: 1, type: 'shift', title: 'Ashesi Shop', date: '2026-11-25', start: '12:00 PM', end: '4:30 PM', rem: '1h' },
  { id: 2, type: 'deadline', title: 'Essay', date: '2026-11-26', due: '', rem: 'none' },
  { id: 3, type: 'other', title: 'Laundry', date: '2026-11-27' },
];

describe('bringing saved data up to date', () => {
  it('moves the single reminder into the list', () => {
    const m = migrate({ v: 1, items: old });
    expect(m.v).toBe(DV);
    expect(m.items.map((i) => i.rems)).toEqual([['1h'], [], []]);
    expect(m.items[0].rem).toBe('1h');
  });
  it('treats data with no version as the first one', () => {
    expect(migrate({ items: old }).items[0].rems).toEqual(['1h']);
  });
  it('leaves data that is already up to date alone', () => {
    const now = { v: DV, items: [{ ...old[0], rems: [] }] };
    expect(migrate(now)).toBe(now);
    expect(migrate(migrate({ v: 1, items: old }))).toEqual(migrate({ v: 1, items: old }));
  });
  it('leaves data from a newer version alone', () => {
    const next = { v: DV + 1, items: old };
    expect(migrate(next)).toBe(next);
  });
  it('copes with no items', () => {
    expect(migrate({ v: 1 }).v).toBe(DV);
    expect(migrate({ v: 1, items: [] }).items).toEqual([]);
  });
  it('adds what you track: mood on like before, movement and water off', () => {
    const mine: Track = { mood: false, move: true, water: false }, v1 = migrate({ v: 1, items: old } as { v: number; items: Item[]; track?: Track });
    expect([migrate({ v: 2, items: [] }), v1.track, migrate({ v: 2, track: mine }).track]).toEqual([{ v: DV, items: [], track: { mood: true, move: false, water: false } }, { mood: true, move: false, water: false }, mine]);
  });
  it('brings a week kept at log out by an older build up to date when you log back in', () => {
    // logInLocal() runs the kept week through migrate() before weekToRestore()
    const kept = { ...defaults(), v: 1, onboarded: true, items: old };
    const w = weekToRestore(loggedOut(defaults()), migrate(kept));
    expect(w?.v).toBe(DV);
    expect(w?.items.map((i) => i.rems)).toEqual([['1h'], [], []]);
  });
});

describe('class times in Settings become class items', () => {
  // Version 3 data: class times on Mon, Wed and Fri, and a nextId that fell behind the ids in use
  const v3 = (): State & { classes: Classes | null } => ({ ...defaults(), v: 3, onboarded: true, items: old.map((i) => ({ ...i, rems: [] })), nextId: 2, classes: { days: ['Mon', 'Wed', 'Fri'], start: '8:00 AM', end: '9:30 AM' } });
  it('keeps the busy hours and class times the old class times gave in every week, holidays included', () => {
    const b = migrate(v3()), rest = { ...b, items: b.items.filter((i) => i.type !== 'class') };
    const days = [...Array.from({ length: 49 }, (_, k) => addDays('2026-11-23', k)), ...Array.from({ length: 14 }, (_, k) => addDays('2025-09-01', k))];
    const on = (d: string) => ['Mon', 'Wed', 'Fri'].includes(wdOf(d)) && !HOL[d];
    expect(days.map((d) => [d, hours(b, d) - hours(rest, d), base(b, d) === base(rest, d), clsStart(b, d)])).toEqual(days.map((d) => [d, on(d) ? 1.5 : 0, true, on(d) ? 480 : null]));
    expect(timeline(b, '2026-11-23')[0]).toMatchObject({ time: '8:00 AM', label: 'Classes until 9:30 AM' });
    expect([hours(b, '2026-12-23'), hours(b, '2026-12-25')]).toEqual([1.5, 0]);
  });
  it('makes one weekly series called Classes, with ids after every id in use', () => {
    const m = migrate(v3()), c = m.items.filter((i) => i.type === 'class');
    expect(c.map((i) => [i.id, wdOf(i.date), i.start, i.end])).toEqual([[5, 'Mon', '8:00 AM', '9:30 AM'], [6, 'Wed', '8:00 AM', '9:30 AM'], [7, 'Fri', '8:00 AM', '9:30 AM']]);
    expect(c.every((i) => i.title === 'Classes' && i.repeat && i.series === 4 && i.rems?.length === 0 && i.date >= CLS_FROM && i.date < addDays(CLS_FROM, 7))).toBe(true);
    expect([m.items.length, 'classes' in m, m.nextId, m.clsMoved, m.v]).toEqual([6, false, 8, true, DV]);
  });
  it('runs once', () => {
    const m = migrate(v3());
    expect(migrate(m)).toBe(m);
  });
  it('adds nothing without class times', () => {
    const m = migrate({ ...v3(), classes: null }), e = migrate({ ...v3(), classes: { days: [], start: '', end: '' } });
    expect([m.items.length, m.nextId, m.clsMoved]).toEqual([3, 2, undefined]);
    expect([e.items.length, 'classes' in e, e.clsMoved]).toEqual([3, false, undefined]);
  });
  it('moves class times that set up saved in version 4 the same way', () => {
    const m = migrate({ ...v3(), v: 4 }), c = m.items.filter((i) => i.type === 'class');
    expect(c.map((i) => [i.id, wdOf(i.date), i.start, i.end])).toEqual([[5, 'Mon', '8:00 AM', '9:30 AM'], [6, 'Wed', '8:00 AM', '9:30 AM'], [7, 'Fri', '8:00 AM', '9:30 AM']]);
    expect([m.nextId, m.clsMoved, 'classes' in m, m.v]).toEqual([8, true, false, DV]);
    expect('classes' in migrate({ ...v3(), v: 4, classes: null })).toBe(false);
  });
  it('gives the demo its classes as items too, 8:00 to 11:00 on weekdays', () => {
    const d = demoState('mon'), ids = d.items.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(d.nextId).toBeGreaterThan(Math.max(...ids));
    expect('classes' in d).toBe(false);
    expect(timeline(d, '2026-11-23')[0]).toMatchObject({ time: '8:00 AM', label: 'Classes until 11:00 AM' });
  });
});
