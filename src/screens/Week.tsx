import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '../theme';
import { Btn, Card, Chip, Chips, Round, Seg, Sheet, TCard, Txt } from '../ui/kit';
import { WxTile } from '../ui/parts';
import { Icon } from '../ui/icons';
import { addDays, dLabel, dLong, dNum, DAYS, fmtH, FULL, HOL, MONS, mon3, wdOf, weekIsos, wkOf, dObj, isoD } from '../logic/dates';
import { bodyBump, dayLine, fc, fcBase, focusMon, hours, itemsOn, LEGEND, todayIso, weekSummary, itemTime, TYPE_LABEL } from '../logic/forecast';
import { BL, bodyOf } from '../logic/body';
import { reqFor } from '../store';
import type { Item, State } from '../logic/types';
import { supName } from './Today';

/** Extra lines under a day in the week list */
export function rowLines(s: State, iso: string): string[] {
  const out: string[] = [], r = reqFor(s, iso), a = s.fcAdj[iso], ti = todayIso(s);
  if (r) {
    if (r.reply === 'agreed') out.push(r.swapTo ? `Updated after your swap. Shift moved to ${FULL[wdOf(r.swapTo)]}.` : `${supName(s, r)} agreed.`);
    else if (r.reply === 'no') out.push('No change at work. Rest block added.');
    else if (r.status === 'sent') out.push(`${r.kind === 'headsup' ? 'Heads-up' : 'Request'} sent ${r.at} · ${r.kind === 'headsup' ? 'Sent' : 'Waiting for reply'}`);
    else out.push('Message saved as a draft');
  }
  itemsOn(s, iso).forEach((i) => { if (i.note) out.push(i.note); });
  if (bodyBump(s, iso)) out.push(`${fc(s, iso)}, not ${fcBase(s, iso)}: your sleep and energy`);
  else if (a && iso >= ti) out.push(`${a.to}, not ${a.from}: ${a.manual ? 'you changed it' : 'changed with your OK'}`);
  const b = bodyOf(s, iso);
  if (iso <= ti && b && b.en != null) out.push(`Energy ${BL[b.en]}`);
  return out;
}

export function Legend({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title="What the weather means">
      {LEGEND.map(([w, t]) => (
        <View key={w} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <WxTile w={w} size={44} />
          <View style={{ flex: 1 }}><Txt v="med">{w}</Txt><Txt v="small">{t}</Txt></View>
        </View>
      ))}
      <Txt v="lead" style={{ marginBottom: 14 }}>The forecast comes from your shifts, deadlines, classes, sleep and energy. It's a forecast, not a score.</Txt>
      <Btn label="Got it" onPress={onClose} />
    </Sheet>
  );
}

function DayRow({ s, iso }: { s: State; iso: string }) {
  const C = useColors(), w = fc(s, iso), h = hours(s, iso), ti = todayIso(s), lines = rowLines(s, iso);
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/day/${iso}`)}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: iso === ti ? C.primary : C.border, borderRadius: 17, padding: 12, marginBottom: 8, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ width: 44 }}><Txt v="med">{wdOf(iso)}</Txt><Txt v="small" style={{ fontSize: 12 }}>{dNum(iso)} {mon3(iso)}</Txt></View>
      <View style={{ alignItems: 'center', width: 58 }}><WxTile w={w} size={38} /><Txt v="small" style={{ fontSize: 11, marginTop: 3 }}>{w}</Txt></View>
      <View style={{ flex: 1 }}>
        <Txt v="body" style={{ fontSize: 14 }} numberOfLines={2}>{dayLine(s, iso)}</Txt>
        {lines.map((l) => <Txt key={l} v="small" style={{ fontSize: 12, marginTop: 2 }} color={C.muted}>{l}</Txt>)}
      </View>
      <Txt v="med" style={{ fontSize: 14 }}>{h ? fmtH(h) : '–'}</Txt>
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

export default function Week({ s, view, setView }: { s: State; view: 'week' | 'month'; setView: (v: 'week' | 'month') => void }) {
  const C = useColors(), ti = todayIso(s), fm = focusMon(s);
  const [off, setOff] = useState(0), [leg, setLeg] = useState(false);
  const mon = addDays(fm, off * 7), past = mon < wkOf(ti);
  const [t, sub, w] = weekSummary(s, mon, past);
  const lbl = off === 0 ? (wdOf(ti) === 'Sun' ? 'Next week' : 'This week') : off === -1 ? (wdOf(ti) === 'Sun' ? 'This week' : 'Last week') : off === 1 ? (wdOf(ti) === 'Sun' ? 'In 2 weeks' : 'Next week') : off < 0 ? `${-off} weeks ago` : `In ${off} weeks`;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
        <View style={{ flex: 1 }}><Txt v="kicker">{dLabel(ti)}</Txt><Txt v="h1" style={{ marginTop: 4 }}>Your week</Txt></View>
        <Btn small kind="light" icon="edit" label="Edit week" onPress={() => router.push('/plan?step=2')} />
      </View>
      <Seg style={{ marginTop: 14, marginBottom: 12 }} options={[['week', 'Week'], ['month', 'Month']]} value={view} onChange={setView} />
      {view === 'month' ? <Month s={s} /> : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <Round icon="chevL" size={36} label="Earlier week" onPress={() => setOff(off - 1)} />
            <View style={{ flex: 1, alignItems: 'center' }}><Txt v="med">{`${dNum(mon)}–${dNum(addDays(mon, 6))} ${mon3(addDays(mon, 6))}`}</Txt><Txt v="small">{lbl}</Txt></View>
            <Round icon="chevR" size={36} label="Later week" onPress={() => setOff(off + 1)} />
          </View>
          <TCard style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Txt v="kicker">{past ? 'Forecast was' : 'Forecast'}</Txt>
                <Txt v="title" style={{ marginTop: 6 }}>{t}</Txt>
                <Txt v="lead" style={{ marginTop: 2 }}>{sub}</Txt>
              </View>
              <WxTile w={w} size={52} />
            </View>
            <Pressable onPress={() => setLeg(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
              <Icon name="info" size={15} color={C.text} /><Txt v="med" style={{ fontSize: 13.5, textDecorationLine: 'underline' }}>What do these mean?</Txt>
            </Pressable>
          </TCard>
          {weekIsos(mon).map((iso) => <DayRow key={iso} s={s} iso={iso} />)}
          <Txt v="small" style={{ marginTop: 6 }}>A forecast, not a score. Hours include classes, shifts, activities and deadline prep.</Txt>
          {off === 0 ? <Btn kind="ghost" style={{ marginTop: 14 }} label={wdOf(ti) === 'Sun' ? 'See this week' : 'See last week'} onPress={() => setOff(-1)} /> : <Btn kind="ghost" style={{ marginTop: 14 }} label="Back to your week" onPress={() => setOff(0)} />}
        </>
      )}
      <Legend visible={leg} onClose={() => setLeg(false)} />
    </View>
  );
}
