import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '../src/theme';
import { Btn, GradBox, Header, Row, Screen, Sheet, Sq, Txt, toast } from '../src/ui/kit';
import { dNum, fromKey, FULL, mon3, wdOf } from '../src/logic/dates';
import { fc, fmtRange, shiftOn } from '../src/logic/forecast';
import { MAKEUP_H, mkDays, moveDays, reqName, reqPr, shortEndKey } from '../src/logic/ask';
import { addMakeUp, addRestBlock, askAgain, moveShift, replyAgreed, replyNo, shortenShift, useStore } from '../src/store';

/** Did they reply? Nothing in her week changes until she taps yes on one of the sheets. */
export default function Reply() {
  const s = useStore(), C = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = s.reqs.find((x) => x.id === Number(id));
  const [sheet, setSheet] = useState<null | 'move' | 'short' | 'keep'>(null), [to, setTo] = useState(''), [no, setNo] = useState(false);
  if (!r) return <Screen><Header title="Request" /><Txt v="lead">This request is no longer here.</Txt></Screen>;
  const nm = reqName(s, r), P = reqPr(s, r), pr = P.toLowerCase(), day = FULL[wdOf(r.iso)], sh = shiftOn(s, r.iso);
  const mv = moveDays(s, r.iso), mk = mkDays(s, r.iso), k = shortEndKey(sh), endAt = k != null ? fromKey(k) : '';
  const week = () => router.replace('/home?tab=week');
  const yes = r.ask === 'swap' && sh ? { sub: "Update this week's shift", go: () => { setTo(''); setSheet('move'); } }
    : r.offer ? { sub: `Plan the ${MAKEUP_H} hours you offered`, go: () => { setTo(mk[0] || ''); setSheet('keep'); } }
    : r.ask === 'short' && sh && endAt ? { sub: "Update this week's shift", go: () => setSheet('short') }
    : { sub: "Great. We'll note it on your week", go: () => { replyAgreed(r.id); toast('Noted. Nice work asking early'); week(); } };
  const pick = (d: string, big: boolean, sub?: string) => (
    <Pressable key={d} accessibilityRole="radio" accessibilityState={{ selected: to === d }} onPress={() => setTo(d)}
      style={{ flex: big ? 1 : undefined, flexDirection: big ? 'column' : 'row', alignItems: big ? 'flex-start' : 'center', padding: big ? 16 : 14, borderRadius: 16, borderWidth: to === d ? 2 : 1,
        borderColor: to === d ? C.primary : C.border, backgroundColor: to === d ? C.tint : C.surface, marginBottom: big ? 0 : 8 }}>
      <Txt v="med" style={big ? undefined : { flex: 1 }}>{FULL[wdOf(d)]}</Txt>
      {big ? <Txt v="title" style={{ marginTop: 6 }}>{dNum(d)} {mon3(d)}</Txt> : <Txt v="small">{sub}</Txt>}
    </Pressable>
  );

  if (no) return (
    <Screen footer={<>
      <Btn label="Add a rest block" arrow onPress={() => { replyNo(r.id); addRestBlock(r.iso); toast(`Rest block added to ${day} evening`); week(); }} />
      <Btn kind="ghost" arrow style={{ marginTop: 10 }} label="Not now" onPress={() => { replyNo(r.id); week(); }} />
    </>}>
      <Header title="Reply" onBack={() => setNo(false)} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 90 }}>
        <Sq icon="moon" size={64} />
        <Txt v="h1" style={{ marginTop: 22, textAlign: 'center' }}>That's okay.</Txt>
        <Txt v="lead" style={{ marginTop: 12, textAlign: 'center', paddingHorizontal: 10 }}>Want to plan a lighter {day} evening? We'll add a rest block from 7:00 to 9:00 PM. You can remove it any time.</Txt>
      </View>
    </Screen>
  );

  return (
    <Screen>
      <Header title={`${day}'s request`} />
      <Txt v="kicker">Sent {r.at}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>Did {nm} reply?</Txt>
      <Txt v="lead">Only you see this.</Txt>
      <GradBox g={C.hero} style={{ borderRadius: 22, padding: 20, marginTop: 18 }}>
        <Txt v="small" color={C.heroMuted}>Your message</Txt>
        <Txt v="body" color="#FFFFFF" style={{ fontSize: 17, lineHeight: 24, marginTop: 10 }}>{r.msg}</Txt>
      </GradBox>
      <View style={{ marginTop: 18 }}>
        <Row icon="check" title={`Yes, ${pr} agreed`} sub={yes.sub} onPress={yes.go} />
        <Row icon="x" title={`${P} said no`} sub="Plan a lighter evening instead" onPress={() => setNo(true)} />
        <Row icon="clock" title="No reply yet" sub="We'll ask again tomorrow" onPress={() => { askAgain(r.id); toast("We'll ask again tomorrow"); router.replace('/home'); }} />
      </View>

      <Sheet visible={sheet === 'move'} onClose={() => setSheet(null)} title="Update this week's shift" sub={`Move ${day}'s ${sh ? fmtRange(sh) : ''} shift to:`}>
        {mv.length ? <View style={{ flexDirection: 'row', gap: 10 }}>{mv.map((d) => pick(d, true))}</View> : <Txt v="lead" style={{ marginTop: 0 }}>{`No lighter days left this week. Tell ${nm} which day next week works.`}</Txt>}
        <Txt v="small" style={{ marginVertical: 12 }}>Just this week. Your usual {day} shift stays.</Txt>
        <Btn label="Update my week" arrow disabled={!to} onPress={() => { moveShift(r.id, to); setSheet(null); toast(`${day} updated`); week(); }} />
      </Sheet>
      <Sheet visible={sheet === 'short'} onClose={() => setSheet(null)} title="Update this week's shift" sub={`${day}'s ${sh ? fmtRange(sh) : ''} shift ends at ${endAt} instead.`}>
        <Txt v="small" style={{ marginBottom: 12 }}>Just this week. Your usual {day} shift stays.</Txt>
        <Btn label="Update my week" arrow onPress={() => { shortenShift(r.id); setSheet(null); toast(`${day}'s shift now ends at ${endAt.split(' ')[0]}`); week(); }} />
        <Btn kind="ghost" style={{ marginTop: 10 }} label="Not now" onPress={() => setSheet(null)} />
      </Sheet>
      <Sheet visible={sheet === 'keep'} onClose={() => setSheet(null)} title="Keep your word" sub={`You offered to make up the hours. Pick a lighter day for your ${MAKEUP_H} hours.`}>
        {mk.length ? mk.map((d) => pick(d, false, `${dNum(d)} ${mon3(d)} · ${fc(s, d)}, no shift`)) : <Txt v="lead" style={{ marginTop: 0 }}>{`No free days left this week. Tell ${nm} which day next week works.`}</Txt>}
        {r.ask === 'short' && endAt ? <Txt v="small" style={{ marginTop: 4 }}>{`${day}'s shift ends at ${endAt} too, this week only.`}</Txt> : null}
        <Txt v="small" style={{ marginVertical: 10 }}>{`We'll add it to your week with a reminder. Tell ${nm} the day you picked.`}</Txt>
        <Btn label="Add to my week" arrow disabled={!to} onPress={() => { if (r.ask === 'short' && endAt) shortenShift(r.id); addMakeUp(r.id, to); setSheet(null); toast(`Make-up hours added to ${FULL[wdOf(to)]}`); week(); }} />
      </Sheet>
    </Screen>
  );
}
