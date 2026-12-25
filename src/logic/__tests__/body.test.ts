import { describe, expect, it } from '@jest/globals';
import { dayChipLabel, daySleep, earlierDays, enSub, gridSummary, heroLine, lwRows, makeSug, noticed, soonLine, STEPS, stepSleepGoal, tiles } from '../body';
import { demoState } from '../state';

describe('looking back at last week', () => {
  it('spots the day that felt heavier than forecast', () => {
    const rows = lwRows(demoState('sun'));
    expect(rows.find((r) => r.iso === '2026-11-17')?.dir).toBe('heavier');
    expect(gridSummary(rows)).toBe('5 of 6 days felt like the forecast. Tuesday felt heavier. Tap it to tell us more.');
  });

  it('suggests a change only after the student explains the day', () => {
    const s = demoState('sun');
    expect(makeSug(s, '2026-11-17')).toBeNull();
    s.mm['2026-11-17'] = { dir: 'heavier', reasons: ['Shift right after class'] };
    expect(makeSug(s, '2026-11-17')).toMatchObject({ iso: '2026-11-24', from: 'Cloudy', status: 'pending' });
  });
});

describe('stepSleepGoal', () => {
  it('moves 15 minutes a tap', () => {
    expect(stepSleepGoal(7, 1)).toBe(7.25);
    expect(stepSleepGoal(7, -1)).toBe(6.75);
  });
  it('allows any goal from 15 minutes to 24 hours', () => {
    expect(stepSleepGoal(4, -1)).toBe(3.75);
    expect(stepSleepGoal(0.25, -1)).toBe(0.25);
    expect(stepSleepGoal(11, 1)).toBe(11.25);
    expect(stepSleepGoal(24, 1)).toBe(24);
  });
});

describe('the Body hero and the sections that wait', () => {
  it('names the next step and how many days it needs', () => {
    expect(heroLine(0)).toBe('Check in 3 more days to see your averages and the sleep chart.');
    expect(heroLine(4)).toBe('Check in 1 more day to see your most common tags.');
    expect(heroLine(7)).toBe('Your Body tab is all set. Keep checking in to see more patterns.');
    expect(STEPS.map((x) => x.n)).toEqual([3, 5, 7]);
  });
  it('says what each waiting section needs', () => {
    expect(soonLine('avg', 1)).toBe('We need 2 more days of check-ins to show your averages.');
    expect(soonLine('noticed', 6)).toBe('We need 1 more day of check-ins to spot patterns.');
  });
  it('offers the last three days to add', () => {
    const s = demoState('sun');
    expect(earlierDays(s).map((d) => dayChipLabel(s, d))).toEqual(['Yesterday', 'Fri 20', 'Thu 19']);
  });
});

describe('tiles and lines on the Body tab', () => {
  it('counts days with a check-in and never says missed', () => {
    const t = tiles(demoState('sun'));
    expect(t[2]).toMatchObject({ l: 'Check-ins', v: '6', s: 'days with a check-in' });
    expect(JSON.stringify(t)).not.toMatch(/miss|in a row|streak/i);
  });
  it('shows a dash for sleep when none is logged', () => {
    const s = demoState('sun');
    Object.keys(s.bodyLog).forEach((k) => { s.bodyLog[k] = { ...s.bodyLog[k], sl: null }; });
    expect(tiles(s)[0].v).toBe('–');
  });
  it('compares energy with yesterday without counting days in a row', () => {
    const s = demoState('sun');
    s.bodyLog['2026-11-20'] = { sl: 6, en: 1, tg: [], fw: [] };
    s.bodyLog['2026-11-21'] = { sl: 6, en: 1, tg: [], fw: [] };
    expect(enSub(s, '2026-11-21')).toBe('Same as yesterday');
  });
  it('compares energy with the check-in before the latest one', () => {
    const s = demoState('sun'), e = (t: string, en: number) => ({ t, en, tg: [], fw: [], note: '' });
    s.bodyLog['2026-11-21'] = { sl: 6, en: 3, tg: [], fw: [], ent: [e('8:10 AM', 3), e('1:30 PM', 3)] };
    expect(enSub(s, '2026-11-21')).toBe('Same as your 8:10 AM check-in');
    s.bodyLog['2026-11-21'] = { sl: 6, en: 3, tg: [], fw: [], ent: [e('8:10 AM', 1), e('1:30 PM', 3)] };
    expect(enSub(s, '2026-11-21')).toBe('Up from Low at 8:10 AM');
  });
  it('leaves the time out when the earlier check-in has none', () => {
    const s = demoState('sun'), e = (t: string, en: number) => ({ t, en, tg: [], fw: [], note: '' });
    s.bodyLog['2026-11-21'] = { sl: 6, en: 3, tg: [], fw: [], ent: [e('', 3), e('1:30 PM', 3)] };
    expect(enSub(s, '2026-11-21')).toBe('Same as your earlier check-in');
    s.bodyLog['2026-11-21'] = { sl: 6, en: 1, tg: [], fw: [], ent: [e('', 3), e('1:30 PM', 1)] };
    expect(enSub(s, '2026-11-21')).toBe('Down from Good');
  });
  it('lists what we noticed with where it came from', () => {
    const N = noticed(demoState('sun'));
    expect(N.map((n) => n.k)).toEqual(['goal', 'sleep', 'head', 'bounce']);
    expect(N[0]).toMatchObject({ t: 'Under your 7h goal on 4 of 7 days.', src: 'From your sleep logs · last 7 days' });
    expect(JSON.stringify(N)).not.toMatch(/not a cause|—/);
  });
});

describe('naps on the Body tab', () => {
  it('adds nap minutes to the night', () => {
    expect(daySleep(6, 30)).toBe(6.5);
    expect(daySleep(6, undefined)).toBe(6);
    expect(daySleep(null, 45)).toBeNull();
  });
  it('counts naps in the sleep average and the goal', () => {
    const s = demoState('sun');
    expect(tiles(s)[0].v).toBe('6h 39m');
    s.naps = { '2026-11-18': 90, '2026-11-20': 45 };
    expect(tiles(s)[0].v).toBe('6h 58m');
    expect(noticed(s)[0].t).toBe('Under your 7h goal on 3 of 7 days.');
  });
  it('says how often you woke up rested', () => {
    const s = demoState('sun');
    expect(noticed(s)[0].s).not.toMatch(/rested/);
    s.rested = { '2026-11-19': 0, '2026-11-21': 2, '2026-11-22': 2 };
    expect(noticed(s)[0].s).toMatch(/ You woke up rested on 2 of 3 days\.$/);
  });
});
