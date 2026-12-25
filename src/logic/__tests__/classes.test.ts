import { describe, expect, it } from '@jest/globals';
import { catOf, dayGrid, dayLineIn } from '../calview';
import { classesOn, courseKey, courses, courseSub, nextClass, recolor, weekMins } from '../classes';
import { breaksOn, remOpts, todayTips } from '../content';
import { base, clsH, dayLine, hours, hrsWhy, load, reasons, stormSub, timeline } from '../forecast';
import { defaults } from '../state';
import type { DemoDay, Item, State } from '../types';

const MON = '2026-11-23', WED = '2026-11-25', XMAS = '2026-12-25';
const stats: Omit<Item, 'id'> = { type: 'class', title: 'Statistics', date: MON, start: '8:00 AM', end: '9:30 AM', repeat: true, series: 1, color: 'peacock' };
const hci: Omit<Item, 'id'> = { type: 'class', title: 'HCI', date: MON, start: '10:00 AM', end: '11:30 AM', repeat: true, series: 2 };
const shift: Omit<Item, 'id'> = { type: 'shift', title: 'Campus Shop', date: MON, start: '12:00 PM', end: '4:30 PM' };
const quiz: Omit<Item, 'id'> = { type: 'deadline', title: 'Statistics quiz', date: MON, due: '6:00 PM' };

function withItems(...items: Omit<Item, 'id'>[]): State {
  return { ...defaults(), items: items.map((i, n) => ({ ...i, id: n + 1 })) };
}
const on = (day: DemoDay, s: State): State => ({ ...s, demo: true, demoDay: day });

describe('classes in the forecast', () => {
  it('count their own time in busy hours and leave the weather alone', () => {
    const s = withItems(stats, hci);
    expect(clsH(s, MON)).toBe(3);
    expect(hours(s, MON)).toBe(3);
    expect(load(s, MON)).toBe(0);
    expect(base(s, MON)).toBe('Clear');
    expect(base(withItems(stats, hci, shift), MON)).toBe(base(withItems(shift), MON));
    expect(hours(withItems(stats, shift), MON)).toBe(6);
    expect(hrsWhy(withItems(stats, hci, shift), MON)).toBe('Classes 3h, shift 4h 30m.');
  });

  it('take public holidays off when they repeat', () => {
    const s = withItems({ ...stats, date: '2026-12-04' }, { ...hci, date: XMAS, repeat: false });
    expect(classesOn(s, '2026-12-11').length).toBe(1);
    expect(classesOn(s, XMAS).map((i) => i.title)).toEqual(['HCI']);
    expect(dayLine(s, XMAS)).toBe('Christmas Day · HCI');
  });

  it('name one class in the day line and count two or more', () => {
    expect(dayLine(withItems(stats, shift), MON)).toBe('Statistics · Shift 12:00–4:30 PM');
    expect(dayLine(withItems(stats, hci, shift), MON)).toBe('2 classes · Shift 12:00–4:30 PM');
    expect(dayLineIn(withItems(stats, hci, shift, quiz), MON, ['school'])).toBe('2 classes · Statistics quiz 6:00 PM');
    expect(dayLineIn(withItems(stats, shift), MON, ['shift'])).toBe('Shift 12:00–4:30 PM');
  });

  it('read like the class times on the day screen', () => {
    expect(timeline(withItems(stats, shift), MON).map((r) => [r.time, r.label])).toEqual([['8:00 AM', 'Statistics until 9:30 AM'], ['12:00 PM', 'Campus Shop shift']]);
    const r = reasons(withItems(stats, hci, shift), MON);
    expect(r.find((x) => x.ic === 'swap')).toEqual({ ic: 'swap', t: 'Switches · 2', v: 'Class, then your shift.' });
    expect(reasons(withItems({ ...stats, start: '6:00 PM', end: '7:30 PM' }, shift), MON).find((x) => x.ic === 'swap')?.v).toBe('Your shift, then class.');
    expect(stormSub(withItems(stats, shift), MON)).toBe('6h busy, with class straight into a shift.');
  });

  it('count as school on the Week tab', () => {
    const s = withItems(stats, shift);
    expect(catOf(s.items[0])).toBe('school');
    expect(dayGrid(s, MON, ['school']).timed.map((b) => [b.title, b.type, b.cat, b.a, b.b])).toEqual([['Statistics', 'Class', 'school', 480, 570]]);
  });

  it('move the after class tip to the end of the last class', () => {
    expect(todayTips(withItems(stats, hci), MON)[1]).toMatchObject({ ev: 'class', at: 690 });
  });
});

