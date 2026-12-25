import { describe, expect, it } from '@jest/globals';
import { dayName, dayWord, feelSub, lastLine, pastSub, pastToast, pillLabel, quickToast, timeSub, whichDays, withEnergy, withNap } from '../checkin';
import { demoState } from '../state';
import { TIPS } from '../content';

const ti = '2026-11-23'; // demo Monday

describe('the day pill', () => {
  it('says Today, Yesterday or the short day', () => {
    expect(pillLabel(ti, null)).toBe('Today');
    expect(pillLabel(ti, ti)).toBe('Today');
    expect(pillLabel(ti, '2026-11-22')).toBe('Yesterday');
    expect(pillLabel(ti, '2026-11-19')).toBe('Thu 19');
  });
  it('names the day in the card title', () => {
    expect(dayWord(ti, '2026-11-22')).toBe('yesterday');
    expect(dayWord(ti, '2026-11-19')).toBe('Thursday');
    expect(dayWord(ti, '2026-11-12')).toBe('Thu 12 Nov');
    expect(dayName(ti, '2026-11-22')).toBe('Sunday');
  });
  it('lists six days a page in Which day?', () => {
    expect(whichDays(ti, 0)).toEqual(['2026-11-21', '2026-11-20', '2026-11-19', '2026-11-18', '2026-11-17', '2026-11-16']);
    expect(whichDays(ti, 1)[0]).toBe('2026-11-15');
  });
});

describe('one tap on a past day', () => {
  it('saves energy for an empty day', () => {
    const b = withEnergy(null, 3);
    expect(b.en).toBe(3);
    expect(b.ent?.length).toBe(1);
    expect(pastToast(ti, '2026-11-22', 3, false)).toBe('Saved for Sunday · Good');
  });
  it('changes the last check-in and keeps sleep, tags and the others', () => {
    const s = demoState('tue'), b0 = s.bodyLog['2026-11-23'];
    const b = withEnergy(b0, 4);
    expect(b.en).toBe(4);
    expect(b.sl).toBe(b0.sl);
    expect(b.tg).toEqual(['Headache']);
    expect(b.ent?.length).toBe(1);
    expect(b0.en).toBe(1); // the old day is not changed in place
    expect(pastToast('2026-11-24', '2026-11-23', 4, true)).toBe('Changed for Monday · Full');
  });
  it('keeps a sleep-only day and adds the energy', () => {
    const b = withEnergy({ sl: 7, en: null, tg: [], fw: [], ent: [] }, 1);
    expect(b).toMatchObject({ sl: 7, en: 1 });
  });
  it('writes plain lines with no streak words', () => {
    const lines = [pastSub('2026-11-22', null), pastSub('2026-11-22', withEnergy(null, 4)), feelSub(null), feelSub(withEnergy(null, 0)), pastToast(ti, '2026-11-02', 2, false)];
    expect(lines).toEqual(['Sun 22 Nov. One tap saves it.', 'Sun 22 Nov. You saved Full. Tap to change it.', 'One tap saves it. You can add more later.', 'You saved Empty. Tap to change it.', 'Saved for Mon 2 Nov · Half']);
    lines.forEach((l) => expect(l).not.toMatch(/missed|in a row|streak|—/i));
  });
});

describe('quick check-in', () => {
  it('says what happened', () => {
    expect(quickToast('new', 3)).toBe('Checked in · Good');
    expect(quickToast('changed', 1)).toBe('Energy changed to Low');
    expect(quickToast('same', 2)).toBe('Still Half. Saved.');
    expect(quickToast('added', 0)).toBe('Check-in added · Empty');
  });
  it('says when the forecast for today changes', () => {
    expect(quickToast('new', 3, 'Clear', 'Cloudy')).toBe('Checked in · Good. Today went from Clear to Cloudy');
    expect(quickToast('new', 3, 'Clear', 'Clear')).toBe('Checked in · Good');
  });
  it('adds a nap to the night', () => {
    expect(withNap(5 + 40 / 60, 30)).toBe(370);
    expect(withNap(7, null)).toBe(420);
  });
  it('says when you last checked in and what to tap', () => {
    expect(lastLine(3, '1:30 PM')).toBe('Your last check-in was Good, at 1:30 PM. Tap a battery if it changed.');
    expect(lastLine(1, '')).toBe('Your last check-in was Low. Tap a battery if it changed.');
  });
});

describe('the check-in time row', () => {
  it('says Now on a new check-in until you change the time', () => {
    expect(timeSub(true, false)).toBe('Now · Tap to change');
    expect(timeSub(true, true)).toBe('Tap to change');
  });
  it('asks you to tap when you edit a saved check-in', () => {
    expect(timeSub(false, false)).toBe('Tap to change');
    expect(timeSub(false, true)).toBe('Tap to change');
  });
  it('has no dashes', () => {
    [timeSub(true, false), timeSub(false, false), lastLine(3, '1:30 PM')].forEach((l) => expect(l).not.toMatch(/—/));
  });
});

describe('the earlier-day tip', () => {
  it('follows the day pill and has no guilt words', () => {
    const tip = TIPS.find((x) => x.id === 'missed');
    expect(tip?.t).toBe('Add an earlier day');
    expect(tip?.go).toBe('/home?tab=today&ci=y');
    expect(JSON.stringify(tip)).not.toMatch(/missed a|in a row|streak|—/i);
  });
});
