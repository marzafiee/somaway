import { describe, expect, it } from '@jest/globals';
import { applyGcal, dropCal, freshItems, gcalCount, gcalLine, gcalWindow, guessKind, mergeCals, removeGcal, toItems, type GEvent } from '../gcal';
import { recolor } from '../classes';
import { nearColor } from '../colors';
import { applySetup, EMPTY_SETUP } from '../setup';
import { defaults } from '../state';
import type { GcalCal, State } from '../types';

// Event times have no zone, so they read as phone time and the tests pass anywhere
const work: GcalCal = { id: 'work@x', name: 'Work', color: '#f00', on: true, kind: 'shift' };
const school: GcalCal = { id: 'school@x', name: 'Assignments', color: '#00f', on: true, kind: 'deadline' };
const life: GcalCal = { id: 'me@x', name: 'Efua', color: '#0f0', on: true, kind: 'activity', primary: true };
const ev = (id: string, day: string, from: string, to: string, extra: Partial<GEvent> = {}): GEvent =>
  ({ id, summary: 'Shift ' + id, updated: '1', start: { dateTime: `${day}T${from}:00` }, end: { dateTime: `${day}T${to}:00` }, ...extra });
const WIN = { from: '2025-03-03', to: '2025-04-07' };
function st(cals: GcalCal[] = [work]): State {
  return { ...defaults(), gcal: { cals: cals.map((c) => ({ ...c })), last: '', err: '', keys: [], gone: [] } };
}
function sync(d: State, evs: GEvent[], cal = work) { applyGcal(d, freshItems(d.gcal!.cals, [{ cal: cal.id, evs }], WIN), WIN, [cal.id]); }

describe('gcalWindow', () => {
  it('covers the weeks the Week tab shows', () => {
    expect(gcalWindow('2025-03-12')).toEqual({ from: '2025-02-17', to: '2025-05-19' });
  });
});

describe('guessKind', () => {
  it('reads the calendar name', () => {
    expect(guessKind('Work shifts')).toBe('shift');
    expect(guessKind('Homework')).toBe('deadline');
    expect(guessKind('Canvas assignments')).toBe('deadline');
    expect(['Classes', 'Lectures', 'Tutorial', 'Seminars', 'Chem lab'].map(guessKind)).toEqual(['class', 'class', 'class', 'class', 'class']);
    expect(guessKind('Classical music')).toBe('activity');
  });
});

describe('mergeCals', () => {
  it('turns on only your main calendar the first time and keeps your picks after', () => {
    const list = [{ id: 'a', summary: 'Work' }, { id: 'me', summary: 'me@x', summaryOverride: 'Efua', primary: true }, { id: 'h', summary: 'Holidays', accessRole: 'freeBusyReader' }];
    const first = mergeCals([], list);
    expect(first.map((c) => [c.id, c.name, c.on, c.kind])).toEqual([['me', 'Efua', true, 'activity'], ['a', 'Work', false, 'shift']]);
    const again = mergeCals([{ ...first[1], on: true, kind: 'activity' }], list);
    expect(again.find((c) => c.id === 'a')).toMatchObject({ on: true, kind: 'activity' });
    expect(again.find((c) => c.id === 'me')?.on).toBe(false);
  });
});

