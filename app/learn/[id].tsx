import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { F, useColors } from '../../src/theme';
import { Btn, Round, Screen, Sq, Txt, toast } from '../../src/ui/kit';
import { Icon } from '../../src/ui/icons';
import { tipGo } from '../../src/ui/tips';
import { hasArt, LearnArt } from '../../src/ui/learnArt';
import { DEMO_SET, savedBlocked } from '../../src/ui/notif';
import { RemindRow } from '../../src/ui/remind';
import { LearnTimeChip, learnPick, RemindHint, RemRow, TimeChip } from '../../src/ui/remtime';
import { ARTS, tipView } from '../../src/logic/content';
import { setLearnRem, useStore } from '../../src/store';
import { askPermission } from '../../src/notify';
import { localIso } from '../../src/logic/dates';
import { remNow } from '../../src/logic/reminders';
import { learnRemAt, learnRemFor } from '../../src/logic/schedule';

const ABOUT: [string, string][] = [
  ['Your week becomes weather.', 'Shifts count the most, then deadlines, then activities. Classes add busy hours. Clear, Cloudy, Stormy or Clearing.'],
  ['Your body adds to it.', 'A short night or a Low start makes today one step heavier. Check in each morning, and again when your energy changes.'],
  ['It learns from you, with your OK.', 'On Sunday, compare the forecast with how you felt. Tell us why a day felt different and we may suggest a change. Nothing changes until you say yes.'],
  ['Plan the stormy days early.', 'SomaWay drafts a polite message to your supervisor. You check it and send it yourself, on WhatsApp or any app.'],
  ['Private by default.', 'Things about you (your sleep, energy, check-ins and plans) stay on your phone unless you choose to share them with people you pick. Friends features, like finding friends and sharing moments, go through our online server. Supervisors only see messages you send.'],
];

export default function Learn() {
  const s = useStore(), C = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const a = ARTS.find((x) => x.id === id), t = a ? null : tipView(s, id || '');
  const sleep = a?.id === 'sleep', name = sleep ? 'Lights-out reminder' : 'Reminder';
  const [time, setTime] = useState(sleep ? '10:30 PM' : '12:00 PM');
  const steps = a ? a.tips : t ? t.steps : ABOUT;
  const pic = a ? a.id : t ? t.id : 'about', head = hasArt(pic) || !!a || !!t;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  // Learn reminders live in your state, so reschedule() puts them back after a log out or a phone restart
  const remind = async (time: string) => {
    if (!time || !a) return;
    const ok = s.demo || (await askPermission());
    setLearnRem(a.id, time);
    toast(s.demo ? DEMO_SET : ok ? `We'll remind you at ${time}` : savedBlocked(time));
  };
  // a reminder you set here that is still ahead: the chip moves it. Before that, the chip only picks the time.
  const now = remNow(s), saved = a ? learnRemFor(s, a.id, now) : null, day = saved ? localIso(saved.date) : learnRemAt(time, now)?.iso;
  return (
    <Screen footer={a ? (saved ? <Btn label="Done" onPress={close} /> : <Btn label={`Remind me at ${time}`} icon="bell" onPress={() => remind(time)} />) : t ? <Btn label={t.btn} arrow onPress={() => tipGo(t, true)} /> : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, marginHorizontal: -6 }}>
        <View style={{ width: 48 }}><Round icon="x" label="Close" onPress={close} /></View>
        <Txt v="med" style={{ flex: 1, textAlign: 'center' }}>{a ? 'Learn' : t ? 'Try it' : 'How SomaWay works'}</Txt>
        <View style={{ width: 48 }} />
      </View>
      {hasArt(pic) ? <LearnArt id={pic} radius={24} style={{ marginTop: 8 }} /> : t ? (
        <View style={{ height: 150, borderRadius: 24, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
          <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}><Icon name={t.ic} size={46} color={C.onPrimary} /></View>
        </View>
      ) : a ? (
        <View style={{ height: 170, borderRadius: 24, backgroundColor: a.c, alignItems: 'center', justifyContent: 'center', marginTop: 8 }}><Icon name={a.ic} size={72} color="#14224F" /></View>
      ) : null}
      <Txt v="kicker" style={{ marginTop: head ? 18 : 4 }}>{a ? a.r : t ? 'Try it · 1 min' : '1 min read'}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>{a ? a.t : t ? t.t : 'How SomaWay works'}</Txt>
      {a ? <Txt v="lead" style={{ marginTop: 10 }}>{a.intro(s)}</Txt> : t?.intro ? <Txt v="lead" style={{ marginTop: 10 }}>{t.intro}</Txt> : null}
      <View style={{ marginTop: 14, gap: 16 }}>
        {steps.map(([h, sub], i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}><Txt v="small" color={C.onPrimary} style={{ fontSize: 13, fontFamily: F.med }}>{String(i + 1)}</Txt></View>
            <Txt v="body" style={{ flex: 1, fontSize: 15, lineHeight: 22, marginTop: 2 }}>{h} {sub}</Txt>
          </View>
        ))}
      </View>
      {t?.id === 'times' ? <View style={{ marginTop: 22 }}><RemindHint s={s} /><RemindRow s={s} k="sun" /><RemindRow s={s} k="mon" /></View> : null}
      {a ? (
        <View style={{ marginTop: 22 }}>
          <RemindHint s={s} />
          <RemRow sq={<Sq icon="bell" />} title={name} sub={saved ? 'Set. Only you see it.' : 'One quiet notification. Only you see it.'}
            lead={day === localIso(now) ? 'Today at' : 'Tomorrow at'}
            chip={saved ? <LearnTimeChip s={s} id={a.id} time={saved.time} what={name} />
              : <TimeChip time={time} what={name} pick={learnPick(a.id, name)} onChange={setTime} />} />
        </View>
      ) : null}
      {a ? <Txt v="small" style={{ marginTop: 12 }}>General wellbeing tips. This isn't medical advice.</Txt> : null}
    </Screen>
  );
}
