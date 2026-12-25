import { describe, expect, it } from '@jest/globals';
import { FONT_METRICS, fitLine, minLine, scaled } from '../type';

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

describe('scaled text', () => {
  it('changes the size, line height and letter spacing together', () => {
    const h1 = { fontFamily: 'Fraunces_500Medium', fontSize: 36, lineHeight: 45, letterSpacing: -1.98, color: '#132139' };
    expect(scaled(h1, 0.5)).toEqual({ fontFamily: 'Fraunces_500Medium', fontSize: 18, lineHeight: 22.5, letterSpacing: -0.99, color: '#132139' });
    expect(scaled({ fontSize: 15 }, 0.9)).toEqual({ fontSize: 13.5 });
  });

  it('leaves the style alone at full size or without a font size', () => {
    const t = { fontSize: 15, lineHeight: 21 };
    expect(scaled(t, 1)).toBe(t);
    const noSize = { color: '#132139' };
    expect(scaled(noSize, 0.8)).toBe(noSize);
  });
});

/* Serif headings on Android. React Native sizes a line like CSS: the leading (line height minus ascent
   and descent) is split in half above and below the text, and the text view ends at the last line's
   descent. A line height below the font's box gives a negative leading, which eats into the descent
   and cuts off the tails of p and y. */
const FR = FONT_METRICS.Fraunces;
/** How deep the tails of p and y go in Fraunces, in font units */
const TAIL = 466;
/** Pixels below the baseline where the text view ends. px is screen density times the system font scale. */
function bottomPx(fontSize: number, lineHeight: number, px: number) {
  const size = fontSize * px;
  const ascent = Math.round((FR.ascent / FR.upm) * size), descent = Math.round((FR.descent / FR.upm) * size);
  const leading = Math.round(lineHeight * px) - (ascent + descent);
  return descent + Math.floor(leading / 2);
}
const tailPx = (fontSize: number, px: number) => Math.ceil((TAIL / FR.upm) * fontSize * px);

describe('serif headings', () => {
  it('cut off the tails at the v1.1.0 page title line height', () => {
    expect(bottomPx(36, 37, 3)).toBeLessThan(tailPx(36, 3));
    expect(bottomPx(50, 52, 3)).toBeLessThan(tailPx(50, 3));
  });

  it('keep the tails of p and y at every heading size, screen density and font scale', () => {
    for (let size = 20; size <= 60; size++) {
      for (const density of [1.5, 2, 2.625, 3, 3.5]) {
        for (const scale of [1, 1.15, 1.3, 2]) {
          const px = density * scale;
          expect(bottomPx(size, minLine(size, 'Fraunces_500Medium'), px)).toBeGreaterThanOrEqual(tailPx(size, px));
        }
      }
    }
  });
});
