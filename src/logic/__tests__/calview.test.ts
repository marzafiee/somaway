import { describe, expect, it } from '@jest/globals';
import { addHref, addType, CATS, catOf, catsLabel, classColors, dayGrid, dayLineIn, dotsOn, hourLabel, hourRange, inCats, inFilter, layout, MIN_M, normCats, PREFS0, readPrefs, slotAt, threeDays, toggleCat, VIEWS, type Block } from '../calview';
import { dayLine } from '../forecast';
import { defaults } from '../state';
import type { Item, State } from '../types';

const MON = '2026-11-23', XMAS = '2026-12-25';
const shift: Omit<Item, 'id'> = { type: 'shift', title: 'Ashesi Shop', date: MON, start: '12:00 PM', end: '4:30 PM' };
const quiz: Omit<Item, 'id'> = { type: 'deadline', title: 'Statistics quiz', date: MON, due: '6:00 PM' };
const choir: Omit<Item, 'id'> = { type: 'activity', title: 'Choir', date: MON, start: '7:00 PM' };
const laundry: Omit<Item, 'id'> = { type: 'other', title: 'Laundry', date: MON };
const nap: Omit<Item, 'id'> = { type: 'rest', title: 'Nap', date: MON, start: '5:00 PM', end: '6:00 PM' };

function withItems(...items: Omit<Item, 'id'>[]): State {
  return { ...defaults(), items: items.map((i, n) => ({ ...i, id: n + 1 })) };
}
const blk = (key: string, a: number, b: number): Block => ({ key, title: key, type: 'Shift', cat: 'shift', time: '', a, b });

describe('the filter', () => {
  it('keeps the groups the Month view had, and an empty filter shows everything', () => {
    expect(CATS).toEqual([['school', 'School'], ['shift', 'Shifts'], ['activity', 'Activities'], ['other', 'Other']]);
    const [s, q, c, l, n] = withItems(shift, quiz, choir, laundry, nap).items;
    expect([s, q, c, l, n].map(catOf)).toEqual(['shift', 'school', 'activity', 'other', 'other']);
    expect(inFilter([], q)).toBe(true);
    expect(inFilter(['school'], q)).toBe(true);
    expect(inFilter(['shift'], q)).toBe(false);
    expect(inFilter(['shift', 'school'], q)).toBe(true);
    expect(inCats([], 'other')).toBe(true);
    expect(inCats(['school', 'shift'], 'other')).toBe(false);
  });

  it('ticks more than one group, in menu order, and all four is everything', () => {
    expect(toggleCat([], 'shift')).toEqual(['shift']);
    expect(toggleCat(['shift'], 'school')).toEqual(['school', 'shift']);
    expect(toggleCat(['school', 'shift'], 'school')).toEqual(['shift']);
    expect(toggleCat(['shift'], 'shift')).toEqual([]);
    expect(toggleCat(['school', 'shift', 'activity'], 'other')).toEqual([]);
    expect(normCats(['other', 'naps', 'school', 'school', 3])).toEqual(['school', 'other']);
    expect(catsLabel(['shift', 'school'])).toBe('School, Shifts');
    expect(catsLabel(['other'])).toBe('Other');
    expect(catsLabel([])).toBe('');
  });

  it('lists the views in menu order, with List first', () => {
    expect(VIEWS.map((v) => v.label)).toEqual(['List', 'Week grid', '3 days', 'Month']);
  });
});

describe('the day line in the list', () => {
  it('reads the same as before', () => {
    const s = withItems(shift, quiz, choir, laundry, nap, { ...quiz, title: 'Essay', due: '' });
    expect(dayLine(s, MON)).toBe('Shift 12:00–4:30 PM · Statistics quiz 6:00 PM · Choir 7:00 PM · Laundry · Essay');
    expect(dayLine(withItems({ ...shift, date: XMAS }), XMAS)).toBe('Christmas Day · Shift 12:00–4:30 PM');
    expect(dayLine({ ...withItems(), classes: { days: ['Mon'], start: '8:00 AM', end: '11:00 AM' } }, MON)).toBe('Classes only');
    expect(dayLine(withItems(), MON)).toBe('Free');
  });

  it('only names what matches the filter', () => {
    const s = { ...withItems(shift, quiz, choir, laundry), classes: { days: ['Mon' as const], start: '8:00 AM', end: '11:00 AM' } };
    expect(dayLineIn(s, MON, [])).toBe(dayLine(s, MON));
    expect(dayLineIn(s, MON, ['shift'])).toBe('Shift 12:00–4:30 PM');
    expect(dayLineIn(s, MON, ['school'])).toBe('Classes · Statistics quiz 6:00 PM');
    expect(dayLineIn(s, MON, ['school', 'shift'])).toBe('Classes · Shift 12:00–4:30 PM · Statistics quiz 6:00 PM');
    expect(dayLineIn(withItems(shift), MON, ['activity'])).toBe('No activities');
    expect(dayLineIn(withItems(), XMAS, ['shift'])).toBe('Christmas Day · No shifts');
  });

  it('names every group ticked when nothing matches', () => {
    expect(dayLineIn(withItems(shift), MON, ['activity', 'other'])).toBe('No activities or other plans');
    expect(dayLineIn(withItems(shift), MON, ['school', 'activity', 'other'])).toBe('No school, activities or other plans');
    expect(dayLineIn(withItems(), XMAS, ['school', 'shift'])).toBe('Christmas Day · No school or shifts');
  });
});

