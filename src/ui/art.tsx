// Onboarding art from the v7 prototype: weather buddies drawn as SVG in the theme's colours.
// Ported shape by shape from the prototype so every theme gets its own version.
import React, { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useColors, type Colors } from '../theme';

type Mood = 'happy' | 'sleep' | 'worry' | 'wow';
// The palette the shapes below draw with. Set by each scene before it builds its SVG.
let AC = { k: '', w: '', l: '', m: '', g: '', sun: '', bolt: '', rain: '', moon: '', spark: '' };
function paint(a: Colors['art']) { AC = { k: a.ink, w: a.w, l: a.l, m: a.cloud, g: a.g, sun: a.sun, bolt: a.bolt, rain: a.rain, moon: a.moon, spark: a.spark }; }

const CLOUD = '<circle cx="-24" cy="6" r="17"/><circle cx="-2" cy="-8" r="24"/><circle cx="24" cy="3" r="18"/><rect x="-41" y="4" width="83" height="23" rx="11.5"/>';
function cloudG(fill: string) { return `<g fill="${fill}">${CLOUD}</g>`; }
function faceG(x: number, y: number, mood: Mood, c = AC.k) {
  const e = `stroke="${c}" stroke-width="2.4" stroke-linecap="round" fill="none"`;
  if (mood === 'sleep') return `<path d="M${x - 11} ${y}q3.5 3.5 7 0M${x + 4} ${y}q3.5 3.5 7 0" ${e}/>`;
  const eyes = `<circle cx="${x - 7}" cy="${y}" r="2.5" fill="${c}"/><circle cx="${x + 7}" cy="${y}" r="2.5" fill="${c}"/>`;
  if (mood === 'worry') return eyes + `<path d="M${x - 12} ${y - 5}l6-2.6M${x + 12} ${y - 5}l-6-2.6M${x - 5} ${y + 9}q2.5-2.5 5 0t5 0" ${e}/>`;
  if (mood === 'wow') return eyes + `<ellipse cx="${x}" cy="${y + 8}" rx="2.8" ry="3.4" fill="${c}"/>`;
  return eyes + `<path d="M${x - 5} ${y + 6}q5 5 10 0" ${e}/>`;
}
function cheeks(x: number, y: number, d: number, c = AC.l) { return `<circle cx="${x - d}" cy="${y}" r="3.2" fill="${c}"/><circle cx="${x + d}" cy="${y}" r="3.2" fill="${c}"/>`; }
function limbs(d: string, c = AC.w, w = 3) { return `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`; }
function sunG(x: number, y: number, s: number, o: { rot?: number; mood?: Mood } = {}) {
  let r = '';
  for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 + (o.rot || 0), c = Math.cos(a), n = Math.sin(a); r += `M${(c * 31).toFixed(1)} ${(n * 31).toFixed(1)}L${(c * 40).toFixed(1)} ${(n * 40).toFixed(1)}`; }
  return `<g transform="translate(${x} ${y}) scale(${s})">${limbs(r, AC.sun, 4.2)}<circle r="25" fill="${AC.sun}"/>${faceG(0, -2, o.mood || 'happy')}${cheeks(0, 6, 14)}</g>`;
}
function cloudC(x: number, y: number, s: number, o: { walk?: boolean; arms?: string; mood?: Mood } = {}) {
  const legs = limbs(o.walk ? 'M-12 26l-6 17h-6M10 26l7 16h6' : 'M-11 26l-2 17h-6M11 26l2 17h6');
  const mood = o.mood || 'happy';
  return `<g transform="translate(${x} ${y}) scale(${s})">${legs}${o.arms ? limbs(o.arms) : ''}${cloudG(AC.l)}${faceG(-2, 4, mood)}${mood === 'sleep' || mood === 'worry' ? '' : cheeks(-2, 11, 15, AC.w)}</g>`;
}
function boltG(x: number, y: number, s = 1, c = AC.w) { return `<path transform="translate(${x} ${y}) scale(${s})" d="M2 0L-9 18h8L-6 34L10 12H2L8 0z" fill="${c}"/>`; }
function rainG(x: number, y: number, c = AC.m) { return limbs(`M${x} ${y}l-3 8M${x + 12} ${y + 4}l-3 8M${x + 24} ${y}l-3 8`, c, 2.6); }
function stormC(x: number, y: number, s: number, o: { arms?: string; mood?: Mood } = {}) {
  return `<g transform="translate(${x} ${y}) scale(${s})">${boltG(-6, 24, 1, AC.bolt)}${rainG(10, 32, AC.rain)}${o.arms ? limbs(o.arms) : ''}${cloudG(AC.m)}${faceG(-2, 4, o.mood || 'worry')}</g>`;
}
/** outer circle (0,0,R) minus circle (dx,dy,r) */
function crescent(R: number, dx: number, dy: number, r: number) {
  const d = Math.hypot(dx, dy), a = (R * R - r * r + d * d) / (2 * d), h = Math.sqrt(Math.max(R * R - a * a, 0)), ux = dx / d, uy = dy / d, px = a * ux, py = a * uy;
  const p1 = [px + h * -uy, py + h * ux], p2 = [px - h * -uy, py - h * ux], f = (v: number) => v.toFixed(2);
  return `M${f(p1[0])} ${f(p1[1])}A${R} ${R} 0 1 1 ${f(p2[0])} ${f(p2[1])}A${r} ${r} 0 1 0 ${f(p1[0])} ${f(p1[1])}Z`;
}
function moonC(x: number, y: number, s: number, zc = AC.w) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="${crescent(26, 14, -10, 21)}" fill="${AC.moon}"/>${limbs('M-14 -2q3 3.5 6.5 0M-4 6q3 3.5 6.5 0', AC.k, 2.4)}<circle cx="-12" cy="11" r="3" fill="${AC.w}"/><path d="M18 -26h8l-8 9h8M30 -40h6l-6 7h6" stroke="${zc}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
function sparkG(x: number, y: number, s = 1, c = AC.spark) { return `<path transform="translate(${x} ${y}) scale(${s})" d="M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z" fill="${c}"/>`; }
function dotG(x: number, y: number, r: number, c = AC.g) { return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`; }
function calG(x: number, y: number, s: number, rot: number) {
  const marks: Record<number, string> = { 4: 'k', 7: 'storm' };
  let g = '';
  for (let rr = 0; rr < 3; rr++) for (let c = 0; c < 4; c++) {
    const k = rr * 4 + c, cx = 9 + c * 15, cy = 27 + rr * 12, m = marks[k];
    g += m === 'storm' ? `<rect x="${cx}" y="${cy}" width="11" height="8" rx="2" fill="${AC.k}"/>${limbs(`M${cx + 6} ${cy + 1.5}l-2 3h3l-2 3`, AC.w, 1.4)}` : `<rect x="${cx}" y="${cy}" width="11" height="8" rx="2" fill="${m === 'k' ? AC.g : AC.l}"/>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${s}) rotate(${rot})"><rect width="72" height="66" rx="10" fill="${AC.w}"/><path d="M0 10A10 10 0 0 1 10 0h52a10 10 0 0 1 10 10v8H0z" fill="${AC.g}"/><rect x="17" y="-6" width="5" height="13" rx="2.5" fill="${AC.l}"/><rect x="50" y="-6" width="5" height="13" rx="2.5" fill="${AC.l}"/>${g}</g>`;
}
function bubbleG(x: number, y: number, s: number, inner = limbs('M13 16h40M13 27h26', AC.k, 3.2)) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 11A11 11 0 0 1 11 0h50a11 11 0 0 1 11 11v22a11 11 0 0 1-11 11H26l-13 11 2-11h-4A11 11 0 0 1 0 33z" fill="${AC.w}"/><g>${inner}</g></g>`;
}
function heartG(x: number, y: number, s = 1, c = AC.w) { return `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6C-7 0-12-3-12-8a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 5-5 8-12 14z" fill="${c}"/>`; }
function checkG(x: number, y: number, s: number, c = AC.k) { return limbs(`M${x - 6 * s} ${y}l${4 * s} ${4 * s} ${8 * s}-${9 * s}`, c, 2.6 * s); }
function clipG(x: number, y: number, s: number) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect width="50" height="62" rx="7" fill="${AC.w}"/><rect x="15" y="-5" width="20" height="10" rx="4" fill="${AC.g}"/>${checkG(12, 20, 0.8)}${limbs('M22 20h18M22 33h18M22 46h12', AC.m, 3)}${checkG(12, 33, 0.8)}<rect x="8" y="42" width="8" height="8" rx="2" stroke="${AC.m}" stroke-width="2"/></g>`;
}
function lockC(x: number, y: number, s: number) {
  return `<g transform="translate(${x} ${y}) scale(${s})">${limbs('M-13-8v-9a13 13 0 0 1 26 0v9', AC.w, 6)}<rect x="-24" y="-10" width="48" height="40" rx="11" fill="${AC.w}"/>${faceG(0, 6, 'happy')}${cheeks(0, 13, 14)}</g>`;
}
function phoneG(x: number, y: number, s: number) {
  const t = ['Clear', 'Cloudy', 'Stormy', 'Stormy', 'Clear'];
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect width="96" height="176" rx="18" fill="${AC.g}"/><rect x="6" y="6" width="84" height="164" rx="13" fill="${AC.w}"/><rect x="36" y="11" width="24" height="6" rx="3" fill="${AC.g}"/><rect x="14" y="28" width="68" height="40" rx="9" fill="${AC.k}"/>${limbs('M22 40h30M22 50h20', AC.w, 3)}${sparkG(70, 52, 0.55)}${t.map((w, i) => `<rect x="${14 + i * 14}" y="78" width="11" height="22" rx="4" fill="${w === 'Stormy' ? AC.k : w === 'Cloudy' ? AC.m : AC.l}"/>`).join('')}<rect x="14" y="110" width="68" height="14" rx="5" fill="${AC.l}"/><rect x="14" y="130" width="50" height="14" rx="5" fill="${AC.l}"/></g>`;
}
const svg = (vb: string, body: string) => `<svg viewBox="${vb}" fill="none">${body}</svg>`;

