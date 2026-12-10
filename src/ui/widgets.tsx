// Previews of the five home screen widgets, drawn with your real week. They don't respond to taps.
import React from 'react';
import { Image, Text, View } from 'react-native';
import { F, useColors } from '../theme';
import { Txt } from './kit';
import { Battery, Icon, WxIcon } from './icons';
import { WeekStrip, WxTile } from './parts';
import { AppIcon } from './buddies';
import { PICS } from '../logic/pics';
import { BL } from '../logic/body';
import { focusMon, sleepMin, stormDay, todayIso } from '../logic/forecast';
import { fmtSl, wdOf } from '../logic/dates';
import { bodyTiles, bothText, friendMoment, tapText, weekLine, weekWidget, todayWords } from '../logic/widgets';
import type { State } from '../logic/types';

function Box({ children, pad = 16 }: { children: React.ReactNode; pad?: number }) {
  const C = useColors();
  return <View pointerEvents="none" style={{ backgroundColor: C.surface, borderRadius: 22, padding: pad, borderWidth: C.dark ? 1 : 0, borderColor: C.border, shadowColor: '#14224F', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 }}>{children}</View>;
}
function Hdr({ s }: { s: State }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 }}>
      <AppIcon size={20} />
      <Txt v="med" style={{ flex: 1, fontSize: 14 }}>SomaWay</Txt>
      <Txt v="small" style={{ fontSize: 11.5 }}>{weekWidget(s).date}</Txt>
    </View>
  );
}
function Pill({ label, light }: { label: string; light?: boolean }) {
  const C = useColors();
  return (
    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: light ? C.tint : C.primary }}>
      <Text style={{ fontFamily: F.med, fontSize: 13.5, color: light ? C.tintText : C.onPrimary }}>{label}</Text>
      <Icon name="arrow" size={14} color={light ? C.tintText : C.onPrimary} />
    </View>
  );
}
function WeekRow({ s }: { s: State }) {
  const C = useColors(), x = weekLine(s);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderColor: C.border }}>
      {x.wx ? <WxTile w={x.wx} size={28} radius={14} /> : <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}><Icon name={x.ic} size={14} color={C.tintText} /></View>}
      <View style={{ flex: 1 }}>
        <Txt v="med" style={{ fontSize: 13 }} numberOfLines={1}>{x.b}</Txt>
        <Txt v="small" style={{ fontSize: 11.5 }} numberOfLines={1}>{x.s}</Txt>
      </View>
      <Icon name="chevR" size={14} color={C.muted} />
    </View>
  );
}

/** Your week · Large */
export function WeekW({ s }: { s: State }) {
  const w = weekWidget(s), sun = wdOf(todayIso(s)) === 'Sun';
  return (
    <Box>
      <Hdr s={s} />
      <Txt v="title" style={{ fontSize: 20 }}>{w.title}</Txt>
      {w.sub ? <Txt v="small" style={{ fontSize: 13, marginTop: 3 }}>{w.sub}</Txt> : null}
      {w.act ? <Pill label={w.act} light={w.act === 'Plan it' || w.act === 'Finish it'} /> : null}
      {w.strip ? <>
        <Txt v="kicker" style={{ fontSize: 12.5, marginTop: 14, marginBottom: 4 }}>Your week</Txt>
        <View style={{ marginHorizontal: -4 }}><WeekStrip s={s} mon={focusMon(s)} today={sun ? '' : todayIso(s)} /></View>
      </> : null}
    </Box>
  );
}

