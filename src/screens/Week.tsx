import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { router } from 'expo-router';
import { useColors, type Colors } from '../theme';
import { Btn, Card, Chip, Chips, GradBox, Round, Seg, Sheet, TCard, Txt } from '../ui/kit';
import { Avatar } from '../ui/parts';
import { Battery, Icon, WxIcon } from '../ui/icons';
import { addDays, dLabel, dLong, dNum, DAYS, fmtDur, fmtH, HOL, MONS, mon3, wdOf, weekIsos, wkOf, dObj, isoD, wkRange } from '../logic/dates';
import { dayLine, fc, focusMon, heroKicker, hours, isFirstWeek, itemsOn, LEGEND, todayIso, weekNote, weekSummary, wkLabel, itemTime, TYPE_LABEL, WEEK_AHEAD, WEEK_BACK } from '../logic/forecast';
import { lastReq, rowLines } from '../logic/ask';
import { BL, bodyOf } from '../logic/body';
import type { Item, State, Weather } from '../logic/types';
import { TourSpot } from '../ui/tour';

/** The coloured dot for a day's weather */
export function wxDot(C: Colors, w: Weather) { return w === 'Clear' ? C.art.sun : w === 'Clearing' ? C.art.rain : w === 'Cloudy' ? C.art.cloud : C.wx.Stormy; }
export function Dot({ w, size = 10 }: { w: Weather; size?: number }) {
  const C = useColors();
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: wxDot(C, w) }} />;
}

/** Sun, clouds and rain for the big forecast card */
function glyph(C: Colors, w: Weather) {
  const sun = C.art.sun, cl = w === 'Clearing' ? C.art.rain : C.art.cloud, rn = C.art.rain;
  if (w === 'Clear') return `<svg viewBox="0 0 190 160"><circle cx="102" cy="76" r="48" fill="${sun}"/></svg>`;
  const clouds = w === 'Clearing'
    ? `<rect x="5" y="72" width="110" height="46" rx="23" fill="${cl}"/><circle cx="69" cy="69" r="29" fill="${cl}"/>`
    : `<rect x="5" y="58" width="148" height="60" rx="30" fill="${cl}"/><circle cx="96" cy="62" r="39" fill="${cl}"/>`;
  const rain = w === 'Stormy' ? [[61, 138], [103, 145], [145, 138]].map(([x, y]) => `<line x1="${x - 9}" y1="${y + 13}" x2="${x + 9}" y2="${y - 13}" stroke="${rn}" stroke-width="4" stroke-linecap="round"/>`).join('') : '';
  return `<svg viewBox="0 0 190 160"><circle cx="140" cy="41" r="36" fill="${sun}"/>${clouds}${rain}</svg>`;
}

