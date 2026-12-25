// The guided tour (11 steps, led by the cloud buddy) and the buddy who naps on your tab.
// Screens mark the parts the tour points at with <TourSpot id="..." />. HomeBuddy sits in the tab bar
// on Home: it draws the napping buddy, his tip, the "Want a quick tour?" sheet and the tour itself.
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Animated, Modal, Pressable, View, useWindowDimensions } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colorsFor, F, PALETTES, useColors } from '../theme';
import { Btn, Round, Row, Sheet, Txt, toast } from './kit';
import { WxIcon } from './icons';
import { Buddy, NAP, napXml, tourPose } from './buddy';
import { setBodySeen, setTourAsked, setTourDone, useStore } from '../store';
import { addDays, weekIsos } from '../logic/dates';
import { focusMon, hours, stormDay } from '../logic/forecast';
import { budNotes, nextNote, type TabK } from '../logic/budNotes';
import type { State, Weather } from '../logic/types';

export type { TabK };
type Rect = { x: number; y: number; w: number; h: number };

/* ---------- tour state, shared by every screen ---------- */
let step: number | null = null, pend: TabK | null = null, ver = 0;
const subs = new Set<() => void>();
const emit = () => { ver++; subs.forEach((f) => f()); };
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function useTour() { useSyncExternalStore(sub, () => ver); return step; }
export function startTour() { step = 0; emit(); }
export function endTour(done: boolean) {
  step = null; pend = 'today'; setTourDone(); emit();
  toast(done ? "That's the tour. Replay it any time from your menu" : 'Tour closed. Replay it from your menu');
}
function goStep(i: number) { step = i; emit(); }
/** Open a tab on Home (from a page on top of it, like a Try it page) */
export function openTab(t: TabK) { pend = t; emit(); }

/* ---------- spots: invisible markers the tour measures ---------- */
const refs = new Map<string, { current: React.ComponentRef<typeof View> | null }>();
/** Marks a part of a screen for the tour. fill: covers its parent. Otherwise a zero-height line between blocks. */
export function TourSpot({ id, fill = true }: { id: string; fill?: boolean }) {
  const r = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => { refs.set(id, r); return () => { if (refs.get(id) === r) refs.delete(id); }; }, [id]);
  return <View ref={r} collapsable={false} pointerEvents="none" testID={'tour-' + id} style={fill ? { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } : { height: 0, alignSelf: 'stretch' }} />;
}
type Native = { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void };
type Dom = { querySelector?: (q: string) => { getBoundingClientRect(): { left: number; top: number; width: number; height: number } } | null };
function measure(id: string): Promise<Rect | null> {
  return new Promise((res) => {
    const n = refs.get(id)?.current as unknown as Native | null | undefined;
    if (n && typeof n.measureInWindow === 'function') { n.measureInWindow((x, y, w, h) => res(Number.isFinite(y) ? { x, y, w, h } : null)); return; }
    // web preview: the marker is a div with data-testid
    const el = (globalThis as { document?: Dom }).document?.querySelector?.(`[data-testid="tour-${id}"]`);
    if (!el) { res(null); return; }
    const b = el.getBoundingClientRect();
    res({ x: b.left, y: b.top, w: b.width, h: b.height });
  });
}

