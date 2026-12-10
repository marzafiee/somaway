// The cloud buddy from the v7 prototype (bud74 and bud75): a small white cloud who naps on your tab,
// gives a tip when you tap him and leads the tour with a different pose for every step.
// Drawn as SVG strings, so the shapes match the prototype exactly.
import React from 'react';
import { SvgXml } from 'react-native-svg';

const INK = '#162540', LAV = '#8F86D6', PUR = '#6656AE', SUN = '#F2C14E', RAIN = '#7FBDE6', PINK = '#F4B6C2';

/* ---------- the buddy ---------- */
type Part = ['c', number, number, number] | ['r', number, number, number, number, number];
const CB: Part[] = [['c', -24, 6, 17], ['c', -2, -8, 24], ['c', 24, 3, 18], ['r', -41, 4, 83, 23, 11.5]];
function body(fill: string, g = 0) {
  let o = '';
  for (const t of CB) {
    if (t[0] === 'c') o += `<circle cx="${t[1]}" cy="${t[2]}" r="${t[3] + g}"/>`;
    else o += `<rect x="${t[1] - g}" y="${t[2] - g}" width="${t[3] + 2 * g}" height="${t[4] + 2 * g}" rx="${t[5] + g}"/>`;
  }
  return `<g fill="${fill}">${o}</g>`;
}
const ARMS: Record<string, string> = {
  walk: 'M-38 12q-22 6-36 -4M40 8q14-6 16-20', hello: 'M-40 12q-14 4-20-6M40 10q10 8 6 22', storm: 'M-40 6q-16 4-18 18M40 4q14-2 18 10',
  wave: 'M-40 12q-12 6-14 20M40 6q14-4 18-24', cheer: 'M-38 6q-12-6-18-24M38 4q12-6 18-24', down: 'M-40 12q-10 6-12 20M40 12q10 6 12 20',
  point_up: 'M-40 12q-10 6-12 20M38 0q10 -12 8 -30', point_ul: 'M-38 0q-10 -12 -8 -30M40 12q10 6 12 20',
  drape: 'M-30 25q-4 9 -1 17M24 25q4 9 1 17', hug: 'M-36 16q-8 16 8 22M36 16q8 16 -8 22', none: '',
};
const LEGS: Record<string, string> = { walk: 'M-12 26l-6 17h-6M10 26l7 16h6', stand: 'M-11 26l-2 17h-6M11 26l2 17h6', dangle: 'M-10 26l-3 14M10 26l3 14', kick: 'M36 16q16 -2 22 -22l5 -2M40 22q18 2 28 -12l5 0', none: '' };
export type Face = 'smile' | 'grin' | 'worried' | 'sad' | 'sleepy' | 'tired' | 'happy' | 'focus';
function face(f: Face, ink: string, cheek: string | null) {
  const e1 = [-9, 4], e2 = [5, 4], my = 10, cy = 11, cx1 = -17, cx2 = 13, mx = (e1[0] + e2[0]) / 2;
  const st = `stroke="${ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  const eyes = `<circle cx="${e1[0]}" cy="${e1[1]}" r="2.5" fill="${ink}"/><circle cx="${e2[0]}" cy="${e2[1]}" r="2.5" fill="${ink}"/>`;
  const brows = `<path d="M${e1[0] - 5} ${e1[1] - 5}l6-2.6M${e2[0] + 5} ${e2[1] - 5}l-6-2.6" ${st}/>`;
  let o = '';
  if (f === 'smile') o = eyes + `<path d="M${mx - 5} ${my}q5 5 10 0" ${st}/>`;
  else if (f === 'grin') o = eyes + `<path d="M${mx - 6} ${my - 1}q6 9 12 0z" fill="${ink}"/>`;
  else if (f === 'worried') o = brows + eyes + `<circle cx="${mx}" cy="${my + 2}" r="2.6" fill="${ink}"/>`;
  else if (f === 'sad') o = brows + eyes + `<path d="M${mx - 5} ${my + 3}q2.5-2.5 5 0t5 0" ${st}/>`;
  else if (f === 'sleepy') o = `<path d="M${e1[0] - 3} ${e1[1]}q3 3 6 0M${e2[0] - 3} ${e2[1]}q3 3 6 0" ${st}/><path d="M${mx - 3} ${my + 1}q3 2 6 0" ${st}/>`;
  else if (f === 'tired') o = `<path d="M${e1[0] - 3} ${e1[1]}h6M${e2[0] - 3} ${e2[1]}h6" ${st}/><path d="M${mx - 4} ${my + 2}h8" ${st}/>`;
  else if (f === 'happy') o = `<path d="M${e1[0] - 3} ${e1[1] + 1}q3 -4 6 0M${e2[0] - 3} ${e2[1] + 1}q3 -4 6 0" ${st}/><path d="M${mx - 6} ${my - 1}q6 9 12 0z" fill="${ink}"/>`;
  else if (f === 'focus') o = eyes + `<path d="M${mx - 4} ${my + 1}h8" ${st}/>`;
  if (cheek && !['worried', 'sad', 'focus', 'tired'].includes(f)) o += `<circle cx="${cx1}" cy="${cy}" r="3.2" fill="${cheek}"/><circle cx="${cx2}" cy="${cy}" r="3.2" fill="${cheek}"/>`;
  return o;
}
export interface BudOpts { x?: number; y?: number; s?: number; face?: Face; arms?: string; legs?: string; body?: string; line?: string; outline?: string; cheek?: string | null; rot?: number; flip?: boolean; back?: string; front?: string; storm?: boolean; halo?: boolean }
/** The buddy as an SVG group, centred on (x, y) */
export function bud(opts: BudOpts = {}) {
  const o = { x: 0, y: 0, s: 1, face: 'smile' as Face, arms: 'walk', legs: 'walk', body: '#FFFFFF', line: INK, outline: '#D9D2F3', cheek: null as string | null, rot: 0, flip: false, back: '', front: '', storm: false, halo: false, ...opts };
  const st = `stroke="${o.line}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  let back = o.back;
  if (o.storm) back += '<path transform="translate(-6 24)" d="M2 0L-9 18h8L-6 34L10 12H2L8 0z" fill="#F2C14E"/><path d="M10 32l-3 8M22 36l-3 8M34 32l-3 8M-30 30l-3 8" stroke="#7FBDE6" stroke-width="2.6" stroke-linecap="round" fill="none"/>';
  let g = `<g transform="translate(${o.x} ${o.y}) rotate(${o.rot}) scale(${o.flip ? -o.s : o.s} ${o.s})">` + back;
  if (o.halo) {
    const hs = 'stroke="#FFFFFF" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" fill="none"';
    if (LEGS[o.legs]) g += `<path d="${LEGS[o.legs]}" ${hs}/>`;
    if (ARMS[o.arms]) g += `<path d="${ARMS[o.arms]}" ${hs}/>`;
  }
  if (LEGS[o.legs]) g += `<path d="${LEGS[o.legs]}" ${st}/>`;
  if (ARMS[o.arms]) g += `<path d="${ARMS[o.arms]}" ${st}/>`;
  if (o.outline) g += body(o.outline, 2.6);
  g += body(o.body);
  g += face(o.face, INK, o.cheek || (o.body.toUpperCase() === '#FFFFFF' ? '#E6E0F7' : '#FFFFFF'));
  return g + o.front + '</g>';
}
export function budSvg(vb: string, inner: string) { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="none">${inner}</svg>`; }
export function zz(x: number, y: number, s = 1, c = LAV) { return `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0h8l-8 9h8M12 -14h6l-6 7h6" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`; }

/* ---------- props for the tour poses ---------- */
const st = (w = 3, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
const halo = (d: string, w = 7.5) => `<path d="${d}" stroke="#FFFFFF" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
const arm = (d: string) => halo(d) + `<path d="${d}" ${st()}/>`;
function bat(x: number, y: number, lv: number, col: string, s = 1) {
  let o = `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-13" y="-20" width="26" height="40" rx="6" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/><rect x="-5" y="-25" width="10" height="5" rx="2" fill="${INK}"/>`;
  for (let i = 0; i < lv; i++) o += `<rect x="-8" y="${11 - i * 9}" width="16" height="6" rx="2" fill="${col}"/>`;
  return o + '</g>';
}
function sun(x: number, y: number, r: number) {
  let o = `<g transform="translate(${x} ${y})">`;
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; o += `<path d="M${(Math.cos(a) * (r + 4)).toFixed(1)} ${(Math.sin(a) * (r + 4)).toFixed(1)}L${(Math.cos(a) * (r + 9)).toFixed(1)} ${(Math.sin(a) * (r + 9)).toFixed(1)}" ${st(2.6, SUN)}/>`; }
  return o + `<circle r="${r}" fill="${SUN}"/></g>`;
}
const spark = (x: number, y: number, s = 1, c = SUN) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -9C1 -2 2 -1 9 0C2 1 1 2 0 9C-1 2 -2 1 -9 0C-2 -1 -1 -2 0 -9Z" fill="${c}"/>`;
const heart = (x: number, y: number, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 8C-12 0-10-10-4-10C-1-10 0-7 0-6C0-7 1-10 4-10C10-10 12 0 0 8Z" fill="#E86A7E"/>`;
const drops = (pts: [number, number][]) => pts.map(([x, y]) => `<path d="M${x} ${y}l-3 8" ${st(2.6, RAIN)}/>`).join('');
const minicloud = (x: number, y: number, s: number, fill: string) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}"><circle cx="-14" cy="4" r="11"/><circle cx="0" cy="-5" r="15"/><circle cx="14" cy="3" r="11"/><rect x="-25" y="2" width="50" height="14" rx="7"/></g>`;

