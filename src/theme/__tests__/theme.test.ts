import { describe, expect, it } from '@jest/globals';
import { colorsFor, contrast, gradProps, GROUPS, PALETTES, THEMES } from '../build';

const HEX = /^#[0-9A-F]{6}$/;

describe('themes', () => {
  it('has all 21 v7 themes, each in a known group', () => {
    expect(THEMES.length).toBe(21);
    const groups = GROUPS.map(([g]) => g);
    THEMES.forEach((t) => expect(groups).toContain(t.group));
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(21);
  });
  it('keeps the ids from the first app so saved themes still load', () => {
    const ids = PALETTES.map((p) => p.id);
    ['midnight', 'sage', 'mist', 'lavender', 'breeze', 'opensky', 'meadow', 'dusk', 'clay', 'sunset'].forEach((id) => expect(ids).toContain(id));
  });
  it('falls back to Midnight for an unknown id', () => {
    expect(colorsFor('nope', false).id).toBe('midnight');
  });
});

describe('colours', () => {
  for (const t of THEMES) for (const dark of [false, true]) {
    const C = colorsFor(t.id, dark), name = `${t.name} ${dark ? 'dark' : 'light'}`;
    it(`${name}: main colours are plain hex`, () => {
      [C.bg, C.text, C.muted, C.surface, C.border, C.primary, C.tab, C.sheet, ...Object.values(C.wx)].forEach((c) => expect(c).toMatch(HEX));
    });
    it(`${name}: text passes WCAG AA (4.5:1)`, () => {
      const pairs: [string, string, string][] = [
        ['text on background', C.text, C.bg], ['muted on background', C.muted, C.bg], ['text on cards', C.text, C.surface],
        ['muted on cards', C.muted, C.surface], ['muted on sheets', C.muted, C.sheet], ['button text', C.onPrimary, C.primary],
        ['tab labels', C.tabOff, C.tab], ['tint text', C.tintText, C.tint],
        ...(['Clear', 'Clearing', 'Cloudy', 'Stormy'] as const).map((w): [string, string, string] => [`${w} tile`, C.wxInk[w], C.wx[w]]),
      ];
      pairs.forEach(([what, a, b]) => expect(`${what} ${contrast(a, b).toFixed(2)}`).toMatch(/ (4\.[5-9]|[5-9]\.|\d{2,}\.)/));
    });
  }
});

describe('gradients', () => {
  it('turns css angles into start and end points', () => {
    const down = gradProps({ a: 180, c: ['#000000', '#FFFFFF'], s: [0, 1] });
    expect(down.start).toMatchObject({ x: 0.5, y: 0 });
    expect(Math.round(down.end.y * 100)).toBe(100);
    const right = gradProps({ a: 90, c: ['#000000', '#FFFFFF'], s: [0, 1] });
    expect(Math.round(right.end.x * 100)).toBe(100);
  });
});
