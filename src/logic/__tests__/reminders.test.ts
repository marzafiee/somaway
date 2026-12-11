import { describe, expect, it } from '@jest/globals';
import { at, comingUp, defRem, itemWhen, nextAt, planReminders, remNow, remOn, whenLabel } from '../reminders';
import { defaults, demoState } from '../state';
import type { Item } from '../types';

const shift: Item = { id: 1, type: 'shift', title: 'Ashesi Shop', date: '2026-11-25', start: '12:00 PM', end: '4:30 PM', rem: '1h' };

describe('item reminders', () => {
  it('works out when to remind', () => {
    expect(itemWhen(shift, '2026-11-25')?.getHours()).toBe(11);
    expect(itemWhen({ ...shift, rem: '1d' }, '2026-11-25')?.getDate()).toBe(24);
    expect(itemWhen({ ...shift, rem: 'morning' }, '2026-11-25')?.getHours()).toBe(7);
    expect(itemWhen({ ...shift, rem: 'none' }, '2026-11-25')).toBeNull();
  });
  it('starts new items with a sensible timing, only when notifications are allowed', () => {
    expect(defRem('deadline', { notifOK: true })).toBe('1d');
    expect(defRem('shift', { notifOK: true })).toBe('1h');
    expect(defRem('other', { notifOK: true })).toBe('none');
    expect(defRem('deadline', { notifOK: false })).toBe('none');
  });
  it('only reminds about items when that reminder is on', () => {
    const s = { ...defaults(), notifOK: true };
    expect(remOn(shift, s)).toBe(true);
    expect(remOn(shift, { ...s, remind: { ...s.remind, items: false } })).toBe(false);
    expect(remOn({ ...shift, type: 'deadline', done: true }, s)).toBe(false);
  });
});

describe('the reminder list', () => {
  it('runs the demo on its own clock', () => {
    expect(remNow(demoState('mon')).getHours()).toBe(7);
    expect(remNow(demoState('mon')).getMinutes()).toBe(30);
  });
  it('has Sunday planning, the daily check-in and plans from the demo week', () => {
    const s = demoState('sun'), P = planReminders(s, remNow(s));
    expect(P[0]).toMatchObject({ kind: 'sun', repeat: 'weekly', weekday: 1, hour: 19, minute: 0 });
    expect(P[1]).toMatchObject({ kind: 'mon', title: 'Morning, Efua', hour: 7, minute: 30 });
    expect(P.some((p) => p.kind === 'pm')).toBe(false);
    expect(P.some((p) => p.kind === 'storm')).toBe(true);
    expect(P.filter((p) => p.kind === 'item').length > 0).toBe(true);
  });
  it('leaves out what you turned off', () => {
    const s = demoState('sun');
    s.remind = { sun: false, mon: false, pm: true, items: false, fc: false };
    const P = planReminders(s, remNow(s));
    expect(P.map((p) => p.kind).filter((k) => k !== 'storm')).toEqual(['pm']);
  });
  it('never plans reminders in the past', () => {
    const s = demoState('tue'), now = remNow(s);
    expect(planReminders(s, now).every((p) => !p.date || p.date.getTime() > now.getTime())).toBe(true);
  });
  it('says when the next one goes off', () => {
    const now = at('2026-11-22', 19 * 60 + 30);
    expect(whenLabel(at('2026-11-22', 20 * 60), now)).toBe('Today · 8:00 PM');
    expect(whenLabel(at('2026-11-23', 7 * 60 + 30), now)).toBe('Tomorrow · 7:30 AM');
    expect(whenLabel(at('2026-11-26', 18 * 60), now)).toBe('Thu 26 Nov · 6:00 PM');
    expect(nextAt({ key: 'sun', kind: 'sun', title: '', body: '', url: '', repeat: 'weekly', weekday: 1, hour: 19, minute: 0 }, now).getDate()).toBe(29);
  });
  it('lists what is coming up, soonest first', () => {
    const s = demoState('sun'), C = comingUp(s, remNow(s), 3);
    expect(C.length).toBe(3);
    expect(C[0].when).toMatch(/^Today · |^Tomorrow · /);
  });
});
