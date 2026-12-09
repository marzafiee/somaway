import { describe, expect, it } from '@jest/globals';
import { addDays, weekIsos } from '../dates';
import { base, BETTER, fc, fcBase, focusMon, load, reviewMon, stormDay, todayIso, WORSE } from '../forecast';
import { defaults, demoState } from '../state';
import type { Item, State } from '../types';

const MON = '2026-11-23';
const shift: Omit<Item, 'id'> = { type: 'shift', title: 'Ashesi Shop', date: MON, start: '12:00 PM', end: '4:30 PM' };
const quiz: Omit<Item, 'id'> = { type: 'deadline', title: 'Statistics quiz', date: MON, due: '6:00 PM' };
const rest: Omit<Item, 'id'> = { type: 'rest', title: 'Nap', date: MON, start: '5:00 PM', end: '6:00 PM' };

function withItems(...items: Omit<Item, 'id'>[]): State {
  return { ...defaults(), items: items.map((i, n) => ({ ...i, id: n + 1 })) };
}

describe('base forecast', () => {
  it('is Clear on an empty day', () => {
    expect(base(withItems(), MON)).toBe('Clear');
  });

  it('turns Cloudy with a shift', () => {
    const s = withItems(shift);
    expect(load(s, MON)).toBe(2);
    expect(base(s, MON)).toBe('Cloudy');
  });

  it('turns Stormy with a shift and a deadline on the same day', () => {
    const s = withItems(shift, quiz);
    expect(load(s, MON)).toBe(3.5);
    expect(base(s, MON)).toBe('Stormy');
  });

  it('is Clearing the day after a Stormy day', () => {
    expect(base(withItems(shift, quiz), addDays(MON, 1))).toBe('Clearing');
  });

  it('lets a rest block lighten a day', () => {
    expect(base(withItems(quiz), MON)).toBe('Cloudy');
    expect(base(withItems(quiz, rest), MON)).toBe('Clear');
  });

  it('repeats a shift on the same weekday only', () => {
    const s = withItems({ ...shift, date: '2026-11-03', repeat: true });
    expect(base(s, '2026-11-24')).toBe('Cloudy');
    expect(base(s, '2026-11-25')).toBe('Clear');
    expect(base(s, '2026-10-27')).toBe('Clear');
  });

  it('never goes past Stormy or Clear', () => {
    expect(WORSE.Stormy).toBe('Stormy');
    expect(BETTER.Clear).toBe('Clear');
  });
});

describe('changes to the forecast', () => {
  it('uses a change the student said yes to', () => {
    const s = withItems();
    s.fcAdj[MON] = { from: 'Clear', to: 'Cloudy', dir: 'heavier' };
    expect(fcBase(s, MON)).toBe('Cloudy');
  });

  it('drops a finished deadline from a future day', () => {
    const s = demoState('sun');
    expect(fc(s, '2026-11-25')).toBe('Stormy');
    s.items = s.items.map((i) => (i.title === 'Statistics quiz' ? { ...i, done: true } : i));
    expect(fc(s, '2026-11-25')).toBe('Cloudy');
  });

  it('makes today one step heavier after a short night', () => {
    const s = demoState('sun');
    s.bodyLog['2026-11-22'] = { sl: 5, en: 3, tg: [], fw: [] };
    expect(fc(s, '2026-11-22')).toBe('Cloudy');
  });

  it('makes today one step heavier after a Low start', () => {
    const s = demoState('sun');
    s.bodyLog['2026-11-22'] = { sl: 8, en: 1, tg: [], fw: [] };
    expect(fc(s, '2026-11-22')).toBe('Cloudy');
  });

  it('waits for a check-in before using sleep', () => {
    const s = demoState('sun');
    s.bodyLog['2026-11-22'] = { sl: 5, en: null, tg: [], fw: [] };
    expect(fc(s, '2026-11-22')).toBe('Clear');
  });
});

describe("Sena's demo week", () => {
  it('opens on Sunday 22 November and plans the week ahead', () => {
    const s = demoState('sun');
    expect(todayIso(s)).toBe('2026-11-22');
    expect(focusMon(s)).toBe(MON);
    expect(reviewMon(s)).toBe('2026-11-16');
  });

  it('forecasts the week of 23 November', () => {
    const s = demoState('sun');
    expect(weekIsos(MON).map((iso) => fc(s, iso))).toEqual(['Clear', 'Cloudy', 'Stormy', 'Stormy', 'Clearing', 'Clear', 'Clear']);
  });

  it('flags Wednesday as the day to plan for', () => {
    expect(stormDay(demoState('sun'))).toBe('2026-11-25');
  });
});
