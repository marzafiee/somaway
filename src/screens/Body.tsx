import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { router } from 'expo-router';
import { F, useColors, type Colors } from '../theme';
import { Card, Chip, Chips, Row, Sec, Sq, TCard, Txt, toast } from '../ui/kit';
import { EnergyRow, Avatar } from '../ui/parts';
import { Battery, Icon } from '../ui/icons';
import { Hero, Soon } from '../ui/body';
import { wkRange, weekIsos, wdOf, wkOf } from '../logic/dates';
import { isFirstWeek, todayIso } from '../logic/forecast';
import { bodyMon, bodyOf, ciDays, commonTags, lwk, moveSoon, noticed, SOON, story, tiles, UNLOCK, words, type LRow, type Note } from '../logic/body';
import { moveWeek, trackOf, waterWeek, type WeekSum } from '../logic/track';
import { demoState } from '../logic/state';
import { nvNote, nvSet } from '../store';
import { TourSpot } from '../ui/tour';
import { LearnThumb } from '../ui/learnArt';
import type { State } from '../logic/types';

/** Efua's demo week: drawn faded behind sections that need more check-ins, so she can see what is coming */
let sample: State | null = null;
const SAMPLE = () => (sample = sample || demoState('sun'));

export function Tiles({ s }: { s: State }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {tiles(s).map((t) => (
        <View key={t.l} style={{ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 10, gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>{t.ic === 'bat' ? <Battery n={1} size={16} color={C.muted} /> : <Icon name={t.ic} size={14} color={C.muted} />}<Txt v="small" style={{ fontSize: 12 }}>{t.l}</Txt></View>
          <Txt v="title">{t.v}</Txt>
          <Txt v="small" style={{ fontSize: 11.5 }} numberOfLines={2}>{t.s}</Txt>
        </View>
      ))}
    </View>
  );
}

/** Bars: sleep each night, dark when 1h or more under the goal. Line: busy hours that day. */
function chartXml(L: LRow[], w: number, C: Colors, goal: number, ghost = false) {
  const H = 150, x0 = 26, cw = (w - x0 - 4) / 7, top = 8, bot = 22, max = 10;
  const y = (h: number) => top + (H - top - bot) * (1 - Math.min(h, max) / max);
  let s = `<svg viewBox="0 0 ${w} ${H}" width="${w}" height="${H}">`;
  [0, 5, 10].forEach((g) => { s += `<line x1="${x0}" x2="${w}" y1="${y(g)}" y2="${y(g)}" stroke="${C.border}" stroke-width="1" stroke-dasharray="3 4"/>${ghost ? '' : `<text x="0" y="${y(g) + 4}" font-size="10" fill="${C.muted}">${g}h</text>`}`; });
  L.forEach((x, i) => { if (x.sl == null) return; const cx = x0 + cw * i + cw / 2, bw = Math.min(22, cw * 0.52); s += `<rect x="${cx - bw / 2}" y="${y(x.sl)}" width="${bw}" height="${y(0) - y(x.sl)}" rx="4" fill="${x.sl < goal - 1 ? C.wx.Stormy : C.wx.Clear}"/>`; });
  const pts = L.filter((x) => !x.fut).map((x) => `${x0 + cw * L.indexOf(x) + cw / 2},${y(x.h)}`).join(' ');
  if (pts) s += `<polyline fill="none" stroke="${C.text}" stroke-width="2" stroke-linejoin="round" points="${pts}"/>`;
  L.forEach((x, i) => { if (x.fut) return; s += `<circle cx="${x0 + cw * i + cw / 2}" cy="${y(x.h)}" r="3.8" fill="${C.surface}" stroke="${C.text}" stroke-width="2"/>`; });
  if (!ghost) L.forEach((x, i) => { s += `<text x="${x0 + cw * i + cw / 2}" y="${H - 4}" font-size="10.5" text-anchor="middle" fill="${C.muted}">${x.d}</text>`; });
  return s + '</svg>';
}
export function SleepChart({ s, ghost }: { s: State; ghost?: boolean }) {
  const C = useColors(), [w, setW] = useState(0), L = lwk(s);
  return (
    <Card style={{ padding: 14 }}>
      <Txt v="kicker">Sleep vs busy hours</Txt>
      <View style={{ marginTop: 10 }} accessible accessibilityLabel="Chart of your sleep each night and your busy hours each day" onLayout={(e) => setW(Math.floor(e.nativeEvent.layout.width))}>{w ? <SvgXml xml={chartXml(L, w, C, s.sleepGoal, ghost)} width={w} height={150} /> : <View style={{ height: 150 }} />}</View>
      <View style={{ gap: 4, marginTop: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: C.wx.Stormy }} /><Txt v="small" style={{ fontSize: 12 }}>Sleep (dark: 1h or more under your goal)</Txt></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.text }} /><Txt v="small" style={{ fontSize: 12 }}>Busy hours</Txt></View>
      </View>
    </Card>
  );
}
export function EnergyCard({ s, title = 'Energy by day', rows }: { s: State; title?: string; rows?: LRow[] }) {
  const L = rows || lwk(s);
  return (
    <Card style={{ padding: 14 }}>
      <Txt v="kicker" style={{ marginBottom: 10 }}>{title}</Txt>
      <EnergyRow today={todayIso(s)} rows={L.map((x) => ({ d: x.d, iso: x.iso, fut: x.fut, en: x.en, n: x.ent ? x.ent.length : 0 }))} />
    </Card>
  );
}
/** Energy by day, drawn as shapes only, for the faded sample */
function EnergyGhost({ s }: { s: State }) {
  const C = useColors();
  return <Card style={{ padding: 14 }}><View style={{ height: 18 }} /><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{lwk(s).map((x) => <View key={x.iso} style={{ flex: 1, alignItems: 'center', paddingVertical: 16 }}><Battery n={x.en} size={28} color={C.text} /></View>)}</View></Card>;
}
function Pill({ t, n }: { t: string; n: number }) {
  const C = useColors();
  return <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center', borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, borderRadius: 100, paddingVertical: 7, paddingHorizontal: 12, marginRight: 6, marginBottom: 6 }}><Txt v="med" style={{ fontSize: 13 }}>{t}</Txt><Txt v="small" style={{ fontSize: 12 }}>×{n}</Txt></View>;
}
export function Words({ s }: { s: State }) {
  const w = words(s);
  if (!w) return <Card><Txt v="lead" style={{ marginTop: 0 }}>Pick a word or two when you check in. They show up here, next to your busy days.</Txt></Card>;
  return (
    <Card>
      {w.groups.map((g, k) => (
        <View key={g.label} style={{ marginTop: k ? 12 : 0 }}>
          <Txt v="small" style={{ marginBottom: 8 }}>{g.label}</Txt>
          <Chips>{g.chips.map(([t, n]) => <Pill key={t} t={t} n={n} />)}</Chips>
        </View>
      ))}
      <Txt v="sec" style={{ marginTop: 8 }}>{w.ins}</Txt>
      <Txt v="small" style={{ marginTop: 6 }}>In your own words.</Txt>
    </Card>
  );
}
function Tags({ s }: { s: State }) {
  const c = commonTags(s);
  if (!c.length) return <Card><Txt v="lead" style={{ marginTop: 0 }}>Add a tag like Tired or Headache when you check in. The ones that come up most show here.</Txt></Card>;
  return <Chips>{c.map(([t, k]) => <Pill key={t} t={t} n={k} />)}</Chips>;
}
function NoteCard({ s, n, ghost }: { s: State; n: Note; ghost?: boolean }) {
  const C = useColors(), v = s.nv[n.k], [txt, setTxt] = useState(s.nvNote[n.k] || '');
  return (
    <Card style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 11, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}><Icon name={n.ic} size={20} color={C.tintText} /></View>
        <View style={{ flex: 1 }}>
          <Txt v="small" style={{ fontSize: 11.5, letterSpacing: 0.6, marginBottom: 2 }}>{n.src.toUpperCase()}</Txt>
          <Txt v="med">{n.t}</Txt>
          <Txt v="small" style={{ marginTop: 2 }}>{n.s}</Txt>
          {ghost ? <View style={{ flexDirection: 'row', gap: 7, marginTop: 10 }}>{[118, 92].map((w) => <View key={w} style={{ width: w, height: 34, borderRadius: 100, borderWidth: 1, borderColor: C.border }} />)}</View> : <Chips style={{ marginTop: 10 }}>
            <Chip small label="Sounds like me" icon={v === 'yes' ? 'check' : undefined} on={v === 'yes'} onPress={() => { nvSet(n.k, 'yes'); toast(v === 'yes' ? 'Answer cleared' : 'Kept in your patterns'); }} />
            <Chip small label="Not really" on={v === 'no'} onPress={() => { nvSet(n.k, 'no'); toast(v === 'no' ? 'Answer cleared' : "Got it. We'll stop using this one"); }} />
          </Chips>}
          {v === 'yes' ? <Txt v="small">Kept. We'll keep an eye on it.</Txt> : null}
          {v === 'no' ? (
            <View>
              <Txt v="small" style={{ marginBottom: 6 }}>What's closer? Optional</Txt>
              <TextInput value={txt} onChangeText={setTxt} onBlur={() => { if (txt !== (s.nvNote[n.k] || '')) nvNote(n.k, txt.trim()); }}
                placeholder="e.g. Late nights on my phone" placeholderTextColor={C.muted} multiline accessibilityLabel="What's closer? Optional"
                style={{ minHeight: 60, borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 10, fontFamily: F.body, fontSize: 14, color: C.text, textAlignVertical: 'top' }} />
              <Txt v="small" style={{ marginTop: 6 }}>Got it. We'll stop using this one.</Txt>
            </View>
          ) : null}
        </View>
      </View>
    </Card>
  );
}
/** Movement and water this week, each only when she tracks it */
function WeekCard({ w, empty, foot }: { w: WeekSum | null; empty: string; foot?: string | null }) {
  const C = useColors();
  return (
    <Card>
      {w ? <>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}><Txt v="big">{w.big}</Txt><Txt v="body" color={C.muted} style={{ flex: 1, marginBottom: 6 }}>{w.line}</Txt></View>
        <View style={{ flexDirection: 'row', marginTop: 12 }}>{w.cells.map((c) => <View key={c.d} style={{ flex: 1, alignItems: 'center', gap: 2 }}><Txt v="small">{c.d}</Txt><Txt v="med" style={{ fontSize: 14 }}>{c.t}</Txt></View>)}</View>
      </> : <Txt v="lead" style={{ marginTop: 0 }}>{empty}</Txt>}
      {foot ? <Txt v="small" style={{ marginTop: 12 }}>{foot}</Txt> : null}
    </Card>
  );
}
function Habits({ s }: { s: State }) {
  const t = trackOf(s.track), rows = lwk(s, wkOf(todayIso(s)));
  return <>
    {t.move ? <Sec title="Movement this week"><WeekCard w={moveWeek(rows)} empty="Nothing logged yet this week. Pick what you did when you check in." foot={moveSoon(s)} /></Sec> : null}
    {t.water ? <Sec title="Water this week"><WeekCard w={waterWeek(rows)} empty="Nothing logged yet this week. Count your glasses when you check in." /></Sec> : null}
  </>;
}
function Noticed({ s }: { s: State }) {
  const N = noticed(s);
  if (!N.length) return null;
  return (
    <Sec title="What we noticed">
      <Txt v="lead" style={{ marginTop: -4, marginBottom: 10 }}>Tell us if these fit. You know your body best.</Txt>
      {N.map((n) => <NoteCard key={n.k} s={s} n={n} />)}
    </Sec>
  );
}