describe('toItems', () => {
  it('makes a shift with start and end times', () => {
    expect(toItems(ev('1', '2025-03-10', '09:00', '13:30'), work)).toEqual([
      { title: 'Shift 1', rem: 'none', type: 'shift', date: '2025-03-10', start: '9:00 AM', end: '1:30 PM', gcal: { cal: 'work@x', k: 'work@x|1|2025-03-10', up: '1' } },
    ]);
  });
  it('keeps a night shift as one item', () => {
    const e = { ...ev('n', '2025-03-10', '22:00', '23:00'), end: { dateTime: '2025-03-11T06:00:00' } };
    expect(toItems(e, work).map((i) => [i.date, i.start, i.end])).toEqual([['2025-03-10', '10:00 PM', '6:00 AM']]);
  });
  it('splits events longer than a day', () => {
    const e = { ...ev('t', '2025-03-10', '15:00', '16:00'), end: { dateTime: '2025-03-12T10:00:00' } };
    expect(toItems(e, life).map((i) => [i.date, i.start, i.end])).toEqual([
      ['2025-03-10', '3:00 PM', '11:59 PM'], ['2025-03-11', '12:00 AM', '11:59 PM'], ['2025-03-12', '12:00 AM', '10:00 AM'],
    ]);
  });
  it('turns events on a deadline calendar into deadlines due at the start time', () => {
    expect(toItems(ev('d', '2025-03-14', '23:59', '23:59'), school)[0]).toMatchObject({ type: 'deadline', date: '2025-03-14', due: '11:59 PM' });
  });
  it('keeps all-day events only on deadline calendars', () => {
    const e: GEvent = { id: 'a', summary: 'Essay', start: { date: '2025-03-14' }, end: { date: '2025-03-15' } };
    expect(toItems(e, school)[0]).toMatchObject({ type: 'deadline', date: '2025-03-14', due: '' });
    expect(toItems(e, life)).toEqual([]);
  });
  it('skips cancelled events, birthdays and out of office', () => {
    expect(toItems(ev('c', '2025-03-10', '09:00', '10:00', { status: 'cancelled' }), work)).toEqual([]);
    expect(toItems(ev('o', '2025-03-10', '09:00', '10:00', { eventType: 'outOfOffice' }), work)).toEqual([]);
    expect(toItems({ ...ev('u', '2025-03-10', '09:00', '10:00'), summary: '' }, work)[0].title).toBe('No title');
  });
});

describe('applyGcal', () => {
  it('adds new events with new ids', () => {
    const d = st(); d.items.push({ id: 1, type: 'activity', title: 'Gym', date: '2025-03-10' }); d.nextId = 2;
    sync(d, [ev('1', '2025-03-10', '09:00', '13:00'), ev('2', '2025-03-11', '09:00', '13:00')]);
    expect(d.items.map((i) => [i.id, i.title])).toEqual([[1, 'Gym'], [2, 'Shift 1'], [3, 'Shift 2']]);
    expect(d.nextId).toBe(4);
    expect(d.gcal!.keys).toHaveLength(2);
    expect(gcalCount(d)).toBe(2);
  });
  it('keeps your edits until the event changes in Google', () => {
    const d = st();
    sync(d, [ev('1', '2025-03-10', '09:00', '13:00')]);
    d.items[0].end = '2:00 PM'; d.items[0].rem = '1h';
    sync(d, [ev('1', '2025-03-10', '09:00', '13:00')]);
    expect(d.items[0]).toMatchObject({ end: '2:00 PM', rem: '1h' });
    sync(d, [ev('1', '2025-03-10', '10:00', '13:00', { updated: '2' })]);
    expect(d.items[0]).toMatchObject({ id: 1, start: '10:00 AM', end: '1:00 PM', rem: '1h' });
  });
  it('removes events gone from Google', () => {
    const d = st();
    sync(d, [ev('1', '2025-03-10', '09:00', '13:00'), ev('2', '2025-03-11', '09:00', '13:00')]);
    sync(d, [ev('2', '2025-03-11', '09:00', '13:00')]);
    expect(d.items.map((i) => i.title)).toEqual(['Shift 2']);
  });
  it('keeps an event you deleted deleted', () => {
    const d = st();
    sync(d, [ev('1', '2025-03-10', '09:00', '13:00')]);
    d.items = [];
    sync(d, [ev('1', '2025-03-10', '09:00', '13:00')]);
    expect(d.items).toEqual([]);
    expect(d.gcal!.gone).toEqual(['work@x|1|2025-03-10']);
    sync(d, []);
    expect(d.gcal!.gone).toEqual([]);
  });
  it('leaves calendars that failed and days outside the window alone', () => {
    const d = st([work, life]);
    sync(d, [ev('1', '2025-03-10', '09:00', '13:00')]);
    sync(d, [ev('m', '2025-03-10', '18:00', '19:00')], life);
    d.items.push({ id: 99, type: 'shift', title: 'Old', date: '2025-01-06', gcal: { cal: 'work@x', k: 'work@x|old|2025-01-06', up: '1' } });
    applyGcal(d, [], WIN, ['me@x']);
    expect(d.items.map((i) => i.title).sort()).toEqual(['Old', 'Shift 1']);
  });
  it('drops events from calendars you turned off', () => {
    const d = st([work, life]);
    sync(d, [ev('1', '2025-03-10', '09:00', '13:00')]);
    d.gcal!.cals[0].on = false;
    applyGcal(d, [], WIN, []);
    expect(d.items).toEqual([]);
  });
});

