import { describe, expect, it } from '@jest/globals';
import { clsSum, dayList, durHint, preLabel, rangeErr, tparts, tpGuess, tpOut, tpRead, tpTypedAP } from '../time';

describe('time picker', () => {
  it('splits a time into hour, minutes and AM or PM', () => {
    expect(tparts('4:30 PM')).toEqual({ h: 4, m: 30, ap: 'PM' });
    expect(tparts('12:00 AM')).toEqual({ h: 12, m: 0, ap: 'AM' });
    expect(tparts('12:15 PM')).toEqual({ h: 12, m: 15, ap: 'PM' });
    expect(tparts('')).toEqual({ h: null, m: null, ap: null });
    expect(tpOut(7, 5, 'AM')).toBe('7:05 AM');
  });

  it('guesses morning for 7 to 11 and afternoon for the rest', () => {
    expect(tpGuess(7, 0)).toBe('AM');
    expect(tpGuess(11, 30)).toBe('AM');
    expect(tpGuess(12, 0)).toBe('PM');
    expect(tpGuess(4, 0)).toBe('PM');
  });

  it('picks the end time that comes soonest after the start', () => {
    expect(tpGuess(4, 30, '12:00 PM')).toBe('PM');
    expect(tpGuess(11, 0, '8:00 AM')).toBe('AM');
    expect(tpGuess(2, 0, '10:00 PM')).toBe('AM');
    expect(tpGuess(6, 0, '10:00 PM')).toBe('AM');
  });

  it('reads typed times with clear messages', () => {
    expect(tpRead('', '', null)).toEqual({ h: null });
    expect(tpRead('', '30', null)).toEqual({ err: 'Type an hour' });
    expect(tpRead('25', '', null)).toEqual({ err: 'Hours go from 1 to 12' });
    expect(tpRead('7', '75', null)).toEqual({ err: 'Minutes go from 00 to 59' });
    expect(tpRead('-1', '', null)).toEqual({ err: 'Hours go from 1 to 12' });
    expect(tpRead('abc', '', null)).toEqual({ err: 'Hours go from 1 to 12' });
    expect(tpRead('7.5', '', null)).toEqual({ err: 'Hours go from 1 to 12' });
    expect(tpRead('7', '-5', null)).toEqual({ err: 'Minutes go from 00 to 59' });
    expect(tpRead('7', 'x', null)).toEqual({ err: 'Minutes go from 00 to 59' });
    expect(tpRead('0', '15', null)).toEqual({ h: 12, m: 15, ap: 'AM' });
    expect(tpRead('16', '30', 'AM')).toEqual({ h: 4, m: 30, ap: 'PM' });
    expect(tpRead('8', '', null)).toEqual({ h: 8, m: 0, ap: 'AM' });
    expect(tpRead('8', '', 'PM')).toEqual({ h: 8, m: 0, ap: 'PM' });
    expect(tpRead('5', '', null, '12:00 PM')).toEqual({ h: 5, m: 0, ap: 'PM' });
  });

  it('settles AM or PM from 24 hour typing', () => {
    expect(tpTypedAP('0')).toBe('AM');
    expect(tpTypedAP('18')).toBe('PM');
    expect(tpTypedAP('9')).toBeNull();
    expect(tpTypedAP('')).toBeNull();
  });

  it('shortens quick time labels', () => {
    expect(preLabel('7:00 AM')).toBe('7 AM');
    expect(preLabel('4:30 PM')).toBe('4:30 PM');
  });
});

describe('start and end hints', () => {
  it('says how long it is', () => {
    expect(durHint('12:00 PM', '4:30 PM', 'each shift')).toEqual({ text: '4h 30m each shift', warn: false });
    expect(durHint('8:00 AM', '11:00 AM', 'of classes a day')).toEqual({ text: '3h of classes a day', warn: false });
  });
  it('notices night shifts and long stretches', () => {
    expect(durHint('10:00 PM', '6:00 AM', 'each shift')!.text).toBe('8h each shift, ending the next day');
    expect(durHint('8:00 AM', '9:00 PM')!.text).toBe('13h. Check AM and PM.');
  });
  it('warns when it ends when it starts', () => {
    expect(durHint('9:00 AM', '9:00 AM')).toEqual({ text: 'It ends when it starts. Pick a different end time.', warn: true });
    expect(durHint('', '9:00 AM')).toBeNull();
  });
  it('asks for what is missing', () => {
    expect(rangeErr('', '4:30 PM', 'your shift')).toBe('Pick when your shift starts and ends');
    expect(rangeErr('8:00 AM', '', 'your classes')).toBe('Pick when your classes start and end');
    expect(rangeErr('8:00 AM', '8:00 AM', 'your shift')).toBe('Pick an end time after the start');
    expect(rangeErr('8:00 AM', '9:00 AM', 'your shift')).toBe('');
  });
});

describe('class summary', () => {
  it('joins runs of days', () => {
    expect(dayList(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'])).toBe('Mon–Fri');
    expect(dayList(['Wed', 'Mon'])).toBe('Mon, Wed');
    expect(clsSum({ days: ['Mon', 'Tue', 'Wed'], start: '8:00 AM', end: '11:00 AM' })).toBe('Mon–Wed · 8:00–11:00 AM');
    expect(clsSum(null)).toBe('None added');
  });
});