describe('the hour grid', () => {
  it('puts holidays, untimed items and deadlines in the strip, and times in the hours', () => {
    const s = withItems({ ...shift, date: XMAS }, { ...quiz, date: XMAS, done: true }, { ...laundry, date: XMAS });
    const g = dayGrid(s, XMAS, []);
    expect(g.allDay.map((a) => [a.title, a.time, !!a.done])).toEqual([['Christmas Day', 'All day', false], ['Statistics quiz', '6:00 PM', true], ['Laundry', 'All day', false]]);
    expect(g.timed.map((b) => [b.id, b.type, b.time, b.a, b.b])).toEqual([[1, 'Shift', '12:00–4:30 PM', 720, 990]]);
  });

  it('shows classes as a school block and follows the filter', () => {
    const s = { ...withItems(shift, quiz), classes: { days: ['Mon' as const], start: '8:00 AM', end: '11:00 AM' } };
    expect(dayGrid(s, MON, ['school']).timed.map((b) => [b.title, b.id, b.a, b.b])).toEqual([['Classes', undefined, 480, 660]]);
    expect(dayGrid(s, MON, ['school']).allDay.map((a) => a.title)).toEqual(['Statistics quiz']);
    expect(dayGrid(s, MON, ['shift']).timed.map((b) => b.title)).toEqual(['Ashesi Shop']);
    expect(dayGrid(s, MON, ['shift']).allDay).toEqual([]);
    expect(dayGrid(s, MON, ['shift', 'school']).timed.map((b) => b.title)).toEqual(['Classes', 'Ashesi Shop']);
    expect(dayGrid(s, MON, ['activity']).timed).toEqual([]);
  });

  it('gives a time with no end the usual length and stops at midnight', () => {
    const s = withItems(choir, { ...shift, title: 'Night shift', start: '10:00 PM', end: '6:00 AM' });
    expect(dayGrid(s, MON, []).timed.map((b) => [b.title, b.a, b.b])).toEqual([['Choir', 1140, 1260], ['Night shift', 1320, 1440]]);
  });

  it('puts overlapping blocks side by side', () => {
    const out = layout([blk('A', 540, 660), blk('B', 600, 720), blk('C', 660, 720), blk('D', 780, 840)]);
    expect(out.map((p) => [p.key, p.col, p.cols])).toEqual([['A', 0, 2], ['B', 1, 2], ['C', 0, 2], ['D', 0, 1]]);
  });

  it('keeps blocks that only touch in one column, and makes room for short ones', () => {
    expect(layout([blk('E', 540, 600), blk('F', 600, 660)]).map((p) => [p.col, p.cols])).toEqual([[0, 1], [0, 1]]);
    expect(MIN_M).toBe(30);
    expect(layout([blk('G', 540, 550), blk('H', 560, 580)]).map((p) => [p.col, p.cols])).toEqual([[0, 2], [1, 2]]);
  });

  it('shows 7 AM to 10 PM, longer when needed', () => {
    expect(hourRange([])).toEqual([7, 22]);
    expect(hourRange([{ timed: [blk('x', 540, 1020)] }])).toEqual([7, 22]);
    expect(hourRange([{ timed: [blk('x', 330, 600)] }, { timed: [blk('y', 1290, 1395)] }])).toEqual([5, 24]);
    expect([0, 7, 12, 13].map(hourLabel)).toEqual(['12 AM', '7 AM', '12 PM', '1 PM']);
  });
});

describe('class colours', () => {
  const stats: Omit<Item, 'id'> = { type: 'class', title: 'Statistics', date: MON, start: '8:00 AM', end: '9:30 AM', repeat: true, color: 'peacock' };
  const hci: Omit<Item, 'id'> = { ...stats, title: 'HCI', start: '10:00 AM', end: '11:30 AM', color: undefined };

  it('give a block its own colour on the grid, and leave the rest to their group', () => {
    const s = withItems(stats, hci, shift, quiz, { ...stats, title: 'Seminar', start: undefined, end: undefined, color: 'sage' });
    expect(dayGrid(s, MON, []).timed.map((b) => [b.title, b.cat, b.color])).toEqual([['Statistics', 'school', 'peacock'], ['HCI', 'school', undefined], ['Ashesi Shop', 'shift', undefined]]);
    expect(dayGrid(s, MON, []).allDay.map((a) => [a.title, a.color])).toEqual([['Statistics quiz', undefined], ['Seminar', 'sage']]);
  });

  it('show a coloured class in its colour on the Month view, and deadlines as school', () => {
    const s = withItems(stats, hci, shift, { ...quiz, color: 'tomato' }, { ...choir, date: XMAS });
    expect(dotsOn(s, MON, [])).toEqual(['peacock', 'school', 'shift']);
    expect(dotsOn(s, MON, ['shift', 'activity'])).toEqual(['shift']);
    expect(dotsOn(s, XMAS, [])).toEqual(['hol', 'activity']);
    expect(dotsOn(s, '2026-11-30', [])).toEqual(['peacock', 'school']);
  });

  it('give the legend the first 3 course colours that show', () => {
    const wed = '2026-11-25', s = withItems(stats, hci, { ...stats, title: 'Design', date: wed, color: 'tomato' }, { ...stats, title: 'Law', date: wed, start: '1:00 PM', color: 'sage' }, { ...stats, title: 'Art', date: wed, start: '3:00 PM', color: 'grape' }, { ...quiz, color: 'banana' });
    const wk = ['2026-11-23', '2026-11-24', wed];
    expect(classColors(s, wk, [])).toEqual(['peacock', 'tomato', 'sage']);
    expect(classColors(s, wk.slice(0, 2), ['school'])).toEqual(['peacock']);
    expect(classColors(s, wk, ['shift'])).toEqual([]);
    expect(classColors(withItems(hci, shift), wk, [])).toEqual([]);
  });
});

