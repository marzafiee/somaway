import { describe, expect, it } from '@jest/globals';
import { DV, migrate } from '../migrate';
import { loggedOut, weekToRestore } from '../session';
import { defaults } from '../state';
import type { Item, Track } from '../types';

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