/* ---------- scenes ---------- */
const SCENES = {
  welcome: { w: 342, h: 310, draw: () => svg('0 0 342 310',
    sparkG(28, 40, 0.9) + sparkG(318, 150, 0.7) + sparkG(176, 22, 0.55) + dotG(150, 290, 4) + dotG(306, 276, 3, AC.w) + dotG(40, 150, 3, AC.w) +
    stormC(92, 92, 1.25, { arms: 'M-40 6q-16 4-18 18M40 4q14-2 18 10', mood: 'worry' }) +
    sunG(262, 76, 1.05, { rot: 0.15 }) +
    calG(30, 186, 1.05, -8) +
    cloudC(206, 214, 1.35, { walk: true, arms: 'M-38 12q-22 6-36 -4M40 8q14-6 16-20' }) +
    moonC(300, 232, 0.62, AC.m) +
    bubbleG(232, 128, 0.62, heartG(36, 18, 0.75, AC.k))) },
  hello: { w: 342, h: 240, draw: () => svg('0 0 342 240',
    sparkG(46, 36, 0.8) + sparkG(300, 40, 0.6) + dotG(170, 30, 3.5, AC.w) + dotG(24, 170, 3) +
    sunG(104, 96, 1.2) +
    cloudC(232, 150, 1.4, { arms: 'M-40 12q-14 4-20-6M40 10q10 8 6 22' }) +
    clipG(278, 150, 0.9) +
    heartG(160, 58, 0.9, AC.l)) },
  signup: { w: 342, h: 190, draw: () => svg('0 0 342 190',
    sparkG(60, 40, 0.8) + sparkG(290, 30, 0.6) + dotG(250, 170, 3.5, AC.w) + dotG(90, 160, 3) +
    phoneG(123, 8, 1) +
    cloudC(262, 120, 1, { arms: 'M-40 10q-14-4-18-18' }) +
    sunG(78, 104, 0.8)) },
  privacy: { w: 120, h: 90, draw: () => svg('0 0 120 90', sparkG(102, 20, 0.6) + lockC(52, 48, 1.15) + dotG(14, 30, 3, AC.w)) },
};
export type SceneName = keyof typeof SCENES;

