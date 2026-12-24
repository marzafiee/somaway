// Line boxes for the app fonts. A line height below a font's ascent plus descent
// makes iOS and Android cut off the tops of capitals and the tails of g, j, p and y.
import type { TextStyle } from 'react-native';

/** Ascent and descent from each font's hhea table, in font units. Both platforms size a line from these. */
export const FONT_METRICS = {
  Fraunces: { upm: 2000, ascent: 1956, descent: 510 },
  Rubik: { upm: 1000, ascent: 935, descent: 250 },
} as const;
/** Ascent plus descent as a share of the font size. */
const BOX = Object.entries(FONT_METRICS).map(([family, m]) => [family, (m.ascent + m.descent) / m.upm] as const);
/** For system fonts and anything else we have not measured. */
const FALLBACK_BOX = 1.25;

/** The smallest line height that fits the whole glyph box of a font at this size. */
export function minLine(fontSize: number, fontFamily?: string): number {
  const hit = fontFamily ? BOX.find(([name]) => fontFamily.startsWith(name)) : undefined;
  return Math.ceil(fontSize * (hit ? hit[1] : FALLBACK_BOX));
}

/** Raises a line height that is too small for its font size. Styles without a line height are left alone. */
export function fitLine(style: TextStyle): TextStyle {
  const { fontSize, lineHeight, fontFamily } = style;
  if (fontSize == null || lineHeight == null) return style;
  const min = minLine(fontSize, fontFamily);
  return lineHeight >= min ? style : { ...style, lineHeight: min };
}

/** A text style at k times its size. The line height and letter spacing change with the font size. */
export function scaled(style: TextStyle, k: number): TextStyle {
  const { fontSize, lineHeight, letterSpacing } = style;
  if (k === 1 || fontSize == null) return style;
  const by = (n: number) => Math.round(n * k * 100) / 100;
  return {
    ...style,
    fontSize: by(fontSize),
    ...(lineHeight != null ? { lineHeight: by(lineHeight) } : null),
    ...(letterSpacing != null ? { letterSpacing: by(letterSpacing) } : null),
  };
}

/** Underline drawn as a border under the text box, so it clears descenders. */
export const UNDERLINE = { width: 1.5, gap: 2 } as const;
