import { describe, expect, it } from '@jest/globals';
import { dialPick, soonT, tparts, tpOut } from '../time';

// A point on the dial, `deg` clockwise from 12, `dist` from the centre
const pt = (deg: number, dist: number): [number, number] => { const a = (deg * Math.PI) / 180; return [dist * Math.sin(a), -dist * Math.cos(a)]; };
const R = 94;

describe('the clock dial', () => {
  it('picks the hour nearest the finger', () => {
    expect(dialPick(...pt(90, R), 'h', false, R)).toBe(3);
    expect(dialPick(...pt(0, R), 'h', false, R)).toBe(12);
    expect(dialPick(...pt(100, 60), 'h', true, R)).toBe(3);
  });
  it('gives 5 minute steps for a tap on a number', () => {
    expect(dialPick(...pt(90, R), 'm', false, R)).toBe(15);
    expect(dialPick(...pt(96, R), 'm', false, R)).toBe(15);
    expect(dialPick(...pt(0, R), 'm', false, R)).toBe(0);
  });
  it('gives any minute for a drag or a tap between the numbers', () => {
    expect(dialPick(...pt(96, R), 'm', true, R)).toBe(16);
    expect(dialPick(...pt(42, 60), 'm', false, R)).toBe(7);
    expect(dialPick(...pt(354, R), 'm', true, R)).toBe(59);
  });
  it('ignores the middle of the dial', () => {
    expect(dialPick(5, 5, 'm', true, R)).toBeNull();
  });
  it('keeps odd minutes when a time goes in and out', () => {
    expect(tpOut(4, 7, 'PM')).toBe('4:07 PM');
    expect(tparts('4:07 PM')).toEqual({ h: 4, m: 7, ap: 'PM' });
  });
});

describe('near-now times', () => {
  it('offers 5 minutes from now, to the minute', () => {
    expect(soonT(new Date(2026, 11, 10, 16, 31))).toBe('4:36 PM');
    expect(soonT(new Date(2026, 11, 10, 11, 58))).toBe('12:03 PM');
    expect(soonT(new Date(2026, 11, 10, 9, 0), 1)).toBe('9:01 AM');
  });
  it('offers nothing when 5 minutes from now is tomorrow', () => {
    expect(soonT(new Date(2026, 11, 10, 23, 56))).toBeNull();
    expect(soonT(new Date(2026, 11, 10, 23, 54))).toBe('11:59 PM');
  });
});