/* ---------- the steps ---------- */
interface Step { tab: TabK; t: (s: State) => string; fb?: string; h: (s: State) => string; p: (s: State) => string; legend?: boolean; menu?: boolean }
const none = (s: State) => !weekIsos(focusMon(s)).some((d) => hours(s, d) > 0);
const STEPS: Step[] = [
  { tab: 'today', t: () => 'tab-today', h: () => 'Today is home', p: () => 'Start each day here. Check in on your body, then see what today looks like.' },
  { tab: 'today', t: () => 't-body', h: () => 'Check in on your body', p: () => 'Tap a battery to log your energy. That counts as a check-in. Add sleep, rest and feelings any time.' },
  { tab: 'today', t: () => 't-next', legend: true, h: (s) => (none(s) ? 'Your forecast lives here' : 'Your forecast'),
    p: (s) => (none(s) ? "Add your shifts and deadlines. This card shows what's next, like a stormy day or your next class. Each day gets a weather:" : "Each day gets a weather from what is on it. This card shows what's next, like a stormy day or your next class.") },
  { tab: 'today', t: () => 't-learn', h: () => 'Picked for your week', p: () => 'Short reads picked for the week ahead. Any tip can become a reminder, at a time you choose.' },
  { tab: 'today', t: () => 'tab-plus', h: () => 'Add anything', p: () => 'Tap + to check in, or add a shift, deadline, class or activity.' },
  { tab: 'week', t: () => 'tab-week', h: () => 'Your week as weather', p: () => 'Every day of your week gets a forecast. Tap the arrows to see past weeks or plan ahead.' },
  { tab: 'week', t: (s) => 'row-' + (stormDay(s) || addDays(focusMon(s), 2)), fb: 'tab-week', h: () => 'Plan a stormy day',
    p: () => 'Tap a day to see why it is heavy. You can give your supervisor a heads-up or ask for a lighter shift. Nothing sends until you check it.' },
  { tab: 'body', t: () => 'b-story', fb: 'tab-body', h: () => 'Your body over time', p: () => 'Your sleep, energy and busy hours side by side, and what we noticed. Tell us if it sounds like you.' },
  { tab: 'friends', t: () => 'f-need', fb: 'tab-friends', h: () => 'Friends', p: () => 'Share a moment with friends or a group. They only see what you choose to add.' },
  { tab: 'today', t: () => 'avatar', h: () => 'Your menu', p: () => 'Tap your initial for your plans, supervisors, settings and reminders.' },
  { tab: 'today', t: () => 'm-extras', menu: true, h: () => 'Extras', p: () => 'Change the theme, or replay this tour any time.' },
];
export const TOUR_N = STEPS.length;
const TABI: Record<string, number> = { today: 0, week: 1, plus: 2, body: 3, friends: 4 };

/** Where a tab sits in the bar: 5 equal columns (the + is the middle one) inside 6px of padding */
function tabX(barX: number, barW: number, i: number) { const cw = (barW - 12) / 5; return { cx: barX + 6 + cw * (i + 0.5), cw }; }
/** The rectangle to light up for a step, in window coordinates. round: draw a circle. */
async function spotFor(id: string, bar: Rect | null): Promise<(Rect & { round?: boolean }) | null> {
  if (id.startsWith('tab-')) {
    if (!bar) return null;
    const k = id.slice(4), { cx, cw } = tabX(bar.x, bar.w, TABI[k] ?? 0);
    if (k === 'plus') return { x: cx - 29, y: bar.y - 23, w: 58, h: 58, round: true };
    return { x: cx - cw / 2 + 2, y: bar.y + 2, w: cw - 4, h: 50 };
  }
  if (id === 't-body' || id === 't-next' || id === 'avatar') {
    const [hd, md, en] = await Promise.all([measure('t-head'), measure('t-mid'), measure('t-end')]);
    if (id === 'avatar') return hd ? { x: hd.x + hd.w - 44, y: hd.y + hd.h / 2 - 22, w: 44, h: 44, round: true } : null;
    if (id === 't-body') return hd && md ? { x: md.x, y: hd.y + hd.h + 16, w: md.w, h: md.y - (hd.y + hd.h + 16) } : null;
    return md && en ? { x: md.x, y: md.y + 12, w: md.w, h: en.y - md.y - 12 } : null;
  }
  return measure(id);
}

/* ---------- the dim with a lit-up hole and a yellow ring ---------- */
function rr(x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}
function dimXml(W: number, H: number, sp: (Rect & { round?: boolean }) | null, dark: boolean) {
  const fill = dark ? 'fill="#030610" fill-opacity="0.84"' : 'fill="#0A1028" fill-opacity="0.74"';
  if (!sp) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect x="0" y="0" width="${W}" height="${H}" ${fill}/></svg>`;
  const r = sp.round ? Math.max(sp.w, sp.h) / 2 : 18, hole = rr(sp.x, sp.y, sp.w, sp.h, r), ring = rr(sp.x - 1.5, sp.y - 1.5, sp.w + 3, sp.h + 3, r + 1.5);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><path fill-rule="evenodd" d="M0 0H${W}V${H}H0Z${hole}" ${fill}/><path d="${ring}" stroke="#F2C14E" stroke-width="3" fill="none"/></svg>`;
}

