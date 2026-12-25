import { describe, expect, it } from '@jest/globals';
import { colorsFor, contrast, mix, THEMES } from '../../theme/build';
import { autoColor, COLORS, colorOf, FILL_DARK, FILL_LIGHT, GCOLOR, inkFor, isColor } from '../colors';
import type { ClassColor, Item } from '../types';

const HEX = /^#[0-9A-F]{6}$/;
let id = 0;
const cls = (title: string, color?: ClassColor): Item => ({ id: ++id, type: 'other', title, date: '2026-03-02', repeat: true, color });

describe('the colour list', () => {
  it('has Google\'s 11 colours once each, with plain hex inks', () => {
    expect(new Set(COLORS.map((c) => c.key)).size).toBe(11);
    COLORS.forEach((c) => { expect(c.light).toMatch(HEX); expect(c.dark).toMatch(HEX); });
  });
  it('maps every Google colorId to a different colour', () => {
    expect(Object.keys(GCOLOR).sort((a, b) => +a - +b)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']);
    expect(new Set(Object.values(GCOLOR)).size).toBe(11);
    expect(GCOLOR['7']).toBe('peacock');
    expect(GCOLOR['11']).toBe('tomato');
  });
  it('knows its own keys only', () => {
    expect(isColor('sage')).toBe(true);
    expect(isColor('teal')).toBe(false);
    expect(isColor(undefined)).toBe(false);
  });
});

describe('picking a colour for a new class', () => {
  it('starts with peacock, then the next colour nobody uses', () => {
    expect(autoColor([], 'Statistics')).toBe('peacock');
    expect(autoColor([cls('Statistics', 'peacock'), cls('HCI', 'sage')], 'Writing')).toBe('tangerine');
    expect(autoColor([cls('Statistics', 'sage')], 'HCI')).toBe('peacock');
  });
  it('gives a class the colour its course already has, whatever the case or spacing', () => {
    expect(autoColor([cls('HCI', 'grape'), cls('Writing', 'peacock')], '  hci ')).toBe('grape');
  });
  it('counts a course once however many days it has', () => {
    const items = [cls('Stats', 'peacock'), cls('Stats', 'peacock'), cls('Stats', 'peacock')];
    expect(autoColor(items, 'HCI')).toBe('sage');
  });
  it('ignores items without a colour and colours it does not know', () => {
    expect(autoColor([cls('Gym'), cls('Old', 'teal' as ClassColor)], 'HCI')).toBe('peacock');
  });
  it('never picks graphite, and reuses the least used colour once all 10 are taken', () => {
    const keys = COLORS.map((c) => c.key).filter((k) => k !== 'graphite');
    const all = keys.map((k, n) => cls(`Course ${n}`, k));
    expect(autoColor(all, 'New')).toBe('peacock');
    expect(autoColor([...all, cls('Extra', 'peacock'), cls('More', 'sage')], 'New')).toBe('tangerine');
    expect(autoColor([cls('Grey', 'graphite')], 'New')).toBe('peacock');
  });
});

describe('the colour an item is drawn in', () => {
  it('is its own colour, or nothing so the category ink stays', () => {
    const s = { items: [] };
    expect(colorOf(s, cls('HCI', 'sage'))).toBe('sage');
    expect(colorOf(s, cls('Shift'))).toBeUndefined();
    expect(colorOf(s, cls('Old', 'teal' as ClassColor))).toBeUndefined();
  });
});

describe('inks on every theme', () => {
  it('uses the light or dark ink and mixes the fill toward the card', () => {
    expect(inkFor('peacock', { dark: false, surface: '#FFFFFF' })).toEqual({ ink: '#0277BD', fill: mix('#0277BD', '#FFFFFF', FILL_LIGHT) });
    expect(inkFor('peacock', { dark: true, surface: '#141F32' })).toEqual({ ink: '#5CCFE6', fill: mix('#5CCFE6', '#141F32', FILL_DARK) });
  });
  for (const t of THEMES) for (const dark of [false, true]) {
    const C = colorsFor(t.id, dark);
    it(`${t.name} ${dark ? 'dark' : 'light'}: edges show (3:1) and text on the fill reads (4.5:1)`, () => {
      for (const c of COLORS) {
        const { ink, fill } = inkFor(c.key, C);
        expect(`${c.name} on card ${contrast(ink, C.surface).toFixed(2)}`).toMatch(/ ([3-9]|\d{2,})\./);
        expect(`${c.name} on background ${contrast(ink, C.bg).toFixed(2)}`).toMatch(/ ([3-9]|\d{2,})\./);
        expect(`text on ${c.name} ${contrast(C.text, fill).toFixed(2)}`).toMatch(/ (4\.[5-9]|[5-9]\.|\d{2,}\.)/);
      }
    });
  }
});