describe('classes from Google', () => {
  const uni: GcalCal = { id: 'uni@x', name: 'Lectures', color: '#16a765', on: true, kind: 'class' };
  const lec = (up: string, to: string, colorId?: string) => ev('c', '2025-03-10', '08:00', to, { summary: 'Statistics', updated: up, colorId });
  it("take the event's colour, or the colour nearest the calendar's", () => {
    expect(toItems(lec('1', '09:30', '3'), uni)).toEqual([
      { title: 'Statistics', rem: 'none', color: 'grape', type: 'class', date: '2025-03-10', start: '8:00 AM', end: '9:30 AM', gcal: { cal: 'uni@x', k: 'uni@x|c|2025-03-10', up: '1' } },
    ]);
    expect(toItems(lec('1', '09:30'), uni)[0].color).toBe('basil');
    expect(toItems(lec('1', '09:30'), { ...uni, color: '' })[0].color).toBeUndefined();
    expect(toItems(ev('s', '2025-03-10', '09:00', '13:00', { colorId: '3' }), work)[0].color).toBeUndefined();
  });
  it('find the nearest of the 11 event colours', () => {
    expect(['#dc2127', '#16a765', '#9fc6e7', '#c2c2c2', '#00f', 'red', ''].map(nearColor)).toEqual(['tomato', 'basil', 'lavender', 'graphite', 'blueberry', undefined, undefined]);
  });
  it('keep a colour you picked when the event changes in Google', () => {
    const d = st([uni]);
    sync(d, [lec('1', '09:30', '3')], uni);
    d.items[0].color = 'tomato';
    sync(d, [lec('2', '10:00', '3')], uni);
    expect(d.items[0]).toMatchObject({ color: 'grape', end: '10:00 AM' });
    d.items = recolor(d.items, 'Statistics', 'tomato', true);
    sync(d, [lec('3', '10:30', '5')], uni);
    expect(d.items[0]).toMatchObject({ color: 'tomato', colorSet: true, end: '10:30 AM' });
  });
});

describe('dropCal and removeGcal', () => {
  it('take imported events out and keep your own', () => {
    const d = st([work, life]); d.items.push({ id: 50, type: 'activity', title: 'Gym', date: '2025-03-10' }); d.nextId = 51;
    sync(d, [ev('1', '2025-03-10', '09:00', '13:00')]);
    sync(d, [ev('m', '2025-03-10', '18:00', '19:00')], life);
    dropCal(d, 'work@x');
    expect(d.items.map((i) => i.title)).toEqual(['Gym', 'Shift m']);
    expect(d.gcal!.keys).toEqual(['me@x|m|2025-03-10']);
    removeGcal(d);
    expect(d.items.map((i) => i.title)).toEqual(['Gym']);
    expect(d.gcal).toBeNull();
  });
});

describe('your week', () => {
  it('names the events from Google on the day screen', () => {
    const d = st();
    sync(d, [ev('1', '2025-03-10', '09:00', '13:00'), ev('2', '2025-03-10', '18:00', '20:00', { summary: 'Shift 1' })]);
    d.items.push({ id: 9, type: 'activity', title: 'Gym', date: '2025-03-10' });
    expect(gcalLine(d, '2025-03-10')).toBe('From Google Calendar: Shift 1');
    expect(gcalLine(d, '2025-03-11')).toBe('');
  });
  it('keeps shifts from Google Calendar when set up finishes', () => {
    const d = st();
    sync(d, [ev('1', '2025-03-10', '09:00', '13:00')]);
    applySetup(d, { ...EMPTY_SETUP, name: 'Efua' }, '2025-03-10');
    expect(d.items.map((i) => i.title)).toEqual(['Shift 1']);
  });
});
