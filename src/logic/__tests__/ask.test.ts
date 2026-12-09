import { describe, expect, it } from '@jest/globals';
import { buildMsg, initials, nth, waNumber } from '../ask';
import { demoState } from '../state';
import type { AskKind } from '../types';

const WED = '2026-11-25';

describe('messages to a supervisor', () => {
  const s = demoState('sun');
  const sup = s.sups[0];

  it('drafts a shift swap request', () => {
    expect(buildMsg(s, { iso: WED, kind: 'request', ask: 'swap', other: '', offer: false, sup })).toBe(
      "Hi Mrs. Boateng, it's Sena. Wednesday 25 Nov is a heavy school day for me. Could I swap my 12:00–4:30 PM shift to another day this week? Thank you.",
    );
  });

  it('asks for a shorter shift and offers to make up the hours', () => {
    expect(buildMsg(s, { iso: WED, kind: 'request', ask: 'short', other: '', offer: true, sup })).toBe(
      "Hi Mrs. Boateng, it's Sena. Wednesday 25 Nov is a heavy school day for me. Could I do a shorter shift that day, finishing at 2:30? I'm happy to make up the hours another day. Thank you.",
    );
  });

  it('names what is due only when the student chooses to', () => {
    const base = { iso: WED, kind: 'headsup' as const, ask: 'swap' as AskKind, other: '', offer: false, sup };
    expect(buildMsg(s, { ...base, due: true })).toContain('My Statistics quiz is that day.');
    expect(buildMsg(s, base)).not.toContain('quiz');
  });

  it('never shares sleep, energy or feelings', () => {
    const asks: AskKind[] = ['swap', 'short', 'light', 'other'];
    for (const kind of ['request', 'headsup'] as const) {
      for (const ask of asks) {
        for (const due of [true, false]) {
          const msg = buildMsg(s, { iso: WED, kind, ask, other: '', offer: true, due, sup }).toLowerCase();
          expect(msg).not.toMatch(/sleep|energy|tired|stress|headache|feel|mood/);
        }
      }
    }
  });
});

describe('helpers', () => {
  it('makes initials, keeping a title', () => {
    expect(initials('Mrs. Boateng')).toBe('MB');
    expect(initials('Ama Owusu')).toBe('AO');
    expect(initials('kofi')).toBe('K');
  });

  it('turns Ghana numbers into WhatsApp numbers', () => {
    expect(waNumber('024 123 4567')).toBe('233241234567');
    expect(waNumber('+233 24 123 4567')).toBe('233241234567');
    expect(waNumber('00233241234567')).toBe('233241234567');
    expect(waNumber('')).toBe('');
  });

  it('writes ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 112].map(nth)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '112th']);
  });
});