/** A first run scene, drawn in the current theme. Fills the width it's given, or width px. */
export function Scene({ name, width, style }: { name: SceneName; width: number; style?: StyleProp<ViewStyle> }) {
  const C = useColors();
  const sc = SCENES[name];
  const xml = useMemo(() => { paint(C.art); return sc.draw(); }, [C.art, sc]);
  return <View style={style}><SvgXml xml={xml} width={width} height={Math.round((width * sc.h) / sc.w)} /></View>;
}

/* ---------- buddies around the phone on each intro slide ---------- */
type Bud = { vb: [number, number]; draw: () => string; pos: ViewStyle & { width: number } };
const OB: Bud[][] = [
  [{ vb: [120, 130], draw: () => stormC(60, 52, 1.05, { arms: 'M40 6q14 0 20 14', mood: 'worry' }), pos: { left: -8, top: 236, width: 116 } },
   { vb: [110, 110], draw: () => sunG(55, 55, 1), pos: { right: 4, top: 6, width: 94 } }],
  [{ vb: [120, 120], draw: () => moonC(56, 64, 1.25), pos: { left: 2, top: 30, width: 104 } },
   { vb: [120, 120], draw: () => cloudC(60, 58, 1, { arms: 'M-40 10q-14-4-18-18' }), pos: { right: -10, top: 300, width: 120 } }],
  [{ vb: [120, 120], draw: () => bubbleG(22, 30, 1.05) + sparkG(100, 20, 0.7), pos: { right: -6, top: 150, width: 112 } },
   { vb: [120, 130], draw: () => cloudC(60, 54, 1, { arms: 'M40 8q16-6 18-22', walk: true }), pos: { left: -12, top: 330, width: 120 } }],
  [{ vb: [120, 110], draw: () => heartG(60, 48, 2.2, AC.w) + sparkG(98, 18, 0.7) + sparkG(18, 84, 0.5), pos: { left: 8, top: 58, width: 92 } },
   { vb: [110, 110], draw: () => sunG(55, 55, 1), pos: { right: -4, top: 312, width: 100 } }],
];

/** The two buddies for intro slide k, placed around a 342 wide stage. Put it behind the phone. */
export function ObBuddies({ k }: { k: number }) {
  const C = useColors();
  const list = useMemo(() => { paint(C.art); return (OB[k] || []).map((b) => ({ ...b, xml: svg(`0 0 ${b.vb[0]} ${b.vb[1]}`, b.draw()) })); }, [C.art, k]);
  return <>{list.map((b, i) => <View key={i} pointerEvents="none" style={{ position: 'absolute', ...b.pos }}><SvgXml xml={b.xml} width={b.pos.width} height={Math.round((b.pos.width * b.vb[1]) / b.vb[0])} /></View>)}</>;
}