interface Pose { W: number; H: number; x: number; y: number; s: number; rot?: number; o: BudOpts; back?: string; front0?: string; front?: string }
// one pose per tour step: box W,H; buddy centre (x,y), scale s; props drawn in box coordinates
const POSES: Pose[] = [
  // 1 Today is home: waves hello from a sunny morning
  { W: 130, H: 118, x: 62, y: 72, s: 0.76, o: { face: 'happy', arms: 'wave', legs: 'dangle' }, back: sun(104, 24, 10) + spark(22, 30, 0.8, LAV) },
  // 2 Check in: holds up a full battery
  { W: 132, H: 124, x: 58, y: 80, s: 0.76, o: { face: 'grin', arms: 'none', legs: 'dangle' }, front: arm('M88 84q14-6 16-26') + bat(108, 40, 3, '#5BBF8A', 0.8) + arm('M30 84q-12 4-16 14') },
  // 3 Forecast: under an umbrella, sun on one side, rain on the other
  { W: 136, H: 136, x: 62, y: 100, s: 0.74, o: { face: 'smile', arms: 'none', legs: 'dangle' }, back: drops([[16, 22], [10, 42], [24, 50]]) + sun(116, 30, 7),
    front: `<path d="M40 50q36-40 72 0q-9-6-18 0q-9-7-18 0q-9-7-18 0q-9-6-18 0z" fill="${PUR}"/><path d="M76 26v-5" ${st(3)}/><path d="M98 50v42q0 7-6 7" ${st(3)}/>` + arm('M84 94q8 0 14-8') },
  // 4 Picked for your week: reads with little round glasses
  { W: 124, H: 112, x: 60, y: 66, s: 0.76, o: { face: 'focus', arms: 'none', legs: 'dangle' },
    front: `<g ${st(2.2)}><circle cx="53" cy="68" r="5"/><circle cx="64" cy="68" r="5"/><path d="M58 68h1"/></g>` + arm('M30 76q0 8 8 9') + arm('M90 76q0 8-8 9') + `<path d="M36 77l24-5l24 5v13l-24-5l-24 5z" fill="#FFFFFF" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M60 72v13" ${st(2.4)}/><path d="M42 80l12-2.5M42 85l12-2.5M66 77.5l12 2.5M66 82.5l12 2.5" ${st(1.8, LAV)}/>` + spark(104, 26, 0.7, SUN) },
  // 5 Add anything: jumps and points down at the +
  { W: 128, H: 130, x: 62, y: 96, s: 0.74, o: { face: 'grin', arms: 'none', legs: 'dangle' }, back: spark(16, 40, 0.9) + spark(112, 30, 0.6, LAV) + arm('M34 90q-6-18 14-36') + arm('M90 90q6-18-14-36'),
    front: `<circle cx="62" cy="34" r="20" fill="${PUR}" stroke="#FFFFFF" stroke-width="4"/><path d="M62 24v20M52 34h20" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round"/>` },
  // 6 Your week as weather: juggles a sun, a cloud and a raindrop
  { W: 132, H: 128, x: 64, y: 96, s: 0.74, o: { face: 'grin', arms: 'none', legs: 'dangle' },
    back: `<path d="M26 50q38-58 76 0" stroke="${LAV}" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round" fill="none"/>` + arm('M38 92q-14-10-12-30') + arm('M90 92q14-10 12-30'),
    front: sun(24, 54, 7) + minicloud(64, 22, 0.55, '#FFFFFF').replace('fill="#FFFFFF"', `fill="#FFFFFF" stroke="${LAV}" stroke-width="3.5"`) + `<path transform="translate(104 54)" d="M0 -9q8 9 0 14q-8-5 0-14z" fill="${RAIN}"/>` },
  // 7 Plan a stormy day: rain hat on, plan in hand
  { W: 132, H: 116, x: 58, y: 76, s: 0.76, o: { face: 'smile', arms: 'none', legs: 'dangle' }, back: drops([[14, 58], [22, 74], [8, 80]]),
    front0: `<path d="M30 54q4-24 28-26q22 0 28 22q10 4 16 14q-14 2-34-6q-22-6-38-4z" fill="${SUN}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M36 50q20-6 46 0" ${st(2, '#C99A2E')}/>`,
    front: arm('M84 80q12-2 16-14') + `<rect x="94" y="44" width="24" height="30" rx="4" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/><path d="M99 54l3 3l5-6M99 64l3 3l5-6M110 55h4M110 65h4" ${st(2)}/>` + arm('M32 82q-10 4-12 12') },
  // 8 Your body over time: flopped over, a low battery lying beside him
  { W: 140, H: 100, x: 70, y: 64, s: 0.76, rot: 12, o: { face: 'tired', arms: 'none', legs: 'dangle' }, back: '<g transform="rotate(-90 20 76)">' + bat(20, 76, 1, '#E86A7E', 0.6) + '</g>', front: `<path d="M40 44q-4 7 0 9q4-2 0-9z" fill="${RAIN}"/>` + zz(104, 44, 0.5, LAV) },
  // 9 Friends: a hug with a smaller friend
  { W: 150, H: 116, x: 56, y: 72, s: 0.72, o: { face: 'happy', arms: 'none', legs: 'dangle' }, back: heart(122, 46, 0.8) + spark(20, 40, 0.6, PINK),
    front: '<g>' + minicloud(108, 82, 0.95, PINK) + `<circle cx="102" cy="82" r="1.8" fill="${INK}"/><circle cx="112" cy="82" r="1.8" fill="${INK}"/><path d="M104 87q3 3 6 0" ${st(2)}/></g>` + arm('M80 78q14 4 18 14') },
  // 10 Your menu: takes notes on a clipboard
  { W: 132, H: 118, x: 56, y: 70, s: 0.76, o: { face: 'focus', arms: 'none', legs: 'dangle' },
    front: `<g transform="rotate(-8 100 72)"><rect x="86" y="50" width="30" height="38" rx="4" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/><rect x="94" y="46" width="14" height="7" rx="2" fill="${PUR}"/><path d="M92 62h18M92 70h18M92 78h10" ${st(2, LAV)}/></g>` + arm('M82 80q10 2 14-4') + `<path d="M74 92l18-22" stroke="${SUN}" stroke-width="5" stroke-linecap="round"/><path d="M92 70l2-3" ${st(2)}/>` },
  // 11 Extras: a painter with a beret, palette and brush
  { W: 136, H: 124, x: 60, y: 78, s: 0.76, o: { face: 'grin', arms: 'none', legs: 'dangle' },
    front0: `<path d="M36 60q20-20 46-8q4 4-2 6q-22-6-44 6z" fill="${PUR}"/><circle cx="60" cy="46" r="3.2" fill="${PUR}"/>`,
    front: `<path d="M92 66q16-12 30-2q6 6-2 10q-6 2-4 8q-2 6-12 4q-16-4-12-20z" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/><circle cx="104" cy="66" r="3.4" fill="#E86A7E"/><circle cx="113" cy="64" r="3.4" fill="${SUN}"/><circle cx="118" cy="72" r="3.4" fill="#5BBF8A"/><circle cx="110" cy="80" r="3.2" fill="${PUR}"/>` +
      arm('M34 84q-14-2-18-16') + '<path d="M16 68l-8-16" stroke="#B07A4F" stroke-width="4" stroke-linecap="round"/><path d="M8 52l-3-6" stroke="#E86A7E" stroke-width="6" stroke-linecap="round"/>' },
];
export const POSE_N = POSES.length;
/** The buddy for tour step i (0-based): size, where he stands, and the drawing */
export function tourPose(i: number) {
  const p = POSES[Math.max(0, Math.min(POSES.length - 1, i | 0))];
  const b = bud({ x: p.x, y: p.y, s: p.s, rot: p.rot || 0, halo: true, ...p.o });
  return { W: p.W, H: p.H, x: p.x, y: p.y, s: p.s, xml: budSvg(`0 0 ${p.W} ${p.H}`, (p.back || '') + b + (p.front0 || '') + (p.front || '')) };
}