/** Your body today · Large */
export function BodyW({ s }: { s: State }) {
  const C = useColors(), t = bodyTiles(s);
  const tile = (bg: string, ink: string, head: React.ReactNode, v: string, note: string, extra?: React.ReactNode) => (
    <View style={{ flex: 1, minHeight: 92, borderRadius: 14, padding: 9, backgroundColor: bg }}>
      {head}
      {extra}
      <Text style={{ fontFamily: F.med, fontSize: 15.5, color: ink, marginTop: 4 }} numberOfLines={1}>{v}</Text>
      <Text style={{ fontFamily: F.body, fontSize: 10.5, color: ink, opacity: 0.8, marginTop: 'auto' }} numberOfLines={2}>{note}</Text>
    </View>
  );
  const head = (ic: string | null, l: string, ink: string) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>{ic ? <Icon name={ic} size={11} color={ink} /> : null}<Text style={{ fontFamily: F.body, fontSize: 11, color: ink }}>{l}</Text></View>;
  const [a, b, c] = [C.wx.Cloudy, C.wx.Clear, C.wx.Clearing];
  const [ia, ib, ic] = [C.wxInk.Cloudy, C.wxInk.Clear, C.wxInk.Clearing];
  return (
    <Box>
      <Hdr s={s} />
      <Txt v="sec" style={{ marginBottom: 10 }}>Your body today</Txt>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {tile(a, ia, head('moon', 'Sleep', ia), t.sleep.v, t.sleep.note, <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.08)', marginTop: 6, overflow: 'hidden' }}><View style={{ width: `${t.sleep.pct}%`, height: 4, backgroundColor: C.primary }} /></View>)}
        {tile(b, ib, head(null, 'Energy', ib), t.energy.v, t.energy.note, <View style={{ marginTop: 4 }}><Battery n={t.energy.en} size={22} color={ib} /></View>)}
        {tile(c, ic, head('heart', 'Body', ic), t.body.v, t.body.note)}
      </View>
      <WeekRow s={s} />
    </Box>
  );
}

/** Body and week · Medium */
export function BothW({ s }: { s: State }) {
  const C = useColors(), [t, sub] = bothText(s), m = sleepMin(s), e = bodyTiles(s).energy.en, ws = todayWords(s), sd = stormDay(s);
  const chip = (k: string, icon: React.ReactNode, l: string, on = true) => (
    <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 26, paddingHorizontal: 9, borderRadius: 13, backgroundColor: on ? C.tint : C.seg }}>
      {icon}<Text style={{ fontFamily: F.body, fontSize: 11.5, color: on ? C.tintText : C.muted }}>{l}</Text>
    </View>
  );
  return (
    <Box>
      <Hdr s={s} />
      <Txt v="title" style={{ fontSize: 19 }}>{t}</Txt>
      <Txt v="small" style={{ fontSize: 12.5, marginTop: 4 }}>{sub}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        {m != null ? chip('sl', <Icon name="moon" size={12} color={C.tintText} />, fmtSl(m)) : null}
        {e != null ? chip('en', <Battery n={e} size={16} color={C.tintText} />, BL[e]) : chip('en', <Battery n={null} size={16} color={C.muted} />, 'Not checked in', false)}
        {ws.length ? chip('w', <Icon name="heart" size={12} color={C.tintText} />, ws[0]) : null}
        {sd ? <View key="sd" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 26, paddingHorizontal: 9, borderRadius: 13, backgroundColor: C.wx.Stormy }}><WxIcon w="Stormy" size={12} color={C.wxInk.Stormy} /><Text style={{ fontFamily: F.med, fontSize: 11.5, color: C.wxInk.Stormy }}>{wdOf(sd)}</Text></View> : null}
      </View>
    </Box>
  );
}

/** Tap to check in · Medium */
export function TapW({ s }: { s: State }) {
  const C = useColors(), [t, sub] = tapText(s), on = bodyTiles(s).energy.en;
  return (
    <Box>
      <Hdr s={s} />
      <Txt v="sec">{t}</Txt>
      <Txt v="small" style={{ fontSize: 12.5, marginTop: 3 }}>{sub}</Txt>
      <View style={{ flexDirection: 'row', gap: 5, marginTop: 10 }}>
        {BL.map((l, i) => (
          <View key={l} style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 7, borderRadius: 12, borderWidth: 1, borderColor: on === i ? C.primary : C.border, backgroundColor: on === i ? C.tint : 'transparent' }}>
            <Battery n={i} size={22} color={on === i ? C.tintText : C.text} />
            <Text style={{ fontFamily: F.body, fontSize: 10.5, color: C.text }}>{l}</Text>
          </View>
        ))}
      </View>
      <WeekRow s={s} />
    </Box>
  );
}

/** Friends · Small */
export function FriendW({ s, size = 150 }: { s: State; size?: number }) {
  const C = useColors(), f = friendMoment(s), pic = f && f.pic ? PICS[f.pic] : null;
  return (
    <View pointerEvents="none" style={{ width: size, height: size, borderRadius: 22, overflow: 'hidden', backgroundColor: C.primary }}>
      {pic ? <Image source={pic} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, width: size, height: size }} /> : null}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, backgroundColor: 'rgba(0,0,0,0.28)' }} />
      <View style={{ flex: 1, padding: 11, justifyContent: 'space-between' }}>
        <Text style={{ alignSelf: 'flex-start', fontFamily: F.med, fontSize: 9.5, letterSpacing: 0.8, color: '#FFFFFF', backgroundColor: 'rgba(0,0,0,0.3)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' }}>FRIENDS</Text>
        <View>
          <Text style={{ fontFamily: F.body, fontSize: 11, color: '#FFFFFF' }} numberOfLines={1}>{f ? `${f.n} · ${f.line}` : 'No moments yet'}</Text>
          <Text style={{ fontFamily: F.med, fontSize: 13, color: '#FFFFFF', marginTop: 2 }} numberOfLines={2}>{f ? f.cap : 'Tap to share a moment'}</Text>
        </View>
      </View>
    </View>
  );
}

export function WidgetFor({ k, s }: { k: string; s: State }) {
  return k === 'soma' ? <WeekW s={s} /> : k === 'body' ? <BodyW s={s} /> : k === 'both' ? <BothW s={s} /> : k === 'tap' ? <TapW s={s} /> : <FriendW s={s} />;
}