export function Legend({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const C = useColors();
  return (
    <Sheet visible={visible} onClose={onClose} title="What the weather means">
      {LEGEND.map(([w, t]) => (
        <View key={w} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <WxIcon w={w} size={24} color={C.text} />
          <View style={{ flex: 1 }}><Txt v="med">{w}</Txt><Txt v="small">{t}</Txt></View>
          <Dot w={w} />
        </View>
      ))}
      <Txt v="lead" style={{ marginBottom: 14 }}>The forecast comes from your shifts, deadlines, sleep and energy. It's there to help you plan.</Txt>
      <Btn label="Got it" onPress={onClose} />
    </Sheet>
  );
}

/** One day in the week list */
function DayRow({ s, iso, first }: { s: State; iso: string; first: boolean }) {
  const C = useColors(), w = fc(s, iso), h = hours(s, iso), ti = todayIso(s), lines = rowLines(s, iso);
  const b = iso < ti ? bodyOf(s, iso) : null, r = lastReq(s, iso);
  const open = () => (r && r.status === 'draft' && iso >= ti ? router.push(`/ask?iso=${iso}&id=${r.id}`) : router.push(`/day/${iso}`));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${dLong(iso)}, ${w}, ${h ? `${fmtDur(h).label} busy` : 'no busy hours'}`} onPress={open}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, paddingHorizontal: 15, borderTopWidth: first ? 0 : StyleSheet.hairlineWidth, borderColor: C.border, backgroundColor: pressed ? C.tint : 'transparent' })}>
      <View style={{ width: 44 }}>
        <Txt v="med" style={{ fontSize: 13, lineHeight: 16, alignSelf: 'flex-start', textDecorationLine: iso === ti ? 'underline' : 'none' }}>{wdOf(iso)}</Txt>
        <Txt v="small" style={{ fontSize: 12, lineHeight: 15 }} numberOfLines={1}>{dNum(iso)} {mon3(iso)}</Txt>
      </View>
      <Dot w={w} />
      <View style={{ flex: 1 }}>
        <Txt v="med" style={{ fontSize: 14 }}>{w}</Txt>
        <Txt v="small" style={{ fontSize: 12 }}>{dayLine(s, iso)}</Txt>
        {lines.map((l) => <Txt key={l} v="med" style={{ fontSize: 12, lineHeight: 16, marginTop: 2 }}>{l}</Txt>)}
        {b && b.en != null ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}><Battery n={b.en} size={15} color={C.quiet} /><Txt v="med" style={{ fontSize: 12 }} color={C.quiet}>Energy {BL[b.en]}</Txt></View>
        ) : null}
      </View>
      <Txt v="title" style={{ fontSize: 19, flexShrink: 0 }} numberOfLines={1}>{h ? fmtDur(h).text : '–'}</Txt>
      <Icon name="chevR" size={14} color={C.muted} />
      <TourSpot id={'row-' + iso} />
    </Pressable>
  );
}

const CATS: [string, string][] = [['all', 'All'], ['school', 'School'], ['shift', 'Shifts'], ['activity', 'Activities'], ['other', 'Other']];
const catOf = (i: Item) => (i.type === 'deadline' ? 'school' : i.type === 'rest' ? 'other' : i.type);

function Month({ s }: { s: State }) {
  const C = useColors(), ti = todayIso(s);
  const [sel, setSel] = useState(ti), [cat, setCat] = useState('all');
  const d0 = dObj(sel), first = isoD(new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), 1)));
  const start = wkOf(first), cells: string[] = [];
  for (let k = 0; k < 42; k++) cells.push(addDays(start, k));
  const month = d0.getUTCMonth();
  const rows = [0, 1, 2, 3, 4, 5].map((r) => cells.slice(r * 7, r * 7 + 7)).filter((r) => r.some((x) => dObj(x).getUTCMonth() === month));
  const dot: Record<string, string> = { school: C.wx.Cloudy, shift: C.primary, activity: C.wx.Clear, other: C.wx.Clearing, hol: '#E58F65' };
  const show = (iso: string) => itemsOn(s, iso).filter((i) => cat === 'all' || catOf(i) === cat);
  const step = (n: number) => { const d = dObj(first); d.setUTCMonth(d.getUTCMonth() + n); setSel(isoD(d)); };
  const its = show(sel);
  return (
    <View>
      <Chips style={{ marginTop: 4 }}>{CATS.map(([k, l]) => <Chip key={k} small label={l} on={cat === k} onPress={() => setCat(k)} />)}</Chips>
      <Card style={{ padding: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Round icon="chevL" size={34} label="Last month" onPress={() => step(-1)} />
          <Txt v="title" style={{ flex: 1, textAlign: 'center' }}>{MONS[month]} {d0.getUTCFullYear()}</Txt>
          <Round icon="chevR" size={34} label="Next month" onPress={() => step(1)} />
        </View>
        <View style={{ flexDirection: 'row' }}>{DAYS.map((d) => <Txt key={d} v="small" style={{ flex: 1, textAlign: 'center', fontSize: 12 }}>{d[0]}</Txt>)}</View>
        {rows.map((r, k) => (
          <View key={k} style={{ flexDirection: 'row' }}>
            {r.map((iso) => {
              const inM = dObj(iso).getUTCMonth() === month, on = iso === sel, cs: string[] = Array.from(new Set(show(iso).map(catOf)));
              if (HOL[iso]) cs.unshift('hol');
              return (
                <Pressable key={iso} accessibilityRole="button" accessibilityLabel={dLong(iso)} onPress={() => setSel(iso)} style={{ flex: 1, alignItems: 'center', paddingVertical: 6 }}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.primary : iso === ti ? C.tint : 'transparent' }}>
                    <Txt v="med" style={{ fontSize: 14 }} color={on ? '#FFFFFF' : inM ? C.text : C.muted}>{dNum(iso)}</Txt>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 2, height: 6, marginTop: 2 }}>{cs.slice(0, 3).map((c) => <View key={c} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: dot[c] }} />)}</View>
                </Pressable>
              );
            })}
          </View>
        ))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
          {[['school', 'School'], ['shift', 'Shift'], ['activity', 'Activity'], ['other', 'Other'], ['hol', 'Holiday']].map(([k, l]) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot[k] }} /><Txt v="small" style={{ fontSize: 12 }}>{l}</Txt></View>
          ))}
        </View>
      </Card>
      <Card style={{ marginTop: 12 }}>
        <Txt v="title">{dLong(sel)}</Txt>
        <Txt v="small" style={{ marginTop: 2 }}>{fc(s, sel)} · {fmtH(hours(s, sel))} busy{HOL[sel] ? ` · ${HOL[sel]}` : ''}</Txt>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, marginBottom: its.length ? 10 : 0 }}>
          <Btn small kind="light" label="See forecast" onPress={() => router.push(`/day/${sel}`)} />
          <Btn small kind="ghost" icon="plus" label="Add" onPress={() => router.push(`/edit?iso=${sel}`)} />
        </View>
        {its.map((i) => (
          <Pressable key={i.id} onPress={() => router.push(`/edit?id=${i.id}&iso=${sel}`)} style={{ paddingVertical: 8, borderTopWidth: 1, borderColor: C.border }}>
            <Txt v="med">{i.title}</Txt>
            <Txt v="small">{TYPE_LABEL[i.type]} · {itemTime(i)}{i.repeat ? ' · Every week' : ''}</Txt>
          </Pressable>
        ))}
      </Card>
    </View>
  );
}

export default function Week({ s, view, setView, onMenu }: { s: State; view: 'week' | 'month'; setView: (v: 'week' | 'month') => void; onMenu?: () => void }) {
  const C = useColors(), ti = todayIso(s), fm = focusMon(s), first = isFirstWeek(s);
  const [off, setOff] = useState(0), [leg, setLeg] = useState(false);
  const mon = addDays(fm, off * 7), mv = view === 'month';
  const [t, sub, w] = weekSummary(s, mon, off < 0);
  const unplanned = off === 0 && wdOf(ti) === 'Sun' && !s.planned[fm];
  const link = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={{ alignSelf: 'center', marginTop: 14 }}><Txt v="med" style={{ fontSize: 13.5, textDecorationLine: 'underline' }}>{label}</Txt></Pressable>
  );
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 }}>
        <View style={{ flex: 1 }}><Txt v="kicker">{mv ? 'Calendar' : dLabel(ti)}</Txt><Txt v="h1" style={{ marginTop: 4 }}>{mv ? 'Your month' : 'Your week'}</Txt></View>
        {mv || off < 0 ? null : <Btn small kind="ghost" style={{ backgroundColor: C.surface }} label="Edit week" onPress={() => router.push(off ? `/plan?step=2&mon=${mon}` : '/plan?step=2')} />}
        {onMenu ? <Avatar name={s.name} size={44} onPress={onMenu} /> : null}
      </View>
      <Seg style={{ marginTop: 14, marginBottom: 12 }} options={[['week', 'Week'], ['month', 'Month']]} value={view} onChange={setView} />
      {mv ? <Month s={s} /> : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <View style={{ opacity: off <= -WEEK_BACK ? 0.35 : 1 }} pointerEvents={off <= -WEEK_BACK ? 'none' : 'auto'}><Round icon="chevL" size={34} label="Previous week" onPress={() => setOff(off - 1)} /></View>
            <View style={{ flex: 1, alignItems: 'center' }}><Txt v="med">{wkRange(mon)}</Txt><Txt v="small">{wkLabel(off)}</Txt></View>
            <View style={{ opacity: off >= WEEK_AHEAD ? 0.35 : 1 }} pointerEvents={off >= WEEK_AHEAD ? 'none' : 'auto'}><Round icon="chevR" size={34} label="Next week" onPress={() => setOff(off + 1)} /></View>
          </View>
          {off ? <View style={{ marginTop: -6, marginBottom: 12 }}>{link('Back to this week', () => setOff(0))}</View> : null}
          {unplanned ? (
            <TCard style={{ marginBottom: 14 }}>
              <Txt v="kicker">Sunday planning</Txt>
              <Txt v="title" style={{ marginTop: 6 }}>Your week isn't planned yet.</Txt>
              <Txt v="lead" style={{ marginTop: 2 }}>Check your shifts and deadlines to see your forecast.</Txt>
              <View style={{ marginTop: 12 }}><Btn small arrow label="Plan your week · 2 min" onPress={() => router.push('/plan')} /></View>
            </TCard>
          ) : null}
          <GradBox g={C.hero} style={{ borderRadius: 22, padding: 24, minHeight: 230 }}>
            <View pointerEvents="none" style={{ position: 'absolute', right: -9, bottom: 4 }}><SvgXml xml={glyph(C, w)} width={137} height={115} /></View>
            <Txt v="kicker" color={C.heroMuted}>{heroKicker(off)}</Txt>
            <Txt v="big" color="#FFFFFF" style={{ marginTop: 13, maxWidth: 210 }}>{t}</Txt>
            <Txt v="small" color={C.heroMuted} style={{ fontSize: 13, marginTop: 9, maxWidth: 180 }}>{sub}</Txt>
            <View style={{ flex: 1, minHeight: 20 }} />
            <Pressable accessibilityRole="button" onPress={() => setLeg(true)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
              <Txt v="med" color="#FFFFFF" style={{ fontSize: 12.5, textDecorationLine: 'underline' }}>What do these mean?</Txt><Icon name="arrow" size={14} color="#FFFFFF" />
            </Pressable>
          </GradBox>
          <Card style={{ padding: 0, marginTop: 14, overflow: 'hidden', borderRadius: 19 }}>
            {weekIsos(mon).map((iso, k) => <DayRow key={iso} s={s} iso={iso} first={k === 0} />)}
          </Card>
          <Txt v="small" style={{ marginTop: 14, textAlign: 'center', lineHeight: 19 }}>{weekNote(off, first, `${dNum(wkOf(s.firstUse || ti))} ${mon3(wkOf(s.firstUse || ti))}`)}</Txt>
          {off === 0 && !first ? link('See last week', () => router.push('/plan')) : null}
        </>
      )}
      <Legend visible={leg} onClose={() => setLeg(false)} />
    </View>
  );
}
