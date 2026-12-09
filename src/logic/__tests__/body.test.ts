import { describe, expect, it } from '@jest/globals';
import { gridSummary, lwRows, makeSug } from '../body';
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