describe('tap an empty slot to add', () => {
  it('adds a shift, unless the filter shows just one of shifts, activities or other', () => {
    expect(addType([])).toBe('shift');
    expect(addType(['school'])).toBe('shift');
    expect(addType(['activity'])).toBe('activity');
    expect(addType(['school', 'other'])).toBe('other');
    expect(addType(['shift', 'activity'])).toBe('shift');
    expect(addType(['activity', 'other'])).toBe('shift');
  });

  it('snaps to the half hour, an hour long, and stays inside the day', () => {
    expect(slotAt(900)).toEqual({ a: 900, b: 960 });
    expect(slotAt(929)).toEqual({ a: 900, b: 960 });
    expect(slotAt(931.5)).toEqual({ a: 930, b: 990 });
    expect(slotAt(-5)).toEqual({ a: 0, b: 60 });
    expect(slotAt(1430)).toEqual({ a: 1350, b: 1410 });
    expect(slotAt(1300, 22 * 60)).toEqual({ a: 1260, b: 1320 });
  });

  it('opens Add with the date, and the times when a slot was tapped', () => {
    expect(addHref(XMAS, 'shift', { a: 900, b: 960 })).toBe('/edit?type=shift&iso=2026-12-25&start=3%3A00%20PM&end=4%3A00%20PM');
    expect(addHref(MON, 'other', slotAt(690))).toBe('/edit?type=other&iso=2026-11-23&start=11%3A30%20AM&end=12%3A30%20PM');
    expect(addHref(MON, 'activity')).toBe('/edit?type=activity&iso=2026-11-23');
  });
});

describe('the 3 days view', () => {
  const ti = '2026-11-22', fm = MON;
  it('starts today and moves 3 days at a time', () => {
    expect(threeDays(ti, fm, 0)).toEqual({ days: ['2026-11-22', '2026-11-23', '2026-11-24'], title: '22–24 Nov', sub: 'From today', back: true, ahead: true });
    expect(threeDays(ti, fm, 1).sub).toBe('This week');
    expect(threeDays(ti, fm, -1).sub).toBe('Last week');
    expect(threeDays('2026-11-30', '2026-11-30', 0).title).toBe('30 Nov–2 Dec');
  });

  it('stops where the week arrows stop', () => {
    expect(threeDays(ti, fm, -5).back).toBe(true);
    expect(threeDays(ti, fm, -6).back).toBe(false);
    expect(threeDays(ti, fm, 19).ahead).toBe(true);
    expect(threeDays(ti, fm, 20).ahead).toBe(false);
    expect(threeDays(ti, fm, 20).days[2]).toBe('2027-01-23');
  });
});

describe('the saved view and filter', () => {
  it('reads what was saved, and falls back to the list with everything', () => {
    expect(readPrefs(null)).toEqual(PREFS0);
    expect(PREFS0).toEqual({ view: 'list', cats: [] });
    expect(readPrefs('{"view":"days3","cats":["shift","school"]}')).toEqual({ view: 'days3', cats: ['school', 'shift'] });
    expect(readPrefs('{"view":"month"}')).toEqual({ view: 'month', cats: [] });
    expect(readPrefs('{"cats":["school","shift","activity","other"]}')).toEqual(PREFS0);
    expect(readPrefs('{"cats":"school"}')).toEqual(PREFS0);
    expect(readPrefs('{"view":"year","filter":"naps"}')).toEqual(PREFS0);
    expect(readPrefs('null')).toEqual(PREFS0);
    expect(readPrefs('not json')).toEqual(PREFS0);
  });

  it('keeps a filter saved when only one group could be picked', () => {
    expect(readPrefs('{"view":"days3","filter":"shift"}')).toEqual({ view: 'days3', cats: ['shift'] });
    expect(readPrefs('{"view":"week","filter":"all"}')).toEqual({ view: 'week', cats: [] });
  });
});


