import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { F, useColors } from '../../src/theme';
import { Btn, Round, Screen, TimeSheet, Txt, toast } from '../../src/ui/kit';
import { Icon } from '../../src/ui/icons';
import { tipGo } from '../../src/ui/tips';
import { hasArt, LearnArt } from '../../src/ui/learnArt';
import { ARTS, tipView } from '../../src/logic/content';
import { useStore } from '../../src/store';
import { askPermission } from '../../src/notify';
import { localIso, dObj, tkey } from '../../src/logic/dates';

const ABOUT: [string, string][] = [
  ['Your week becomes weather.', 'Shifts count the most, then deadlines, then activities. Classes add busy hours. Clear, Cloudy, Stormy or Clearing.'],
  ['Your body adds to it.', 'A short night or a Low start makes today one step heavier. Check in each morning, and again when your energy changes.'],
  ['It learns from you, with your OK.', 'On Sunday, compare the forecast with how you felt. Tell us why a day felt different and we may suggest a change. Nothing changes until you say yes.'],
  ['Plan the stormy days early.', 'SomaWay drafts a polite message to your supervisor. You check it and send it yourself, on WhatsApp or any app.'],
  ['Private by default.', 'Everything stays on your phone. Supervisors only see messages you send. Friends only see moments you share.'],
];

export default function Learn() {
  const s = useStore(), C = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [tp, setTp] = useState(false);
  const a = ARTS.find((x) => x.id === id), t = a ? null : tipView(s, id || '');
  const steps = a ? a.tips : t ? t.steps : ABOUT;
  const pic = a ? a.id : t ? t.id : 'about', head = hasArt(pic) || !!a || !!t;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  const remind = async (time: string) => {
    if (!time) return;
    const ok = await askPermission(); if (!ok) { toast('Turn on notifications in your phone settings'); return; }
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const N = require('expo-notifications'); const k = tkey(time) ?? 1350, d = dObj(localIso()), w = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), Math.floor(k / 60), k % 60);
      if (w.getTime() < Date.now()) w.setDate(w.getDate() + 1);
      await N.scheduleNotificationAsync({ content: { title: a?.id === 'sleep' ? 'Lights out soon' : a?.t || 'SomaWay', body: a?.id === 'sleep' ? 'A good night before a full day helps more than late prep.' : a?.tips[0][0] || '' }, trigger: { type: N.SchedulableTriggerInputTypes?.DATE ?? 'date', date: w, channelId: 'default' } });
      toast(`We'll remind you at ${time}`);
    } catch { toast("Couldn't set the reminder"); }
  };
  return (
    <Screen footer={a ? <Btn label="Set a reminder" icon="bell" onPress={() => setTp(true)} /> : t ? <Btn label={t.btn} arrow onPress={() => tipGo(t, true)} /> : undefined}>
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
      {a ? <Txt v="small" style={{ marginTop: 22 }}>General wellbeing tips. This isn't medical advice.</Txt> : null}
      <TimeSheet visible={tp} title={a?.id === 'sleep' ? 'Lights-out reminder' : 'Reminder'} value={a?.id === 'sleep' ? '10:30 PM' : '12:00 PM'} presets={a?.id === 'sleep' ? ['9:30 PM', '10:00 PM', '10:30 PM', '11:00 PM', '11:30 PM'] : ['7:00 AM', '11:00 AM', '12:00 PM', '5:00 PM']} onClose={() => setTp(false)} onDone={remind} />
    </Screen>
  );
}
