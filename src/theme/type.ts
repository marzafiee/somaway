// Line boxes for the app fonts. A line height below a font's ascent plus descent
// makes iOS and Android cut off the tops of capitals and the tails of g, j, p and y.
import type { TextStyle } from 'react-native';

/** Ascent plus descent as a share of the font size, from each font's hhea table. */
const BOX: [family: string, ratio: number][] = [
  ['Fraunces', (1956 + 510) / 2000],
  ['Rubik', (935 + 250) / 1000],
];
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

/** Underline drawn as a border under the text box, so it clears descenders. */
export const UNDERLINE = { width: 1.5, gap: 2 } as const;
