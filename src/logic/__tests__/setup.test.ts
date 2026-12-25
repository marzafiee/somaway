import { describe, expect, it } from '@jest/globals';
import { applySetup, checkAbout, checkShifts, EMPTY_SETUP, makeMain, removePlace, renamePlace, supForPlace, workplaces, wp0, wpNameErr, wpSub, type SetupDraft } from '../setup';
import { defaults, demoState } from '../state';
import type { Item } from '../types';

const SUN = '2026-11-22', MON = '2026-11-16';
const draft = (x: Partial<SetupDraft> = {}): SetupDraft => ({
  name: ' Efua ',
  wps: [{ place: 'Ashesi Shop', sup: 'Mrs. Boateng', role: '', days: ['Mon', 'Wed'], start: '12:00 PM', end: '4:30 PM' }],
  remind: { sun: true, mon: false, items: true },
  times: { sun: '8:00 PM', mon: '7:00 AM' },
  ...x,
});

describe('about you', () => {
  it('asks for a first name', () => {
    expect(checkAbout('  ', [wp0()])).toEqual({ err: 'Add your first name' });
  });
  it('lets you leave work empty', () => {
    expect(checkAbout('Efua', [wp0()])).toEqual({ wps: [wp0()] });
  });
  it('asks where a supervisor works', () => {
    expect(checkAbout('Efua', [{ ...wp0(), sup: 'Mrs. Boateng' }])).toEqual({ err: 'Add where you work, or clear the supervisor' });
    expect(checkAbout('Efua', [{ ...wp0(), place: 'Shop' }, { ...wp0(), role: 'Manager' }])).toEqual({ err: 'Add the place for workplace 2' });
  });
  it('drops empty extra cards', () => {
    const r = checkAbout('Efua', [wp0(), { ...wp0(), place: 'Library' }, wp0()]);
    expect('wps' in r && r.wps.map((w) => w.place)).toEqual(['Library']);
  });
});

describe('shifts', () => {
  it('needs days at one place at least', () => {
    expect(checkShifts([{ ...wp0(), place: 'Shop' }])).toBe("Pick the days you work, or tap I don't have regular shifts");
  });
  it('needs times for each place with days', () => {
    const a = { ...wp0(), place: 'Shop', days: ['Mon' as const], start: '9:00 AM', end: '1:00 PM' };
    expect(checkShifts([a])).toBe('');
    expect(checkShifts([a, { ...wp0(), place: 'Library', days: ['Tue' as const] }])).toBe('Pick when your shift at Library starts and ends');
    expect(checkShifts([{ ...a, end: '9:00 AM' }])).toBe('Pick an end time after the start');
  });
});

describe('finishing set up', () => {
  it('turns answers into a repeating week', () => {
    const d = defaults();
    applySetup(d, draft(), SUN);
    expect(d.onboarded).toBe(true);
    expect(d.name).toBe('Efua');
    expect(d.places).toEqual(['Ashesi Shop']);
    expect(d.sups).toEqual([{ id: 's1', name: 'Mrs. Boateng', role: 'Supervisor', place: 'Ashesi Shop', phone: '', pr: 'they', ob: 'them' }]);
    expect(d.items.map((i) => [i.date, i.start, i.end, i.repeat, i.sup, i.rem])).toEqual([
      [MON, '12:00 PM', '4:30 PM', true, 's1', '1h'],
      ['2026-11-18', '12:00 PM', '4:30 PM', true, 's1', '1h'],
    ]);
    expect(d.remind).toMatchObject({ sun: true, mon: false, items: true, pm: false });
    expect(d.times).toMatchObject({ sun: '8:00 PM', mon: '7:00 AM' });
  });
  it('keeps the classes added in set up', () => {
    const d = defaults();
    const stats: Item = { id: 1, type: 'class', title: 'Statistics', date: MON, start: '8:00 AM', end: '9:30 AM', repeat: true, color: 'grape' };
    d.items = [stats];
    d.nextId = 2;
    applySetup(d, draft(), SUN);
    expect(d.items[0]).toEqual(stats);
    expect(d.items.filter((i) => i.type === 'shift').map((i) => i.id)).toEqual([2, 3]);
    expect(d.classes).toBeNull();
  });
  it('shares one supervisor across places and keeps a place with no shifts', () => {
    const d = defaults();
    applySetup(d, draft({ wps: [
      { place: 'Shop', sup: 'Mr. Owusu', role: 'Manager', days: ['Tue'], start: '9:00 AM', end: '1:00 PM' },
      { place: 'Library', sup: 'Mr. Owusu', role: '', days: [], start: '', end: '' },
    ] }), SUN);
    expect(d.sups.length).toBe(1);
    expect(d.places).toEqual(['Shop', 'Library']);
    expect(d.items.length).toBe(1);
  });
  it('can skip everything', () => {
    const d = defaults();
    applySetup(d, EMPTY_SETUP, SUN);
    expect(d.onboarded).toBe(true);
    expect(d.items).toEqual([]);
    expect(d.classes).toBeNull();
    expect(d.remind).toMatchObject({ sun: false, mon: false, items: false });
  });
});

describe('workplaces', () => {
  const s = demoState('sun');
  it('finds places from shifts and supervisors', () => {
    expect(workplaces(s)).toContain('Ashesi Shop');
    expect(workplaces(defaults())).toEqual([]);
  });
  it('describes a workplace', () => {
    expect(wpSub(s, 'Ashesi Shop')).toMatch(/^Mrs\. Boateng/);
    expect(wpSub(s, 'Nowhere')).toBe('No supervisor yet');
  });
  it('brings the supervisor when you pick a place', () => {
    expect(supForPlace(s, 'Ashesi Shop', undefined)).toBe(s.sups[0].id);
    expect(supForPlace(s, 'Nowhere', 'x')).toBe('x');
  });
  it('checks names', () => {
    expect(wpNameErr(s, 'Ashesi Shop', ' ')).toBe('Add a name for this workplace');
    const d = demoState('sun'); d.places = ['Ashesi Shop', 'Library'];
    expect(wpNameErr(d, 'Library', 'Ashesi Shop')).toBe('You already have Ashesi Shop');
    expect(wpNameErr(d, 'Library', 'Library')).toBe('');
  });
  it('renames, makes main and removes', () => {
    const d = demoState('sun');
    const n = d.items.filter((i) => i.type === 'shift').length;
    renamePlace(d, 'Ashesi Shop', 'Campus Shop');
    expect(d.items.filter((i) => i.type === 'shift' && i.title === 'Campus Shop').length).toBe(n);
    expect(d.sups[0].place).toBe('Campus Shop');
    d.places.push('Library');
    makeMain(d, 'Library');
    expect(workplaces(d)[0]).toBe('Library');
    removePlace(d, 'Campus Shop');
    expect(d.items.some((i) => i.type === 'shift')).toBe(false);
    expect(d.sups.length).toBe(demoState('sun').sups.length);
    expect(workplaces(d)).toEqual(['Library']);
  });
});