export default function Body({ s, onMenu }: { s: State; onMenu: () => void }) {
  const ti = todayIso(s), n = ciDays(s), mon = bodyMon(s), mood = trackOf(s.track).mood;
  const early = isFirstWeek(s) || (!s.demo && n < UNLOCK.noticed);
  const open = (k: keyof typeof UNLOCK) => s.demo || n >= UNLOCK[k];
  const thisMon = wkOf(ti), showNow = mon !== thisMon;
  const nowRows = weekIsos(thisMon).map((iso) => { const b = iso <= ti ? bodyOf(s, iso) : null; return { d: wdOf(iso), iso, fut: iso > ti, en: b && b.en != null ? b.en : null, n: b && b.ent ? b.ent.length : 0 }; });
  const X = SAMPLE;
  /** In the first week each section has a title, and waits with a faded sample until it has enough days */
  const part = (k: keyof typeof UNLOCK, real: React.ReactNode, demo: () => React.ReactNode, titled = true) =>
    open(k) ? (titled ? <Sec title={SOON[k][0]}>{real}</Sec> : <View style={{ marginTop: 12 }}>{real}</View>) : <Sec title={SOON[k][0]}><Soon k={k} n={n} sample={demo()} /></Sec>;
  const learn = <Row style={{ marginTop: 18 }} sq={<LearnThumb id="empty" inButton />} title="Signs you're running on empty" sub="Learn · 3 min read" onPress={() => router.push('/learn/empty')} />;
  const foot = <Txt v="small" style={{ marginTop: 10, textAlign: 'center' }}>Based on what you logged. SomaWay is not medical advice.</Txt>;
  const thisWeek = showNow && nowRows.some((x) => x.en != null) ? <View style={{ marginTop: 12 }}><Card style={{ padding: 14 }}><Txt v="kicker" style={{ marginBottom: 10 }}>This week so far</Txt><EnergyRow today={ti} rows={nowRows} /></Card></View> : null;
  const head = (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
      <View style={{ flex: 1 }}><Txt v="kicker">{early ? 'Your sleep and energy' : `Last week · ${wkRange(mon)}`}</Txt><Txt v="h1" style={{ marginTop: 4 }}>Body</Txt></View>
      <Avatar name={s.name} size={44} onPress={onMenu} />
    </View>
  );
  if (early) {
    const nx = noticed(X())[0];
    return (
      <View>
        {head}
        <Hero s={s} n={n} />
        {thisWeek}
        {part('avg', <Tiles s={s} />, () => <Tiles s={X()} />)}
        {mood ? part('words', <Words s={s} />, () => <Words s={X()} />) : null}
        {part('chart', <SleepChart s={s} />, () => <SleepChart s={X()} ghost />, false)}
        {part('tags', <Tags s={s} />, () => <Tags s={X()} />)}
        <Habits s={s} />
        {open('noticed') ? <Noticed s={s} /> : <Sec title={SOON.noticed[0]}><Soon k="noticed" n={n} sample={nx ? <NoteCard s={X()} n={nx} ghost /> : undefined} /></Sec>}
        {part('energy', <EnergyCard s={s} />, () => <EnergyGhost s={X()} />, false)}
        {learn}
        {foot}
      </View>
    );
  }
  const st = story(s), common = commonTags(s);
  return (
    <View>
      {head}
      <TCard style={{ marginTop: 16 }}><Txt v="kicker">Last week</Txt><Txt v="title" style={{ marginTop: 8 }}>{st.t}</Txt><Txt v="lead" style={{ marginTop: 4 }}>{st.s}</Txt><TourSpot id="b-story" /></TCard>
      <Row style={{ marginTop: 12, marginBottom: 0 }} sq={<Sq icon="copy" />} title="Make a summary for a counsellor" sub="Your sleep, energy and words over 2 or 4 weeks. You choose what goes in." onPress={() => router.push('/summary')} />
      {thisWeek}
      <View style={{ marginTop: 12 }}><Tiles s={s} /></View>
      {mood ? <Sec title="In your words"><Words s={s} /></Sec> : null}
      <View style={{ marginTop: 12 }}><SleepChart s={s} /></View>
      <View style={{ marginTop: 12 }}><EnergyCard s={s} /></View>
      <Habits s={s} />
      <Noticed s={s} />
      {common.length ? <Sec title="Most common"><Tags s={s} /></Sec> : null}
      {learn}
      {foot}
    </View>
  );
}
