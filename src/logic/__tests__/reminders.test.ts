import { describe, expect, it } from '@jest/globals';
import { at, comingUp, defRem, itemWhen, nextAt, planReminders, remNow, remOn, remWhen, whenLabel } from '../reminders';
import { makeRemAt, remLabel, remsOf } from '../rems';
import { defaults, demoState } from '../state';
import type { Item, Rem } from '../types';

const shift: Item = { id: 1, type: 'shift', title: 'Ashesi Shop', date: '2026-11-25', start: '12:00 PM', end: '4:30 PM', rem: '1h' };

describe('item reminders', () => {
  it('works out when to remind', () => {
    expect(itemWhen(shift, '2026-11-25')?.getHours()).toBe(11);
    expect(itemWhen({ ...shift, rem: '1d' }, '2026-11-25')?.getDate()).toBe(24);
    expect(itemWhen({ ...shift, rem: 'morning' }, '2026-11-25')?.getHours()).toBe(7);
    expect(itemWhen({ ...shift, rem: 'none' }, '2026-11-25')).toBeNull();
    expect(itemWhen({ ...shift, rems: ['1h', '10m'], rem: '1d' }, '2026-11-25')?.getDate()).toBe(24);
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

describe('more than one reminder', () => {
  const rems: Rem[] = ['1h', '10m', '-1@7:30 PM'];
  const s = { ...defaults(), notifOK: true, items: [{ ...shift, rems }] };
  const items = (now: Date) => planReminders(s, now).filter((p) => p.kind === 'item');
  it('sets each one, and the first keeps the key from 1.1.0', () => {
    const P = items(at('2026-11-23', 9 * 60));
    expect(P.map((p) => p.key)).toEqual(['item:1:2026-11-25', 'item:1:2026-11-25:1', 'item:1:2026-11-25:2']);
    expect(P.map((p) => [p.date?.getDate(), p.hour, p.minute])).toEqual([[25, 11, 0], [25, 11, 50], [24, 19, 30]]);
  });
  it('sets one reminder when two land on the same minute', () => {
    const t = { ...s, items: [{ ...shift, rems: ['start', '@12:00 PM'] as Rem[] }] };
    expect(planReminders(t, at('2026-11-23', 9 * 60)).filter((p) => p.kind === 'item').length).toBe(1);
  });
  it('still sets a reminder that is only a minute away', () => {
    const due = at('2026-11-25', 11 * 60).getTime();
    expect(items(new Date(due - 60000)).map((p) => p.key)).toContain('item:1:2026-11-25');
    expect(items(new Date(due - 30000)).map((p) => p.key)).toContain('item:1:2026-11-25');
    expect(items(new Date(due - 3000)).map((p) => p.key)).not.toContain('item:1:2026-11-25');
  });
  it('reminds on every week a repeating item happens', () => {
    const t = { ...s, items: [{ ...shift, repeat: true, rems: ['10m'] as Rem[] }] };
    expect(planReminders(t, at('2026-11-23', 9 * 60)).filter((p) => p.kind === 'item').map((p) => p.key)).toEqual(['item:1:2026-11-25', 'item:1:2026-12-02']);
  });
  it('reads items saved before 1.2.0', () => {
    expect(remsOf(shift)).toEqual(['1h']);
    expect(remsOf({ rem: 'none' })).toEqual([]);
    expect(remsOf({ rem: '1h', rems: [] })).toEqual([]);
    expect(items(at('2026-11-23', 9 * 60)).length).toBe(3);
    expect(planReminders({ ...s, items: [shift] }, at('2026-11-23', 9 * 60)).filter((p) => p.kind === 'item').length).toBe(1);
  });
});

describe('reminder timings', () => {
  it('works out times you picked, on the day or the day before', () => {
    expect(makeRemAt('7:30 AM', false)).toBe('@7:30 AM');
    expect(makeRemAt('8:05 PM', true)).toBe('-1@8:05 PM');
    const a = remWhen(shift, '2026-11-25', '@7:30 AM'), b = remWhen(shift, '2026-11-25', '-1@8:05 PM');
    expect([a?.getDate(), a?.getHours(), a?.getMinutes()]).toEqual([25, 7, 30]);
    expect([b?.getDate(), b?.getHours(), b?.getMinutes()]).toEqual([24, 20, 5]);
  });
  it('counts back from the start, or from 7 AM without one', () => {
    expect(remWhen(shift, '2026-11-25', '10m')?.getMinutes()).toBe(50);
    expect(remWhen(shift, '2026-11-25', 'start')?.getHours()).toBe(12);
    expect(remWhen({ ...shift, start: '' }, '2026-11-25', '30m')?.getHours()).toBe(7);
    const d: Item = { id: 2, type: 'deadline', title: 'Essay', date: '2026-11-26', due: '6:00 PM', rems: ['1h'] };
    expect(remWhen(d, '2026-11-26', '1h')?.getHours()).toBe(17);
  });
  it('labels each one', () => {
    expect(remLabel('10m')).toBe('10 min before');
    expect(remLabel('-1@7:30 PM')).toBe('7:30 PM the day before');
    expect(remLabel('@9:05 AM')).toBe('9:05 AM that day');
    expect(remLabel('start', 'deadline')).toBe("When it's due");
    expect(remLabel('start', 'shift')).toBe('At start');
  });
});
