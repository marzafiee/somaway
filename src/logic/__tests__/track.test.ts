import { describe, expect, it } from '@jest/globals';
import { ALWAYS_ON, dayMove, dayWater, EX_TAG, glasses, minLabel, moveWeek, stepWater, tagList, TRACK0, TRACK_ROWS, trackOf, tracked, waterWeek } from '../track';
import { lwk, moveEnergy, moveSoon, noticed, rollUp, soonLine, TAGS } from '../body';
import { summary, summaryText, sumRows, SUM_START } from '../summary';
import { applySetup, EMPTY_SETUP } from '../setup';
import { defaults, demoState } from '../state';
import { wkOf } from '../dates';
import { todayIso } from '../forecast';
import type { BodyDay, Move, State } from '../types';

const ent = (en: number, x: { mv?: Move | null; wa?: number; t?: string } = {}) => ({ t: x.t || '8:00 AM', en, tg: [], fw: [], note: '', ...('mv' in x ? { mv: x.mv } : null), ...(x.wa != null ? { wa: x.wa } : null) });
const walk = (min: number): Move => ({ k: 'walk', min });
const week = (s: State) => lwk(s, wkOf(todayIso(s)));

describe('choosing what you track', () => {
  it('starts with mood on, movement and water off, and sleep and energy always on', () => {
    expect([TRACK0, defaults().track, trackOf({ move: true })]).toEqual([{ mood: true, move: false, water: false }, TRACK0, { mood: true, move: true, water: false }]);
    expect(TRACK_ROWS.map((r) => r[2])).toEqual(['Mood and stress', 'Exercise and movement', 'Water']);
    expect(ALWAYS_ON.sub).toBe('Always on. Your forecast uses them.');
    expect(JSON.stringify([TRACK_ROWS, ALWAYS_ON])).not.toMatch(/—|streak|missed/i);
  });
  it('saves the choices from set up, and keeps them when set up is skipped', () => {
    const d = defaults(), e = defaults();
    applySetup(d, { ...EMPTY_SETUP, track: { mood: false, move: true, water: true } }, '2026-11-22');
    applySetup(e, EMPTY_SETUP, '2026-11-22');
    expect([d.track, e.track]).toEqual([{ mood: false, move: true, water: true }, TRACK0]);
  });
});
describe('movement and water on the check-in', () => {
  it('labels minutes and counts glasses from 0 to 12', () => {
    expect([minLabel(30), minLabel(60), ...[0, 1, 5].map(glasses)]).toEqual(['30 min', '60+ min', '0 glasses', '1 glass', '5 glasses']);
    expect([stepWater(null, 1), stepWater(null, -1), stepWater(0, -1), stepWater(12, 1)]).toEqual([1, 0, 0, 12]);
  });
  it('saves what is on, and an edit keeps what an option that is off had', () => {
    const on = { mood: true, move: true, water: true };
    expect([tracked(on, walk(30), 4), tracked(on, null, null), tracked(TRACK0, walk(30), 4)]).toEqual([{ mv: walk(30), wa: 4 }, { mv: null }, {}]);
    expect(tracked(TRACK0, null, null, ent(2, { mv: walk(20), wa: 3 }))).toEqual({ mv: walk(20), wa: 3 });
  });
  it('moves the old Exercised tag aside when movement is on, unless the check-in has it', () => {
    const on = { ...TRACK0, move: true }, has = (t: string[]) => t.includes(EX_TAG);
    expect([has(tagList(TAGS, TRACK0, [])), has(tagList(TAGS, on, [])), has(tagList(TAGS, on, [EX_TAG]))]).toEqual([true, false, true]);
  });
});
describe('reading a day', () => {
  it('adds up movement, and tells a day without it from one where we did not ask', () => {
    expect(dayMove(rollUp(7, [ent(2, { mv: walk(20) }), ent(3, { mv: { k: 'sport', min: 45 }, t: '6:00 PM' })]))).toEqual({ moved: true, min: 65 });
    expect([dayMove(rollUp(7, [ent(2, { mv: null })])).moved, dayMove(rollUp(7, [ent(2)])).moved, dayMove(null).moved]).toEqual([false, null, null]);
  });
  it('still reads the old Exercised tag as a day you moved, and takes the highest water count of the day', () => {
    const b: BodyDay = { sl: 7, en: 3, tg: ['Exercised'], fw: [] };
    expect([dayMove(b), dayMove(demoState('sun').bodyLog['2026-11-16'])]).toEqual([{ moved: true, min: 0 }, { moved: true, min: 0 }]);
    expect([dayWater(rollUp(7, [ent(2, { wa: 3 }), ent(3, { wa: 6, t: '6:00 PM' })])), dayWater(rollUp(7, [ent(2)]))]).toEqual([6, null]);
  });
});
describe('movement and water on the Body tab', () => {
  const tue = () => {
    const s = demoState('tue');
    s.bodyLog['2026-11-23'] = rollUp(6, [ent(1, { mv: walk(30), wa: 3 }), ent(2, { wa: 6, t: '6:00 PM' })]);
    s.bodyLog['2026-11-24'] = rollUp(7, [ent(2, { mv: walk(20), wa: 5 }), ent(3, { mv: { k: 'dance', min: 45 }, t: '6:00 PM' })]);
    return s;
  };
  it('adds up the minutes this week, and counts days with only the old tag', () => {
    const w = moveWeek(week(tue())), t = moveWeek(week(demoState('sun')));
    expect([w?.big, w?.line, w?.cells.map((c) => c.t).join(' ')]).toEqual(['95 min', 'on 2 days', '30m 65m     ']);
    expect([t?.big, t?.line, t?.cells[0]]).toEqual(['1', 'day you moved', { d: 'Mon', t: 'Yes' }]);
  });
  it('averages water on the days you logged it, and waits for the first one', () => {
    const w = waterWeek(week(tue()));
    expect([w?.big, w?.line, w?.cells.slice(0, 3).map((c) => c.t)]).toEqual(['6', 'glasses a day on average, from 2 days', ['6', '5', '']]);
    expect([moveWeek(week(demoState('tue'))), waterWeek(week(demoState('tue')))]).toEqual([null, null]);
  });
});
describe('energy on days you moved', () => {
  const ready = () => {
    const s = demoState('sun');   // the old Exercised tag on Thu 12 and Mon 16, both Good
    s.track = { ...s.track, move: true };
    ['2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20'].forEach((iso) => { s.bodyLog[iso] = rollUp(6, [ent(1, { mv: null })]); });
    return s;
  };
  it('waits for enough days, like the other Body sections, with some days with movement and some without', () => {
    const s = demoState('sun');
    expect(moveSoon(s)).toBeNull();
    s.track = { ...s.track, move: true };
    expect([moveEnergy(s).n, moveEnergy(s).ready, moveSoon(s)]).toEqual([2, false, soonLine('move', 2)]);
    expect(soonLine('move', 2)).toBe("We need 4 more days of check-ins to compare your energy on days you moved and days you didn't.");
    expect(noticed(s).map((n) => n.k)).not.toContain('move');
    const r = ready();
    ['2026-11-17', '2026-11-18', '2026-11-19'].forEach((iso) => { r.bodyLog[iso] = rollUp(6, [ent(3, { mv: walk(30) })]); });
    expect([moveEnergy(r).n, moveEnergy(r).ready]).toEqual([6, false]);
    expect(moveSoon(r)).toBe("We'll compare your energy once you have a few days with movement and a few without.");
  });
  it('compares energy once it has them, and only while movement is on', () => {
    const s = ready(), n = noticed(s).find((x) => x.k === 'move');
    expect(moveSoon(s)).toBeNull();
    expect(n).toMatchObject({ t: 'Your energy was higher on days you moved.', s: "Good on average on the 2 days you moved. Low on the 4 days you didn't.", src: 'From your check-ins · last 14 days' });
    expect(JSON.stringify(n)).not.toMatch(/—|because|caused/i);
    s.track = { ...s.track, move: false };
    expect(noticed(s).map((x) => x.k)).not.toContain('move');
  });
});
describe('movement and water in the counsellor summary', () => {
  it('starts unticked, and shows up when tracked or logged, including the old Exercised tag', () => {
    const k = (s: State) => sumRows(s).map((r) => r[0]);
    expect([SUM_START.move, SUM_START.water]).toEqual([false, false]);
    expect(k(defaults())).toEqual(['sleep', 'energy', 'words', 'busy', 'helped', 'notes']);
    expect(k(demoState('sun'))).toEqual(['sleep', 'energy', 'words', 'busy', 'helped', 'move', 'notes']);
    expect(k({ ...defaults(), track: { mood: true, move: false, water: true } })).toContain('water');
  });
  it('writes the rows from what she logged', () => {
    const s = demoState('sun');
    s.bodyLog['2026-11-20'] = rollUp(6, [ent(2, { mv: walk(30) })]);
    s.bodyLog['2026-11-21'] = rollUp(6, [ent(2, { wa: 4 })]);
    s.bodyLog['2026-11-22'] = rollUp(6, [ent(3, { wa: 7 })]);
    expect(summary(s, 2, { move: true, water: true }).rows.map((r) => [r.l, r.t])).toEqual([['Movement', 'Moved on 3 days, 30 min in all.'], ['Water', 'About 6 glasses a day, on 2 days logged.']]);
    expect(summary(defaults(), 2, { move: true, water: true }).rows.map((r) => r.t)).toEqual(['No movement logged in this time.', 'No water logged in this time.']);
    expect(summaryText(summary(s, 2, SUM_START))).not.toMatch(/Movement|Water/);
  });
});
