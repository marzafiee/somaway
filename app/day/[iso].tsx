import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '../../src/theme';
import { Btn, Card, Chip, Header, Row, Screen, Sheet, Sq, TCard, Txt, Underlined, toast } from '../../src/ui/kit';
import { Icon } from '../../src/ui/icons';
import { dayDiff, dLong, FULL, fmtDur, wdOf, wkOf } from '../../src/logic/dates';
import { busyPct, fc, fcBase, focusMon, heavy, hours, reasons, timeline, todayIso, wkLabel } from '../../src/logic/forecast';
import { dayAct } from '../../src/logic/ask';
import { headacheCount } from '../../src/logic/body';
import { ARTS } from '../../src/logic/content';
import { gcalLine } from '../../src/logic/gcal';
import { fcFit, fcKeep, fcUndo, fcYes, useStore } from '../../src/store';
import { DayReminders } from '../../src/ui/dayrems';
import { Dot, wxDot } from '../../src/screens/Week';
import { PastDayFeel } from '../../src/ui/pastday';
import { LearnThumb } from '../../src/ui/learnArt';

export default function Day() {
  const s = useStore(), C = useColors();
  const { iso } = useLocalSearchParams<{ iso: string }>();
  const [noSup, setNoSup] = useState(false);
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const ti = todayIso(s), past = iso < ti, fm = focusMon(s), w = fc(s, iso), h = hours(s, iso);
  const off = Math.round(dayDiff(fm, wkOf(iso)) / 7);
  const a = s.fcAdj[iso], g = s.fcSug, cur = fcBase(s, iso), act = dayAct(s, iso);
  const R = reasons(s, iso, { headaches: headacheCount(s) }).filter((x) => !(s.nv.head === 'no' && x.t.startsWith('Headaches')));
  const day = FULL[wdOf(iso)], tl = timeline(s, iso), here = off === 0, fromG = gcalLine(s, iso);
  const fit = (dir: 'lighter' | 'heavier') => { const to = fcFit(iso, dir); toast(`${day} is now ${to}. Only you see this.`); };
  const plan = () => (s.sups.length ? router.push(`/ask?iso=${iso}`) : setNoSup(true));
  const receipt = (top: string, main: string, onPress?: () => void) => (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.tint, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 18, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ flex: 1 }}><Txt v="small" color={C.tintText} style={{ fontSize: 12, opacity: 0.85 }}>{top}</Txt><Txt v="med" color={C.tintText} style={{ marginTop: 3 }}>{main}</Txt></View>
      {onPress ? <Icon name="chevR" size={16} color={C.tintText} /> : null}
    </Pressable>
  );
  const foot = act.k === 'plan' ? <Btn arrow label={`Plan for ${day}`} onPress={plan} />
    : act.k === 'finish' ? <Btn arrow label="Finish your message" onPress={() => router.push(`/ask?iso=${iso}&id=${act.id}`)} />
    : act.k === 'none' ? <Btn disabled label="Nothing to plan" onPress={() => {}} />
    : receipt(act.top, act.main, act.reply ? () => router.push(`/reply?id=${act.reply}`) : undefined);

  return (
    <Screen footer={foot}>
      <Header title={day} />
      <Txt v="kicker">{dLong(iso)}{off ? ` · ${wkLabel(off)}` : ''}</Txt>
      <PastDayFeel s={s} iso={iso} />
      <Card style={{ marginTop: 12, padding: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Txt v="kicker">{past ? 'Forecast was' : a && here ? 'Forecast · updated' : 'Forecast'}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}><Dot w={w} /><Txt v="h2" style={{ fontSize: 30, lineHeight: 36 }}>{w}</Txt></View>
          </View>
          <View accessible accessibilityLabel={h ? `${fmtDur(h).label} busy` : 'No busy hours'} style={{ alignItems: 'flex-end' }}><Txt v="h2" style={{ fontSize: 30, lineHeight: 36 }} numberOfLines={1}>{h ? fmtDur(h).text : '–'}</Txt><Txt v="small" style={{ fontSize: 12 }}>busy hours</Txt></View>
        </View>
        <View accessibilityLabel={`${fmtDur(h).label} of 11 hours`} style={{ height: 5, borderRadius: 3, backgroundColor: C.seg, marginTop: 16, overflow: 'hidden' }}>
          <View style={{ width: `${busyPct(h)}%`, height: 5, borderRadius: 3, backgroundColor: wxDot(C, w) }} />
        </View>
        <View style={{ marginTop: 12 }}>
          {(tl.length ? tl : [{ k: 0, time: 'All day', label: 'Nothing planned', done: false }]).map((x, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 12, paddingVertical: 4 }}>
              <Txt v="body" style={{ width: 80, fontSize: 14 }} color={C.quiet}>{x.time}</Txt>
              <Txt v="body" style={{ flex: 1, fontSize: 14, textDecorationLine: x.done ? 'line-through' : 'none' }}>{x.label}</Txt>
            </View>
          ))}
          {fromG ? <Txt v="small" style={{ marginTop: 6 }}>{fromG}</Txt> : null}
        </View>
        {!past && here ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.border, flexWrap: 'wrap' }}>
            <Txt v="body" style={{ marginRight: 4, marginBottom: 8, fontSize: 14 }}>Look right?</Txt>
            <Chip small label="Lighter" disabled={cur === 'Clear'} onPress={() => fit('lighter')} />
            <Chip small label="Heavier" disabled={cur === 'Stormy'} onPress={() => fit('heavier')} />
          </View>
        ) : null}
      </Card>

      {g && g.status === 'pending' && g.iso === iso && here && !past ? (
        <TCard style={{ marginTop: 12 }}>
          <Txt v="kicker">Suggested change</Txt>
          <Txt v="title" style={{ marginTop: 6 }}>Make {day} {g.to}?</Txt>
          <Txt v="lead" style={{ marginTop: 4 }}>Last {day} felt {g.dir} than {g.from}. Nothing changes until you say yes.</Txt>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            <Btn small label={`Yes, make it ${g.to}`} onPress={() => { fcYes(); toast(`${day} is now ${g.to}. Undo it from that day any time.`); }} />
            <Btn small kind="light" label={`Keep it ${g.from}`} onPress={() => { fcKeep(); toast(`Kept ${day} as ${g.from}`); }} />
          </View>
        </TCard>
      ) : null}

      {!past ? (
        <Pressable accessibilityRole="button" onPress={() => router.push(`/edit?iso=${iso}`)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, minHeight: 50, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.border, opacity: pressed ? 0.7 : 1 })}>
          <Icon name="plus" size={16} color={C.text} /><Txt v="body">Add to {day}</Txt>
        </Pressable>
      ) : null}
      {!past ? <DayReminders s={s} iso={iso} /> : null}

      {/* What could help (sleep and prep tips) goes here. It needs the sleep settings and the reminder sheet from other batches. */}

      <Txt v="sec" style={{ marginTop: 24, marginBottom: 10 }}>{`Why it ${past ? 'looked' : 'looks'} ${w}`}</Txt>
      {R.map((x, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 17, padding: 14, marginBottom: 9 }}>
          <Sq icon={x.ic} />
          <View style={{ flex: 1 }}>
            <Txt v="med">{x.t}</Txt>
            <Txt v="small" style={{ marginTop: 2 }}>{x.v}</Txt>
            {x.undo ? <Underlined size={13.5} align="flex-start" style={{ marginTop: 6 }} onPress={() => { fcUndo(iso); toast(`${day} is back to ${fcBase({ ...s, fcAdj: {} }, iso)}`); }}>Undo change</Underlined> : null}
          </View>
        </View>
      ))}
      {heavy(w) && !past ? <Row style={{ marginTop: 4 }} sq={<LearnThumb id={ARTS[0].id} inButton />} title={ARTS[0].t} sub={`Learn · ${ARTS[0].r}`} onPress={() => router.push('/learn/sleep')} /> : null}

      <Sheet visible={noSup} onClose={() => setNoSup(false)} title="Add your workplace first">
        <Txt v="lead" style={{ marginTop: 0, marginBottom: 16 }}>SomaWay writes this message to your supervisor, so it needs to know who they are. Add where you work and your supervisor in Profile.</Txt>
        <Btn label="Add workplace" onPress={() => { setNoSup(false); setTimeout(() => router.push('/profile?add=1'), 60); }} />
        <Btn kind="ghost" style={{ marginTop: 10 }} label="Not now" onPress={() => setNoSup(false)} />
      </Sheet>
    </Screen>
  );
}
