import { describe, expect, it } from '@jest/globals';
import { addDays, andJ, dayDiff, dLabel, durM, fmtH, fromKey, tkey, wdOf, weekIsos, wkOf, wkRange } from '../dates';

describe('calendar dates', () => {
  it('adds days across a month end', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30');
  });

  it('starts the week on Monday', () => {
    expect(wdOf('2026-11-22')).toBe('Sun');
    expect(wkOf('2026-11-22')).toBe('2026-11-16');
    expect(wkOf('2026-11-25')).toBe('2026-11-23');
    expect(weekIsos('2026-11-23')).toEqual(['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29']);
  });

  it('counts whole days between two dates', () => {
    expect(dayDiff('2026-11-22', '2026-11-25')).toBe(3);
    expect(dayDiff('2026-11-25', '2026-11-22')).toBe(-3);
  });

  it('labels days and weeks', () => {
    expect(dLabel('2026-11-25')).toBe('Wed 25 Nov');
    expect(wkRange('2026-11-23')).toBe('23–29 Nov');
    expect(wkRange('2026-11-30')).toBe('30 Nov–6 Dec');
  });
});

describe('clock times', () => {
  it('reads the formats students type', () => {
    expect(tkey('7:30 AM')).toBe(450);
    expect(tkey('12:00 PM')).toBe(720);
    expect(tkey('12:15 AM')).toBe(15);
    expect(tkey('19:30')).toBe(1170);
    expect(tkey('nonsense')).toBeNull();
  });

  it('treats a bare 1 to 7 as the afternoon', () => {
    expect(tkey('6:00')).toBe(18 * 60);
    expect(tkey('8:00')).toBe(8 * 60);
  });

  it('writes minutes back as a clock', () => {
    expect(fromKey(450)).toBe('7:30 AM');
    expect(fromKey(1170)).toBe('7:30 PM');
    expect(fromKey(0)).toBe('12:00 AM');
  });

  it('measures shifts, including ones past midnight', () => {
    expect(durM('12:00 PM', '4:30 PM')).toBe(270);
    expect(durM('10:00 PM', '2:00 AM')).toBe(240);
    expect(durM(undefined, '4:30 PM')).toBeNull();
  });
});

describe('text helpers', () => {
  it('formats hours', () => {
    expect(fmtH(2)).toBe('2h');
    expect(fmtH(4.5)).toBe('4h 30m');
    expect(fmtH(0.25)).toBe('15m');
    expect(fmtH(1.999)).toBe('2h');
  });

  it('joins names in plain English', () => {
    expect(andJ([])).toBe('');
    expect(andJ(['Ama'])).toBe('Ama');
    expect(andJ(['Ama', 'Kofi', 'Esi'])).toBe('Ama, Kofi and Esi');
  });
});
