// Pictures for Learn (issue #24): one cloud buddy scene for every article and tip, used on the
// "Picked for your week" cards, the Try it and article pages, and the small Learn rows.
// Drawn as SVG strings like the tour poses in buddy.tsx, so they ship inside the app (offline),
// stay sharp on every screen density and weigh a few KB each. No words or letters in any picture.
import React, { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { bud, type BudOpts } from './buddy';

const INK = '#162540', W = '#FFFFFF', LAV = '#B4A8E3', LAV2 = '#8F86D6', PUR = '#6656AE', SUN = '#F2C14E', LIME = '#E4F3B8',
  MOON = '#F5E2A8', SKY = '#9FD3F2', RAIN = '#7FBDE6', PINK = '#F4B6C2', RED = '#E86A7E', GREEN = '#5BBF8A', LEAF = '#A9D18E', BARK = '#B07A4F';
const NIGHT = ['#18223F', '#2E3468', '#6E63AE'];
/** Every scene is drawn on this 2:1 box */
export const ART_W = 320, ART_H = 160;

/* ---------- small shapes ---------- */
const st = (w = 3, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
const ln = (d: string, w = 3, c = INK) => `<path d="${d}" ${st(w, c)}/>`;
const at = (x: number, y: number, s: number, inner: string, rot = 0) => `<g transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ''}${s !== 1 ? ` scale(${s})` : ''}">${inner}</g>`;
const dot = (x: number, y: number, r: number, c = W) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const spark = (x: number, y: number, s = 1, c = LIME) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z" fill="${c}"/>`;
const shadow = (x: number, y: number, rx: number) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${(rx * 0.13).toFixed(1)}" fill="${INK}" fill-opacity="0.12"/>`;
function sun(x: number, y: number, r: number) {
  let o = '';
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + 0.2, c = Math.cos(a), s = Math.sin(a); o += `M${(c * (r + 5)).toFixed(1)} ${(s * (r + 5)).toFixed(1)}L${(c * (r + 11)).toFixed(1)} ${(s * (r + 11)).toFixed(1)}`; }
  return at(x, y, 1, ln(o, 3, SUN) + `<circle r="${r}" fill="${SUN}"/>`);
}
/** outer circle (0,0,R) minus circle (dx,dy,r), the same moon as the onboarding art */
function crescent(R: number, dx: number, dy: number, r: number) {
  const d = Math.hypot(dx, dy), a = (R * R - r * r + d * d) / (2 * d), h = Math.sqrt(Math.max(R * R - a * a, 0)), ux = dx / d, uy = dy / d, px = a * ux, py = a * uy;
  const p1 = [px + h * -uy, py + h * ux], p2 = [px - h * -uy, py - h * ux], f = (v: number) => v.toFixed(2);
  return `M${f(p1[0])} ${f(p1[1])}A${R} ${R} 0 1 1 ${f(p2[0])} ${f(p2[1])}A${r} ${r} 0 1 0 ${f(p1[0])} ${f(p1[1])}Z`;
}
const moon = (x: number, y: number, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="${crescent(20, 11, -8, 16)}" fill="${MOON}"/>`;
const cloud = (x: number, y: number, s: number, fill: string) => at(x, y, s, `<g fill="${fill}"><circle cx="-14" cy="4" r="11"/><circle cx="0" cy="-5" r="15"/><circle cx="14" cy="3" r="11"/><rect x="-25" y="2" width="50" height="14" rx="7"/></g>`);
const bolt = (x: number, y: number, s = 1, c = SUN) => `<path transform="translate(${x} ${y}) scale(${s})" d="M2 0L-9 18h8L-6 34L10 12H2L8 0z" fill="${c}"/>`;
const drops = (pts: [number, number][], c = RAIN) => pts.map(([x, y]) => ln(`M${x} ${y}l-3 8`, 2.6, c)).join('');
const heart = (x: number, y: number, s = 1, c = RED) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 8C-12 0-10-10-4-10C-1-10 0-7 0-6C0-7 1-10 4-10C10-10 12 0 0 8Z" fill="${c}"/>`;
const plus = (x: number, y: number, r: number, c = PUR) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${W}" stroke-width="3"/>` + ln(`M${x} ${y - r * 0.45}v${r * 0.9}M${x - r * 0.45} ${y}h${r * 0.9}`, 3.2, W);
/** A battery standing up, lv bars of 3 */
function battery(x: number, y: number, lv: number, col: string, s = 1, rot = 0) {
  let o = `<rect x="-14" y="-22" width="28" height="44" rx="7" fill="${W}" stroke="${INK}" stroke-width="3"/><rect x="-5" y="-28" width="10" height="6" rx="2" fill="${INK}"/>`;
  for (let i = 0; i < lv; i++) o += `<rect x="-8" y="${10 - i * 11}" width="16" height="7" rx="2.5" fill="${col}"/>`;
  return at(x, y, s, o, rot);
}
const ground = (c = LIME) => `<path d="M0 134q80-14 160-6t160-4V160H0z" fill="${c}"/>`;
const leaf = (x: number, y: number, s = 1, rot = 0) => at(x, y, s, `<path d="M0 0q9-11 20 0q-11 11-20 0z" fill="${LEAF}"/>` + ln('M2 0h14', 1.6, W), rot);
/** A rounded tile, like a day in the week strip */
const tile = (x: number, y: number, inner: string) => `<rect x="${x - 25}" y="${y - 25}" width="50" height="50" rx="14" fill="${W}" fill-opacity="0.14"/>` + inner;

/** Background: a soft top to bottom gradient (ids are unique per scene so web pages never mix them up) */
function sky(id: string, stops: string[]) {
  const s = stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('');
  return `<defs><linearGradient id="learn-${id}" x1="0" y1="0" x2="0" y2="1">${s}</linearGradient></defs><rect width="${ART_W}" height="${ART_H}" fill="url(#learn-${id})"/>`;
}
// the buddy on a night sky gets white arms and legs; on a day sky, navy ones with a white edge
const nb = (o: BudOpts) => bud({ line: W, cheek: PINK, ...o });
const db = (o: BudOpts) => bud({ halo: true, cheek: PINK, ...o });

/* ---------- the scenes ---------- */
// alt describes the whole picture, short describes the square crop used in small rows
interface Art { alt: string; short: string; sq: [number, number, number]; draw: () => string }
const PICS: Record<string, Art> = {
  // Learn: Sleep before a stormy day
  sleep: { alt: 'The cloud buddy asleep under a blanket. The moon is out and a small storm cloud waits far away.', short: 'Sleeping cloud buddy', sq: [150, 88, 120],
    draw: () => sky('sleep', NIGHT) + spark(36, 30, 0.8) + spark(298, 124, 0.55) + spark(204, 24, 0.5) + dot(92, 22, 1.8) + dot(250, 104, 2) + dot(300, 62, 1.6) + dot(22, 118, 1.8) +
      moon(262, 46, 1.25) + cloud(62, 56, 0.7, '#4B4F8E') + bolt(56, 63, 0.45) +
      `<rect x="66" y="128" width="188" height="18" rx="9" fill="#3A3F78"/><rect x="80" y="70" width="140" height="44" rx="22" fill="#E6E0F7"/>` +
      nb({ x: 150, y: 86, s: 1.1, face: 'sleepy', arms: 'none', legs: 'none', rot: -6 }) +
      `<path d="M70 116q80-14 180 0v12q0 10-10 10H80q-10 0-10-10z" fill="${LAV}"/>` + ln('M82 124q72-10 156 0', 2.4, W) +
      dot(104, 131, 2.4, PUR) + dot(136, 129, 2.4, PUR) + dot(168, 129, 2.4, PUR) + dot(200, 129, 2.4, PUR) + dot(230, 131, 2.4, PUR) },
  // Learn: Eating on shift days
  eat: { alt: 'The cloud buddy holding up a banana next to an open lunch box with bread and groundnuts.', short: 'Cloud buddy with a banana', sq: [140, 86, 140],
    draw: () => sky('eat', ['#F5E2A8', '#FBF3DC']) + spark(30, 34, 0.7, W) + spark(292, 30, 0.9, W) + dot(250, 20, 2.4, W) + dot(52, 120, 2.4, W) +
      shadow(122, 140, 48) + db({ x: 122, y: 86, s: 1.15, face: 'grin', arms: 'wave', legs: 'stand' }) +
      // banana in its raised hand
      `<path d="M178 54q4 26 26 32q-26 6-36-26z" fill="${SUN}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>` + ln('M178 54l-2-6', 3) +
      // lunch box: bread and groundnuts peeking out
      `<path d="M228 88q0-16 16-16q16 0 16 16z" fill="#E8B877" stroke="${INK}" stroke-width="2.6"/>` +
      `<ellipse cx="270" cy="90" rx="7" ry="5" fill="#C98F5A" stroke="${INK}" stroke-width="2"/><ellipse cx="282" cy="92" rx="6" ry="4.5" fill="#C98F5A" stroke="${INK}" stroke-width="2"/>` +
      `<rect x="214" y="90" width="84" height="44" rx="12" fill="${PUR}" stroke="${INK}" stroke-width="3"/>` + ln('M214 104h84', 2.4, '#8A7CD0') +
      `<path d="M244 90v-6q0-6 6-6h12q6 0 6 6v6" ${st(3, INK)}/>` + shadow(256, 140, 40) },
  // Learn: A 5-minute reset between class and work
  reset: { alt: 'The cloud buddy outside on the grass with its arms up, taking a slow breath in the sun.', short: 'Cloud buddy stretching in the sun', sq: [160, 84, 140],
    draw: () => sky('reset', [SKY, '#E2F3FC']) + sun(270, 40, 16) + cloud(54, 38, 0.8, W) + ground() +
      ln('M44 86q16-12 32 0t32 0', 2.6, W) + ln('M222 104q14-10 28 0t28 0', 2.6, W) +
      leaf(40, 108, 1, -20) + leaf(250, 78, 0.9, 25) + leaf(86, 60, 0.8, 10) +
      shadow(160, 138, 46) + db({ x: 160, y: 84, s: 1.15, face: 'happy', arms: 'cheer', legs: 'stand' }) },
  // Learn: Signs you're running on empty
  empty: { alt: 'A tired cloud buddy sitting next to a battery with one red bar left, under a small rain cloud.', short: 'Tired cloud buddy', sq: [134, 92, 128],
    draw: () => sky('empty', ['#C9C0EC', '#EDE9FA']) + spark(282, 30, 0.7, W) + dot(30, 40, 2.4, W) + dot(300, 120, 2.2, W) +
      cloud(126, 26, 0.85, LAV2) + drops([[112, 46], [128, 50], [144, 46]]) +
      shadow(132, 140, 50) + db({ x: 132, y: 100, s: 1.15, face: 'tired', arms: 'down', legs: 'dangle', front: `<path d="M34 -24q-5 8 0 10q5-2 0-10z" fill="${RAIN}"/>` }) +
      battery(234, 106, 1, RED, 1.1, 90) + shadow(234, 140, 30) },
  // Tip: Take the 1-minute tour
  tour: { alt: 'The cloud buddy walking along a dotted path past map pins toward a little yellow flag.', short: 'Cloud buddy on a walk', sq: [150, 84, 140],
    draw: () => sky('tour', ['#BFE3F7', '#EAE6F9']) + spark(36, 28, 0.7, W) + cloud(250, 30, 0.7, W) +
      `<path d="M22 138q60-40 120-22t110-30q22-16 40-36" stroke="${PUR}" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" fill="none"/>` +
      `<path d="M58 112c0-9 7-15 14-15s14 6 14 15c0 10-14 22-14 22s-14-12-14-22z" fill="${PUR}"/>` + dot(72, 112, 5) +
      ln('M290 52v-34', 3) + `<path d="M290 18l24 8l-24 8z" fill="${SUN}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` + dot(290, 54, 4, PUR) +
      shadow(160, 138, 46) + db({ x: 160, y: 84, s: 1.1, face: 'happy', arms: 'walk', legs: 'walk' }) },
  // Tip: Add an earlier day
  missed: { alt: 'The cloud buddy pointing at a calendar with one earlier day marked and a plus button.', short: 'Cloud buddy pointing at a calendar', sq: [120, 86, 140],
    draw: () => {
      let cells = '';
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = 196 + c * 20, y = 70 + r * 16, on = r === 1 && c === 1; cells += `<rect x="${x}" y="${y}" width="14" height="10" rx="3" fill="${on ? SUN : '#E6E0F7'}"${on ? ` stroke="${INK}" stroke-width="2"` : ''}/>`; }
      return sky('missed', [LIME, '#F7FBE8']) + spark(30, 30, 0.7, W) + spark(150, 18, 0.5, PUR) + dot(300, 140, 2.4, W) +
        `<rect x="184" y="40" width="96" height="88" rx="14" fill="${W}" stroke="${INK}" stroke-width="3"/><path d="M184 54a14 14 0 0 1 14-14h68a14 14 0 0 1 14 14v6H184z" fill="${PUR}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
        `<rect x="204" y="32" width="6" height="16" rx="3" fill="${INK}"/><rect x="254" y="32" width="6" height="16" rx="3" fill="${INK}"/>` + cells +
        ln('M226 22q-26-12-48 4', 3, INK) + ln('M180 18l-3 9l9 1', 3, INK) + plus(280, 126, 14) +
        shadow(110, 140, 46) + db({ x: 110, y: 86, s: 1.1, face: 'smile', arms: 'walk', legs: 'stand' });
    } },
  // Tip: Energy changed? Check in again
  again: { alt: 'The cloud buddy between a low battery and a full one, with an arrow going from one to the other.', short: 'Cloud buddy checking in', sq: [160, 88, 140],
    draw: () => sky('again', ['#DCD6F6', '#F3F0FC']) + spark(34, 128, 0.6, PUR) + spark(290, 26, 0.7, W) + dot(160, 18, 2.4, W) +
      battery(60, 92, 1, RED, 1.1) + battery(262, 92, 3, GREEN, 1.1) +
      `<path d="M62 50q98-58 196 0" stroke="${PUR}" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" fill="none"/>` + ln('M244 38l14 12l-17 4', 3, PUR) +
      shadow(160, 140, 46) + db({ x: 160, y: 88, s: 1.1, face: 'grin', arms: 'cheer', legs: 'stand' }) },
  // Tip: Plan your stormy day (talking to a supervisor)
  storm: { alt: 'The cloud buddy in a yellow rain hat checking a message on its phone under a storm cloud.', short: 'Cloud buddy in a rain hat', sq: [150, 84, 140],
    draw: () => sky('storm', NIGHT) + spark(290, 34, 0.7) + spark(30, 120, 0.55) + dot(240, 20, 1.8) + dot(300, 110, 2) +
      cloud(76, 40, 1.05, LAV2) + bolt(70, 52, 0.7) + drops([[46, 64], [58, 78], [92, 66], [104, 80], [36, 90]]) +
      nb({ x: 150, y: 90, s: 1.1, face: 'smile', arms: 'none', legs: 'stand',
        front: `<g transform="rotate(-8 -2 -24)"><path d="M-28 -24q0-26 26-26q26 0 28 26z" fill="${SUN}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><rect x="-40" y="-28" width="78" height="9" rx="4.5" fill="${SUN}" stroke="${INK}" stroke-width="2.6"/></g>` +
          ln('M40 10q14 0 20-12', 3, W) + `<g transform="rotate(10 66 -10)"><rect x="52" y="-36" width="30" height="50" rx="7" fill="${W}" stroke="${INK}" stroke-width="3"/><rect x="57" y="-27" width="17" height="8" rx="4" fill="${LAV}"/><rect x="62" y="-15" width="15" height="8" rx="4" fill="${PUR}"/><rect x="57" y="-3" width="13" height="8" rx="4" fill="${LAV}"/></g>` }) +
      drops([[230, 70], [246, 100], [266, 80], [214, 120]]) },
  // Tip: Make SomaWay yours
  theme: { alt: 'The cloud buddy in a purple beret holding a paint palette and brush, with colour swatches beside it.', short: 'Cloud buddy painting', sq: [140, 86, 140],
    draw: () => sky('theme', ['#F5E2A8', '#FCF4DE']) + spark(30, 30, 0.7, W) + dot(300, 140, 2.4, W) + dot(160, 16, 2.2, W) +
      at(258, 130, 0.78, [[-42, PINK], [-21, SKY], [0, LIME], [21, SUN], [42, PUR]].map(([r, c]) => `<rect x="-11" y="-86" width="22" height="86" rx="11" fill="${c}" stroke="${INK}" stroke-width="3" transform="rotate(${r})"/>`).join('') + dot(0, -10, 4, INK)) + shadow(258, 142, 26) +
      shadow(132, 140, 46) + db({ x: 132, y: 86, s: 1.1, face: 'grin', arms: 'none', legs: 'stand',
        front: `<path d="M-30 -24q22-26 54-10q5 6-2 8q-26-8-50 6z" fill="${PUR}"/><circle cx="-2" cy="-36" r="3.6" fill="${PUR}"/>` +
          ln('M40 10q16-2 22-16', 3) + `<path d="M58 -6l10-22" stroke="${BARK}" stroke-width="4" stroke-linecap="round"/><path d="M68 -28l3-6" stroke="${RED}" stroke-width="6" stroke-linecap="round"/>` +
          ln('M-40 10q-10 6-14 14', 3) + `<path d="M-80 20q-4-18 16-22q20-2 24 12q2 8-6 8q-6 0-6 6q0 8-10 8q-16 0-18-12z" fill="${W}" stroke="${INK}" stroke-width="3"/>` +
          dot(-70, 12, 3.4, RED) + dot(-60, 6, 3.4, SUN) + dot(-50, 10, 3.4, GREEN) + dot(-68, 22, 3.2, SKY) }) },
  // Tip: Pick your reminder times
  times: { alt: 'The cloud buddy pointing up at a big alarm clock that is ringing.', short: 'Cloud buddy pointing up at a clock', sq: [118, 86, 140],
    draw: () => sky('times', ['#BFE3F7', '#E8F5FC']) + spark(30, 30, 0.7, W) + dot(160, 20, 2.2, W) + dot(300, 140, 2.4, W) +
      at(230, 82, 1, `<circle cx="-24" cy="-30" r="11" fill="${SUN}" stroke="${INK}" stroke-width="3"/><circle cx="24" cy="-30" r="11" fill="${SUN}" stroke="${INK}" stroke-width="3"/>` + ln('M-22 38l-8 10M22 38l8 10', 3.4) +
        `<circle r="42" fill="${PUR}" stroke="${INK}" stroke-width="3"/><circle r="33" fill="${W}"/>` + ln('M0 -26v4M26 0h-4M0 26v-4M-26 0h4', 3, LAV2) + ln('M0 0v-18M0 0l12 8', 3.6) + dot(0, 0, 3.4, INK) +
        ln('M-50 -46q-8 6-10 14M50 -46q8 6 10 14M-58 -56q-12 10-14 22M58 -56q12 10 14 22', 2.6, PUR)) +
      shadow(118, 140, 46) + shadow(230, 134, 34) + db({ x: 118, y: 86, s: 1.1, face: 'smile', arms: 'walk', legs: 'stand' }) },
  // Tip: Share a moment with friends
  share: { alt: 'The cloud buddy holding a camera, next to a photo with a heart and a small pink friend waving.', short: 'Cloud buddy with a camera', sq: [126, 86, 140],
    draw: () => sky('share', ['#E6E0F7', '#FBEFF3']) + spark(30, 30, 0.7, W) + spark(180, 20, 0.5, PUR) + dot(300, 22, 2.2, W) +
      at(230, 76, 1, `<rect x="-30" y="-34" width="60" height="68" rx="6" fill="${W}" stroke="${INK}" stroke-width="3"/><rect x="-22" y="-26" width="44" height="42" rx="3" fill="${SKY}"/><circle cx="10" cy="-14" r="6" fill="${SUN}"/><path d="M-22 16v-10q12-12 22-2q10-8 22 4v8z" fill="${LEAF}"/>`, 8) + heart(262, 36, 1.2) +
      at(288, 124, 0.6, `<g fill="${PINK}"><circle cx="-24" cy="6" r="17"/><circle cx="-2" cy="-8" r="24"/><circle cx="24" cy="3" r="18"/><rect x="-41" y="4" width="83" height="23" rx="11.5"/></g><circle cx="-9" cy="4" r="2.8" fill="${INK}"/><circle cx="5" cy="4" r="2.8" fill="${INK}"/><path d="M-7 11q5 5 10 0" ${st(2.6)}/>` + ln('M38 4q12-6 14-24', 3.4)) +
      shadow(118, 140, 46) + db({ x: 118, y: 86, s: 1.1, face: 'happy', arms: 'none', legs: 'stand',
        front: ln('M-38 14q12 14 22 12M38 14q-12 14-22 12', 3) + `<rect x="-24" y="16" width="48" height="30" rx="8" fill="${PUR}" stroke="${INK}" stroke-width="3"/><rect x="-14" y="10" width="14" height="8" rx="3" fill="${PUR}" stroke="${INK}" stroke-width="2.6"/><circle cy="31" r="10" fill="${W}" stroke="${INK}" stroke-width="3"/><circle cy="31" r="4" fill="${INK}"/>` + spark(30, 10, 0.6, SUN) }) },
  // Tip: Meet your Body tab
  body: { alt: 'The cloud buddy hugging a red heart next to a small bar chart.', short: 'Cloud buddy hugging a heart', sq: [120, 86, 140],
    draw: () => sky('body', [LIME, '#F6FBE7']) + spark(30, 30, 0.7, W) + spark(160, 18, 0.5, PUR) + dot(300, 140, 2.4, W) +
      `<rect x="190" y="42" width="98" height="86" rx="14" fill="${W}" stroke="${INK}" stroke-width="3"/>` +
      `<rect x="204" y="86" width="14" height="30" rx="5" fill="${LAV}"/><rect x="224" y="70" width="14" height="46" rx="5" fill="${PUR}"/><rect x="244" y="94" width="14" height="22" rx="5" fill="${SKY}"/><rect x="264" y="62" width="14" height="54" rx="5" fill="${PUR}"/>` +
      ln('M211 64l20-10l20 14l20-16', 2.6, SUN) + dot(211, 64, 3.4, SUN) + dot(231, 54, 3.4, SUN) + dot(251, 68, 3.4, SUN) + dot(271, 52, 3.4, SUN) +
      shadow(116, 140, 46) + db({ x: 116, y: 86, s: 1.1, face: 'happy', arms: 'hug', legs: 'stand', back: '', front: heart(0, 26, 1.5) }) },
  // Keep today light: Lights out by ... tonight
  night: { alt: 'A sleepy cloud buddy reaching for the cord of a bedside lamp, with the moon in the window.', short: 'Sleepy cloud buddy by a lamp', sq: [184, 88, 124],
    draw: () => sky('night', NIGHT) + spark(130, 24, 0.6) + spark(300, 130, 0.5) + dot(180, 16, 1.8) + dot(24, 130, 1.8) +
      `<rect x="26" y="24" width="76" height="70" rx="12" fill="#232C55" stroke="${LAV}" stroke-width="3"/>` + ln('M64 24v70M26 59h76', 3, LAV) + moon(84, 42, 0.55) + spark(42, 76, 0.4) +
      `<path d="M236 58l12-34h36l12 34z" fill="${PUR}" stroke="${LAV}" stroke-width="3" stroke-linejoin="round"/>` + ln('M266 58v62', 4, LAV) + `<rect x="244" y="118" width="44" height="10" rx="5" fill="${LAV}"/>` +
      ln('M250 58v14', 2, LAV) + dot(250, 74, 3.4, SUN) +
      `<rect x="0" y="128" width="${ART_W}" height="32" fill="${INK}" fill-opacity="0.35"/>` +
      nb({ x: 180, y: 86, s: 1.1, face: 'sleepy', arms: 'walk', legs: 'stand' }) },
  // Keep today light: Step outside after class
  rest: { alt: 'The cloud buddy going for a short walk outside in the sun, past a round green tree.', short: 'Cloud buddy walking outside', sq: [176, 86, 124],
    draw: () => sky('rest', [SKY, '#E2F3FC']) + sun(276, 38, 16) + cloud(150, 30, 0.7, W) + ground() +
      ln('M196 34q4-4 8 0q4-4 8 0M222 48q3-3 6 0q3-3 6 0', 2.4, INK) +
      `<rect x="56" y="76" width="10" height="56" rx="4" fill="${BARK}"/><circle cx="61" cy="62" r="30" fill="${LEAF}"/><circle cx="42" cy="78" r="18" fill="${LEAF}"/><circle cx="82" cy="76" r="20" fill="${LEAF}"/><circle cx="54" cy="52" r="10" fill="${LIME}"/>` +
      shadow(176, 138, 46) + db({ x: 176, y: 84, s: 1.1, face: 'happy', arms: 'walk', legs: 'walk' }) },
  // How SomaWay works: your week as weather
  about: { alt: 'The cloud buddy waving in front of a row of weather days: sunny, cloudy, stormy and clearing.', short: 'Cloud buddy waving', sq: [160, 92, 132],
    draw: () => sky('about', NIGHT) + spark(160, 18, 0.6) + spark(300, 138, 0.55) + dot(20, 140, 1.8) + dot(300, 20, 1.6) +
      tile(42, 52, sun(42, 52, 9)) + tile(102, 44, cloud(102, 44, 0.62, W)) + tile(218, 44, cloud(218, 40, 0.62, LAV2) + bolt(214, 46, 0.42)) + tile(278, 52, sun(286, 44, 6) + cloud(274, 56, 0.5, W)) +
      nb({ x: 160, y: 94, s: 1.1, face: 'happy', arms: 'wave', legs: 'stand' }) },
};

/** Does this article or tip have a picture? */
export function hasArt(id: string) { return !!PICS[id]; }
/** Words for screen readers. square: the short label for the small crop */
export function artAlt(id: string, square = false) { const a = PICS[id]; return a ? (square ? a.short : a.alt) : ''; }
export const ART_IDS = Object.keys(PICS);
const cache: Record<string, string> = {};
/** The picture as SVG. square: a square crop around the buddy, for small rows */
export function learnXml(id: string, square = false) {
  const a = PICS[id];
  if (!a) return '';
  const k = id + (square ? ':sq' : '');
  if (!cache[k]) {
    const [cx, cy, n] = a.sq, vb = square ? `${cx - n / 2} ${cy - n / 2} ${n} ${n}` : `0 0 ${ART_W} ${ART_H}`;
    cache[k] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="none">${a.draw()}</svg>`;
  }
  return cache[k];
}

/**
 * A Learn picture with its label for screen readers. Leave width out to fill the space it is given (2:1).
 * The box has a fixed size before the picture draws, so nothing around it moves.
 * inButton: the picture sits inside a button. The button takes focus, so the picture does not get its own stop.
 */
export function LearnArt({ id, width, square, inButton, radius = 0, style }: { id: string; width?: number; square?: boolean; inButton?: boolean; radius?: number; style?: StyleProp<ViewStyle> }) {
  const xml = useMemo(() => learnXml(id, square), [id, square]);
  if (!xml) return null;
  const box: ViewStyle = width ? { width, height: square ? width : width / 2 } : { width: '100%', aspectRatio: square ? 1 : 2 };
  return (
    <View accessible={!inButton} accessibilityRole="image" accessibilityLabel={artAlt(id, square)} style={[box, { borderRadius: radius, overflow: 'hidden' }, style]}>
      <SvgXml xml={xml} width="100%" height="100%" />
    </View>
  );
}
/** A small square picture for Learn rows, the same size as the icon squares it replaces */
export function LearnThumb({ id, size = 40, inButton }: { id: string; size?: number; inButton?: boolean }) {
  return <LearnArt id={id} width={size} square inButton={inButton} radius={size * 0.28} />;
}
