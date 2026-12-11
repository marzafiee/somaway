import { describe, expect, it } from '@jest/globals';
import { changes, ID, learnRemAt, learnRemFor, learnRems, oldLearnId, schedule, sig, TIP_URL } from '../schedule';
import { ARTS } from '../content';
import { at, remNow } from '../reminders';
import { defaults, demoState } from '../state';
import type { State } from '../types';

/** Efua's week, as if it were her own (not the demo) and she allowed notifications */
const mine = (): State => ({ ...demoState('sun'), demo: false, onboarded: true, notifOK: true });
const now = remNow(demoState('sun')); // Sunday 22 Nov 2026, 7:00 PM

describe('what SomaWay schedules on the phone', () => {
  it('sets nothing before setup and nothing in the demo', () => {
    expect(schedule(defaults(), now)).toEqual([]);
    expect(schedule(demoState('sun'), now)).toEqual([]);
  });
  it('gives every plan reminder a stable id and the right trigger', () => {
    const S = schedule(mine(), now);
    expect(S.find((x) => x.id === ID.auto + 'sun')).toMatchObject({ kind: 'sun', url: '/plan', trig: { type: 'weekly', weekday: 1, hour: 19, minute: 0 } });
    expect(S.find((x) => x.id === ID.auto + 'mon')).toMatchObject({ kind: 'mon', url: '/checkin', trig: { type: 'daily', hour: 7, minute: 30 } });
    const items = S.filter((x) => x.kind === 'item');
    expect(items.length > 0).toBe(true);
    expect(items.every((x) => x.trig.type === 'date' && x.trig.date.getTime() > now.getTime() && x.url.startsWith('/day/'))).toBe(true);
    expect(new Set(S.map((x) => x.id)).size).toBe(S.length);
    expect(S.every((x) => x.url.startsWith('/'))).toBe(true);
  });
  it('sets no plan reminders until notifications are allowed', () => {
    expect(schedule({ ...mine(), notifOK: false }, now)).toEqual([]);
  });
  it('adds tip reminders that are still ahead, and opens Today when tapped', () => {
    const s = { ...mine(), notifOK: false, tipRem: { 'rest-2026-11-23': '1:00 PM', 'rest-2026-11-21': '1:00 PM' } };
    const S = schedule(s, now);
    expect(S.length).toBe(1);
    expect(S[0]).toMatchObject({ id: ID.tip + 'rest-2026-11-23', kind: 'tip', url: TIP_URL });
    expect(S[0].trig).toEqual({ type: 'date', date: at('2026-11-23', 13 * 60) });
  });
  it('replaces a tip reminder when you move it, and drops it when you undo it', () => {
    const k = 'rest-2026-11-23', tip = (s: State) => schedule(s, now).find((x) => x.id === ID.tip + k) ?? null;
    const a = tip({ ...mine(), tipRem: { [k]: '1:00 PM' } }), b = tip({ ...mine(), tipRem: { [k]: '3:00 PM' } });
    expect(b?.trig).toEqual({ type: 'date', date: at('2026-11-23', 15 * 60) });
    expect(a && b ? sig(a) !== sig(b) : false).toBe(true);
    expect(tip({ ...mine(), tipRem: {} })).toBeNull();
  });
  it('only changes the signature of reminders that changed', () => {
    const a = mine(), b = { ...mine(), times: { ...a.times, mon: '8:00 AM' } };
    const A = schedule(a, now), B = schedule(b, now), sigOf = (L: typeof A, id: string) => { const x = L.find((y) => y.id === id); return x ? sig(x) : ''; };
    expect(sigOf(A, ID.auto + 'sun')).toBe(sigOf(schedule(mine(), now), ID.auto + 'sun'));
    expect(sigOf(A, ID.auto + 'sun')).toBe(sigOf(B, ID.auto + 'sun'));
    expect(sigOf(A, ID.auto + 'mon') === sigOf(B, ID.auto + 'mon')).toBe(false);
  });
  it('keeps Learn reminders in your state, so they come back after a log out', () => {
    const s = { ...mine(), notifOK: false, learnRem: { sleep: { iso: '2026-11-22', time: '10:30 PM' }, eat: { iso: '2026-11-21', time: '12:00 PM' }, gone: { iso: '2026-11-23', time: '9:00 AM' } } };
    expect(schedule(s, now)).toEqual([{ id: ID.learn + 'sleep', kind: 'learn', title: 'Lights out soon', body: 'A good night before a full day helps more than late prep.', url: '/learn/sleep', trig: { type: 'date', date: at('2026-11-22', 22 * 60 + 30) } }]);
    expect(learnRems(s, now).map((r) => r.id)).toEqual(['sleep']);
  });
  it('works with a week saved before Learn reminders moved into it', () => {
    const old = { ...mine() } as Partial<State>;
    delete old.learnRem;
    expect(schedule(old as State, now).some((x) => x.kind === 'learn')).toBe(false);
  });
});

