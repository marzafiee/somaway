import { describe, expect, it } from '@jest/globals';
import { finishesWithin, loggedOut, logOutCopy, planLogOut, weekToKeep, weekToRestore } from '../session';
import { defaults } from '../state';
import type { State } from '../types';

const mine = (): State => ({ ...defaults(), onboarded: true, name: 'Ama', theme: 'dark', pal: 'sunset', nextId: 2,
  items: [{ id: 1, type: 'shift', title: 'Library', date: '2026-12-07', start: '12:00 PM', end: '4:00 PM', repeat: true }] });
const demo = (): State => ({ ...defaults(), onboarded: true, demo: true, name: 'Efua' });
const out = (): State => loggedOut(mine());

describe('logging out', () => {
  it('keeps your week on the phone', () => {
    const k = weekToKeep({ ...mine(), typing: 'ama.k|Ama' }, null);
    expect(k?.name).toBe('Ama');
    expect(k?.items).toHaveLength(1);
    expect(k?.typing).toBeNull();
  });
  it('keeps your own week when you log out from the demo', () => {
    expect(weekToKeep(demo(), mine())?.name).toBe('Ama');
  });
  it('keeps nothing from a demo opened before setting up', () => {
    expect(weekToKeep(demo(), null)).toBeNull();
    expect(weekToKeep(demo(), defaults())).toBeNull();
  });
  it('goes back to the first run in the look you picked', () => {
    const s = out();
    expect(s).toMatchObject({ onboarded: false, demo: false, name: '', items: [], sups: [], theme: 'dark', pal: 'sunset' });
  });
  it('says when it replaces a week kept earlier', () => {
    expect(planLogOut(mine(), null, null)).toEqual({ keeps: true, replaces: false });
    expect(planLogOut(mine(), null, mine())).toEqual({ keeps: true, replaces: true });
    expect(planLogOut(demo(), null, mine())).toEqual({ keeps: false, replaces: false });
    expect(logOutCopy({ keeps: true, replaces: false })).toMatch(/stays saved on this phone/);
    expect(logOutCopy({ keeps: true, replaces: true })).toMatch(/replaces/);
    expect(logOutCopy({ keeps: false, replaces: false })).toMatch(/demo week/);
  });
});

describe('logging back in', () => {
  it('brings back the kept week', () => {
    const w = weekToRestore(out(), weekToKeep(mine(), null));
    expect(w).toMatchObject({ onboarded: true, demo: false, name: 'Ama', theme: 'dark' });
    expect(w?.items).toHaveLength(1);
  });
  it('fills in anything an older saved week is missing', () => {
    const old = { ...mine() } as Partial<State>;
    delete old.tipNo;
    expect(weekToRestore(out(), old as State)?.tipNo).toEqual({});
  });
  it('does nothing when no week was kept', () => {
    expect(weekToRestore(out(), null)).toBeNull();
  });
  it('leaves the demo and a replay of the first run alone', () => {
    expect(weekToRestore({ ...defaults(), demo: true }, mine())).toBeNull();
    expect(weekToRestore(mine(), mine())).toBeNull();
  });
});

describe('sign out steps', () => {
  it('waits for a step that finishes in time', async () => {
    let ran = false;
    expect(await finishesWithin(async () => { ran = true; }, 50)).toBe(true);
    expect(ran).toBe(true);
  });
  it('moves on from a step that never finishes, like an offline Google sign out', async () => {
    const t = Date.now();
    expect(await finishesWithin(() => new Promise(() => {}), 30)).toBe(false);
    expect(Date.now() - t).toBeLessThan(1000);
  });
  it('moves on from a step that fails', async () => {
    expect(await finishesWithin(() => { throw new Error('no network'); }, 50)).toBe(false);
    expect(await finishesWithin(() => Promise.reject(new Error('no network')), 50)).toBe(false);
  });
});
