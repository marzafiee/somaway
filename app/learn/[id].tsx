import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '../../src/theme';
import { Btn, Card, Header, Screen, Sq, TimeSheet, Txt, toast } from '../../src/ui/kit';
import { ARTS, TIPS } from '../../src/logic/content';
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
  const a = ARTS.find((x) => x.id === id), t = TIPS.find((x) => x.id === id);
  const steps = a ? a.tips : t ? t.steps : ABOUT;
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
    <Screen footer={a ? <Btn label="Set a reminder" icon="bell" onPress={() => setTp(true)} /> : t && t.btn && t.go ? <Btn label={t.btn} arrow onPress={() => router.replace(t.go as never)} /> : undefined}>
      <Header title={a ? 'Learn' : t ? 'How to' : 'How SomaWay works'} />
      {a || t ? <Sq icon={(a || t)!.ic} bg={a?.c} color={a ? '#14224F' : undefined} size={52} /> : null}
      <Txt v="kicker" style={{ marginTop: 12 }}>{a ? a.r : t ? 'Try it · 1 min' : '1 min read'}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>{a ? a.t : t ? t.t : 'How SomaWay works'}</Txt>
      {a ? <Txt v="lead">{a.intro(s)}</Txt> : t?.intro ? <Txt v="lead">{t.intro}</Txt> : null}
      <View style={{ marginTop: 16 }}>
        {steps.map(([h, sub], i) => (
          <Card key={i} style={{ flexDirection: 'row', gap: 12, marginBottom: 10 }}>
            <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}><Txt v="med" color={C.tintText}>{String(i + 1)}</Txt></View>
            <View style={{ flex: 1 }}><Txt v="med">{h}</Txt><Txt v="small" style={{ marginTop: 2 }}>{sub}</Txt></View>
          </Card>
        ))}
      </View>
      {a ? <Txt v="small" style={{ marginTop: 6 }}>General wellbeing tips, not medical advice.</Txt> : null}
      <TimeSheet visible={tp} title={a?.id === 'sleep' ? 'Lights-out reminder' : 'Reminder'} value={a?.id === 'sleep' ? '10:30 PM' : '12:00 PM'} presets={a?.id === 'sleep' ? ['9:30 PM', '10:00 PM', '10:30 PM', '11:00 PM', '11:30 PM'] : ['7:00 AM', '11:00 AM', '12:00 PM', '5:00 PM']} onClose={() => setTp(false)} onDone={remind} />
    </Screen>
  );
}
