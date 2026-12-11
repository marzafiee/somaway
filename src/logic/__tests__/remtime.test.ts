import { describe, expect, it } from '@jest/globals';
import { dayRems, itemRemAt, remChoices } from '../remtime';
import { planReminders, remNow } from '../reminders';
import { swapRem } from '../rems';
import { demoState } from '../state';
import type { State } from '../types';

// Efua's demo Monday: 23 Nov 2026, 7:30 AM. Wednesday 25 Nov looks Stormy.
const keys = (s: State, iso: string) => dayRems(s, iso, remNow(s)).map((r) => r.key);

describe('reminders on one day', () => {
  it('lists what goes off that day, soonest first, with the time', () => {
    const s = demoState('mon'), r = dayRems(s, '2026-11-24', remNow(s));
    expect(r.map((x) => x.key)).toEqual(['mon', 'item:1:2026-11-24', 'item:3:2026-11-25', 'storm:2026-11-25', 'item:5:2026-11-26']);
    expect(r.map((x) => x.time)).toEqual(['7:30 AM', '11:00 AM', '6:00 PM', '8:00 PM', '11:59 PM']);
    expect(r[2].sub).toBe('1 day before Wednesday');
    expect(keys(s, '2026-11-25')).not.toContain('item:3:2026-11-25');
  });
  it('only lists what is still to come today', () => {
    expect(keys(demoState('mon'), '2026-11-23')).toEqual([]);
    expect(keys(demoState('tue'), '2026-11-24')).not.toContain('mon');
  });
  it('shows Sunday planning on Sundays only, at the time she picked', () => {
    const s = demoState('mon'); s.times.sun = '6:00 PM';
    expect(dayRems(s, '2026-11-29', remNow(s)).find((x) => x.key === 'sun')?.time).toBe('6:00 PM');
    expect(keys(s, '2026-11-28')).not.toContain('sun');
  });
  it('follows the switches and leaves out done deadlines', () => {
    const s = demoState('mon'); s.remind.mon = false; s.remind.items = false;
    expect(keys(s, '2026-11-24')).toEqual(['storm:2026-11-25']);
    const d = demoState('mon'); d.items = d.items.map((i) => (i.id === 3 ? { ...i, done: true } : i));
    expect(keys(d, '2026-11-24')).not.toContain('item:3:2026-11-25');
  });
  it('adds a reminder she set from a tip on Today', () => {
    const s = demoState('mon'); s.tipRem = { 'night-2026-11-25': '9:30 PM' };
    expect(dayRems(s, '2026-11-24', remNow(s)).find((x) => x.kind === 'tip')).toEqual(expect.objectContaining({ time: '9:30 PM', tip: 'night-2026-11-25' }));
  });
  it('adds a reminder she set from a Learn article', () => {
    const s = demoState('mon'); s.learnRem = { sleep: { iso: '2026-11-24', time: '10:30 PM' } };
    expect(dayRems(s, '2026-11-24', remNow(s)).find((x) => x.kind === 'learn')).toEqual(expect.objectContaining({ key: 'learn:sleep', time: '10:30 PM', learn: 'sleep' }));
  });
  it('leaves out plan reminders until notifications are allowed, but keeps tip and Learn ones', () => {
    const now = remNow(demoState('mon'));
    const s: State = { ...demoState('mon'), demo: false, notifOK: false, tipRem: { 'night-2026-11-25': '9:30 PM' }, learnRem: { sleep: { iso: '2026-11-24', time: '10:30 PM' } } };
    expect(dayRems(s, '2026-11-24', now).map((x) => x.kind)).toEqual(['tip', 'learn']);
  });
  it('matches what SomaWay sets on the phone', () => {
    const s = demoState('mon'), set = planReminders(s, remNow(s)).map((p) => p.key);
    for (const k of keys(s, '2026-11-24')) expect(set).toContain(k);
  });
  it('lists every reminder on an item once, with the keys the phone gets', () => {
    const s = demoState('mon'), q = s.items.find((i) => i.id === 3)!;
    q.rems = ['1d', 'morning', '-1@6:00 PM'];
    expect(keys(s, '2026-11-24').filter((k) => k.startsWith('item:3:'))).toEqual(['item:3:2026-11-25']);
    expect(dayRems(s, '2026-11-25', remNow(s)).find((x) => x.itemId === 3)).toEqual(expect.objectContaining({ key: 'item:3:2026-11-25:1', n: 1, time: '7:00 AM', sub: 'Morning of' }));
    const set = planReminders(s, remNow(s)).map((p) => p.key);
    for (const k of [...keys(s, '2026-11-24'), ...keys(s, '2026-11-25')]) expect(set).toContain(k);
  });
});

describe('item reminder times', () => {
  it('adds the day when it goes off on another day', () => {
    const q = demoState('mon').items.find((i) => i.id === 3)!;
    expect(itemRemAt(q, '2026-11-25')?.label).toBe('Tue 6:00 PM');
    expect(itemRemAt(q, '2026-11-25', 'morning')?.label).toBe('7:00 AM');
    expect(itemRemAt(q, '2026-11-25', 'none')).toBeNull();
    expect(itemRemAt({ ...q, rems: ['morning', '1d'] }, '2026-11-25')?.time).toBe('7:00 AM');
  });
  it('changes one reminder and keeps the others', () => {
    expect(swapRem({ rems: ['1h', '30m'] }, 1, 'start')).toEqual({ rem: '1h', rems: ['1h', 'start'] });
    expect(swapRem({ rems: ['1h', '30m'] }, 0, 'none')).toEqual({ rem: '30m', rems: ['30m'] });
    expect(swapRem({ rems: ['1h', '30m'] }, 0, '30m')).toEqual({ rem: '30m', rems: ['30m'] });
    expect(swapRem({ rem: '1d' }, 0, 'morning')).toEqual({ rem: 'morning', rems: ['morning'] });
  });
  it('offers the same timings as the form', () => {
    expect(remChoices({ type: 'deadline' })).toEqual(['morning', '1d', '2d', 'none']);
    expect(remChoices({ type: 'shift' })).toEqual(['start', '30m', '1h', 'morning', 'none']);
  });
});
