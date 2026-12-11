import { describe, expect, it } from '@jest/globals';
import { fitLine, minLine } from '../type';

describe('line heights', () => {
  it('fits the whole glyph box of each app font', () => {
    expect(minLine(36, 'Fraunces_500Medium')).toBe(45);
    expect(minLine(35, 'Rubik_500Medium')).toBe(42);
    expect(minLine(15, 'Rubik_400Regular')).toBe(18);
    expect(minLine(20)).toBe(25);
  });

  it('raises a line height that would clip the text', () => {
    expect(fitLine({ fontFamily: 'Fraunces_500Medium', fontSize: 50, lineHeight: 52 }).lineHeight).toBe(62);
    expect(fitLine({ fontFamily: 'Rubik_500Medium', fontSize: 17, lineHeight: 20 }).lineHeight).toBe(21);
  });

  it('keeps line heights that already fit', () => {
    const roomy = { fontFamily: 'Rubik_400Regular', fontSize: 15, lineHeight: 21 };
    expect(fitLine(roomy)).toBe(roomy);
    const noLine = { fontFamily: 'Rubik_400Regular', fontSize: 15 };
    expect(fitLine(noLine)).toBe(noLine);
  });
});
