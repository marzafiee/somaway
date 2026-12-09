import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '../src/theme';
import { Btn, Header, Row, Screen, Sheet, TCard, Txt, toast } from '../src/ui/kit';
import { addDays, cap, dNum, FULL, mon3, wdOf, weekIsos, wkOf } from '../src/logic/dates';
import { fc, fmtRange, shiftOn, todayIso } from '../src/logic/forecast';
import { setReply, update, useStore } from '../src/store';
import { MAKEUP_H } from '../src/logic/ask';

export default function Reply() {
  const s = useStore(), C = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = s.reqs.find((x) => x.id === Number(id));
  const [move, setMove] = useState(false), [to, setTo] = useState(''), [mk, setMk] = useState(false);
  if (!r) return <Screen><Header title="Request" /><Txt v="lead">This request is no longer here.</Txt></Screen>;
  const sup = s.sups.find((x) => x.id === r.to), pr = sup ? sup.pr : 'they', day = FULL[wdOf(r.iso)], sh = shiftOn(s, r.iso), ti = todayIso(s);
  const free = weekIsos(wkOf(r.iso)).filter((d) => d !== r.iso && d > ti && !shiftOn(s, d));
  // Lighter days first: no shift and not Stormy, so the make-up hours don't cause a new storm
  const later = [...weekIsos(wkOf(r.iso)), ...weekIsos(addDays(wkOf(r.iso), 7))].filter((d) => d > r.iso && d > ti && !shiftOn(s, d) && fc(s, d) !== 'Stormy').slice(0, 4);
  const P = cap(pr), agree = 'agreed';
  return (
    <Screen>
      <Header title={`${day}'s request`} />
      <Txt v="kicker">Sent {r.at}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>Did {sup ? sup.name : 'they'} reply?</Txt>
      <Txt v="lead">Only you see this.</Txt>
      <TCard style={{ marginTop: 14 }}><Txt v="kicker">Your message</Txt><Txt v="body" style={{ marginTop: 8 }}>{r.msg}</Txt></TCard>
      <View style={{ marginTop: 16 }}>
        {r.ask === 'swap' && sh ? <Row icon="check" title={`Yes, ${pr} ${agree}`} sub="Update this week's shift" onPress={() => { setTo(free[free.length - 1] || ''); setMove(true); }} />
          : r.offer ? <Row icon="check" title={`Yes, ${pr} ${agree}`} sub={`Plan the ${MAKEUP_H} hours you offered`} onPress={() => { setTo(later[0] || ''); setMk(true); }} />
          : <Row icon="check" title={`Yes, ${pr} ${agree}`} sub="Great. We'll note it on your week" onPress={() => { setReply(r.id, 'agreed'); toast('Noted. Nice work asking early'); router.replace('/home?tab=week'); }} />}
        <Row icon="x" title={`${P} said no`} sub="Plan a lighter evening instead" onPress={() => { setReply(r.id, 'no'); toast(`Rest block added to ${day} evening`); router.replace('/home?tab=week'); }} />
        <Row icon="clock" title="No reply yet" sub="We'll ask again tomorrow" onPress={() => { update((d) => { const x = d.reqs.find((y) => y.id === r.id); if (x) x.askedIso = ti; }); toast("We'll ask again tomorrow"); router.replace('/home'); }} />
      </View>
      <Sheet visible={move} onClose={() => setMove(false)} title="Update this week's shift" sub={`Move ${day}'s ${sh ? fmtRange(sh) : ''} shift to:`}>
        {free.length ? free.map((d) => (
          <Pressable key={d} accessibilityRole="radio" accessibilityState={{ selected: to === d }} onPress={() => setTo(d)} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, borderWidth: to === d ? 2 : 1, borderColor: to === d ? C.primary : C.border, backgroundColor: C.surface, marginBottom: 8 }}>
            <Txt v="med" style={{ flex: 1 }}>{FULL[wdOf(d)]}</Txt><Txt v="small">{dNum(d)} {mon3(d)}</Txt>
          </Pressable>
        )) : <Txt v="lead">No free days left this week. You can still mark it as agreed.</Txt>}
        <Txt v="small" style={{ marginVertical: 8 }}>Just this week. Your usual {day} shift stays.</Txt>
        <Btn label="Update my week" onPress={() => { setReply(r.id, 'agreed', to || undefined); setMove(false); toast(to ? `Shift moved to ${FULL[wdOf(to)]}` : 'Noted'); router.replace('/home?tab=week'); }} />
      </Sheet>
      <Sheet visible={mk} onClose={() => setMk(false)} title="Keep your word" sub={`You offered to make up the hours. Pick a lighter day for your ${MAKEUP_H} hours.`}>
        {later.map((d) => (
          <Pressable key={d} accessibilityRole="radio" accessibilityState={{ selected: to === d }} onPress={() => setTo(d)} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, borderWidth: to === d ? 2 : 1, borderColor: to === d ? C.primary : C.border, backgroundColor: C.surface, marginBottom: 8 }}>
            <Txt v="med" style={{ flex: 1 }}>{FULL[wdOf(d)]}</Txt><Txt v="small">{dNum(d)} {mon3(d)} · {fc(s, d)}, no shift</Txt>
          </Pressable>
        ))}
        <Txt v="small" style={{ marginVertical: 8 }}>{`We'll add it to your week with a reminder. Tell ${sup ? sup.name : 'your supervisor'} the day you picked.`}</Txt>
        <Btn label="Add to my week" disabled={!to} onPress={() => { setReply(r.id, 'agreed', undefined, to); setMk(false); toast(`Make-up hours added to ${FULL[wdOf(to)]}`); router.replace('/home?tab=week'); }} />
      </Sheet>
    </Screen>
  );
}
