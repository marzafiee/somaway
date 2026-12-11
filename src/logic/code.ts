// Friend codes. Your code holds a link with your username and nothing else, and is drawn the SomaWay way:
// round dots, corner eyes in your theme colour and a clear circle in the middle for your picture,
// like a Snapcode. Pure, so it can be tested without React Native.
import { create } from 'qrcode';
import { contrast } from '../theme/build';
import { cleanUname } from './profile';

/** What your code holds: a link that opens an add-friend card for you */
export function addLink(u: string) { return `somaway://add/${cleanUname(u)}`; }
/** A username as typed or opened, lowercase and without the @. '' when it has other characters or is too long. */
export function validUname(t: string) {
  const u = (t || '').trim().replace(/^@/, '').toLowerCase();
  return /^[a-z0-9._]{1,24}$/.test(u) ? u : '';
}
/** The username in a scanned code or opened link. '' when it isn't a SomaWay add link or the username isn't valid. */
export function unameFromLink(data: string) {
  const m = /^somaway:\/\/\/?add\/([^/?#\s]+)\/?(?:[?#]\S*)?$/i.exec((data || '').trim());
  if (!m) return '';
  try { return validUname(decodeURIComponent(m[1])); } catch { return ''; }
}

/** A QR code as a grid of size x size squares. get() is truthy for a dark square. */
export interface Grid { size: number; get: (r: number, c: number) => number | boolean }
export interface CodeLook { ink: string; eye: string; bg: string }

/** Share of the code's width kept clear in the middle for your picture. The code uses the highest error
 *  correction (up to about 30% of it can be covered), and the hole covers about a tenth, so it still scans. */
export const HOLE = 0.3;
/** Blank squares around the code. The white card around it adds more. */
const QUIET = 2;
/** Dot radius, in squares. A little under half, so the dots don't touch. */
const DOT = 0.43;

/** The grid for a piece of text, with high error correction */
export function qrGrid(text: string): Grid {
  const m = create(text, { errorCorrectionLevel: 'H' }).modules;
  return { size: m.size, get: (r, c) => m.get(r, c) };
}

/** The three corner eyes (7 x 7) and the blank line around them */
const inEye = (r: number, c: number, n: number) => (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);
const f = (x: number) => String(Math.round(x * 100) / 100);

/** The SVG for a code: round dots, three eyes, and a clear circle in the middle.
 *  The eyes keep square corners and only their centres are soft: scanners find a code by its eyes,
 *  and fully rounded eyes failed our scan tests. */
export function codeXml(g: Grid, look: CodeLook) {
  const n = g.size, W = n + QUIET * 2, mid = W / 2, hole = (HOLE * W) / 2;
  let d = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!g.get(r, c) || inEye(r, c, n)) continue;
      const x = c + QUIET + 0.5, y = r + QUIET + 0.5;
      if (Math.hypot(x - mid, y - mid) < hole + 0.5) continue; // the middle stays clear for your picture
      d += `M${f(x - DOT)} ${f(y)}a${DOT} ${DOT} 0 1 0 ${f(DOT * 2)} 0a${DOT} ${DOT} 0 1 0 ${f(-DOT * 2)} 0z`;
    }
  }
  const eyes = [[0, 0], [0, n - 7], [n - 7, 0]].map(([r, c]) => {
    const x = c + QUIET, y = r + QUIET;
    return `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" fill="none" stroke="${look.eye}" stroke-width="1"/>`
      + `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="1" fill="${look.eye}"/>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${W}" fill="none"><rect width="${W}" height="${W}" fill="${look.bg}"/><path d="${d}" fill="${look.ink}"/>${eyes}</svg>`;
}

const isHex = (c: string) => /^#[0-9a-f]{6}$/i.test(c || '');
/** Dots in the theme's ink and eyes in its button colour, on white. A colour too light to scan falls back to navy. */
export function codeLook(ink: string, btn: string): CodeLook {
  const bg = '#FFFFFF';
  const dots = isHex(ink) && contrast(ink, bg) >= 7 ? ink : '#132139';
  const eye = isHex(btn) && contrast(btn, bg) >= 4.5 ? btn : dots;
  return { ink: dots, eye, bg };
}
