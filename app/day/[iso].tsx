import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '../../src/theme';
import { Btn, Card, Chip, Header, Row, Screen, Sec, Sheet, Sq, TCard, Txt, toast } from '../../src/ui/kit';
import { WxTile } from '../../src/ui/parts';
import { addDays, dLabel, dLong, FULL, fmtH, wdOf, wkOf, andJ } from '../../src/logic/dates';
import { fc, fcBase, focusMon, heavy, hours, itemsOn, reasons, shiftOn, timeline, todayIso } from '../../src/logic/forecast';
import { BL, bodyOf, fwOf, headacheCount } from '../../src/logic/body';
import { ARTS } from '../../src/logic/content';
import { fcFit, fcKeep, fcUndo, fcYes, reqFor, useStore } from '../../src/store';
import { supName } from '../../src/screens/Today';

export default function Day() {
  const s = useStore(), C = useColors();
  const { iso } = useLocalSearchParams<{ iso: string }>();
  const [add, setAdd] = useState(false), [noSup, setNoSup] = useState(false);
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const ti = todayIso(s), past = iso < ti, fm = focusMon(s), w = fc(s, iso), h = hours(s, iso);
  const wk = wkOf(iso), rel = past ? (wk === wkOf(ti) ? '' : wk === addDays(wkOf(ti), -7) ? ' · Last week' : '') : iso > addDays(fm, 6) ? (wk === addDays(fm, 7) ? ' · Next week' : '') : '';
  const tooEarly = iso > addDays(fm, 6);
  const a = s.fcAdj[iso], g = s.fcSug, sh = shiftOn(s, iso), r = reqFor(s, iso), cur = fcBase(s, iso);
  const R = reasons(s, iso, { headaches: headacheCount(s) }).filter((x) => !(s.nv.head === 'no' && x.t.startsWith('Headaches')));
  const day = FULL[wdOf(iso)], b = bodyOf(s, iso);
  const its = itemsOn(s, iso);
  const fit = (dir: 'lighter' | 'heavier') => { const to = fcFit(iso, dir); toast(`${day} is now ${to}. Only you see this.`); };
  const plan = () => (s.sups.length ? router.push(`/ask?iso=${iso}`) : setNoSup(true));

  return (
    <Screen>
      <Header title={day} />
      <Txt v="kicker">{dLong(iso)}{rel}</Txt>
      <TCard style={{ marginTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <WxTile w={w} size={64} />
          <View style={{ flex: 1 }}>
            <Txt v="kicker">{past ? 'Forecast was' : a ? 'Forecast · updated' : 'Forecast'}</Txt>
            <Txt v="h2" style={{ marginTop: 2 }}>{w}</Txt>
          </View>
          <View style={{ alignItems: 'flex-end' }}><Txt v="title">{h ? fmtH(h) : '–'}</Txt><Txt v="small">busy hours</Txt></View>
        </View>
        <View style={{ marginTop: 14 }}>
          {timeline(s, iso).map((x, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 12, paddingVertical: 6 }}>
              <Txt v="small" style={{ width: 70 }}>{x.time}</Txt>
              <Txt v="body" style={{ flex: 1, textDecorationLine: x.done ? 'line-through' : 'none' }}>{x.label}</Txt>
            </View>
          ))}
          {!timeline(s, iso).length ? <Txt v="lead" style={{ marginTop: 0 }}>Nothing planned yet.</Txt> : null}
        </View>
        {!past ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
            <Txt v="med" style={{ marginRight: 6, marginBottom: 8 }}>Look right?</Txt>
            <Chip small label="Lighter" disabled={cur === 'Clear'} onPress={() => fit('lighter')} />
            <Chip small label="Heavier" disabled={cur === 'Stormy'} onPress={() => fit('heavier')} />
          </View>
        ) : null}
      </TCard>

      {g && g.status === 'pending' && g.iso === iso ? (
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

      {its.length ? (
        <Sec title="On this day">
          {its.map((i) => <Row key={i.id} icon={i.type === 'shift' ? 'shift' : i.type === 'deadline' ? 'flag' : i.type === 'rest' ? 'moon' : 'star'} title={i.title} sub={i.type === 'shift' && i.sup ? `Supervisor: ${s.sups.find((x) => x.id === i.sup)?.name || '–'}` : i.type === 'deadline' ? (i.done ? 'Done' : 'Tap to edit or tick off') : i.repeat ? 'Every week' : undefined} onPress={() => router.push(`/edit?id=${i.id}&iso=${iso}`)} />)}
        </Sec>
      ) : null}
      {!past ? <Btn kind="ghost" icon="plus" style={{ marginTop: 6 }} label={`Add to ${day}`} onPress={() => setAdd(true)} /> : null}

      <Sec title={`Why it ${past ? 'looked' : 'looks'} ${w}`}>
        {R.map((x, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 17, padding: 14, marginBottom: 9 }}>
            <Sq icon={x.ic} />
            <View style={{ flex: 1 }}>
              <Txt v="med">{x.t}</Txt>
              <Txt v="small" style={{ marginTop: 2 }}>{x.v}</Txt>
              {x.undo ? <Pressable onPress={() => { fcUndo(iso); toast(`${day} is back to ${fcBase({ ...s, fcAdj: {} }, iso)}`); }}><Txt v="med" style={{ marginTop: 6, textDecorationLine: 'underline', fontSize: 13.5 }}>Undo change</Txt></Pressable> : null}
            </View>
          </View>
        ))}
      </Sec>
      {heavy(w) && !past ? <Row style={{ marginTop: 4 }} sq={<Sq icon={ARTS[0].ic} bg={ARTS[0].c} color="#14224F" />} title={ARTS[0].t} sub={`Learn · ${ARTS[0].r}`} onPress={() => router.push('/learn/sleep')} /> : null}

      {past ? (
        <Card style={{ marginTop: 12 }}>
          <Txt v="med">{dLabel(iso)} has passed</Txt>
          <Txt v="small" style={{ marginTop: 4 }}>The forecast said {w}.{b && b.en != null ? ` Your energy was ${BL[b.en]}.` : ' You did not check in that day.'}{fwOf(b).length ? ` You felt ${andJ(fwOf(b))}.` : ''}</Txt>
          {!b || b.en == null ? <Btn small kind="light" style={{ marginTop: 10 }} label="Add a check-in for that day" onPress={() => router.push(`/checkin?iso=${iso}`)} /> : null}
        </Card>
      ) : tooEarly ? (
        <Card style={{ marginTop: 12 }}>
          <Txt v="med">Too early to plan</Txt>
          <Txt v="small" style={{ marginTop: 4 }}>Plan {day} on Sunday {dLabel(addDays(wkOf(iso), -1)).split(' ').slice(1).join(' ')}, with the rest of that week. We'll remind you.</Txt>
        </Card>
      ) : r && r.status === 'sent' ? (
        <Row style={{ marginTop: 12 }} icon="send" title={`${r.kind === 'headsup' ? 'Heads-up' : 'Request'} sent to ${supName(s, r)}`} sub={r.reply === 'agreed' ? `${supName(s, r)} agreed` : r.reply === 'no' ? 'No change. Rest block added.' : r.kind === 'headsup' ? `Sent ${r.at}` : `Sent ${r.at} · Tap when they reply`} onPress={r.kind === 'request' && !r.reply ? () => router.push(`/reply?id=${r.id}`) : undefined} />
      ) : sh ? (
        <Btn style={{ marginTop: 14 }} arrow label={r && r.status === 'draft' ? 'Finish your message' : `Plan for ${day}`} onPress={() => (r && r.status === 'draft' ? router.push(`/ask?iso=${iso}&id=${r.id}`) : plan())} />
      ) : (
        <Card style={{ marginTop: 12 }}>
          <Txt v="med">No shift that day</Txt>
          <Txt v="small" style={{ marginTop: 4 }}>There is nothing to ask a supervisor. {heavy(w) ? 'Keep the evening free if you can.' : ''}</Txt>
        </Card>
      )}

      <Sheet visible={add} onClose={() => setAdd(false)} title={`Add to ${day}`}>
        {[['shift', 'Shift', 'shift'], ['deadline', 'Deadline', 'flag'], ['activity', 'Activity', 'star'], ['other', 'Other', 'cal']].map(([t, l, ic]) => (
          <Row key={t} icon={ic} title={l} onPress={() => { setAdd(false); setTimeout(() => router.push(`/edit?type=${t}&iso=${iso}`), 60); }} />
        ))}
      </Sheet>
      <Sheet visible={noSup} onClose={() => setNoSup(false)} title="Add your workplace first">
        <Txt v="lead" style={{ marginTop: 0, marginBottom: 16 }}>SomaWay writes this message to your supervisor, so it needs to know who they are. Add where you work and your supervisor in Profile.</Txt>
        <Btn label="Add workplace" onPress={() => { setNoSup(false); setTimeout(() => router.push('/profile?add=1'), 60); }} />
        <Btn kind="ghost" style={{ marginTop: 10 }} label="Not now" onPress={() => setNoSup(false)} />
      </Sheet>
    </Screen>
  );
}
