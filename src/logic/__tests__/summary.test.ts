import { describe, expect, it } from '@jest/globals';
import { summary, summaryText, sumDays, SUM_START } from '../summary';
import { demoState } from '../state';

describe('the counsellor summary', () => {
  it('covers two or four weeks up to today', () => {
    const s = demoState('sun');
    expect(sumDays(s, 2).length).toBe(14);
    expect(summary(s, 2, SUM_START).meta).toBe('SomaWay summary · 9 Nov to 22 Nov 2026');
    expect(summary(s, 4, SUM_START).title).toBe("Efua's last four weeks");
  });
  it('writes each row from what she logged', () => {
    const m = summary(demoState('sun'), 2, SUM_START), t = (k: string) => m.rows.find((r) => r.k === k)?.t;
    expect(t('sleep')).toBe('Average 6h 50m a day, goal 7h. Under goal on 7 of 14 days, mostly shift days.');
    expect(t('energy')).toBe('Low or Empty on 3 of 13 check-in days.');
    expect(t('busy')).toBe('Wed 18 Nov: class, a shift and Statistics assignment 3 due at 5:00 PM. Slept 5h 18m before it.');
    expect(m.rows.find((r) => r.k === 'sleep')?.bars?.length).toBe(14);
  });
  it('keeps notes out unless she ticks them', () => {
    const s = demoState('sun');
    expect(summaryText(summary(s, 2, SUM_START))).not.toContain('Long shift, then the quiz.');
    expect(summaryText(summary(s, 2, { ...SUM_START, notes: true }))).toContain('"Long shift, then the quiz." (Wed 18 Nov)');
  });
  it('only has what she picked', () => {
    const m = summary(demoState('sun'), 2, { sleep: false, energy: true, words: false, busy: false, helped: false, notes: false });
    expect(m.rows.map((r) => r.k)).toEqual(['energy']);
    expect(summaryText(m)).not.toMatch(/—|streak|in a row|missed/i);
  });
  it('uses "Your" when there is no name', () => {
    const s = demoState('sun');
    s.name = '';
    expect(summary(s, 2, SUM_START).title).toBe('Your last two weeks');
  });
});