/* ---------- napping on the tab bar ---------- */
export const NAP = { W: 100, H: 90, s: 0.7, cy: 60, BX: 50 };
/** Asleep with a little zz, or awake while his tip is open. zLeft puts the zz on his left (near the right edge). */
export function napXml(awake: boolean, zLeft = false) {
  const { W, H, s, cy, BX } = NAP, zx = zLeft ? BX - 48 : BX + 28;
  const z = `<g stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"><path transform="translate(${zx} ${cy - 20}) scale(.6)" d="M0 0h8l-8 9h8M12 -14h6l-6 7h6"/></g>` + zz(zx, cy - 20, 0.6);
  const inner = `<ellipse cx="${BX}" cy="${cy + 27 * s + 1}" rx="28" ry="3" fill="#162540" fill-opacity="0.12"/>` + bud({ x: BX, y: cy, s, face: awake ? 'smile' : 'sleepy', arms: 'none', legs: 'none', halo: true }) + (awake ? '' : z);
  return budSvg(`0 0 ${W} ${H}`, inner);
}
/** Just his head and smile, for rows and small places */
export function miniXml() { return budSvg('-46 -40 92 80', bud({ face: 'smile', arms: 'none', legs: 'none' })); }

/** Draw any buddy xml at a size */
export function Buddy({ xml, width, height }: { xml: string; width: number; height: number }) {
  return <SvgXml xml={xml} width={width} height={height} />;
}
export function BuddyMini({ size = 26 }: { size?: number }) { return <SvgXml xml={miniXml()} width={size} height={size} />; }