describe('the step outside tip in a break', () => {
  const design = { ...hci, title: 'Design', start: '3:00 PM', end: '4:30 PM' };
  const tip = (s: State, now?: number) => todayTips(s, MON, now)[1];
  it('points at the next long break, then at the end of the last class', () => {
    const s = withItems(stats, design);
    expect(tip(s, 420)).toMatchObject({ t: 'Step outside in your break', sub: "You're free 9:30 AM to 3:00 PM. Daylight and a short walk help you feel more awake.", ev: 'break', at: 570, end: 900 });
    expect(tip(s, 14 * 60 + 40)).toMatchObject({ t: 'Step outside after class', ev: 'class', at: 990 });
    expect([tip(on('mon', s)).ev, tip(on('tue', s)).ev]).toEqual(['break', 'class']);
    expect(todayTips(withItems(shift), MON)[1]).toMatchObject({ t: 'Step outside for a bit', ev: 'day' });
  });

  it('counts a break from 2 hours, or the length she picks, and never across a shift', () => {
    const at = (start: string, x: Partial<State> = {}) => breaksOn({ ...withItems(stats, { ...design, start }), ...x }, MON);
    expect(at('11:30 AM')).toEqual([{ s: 570, e: 690 }]);
    expect(at('11:29 AM')).toEqual([]);
    expect(at('11:29 AM', { brk: 60 })).toEqual([{ s: 570, e: 689 }]);
    expect(at('3:00 PM', { brk: 0 })).toEqual([]);
    expect(breaksOn(withItems(stats, design, { ...shift, end: '2:00 PM' }), MON)).toEqual([]);
  });

  it('stays on the break her reminder is in', () => {
    const s = { ...withItems(stats, design), tipRem: { ['rest-' + MON]: '10:00 AM' } };
    expect(tip(s, 14 * 60 + 40)).toMatchObject({ ev: 'break', at: 570 });
    expect(tip({ ...s, tipRem: { ['rest-' + MON]: '5:00 PM' } }, 420)).toMatchObject({ ev: 'class', at: 990 });
  });

  it('offers only reminder times that leave room for a walk before the next class', () => {
    expect(remOpts(tip(withItems(stats, design), 420))).toMatchObject({ h: 'In your break', sub: 'Class ends at 9:30 AM. Your next one starts at 3:00 PM.' });
    const times = (start: string, brk: number) => remOpts(tip({ ...withItems(stats, { ...design, start }), brk }, 420)).opts.map((o) => `${o.l} ${o.t}`);
    expect(times('3:00 PM', 120)).toEqual(['When class ends 9:30 AM', '30 minutes after 10:00 AM', '1 hour after 10:30 AM']);
    expect(times('10:30 AM', 60)).toEqual(['When class ends 9:30 AM', '30 minutes after 10:00 AM']);
    expect(times('10:00 AM', 30)).toEqual(['When class ends 9:30 AM']);
  });
});

describe('courses', () => {
  const wed = { ...stats, date: WED, series: 1 };
  it('group classes by name and say when they are', () => {
    const s = withItems(stats, wed, hci, { ...hci, title: ' hci ', date: '2026-11-26', start: '2:00 PM', end: '3:00 PM' });
    const c = courses(s);
    expect(c.map((x) => [x.title, x.color, x.days, x.sub])).toEqual([
      ['HCI', undefined, ['Mon', 'Thu'], 'Mon 10:00–11:30 AM, Thu 2:00–3:00 PM'],
      ['Statistics', 'peacock', ['Mon', 'Wed'], 'Mon, Wed · 8:00–9:30 AM'],
    ]);
    expect(courseKey('  Data   Science ')).toBe('data science');
    expect(courseSub([{ ...stats, id: 1, start: undefined, end: undefined }])).toBe('Mon · All day');
  });

  it('add up the minutes in a week', () => {
    const s = withItems(stats, wed, hci);
    expect(weekMins(s, MON)).toBe(270);
    expect(weekMins(s, MON, 'statistics')).toBe(180);
    expect(weekMins(withItems({ ...stats, date: '2026-12-21' }), '2026-12-21')).toBe(90);
  });

  it('recolour every class of a course and nothing else', () => {
    const s = withItems(stats, wed, hci, quiz);
    expect(recolor(s.items, 'STATISTICS', 'tomato').map((i) => i.color)).toEqual(['tomato', 'tomato', undefined, undefined]);
  });
});

describe('the next class', () => {
  const tue = { ...stats, date: '2026-11-24' };
  it('is the class on now, or the next one today', () => {
    expect(nextClass(on('mon', withItems(stats, hci)))).toMatchObject({ iso: MON, now: false, t: 'Statistics at 8:00 AM', sub: 'Class · 8:00–9:30 AM' });
    expect(nextClass(on('tue', withItems(tue)))).toMatchObject({ now: true, t: 'Statistics now', sub: 'Class until 9:30 AM' });
  });

  it('looks ahead when today is done', () => {
    expect(nextClass(on('sun', withItems(stats)))?.t).toBe('Statistics tomorrow at 8:00 AM');
    expect(nextClass(on('sun', withItems({ ...stats, date: WED })))?.t).toBe('Statistics on Wednesday at 8:00 AM');
    expect(nextClass(on('tue', withItems(stats)))?.iso).toBe('2026-11-30');
  });

  it('says next Monday when the class is a week away', () => {
    expect(nextClass(on('mon', withItems({ ...stats, start: '6:00 AM', end: '7:00 AM' })))).toMatchObject({ iso: '2026-11-30', t: 'Statistics next Monday at 6:00 AM' });
    expect(nextClass(on('sun', withItems({ ...stats, date: '2026-11-22' })))?.t).toBe('Statistics next Sunday at 8:00 AM');
  });

  it('skips classes with no start time, and is null with no classes', () => {
    expect(nextClass(on('mon', withItems({ ...stats, start: undefined, end: undefined })))).toBe(null);
    expect(nextClass(on('mon', withItems(shift)))).toBe(null);
  });
});