describe('Learn reminder times', () => {
  it('goes off the next time that time comes round', () => {
    expect(learnRemAt('10:30 PM', now)).toEqual({ iso: '2026-11-22', time: '10:30 PM' });
    expect(learnRemAt('6:00 PM', now)).toEqual({ iso: '2026-11-23', time: '6:00 PM' });
    expect(learnRemAt('later', now)).toBeNull();
  });
  it('stays on its day when only the time changes', () => {
    expect(learnRemAt('7:00 AM', now, '2026-11-24')).toEqual({ iso: '2026-11-24', time: '7:00 AM' });
    expect(learnRemAt('6:00 PM', now, '2026-11-22')).toEqual({ iso: '2026-11-23', time: '6:00 PM' });
  });
  it("finds an article's reminder while it is still ahead", () => {
    const s = { ...mine(), learnRem: { sleep: { iso: '2026-11-22', time: '10:30 PM' }, eat: { iso: '2026-11-22', time: '12:00 PM' } } };
    const fires = at('2026-11-22', 22 * 60 + 30);
    expect(learnRemFor(s, 'sleep', now)).toMatchObject({ id: 'sleep', time: '10:30 PM', date: fires });
    expect(learnRemFor(s, 'eat', now)).toBeNull(); // it went off at noon
    expect(learnRemFor(s, 'sleep', fires)).toBeNull(); // the moment it goes off
    expect(learnRemFor({ ...mine(), learnRem: {} }, 'sleep', now)).toBeNull();
  });
  it('finds which article a SomaWay 1.1 reminder was for', () => {
    const eat = ARTS.find((a) => a.id === 'eat');
    expect(oldLearnId('Lights out soon', 'A good night before a full day helps more than late prep.')).toBe('sleep');
    expect(oldLearnId(eat?.t ?? '', eat?.tips[0][0] ?? '')).toBe('eat');
    expect(oldLearnId('Lights out soon', 'Lights out by 10:30 PM tonight. Phone across the room helps.')).toBeNull();
  });
});

describe('what reschedule() changes on the phone', () => {
  const k = 'rest-2026-11-23', fires = at('2026-11-23', 13 * 60), soon = new Date(fires.getTime() - 30_000);
  const s = { ...mine(), tipRem: { [k]: '1:00 PM' } };
  const onPhone = (st: State, t: Date) => schedule(st, t).map((x) => ({ id: x.id, sig: sig(x) }));
  it('cancels a tip reminder you undo 30 seconds before it goes off', () => {
    const c = changes({ ...s, tipRem: {} }, soon, onPhone(s, soon));
    expect(c.cancel).toEqual([ID.tip + k]);
    expect(c.put).toEqual([]);
  });
  it('leaves an unchanged tip reminder 30 seconds out alone', () => {
    const c = changes(s, soon, onPhone(s, soon));
    expect(c.cancel).toEqual([]);
    expect(c.put).toEqual([]);
  });
  it('keeps a reminder that goes off in 3 seconds, and sets nothing new that close', () => {
    const x = schedule(mine(), now).find((y) => y.id.startsWith(ID.auto + 'item:') && y.trig.type === 'date');
    const d = x && x.trig.type === 'date' ? x.trig.date : null;
    expect(x && d ? 'found' : 'none').toBe('found');
    if (!x || !d) return;
    const t = new Date(d.getTime() - 3_000);
    expect(changes(mine(), t, [{ id: x.id, sig: sig(x) }]).cancel).toEqual([]);
    expect(changes(mine(), t, []).put.some((y) => y.id === x.id)).toBe(false);
  });
});