const Legend = () => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 8 }}>
    {([['Clear', 'light'], ['Cloudy', 'full'], ['Stormy', 'clash']] as [Weather, string][]).map(([w, l]) => (
      <View key={w} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <WxIcon w={w} size={16} color="#3A3F4B" />
        <Txt v="small" color="#181818" style={{ fontSize: 13.5 }}>{w} </Txt>
        <Txt v="small" color="#5F6470" style={{ fontSize: 12.5 }}>{l}</Txt>
      </View>
    ))}
  </View>
);

/** The menu, drawn under the tour so the last step can point at the extras */
function FauxMenu({ s }: { s: State }) {
  const C = useColors(), ins = useSafeAreaInsets();
  // 34 on every iPhone, as before. A taller Android navigation bar gets the full height, so the rows stay above it.
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.sheet, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingTop: 8, paddingBottom: Math.max(34, ins.bottom) }}>
      <View style={{ alignItems: 'center', marginBottom: 12 }}><View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: C.border }} /></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}><Txt v="h2" style={{ flex: 1 }}>SomaWay</Txt><Round icon="x" label="Close" size={36} onPress={() => {}} /></View>
      <Txt v="kicker" style={{ marginBottom: 8 }}>App</Txt>
      <View>
        <Row icon="palette" title="Theme" sub={PALETTES.find((x) => x.id === s.pal)?.name || 'Midnight'} />
        <Row icon="sliders" title="Settings" />
        <Row icon="route" title="Take the tour" style={{ marginBottom: 0 }} />
        <TourSpot id="m-extras" />
      </View>
    </View>
  );
}

function Tour({ s, i, bar, H, W }: { s: State; i: number; bar: Rect | null; H: number; W: number }) {
  const C = useColors(), L = colorsFor(s.pal, false), st = STEPS[i];
  const [sp, setSp] = useState<(Rect & { round?: boolean }) | null>(null), [bh, setBh] = useState(190);
  useEffect(() => {
    let live = true;
    const run = async () => {
      let r = await spotFor(st.t(s), bar);
      if ((!r || r.h < 8 || r.y > H - 40 || r.y + r.h < 40) && st.fb) r = await spotFor(st.fb, bar);
      if (!live) return;
      if (!r) { setSp(null); return; }
      // pad 6, keep it on screen and clear of the tab bar unless it is a tab
      const p = { x: r.x - 6, y: r.y - 6, w: r.w + 12, h: r.h + 12, round: r.round };
      const tabish = st.t(s).startsWith('tab-') || !!(st.fb && r.y >= (bar ? bar.y - 30 : H));
      const lo = tabish || st.menu ? H - 4 : (bar ? bar.y : H) - 4, top = Math.max(8, p.y), bot = Math.min(lo, p.y + p.h);
      setSp(bot - top < 24 ? null : { ...p, y: top, h: bot - top });
    };
    setSp(null);
    const T = [60, 320, 700].map((ms) => setTimeout(() => { run(); }, ms));
    return () => { live = false; T.forEach((t) => clearTimeout(t)); };
  }, [i, bar?.y, bar?.w, H]);
  const last = i === STEPS.length - 1;
  const below = !sp || sp.y + sp.h / 2 < H * 0.5;
  const top = !sp ? H * 0.36 : below ? Math.min(sp.y + sp.h + 12, H - 250) : H - Math.max(H - sp.y + 12, 24) - bh;
  const pose = tourPose(i);
  const bx = 14, bw = W - 28, cx = sp ? Math.max(bx + 26, Math.min(bx + bw - 26, sp.x + sp.w / 2)) : 0;
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => endTour(false)}>
      <View accessibilityViewIsModal accessibilityLabel="SomaWay tour" style={{ flex: 1 }}>
        {st.menu ? <FauxMenu s={s} /> : null}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}><SvgXml xml={dimXml(W, H, sp, C.dark)} width={W} height={H} /></View>
        <View onLayout={(e: { nativeEvent: { layout: { height: number } } }) => setBh(e.nativeEvent.layout.height)}
          style={{ position: 'absolute', left: bx, width: bw, top, backgroundColor: '#FFFFFF', borderRadius: 22, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 12 }}>
          {sp ? <View style={{ position: 'absolute', left: cx - bx - 9, width: 18, height: 18, backgroundColor: '#FFFFFF', borderRadius: 3, transform: [{ rotate: '45deg' }], ...(below ? { top: -8 } : { bottom: -8 }) }} /> : null}
          <Txt v="small" color="#5F6470" style={{ fontSize: 12.5 }}>{i + 1} of {STEPS.length}</Txt>
          <Txt v="sec" color="#181818" style={{ fontSize: 18, lineHeight: 23, marginTop: 4, paddingRight: 8 }}>{st.h(s)}</Txt>
          <Txt v="body" color="#3A3F4B" style={{ fontSize: 14, lineHeight: 20.3, marginTop: 4 }}>{st.p(s)}</Txt>
          {st.legend ? <Legend /> : null}
          {st.legend && !none(s) ? <Txt v="small" color="#5F6470" style={{ marginTop: 8 }}>Under your sleep goal or feeling low? Today moves one step heavier.</Txt> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 }}>
            <Pressable accessibilityRole="button" onPress={() => endTour(false)} hitSlop={6} style={{ paddingVertical: 8, paddingHorizontal: 4 }}>
              <Txt v="body" color="#5F6470" style={{ fontSize: 14.5 }}>Skip tour</Txt>
            </Pressable>
            <View style={{ flex: 1 }} />
            {i > 0 ? (
              <Pressable accessibilityRole="button" onPress={() => goStep(i - 1)} style={({ pressed }: { pressed: boolean }) => ({ minHeight: 40, paddingHorizontal: 18, borderRadius: 100, borderWidth: 1, borderColor: '#C9CED8', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
                <Txt v="med" color="#181818">Back</Txt>
              </Pressable>
            ) : null}
            <Pressable accessibilityRole="button" onPress={() => (last ? endTour(true) : goStep(i + 1))} style={({ pressed }: { pressed: boolean }) => ({ minHeight: 40, paddingHorizontal: 20, borderRadius: 100, backgroundColor: L.primary, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
              <Txt v="med" color={L.onPrimary}>{last ? 'Done' : 'Next'}</Txt>
            </Pressable>
          </View>
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: bx + bw - pose.W - 4, top: top - (pose.y + 27 * pose.s) + 5 }}>
          <Buddy xml={pose.xml} width={pose.W} height={pose.H} />
        </View>
      </View>
    </Modal>
  );
}

/* ---------- the buddy on the tab bar ---------- */
/** Goes first inside Home's tab bar. Draws the napping buddy and runs the tour. */
export function HomeBuddy({ tab, setTab }: { tab: TabK; setTab: (t: TabK) => void }) {
  const s = useStore(), C = useColors(), win = useWindowDimensions(), i = useTour();
  const [bar, setBar] = useState<Rect | null>(null), [w, setW] = useState(win.width), [tip, setTip] = useState<string | null>(null), [ask, setAsk] = useState(false);
  const hop = useRef(new Animated.Value(0)).current, lastTab = useRef<string | null>(null);
  /** The note each tab showed last, so the next tap shows a different one */
  const said = useRef<Partial<Record<TabK, string>>>({});
  // the tour picks the tab for each step; Try it pages can ask for a tab too
  useEffect(() => { if (i != null) setTab(STEPS[i].tab); }, [i]);
  useEffect(() => { if (pend) { setTab(pend); pend = null; } });
  useEffect(() => { if (tab === 'body') setBodySeen(); }, [tab]);
  useEffect(() => {
    if (lastTab.current && lastTab.current !== tab) { hop.setValue(-14); Animated.timing(hop, { toValue: 0, duration: 450, useNativeDriver: true }).start(); }
    lastTab.current = tab; setTip(null);
  }, [tab]);
  // longer notes stay up a little longer
  useEffect(() => { if (!tip) return; const t = setTimeout(() => setTip(null), Math.max(5000, tip.length * 80)); return () => clearTimeout(t); }, [tip]);
  // after setup, ask once if she wants the tour
  const askNow = s.onboarded && !s.demo && !s.tourAsked && !s.tourDone && tab === 'today' && i == null;
  useEffect(() => { if (!askNow) return; const t = setTimeout(() => setAsk(true), 500); return () => clearTimeout(t); }, [askNow]);
  // where the bar is on screen, for the tour
  useEffect(() => { if (i == null) return; measure('bar').then((r) => { if (r && (!bar || r.y !== bar.y || r.w !== bar.w)) setBar(r); }); }, [i, win.height, win.width]);

  const k = TABI[tab] ?? 0, { cx } = tabX(0, w, k), zLeft = cx + NAP.BX > w - 2;
  const show = s.buddy !== false && i == null && !ask;
  const bw = 230, tx = Math.max(12, Math.min(w - 12 - bw, cx - bw / 2));
  const fade = C.tab.startsWith('#') && C.tab.length === 7 ? C.tab + '00' : 'transparent';
  const later = () => { setAsk(false); setTourAsked(); };
  const talk = () => { const t = nextNote(budNotes(s, tab), said.current[tab]); said.current[tab] = t; setTip(t); };
  return (
    <View pointerEvents="box-none" onLayout={(e: { nativeEvent: { layout: { width: number } } }) => setW(e.nativeEvent.layout.width)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      <TourSpot id="bar" />
      {show ? <>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -60, height: 60 }}>
          <LinearGradient colors={[fade, C.tab]} locations={[0, 0.8]} style={{ flex: 1 }} />
        </View>
        {tip ? (
          <View pointerEvents="box-none" style={{ position: 'absolute', left: tx, width: bw, bottom: '100%', marginBottom: 46, alignItems: 'center' }}>
            <Pressable accessibilityRole="text" accessibilityLabel={tip} accessibilityLiveRegion="polite" onPress={() => setTip(null)} style={{ backgroundColor: '#162540', borderRadius: 14, paddingVertical: 9, paddingHorizontal: 12, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 9, shadowOffset: { width: 0, height: 6 }, elevation: 5 }}>
              <Txt v="body" color="#FFFFFF" style={{ fontSize: 13, lineHeight: 17.5, textAlign: 'center', fontFamily: F.body }}>{tip}</Txt>
            </Pressable>
          </View>
        ) : null}
        <Animated.View style={{ position: 'absolute', left: cx - NAP.BX, top: -(NAP.cy + 27 * NAP.s) + 1, width: NAP.W, height: NAP.H, transform: [{ translateY: hop }] }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Cloud buddy. Tap for a tip about this screen" accessibilityHint="Each tap shows a different tip" onPress={talk} style={{ width: NAP.W, height: NAP.H }}>
            <Buddy xml={napXml(tip != null, zLeft)} width={NAP.W} height={NAP.H} />
          </Pressable>
        </Animated.View>
      </> : null}
      {i != null ? <Tour s={s} i={i} bar={bar} H={win.height} W={win.width} /> : null}
      <Sheet visible={ask} onClose={later} title="Want a quick tour?" sub="One minute. We will show you where to check in, how the forecast works, how to plan a stormy day, your Body tab, Friends and a few extras.">
        <Btn label="Show me around" onPress={() => { later(); setTimeout(startTour, 350); }} />
        <Btn kind="light" style={{ marginTop: 8 }} label="Not now" onPress={() => { later(); toast('You can take the tour any time from your menu'); }} />
      </Sheet>
    </View>
  );
}
