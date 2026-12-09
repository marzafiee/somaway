import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { colorsFor, PALETTES, useColors } from '../src/theme';
import { Btn, Card, Header, Row, Screen, Sec, Seg, TimeSheet, Toggle, Txt, toast } from '../src/ui/kit';
import { Avatar } from '../src/ui/parts';
import { Icon } from '../src/ui/icons';
import { fmtH } from '../src/logic/dates';
import { enterDemo, leaveDemo, resetAll, setDemoDay, update, useStore } from '../src/store';
import { askPermission, previewReminder } from '../src/notify';
import type { DemoDay, State, Theme } from '../src/logic/types';

export default function Settings() {
  const s = useStore(), C = useColors();
  const [tp, setTp] = useState<null | keyof State['times']>(null);
  const rem = async (k: keyof State['remind'], v: boolean) => {
    let ok = s.notifOK;
    if (v && !ok) { ok = await askPermission(); if (!ok) toast('Turn on notifications for SomaWay in your phone settings'); }
    update((d) => { d.remind[k] = v; d.notifOK = ok; });
  };
  const row = (k: keyof State['remind'], t: string, sub: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 12 }}>
      <View style={{ flex: 1 }}><Txt v="med">{t}</Txt><Txt v="small">{sub}</Txt></View>
      <Toggle label={t} value={s.remind[k]} onChange={(v) => rem(k, v)} />
    </View>
  );
  const time = (k: keyof State['times'], t: string) => (
    <Pressable onPress={() => setTp(k)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderColor: C.border }}>
      <Txt v="body" style={{ flex: 1 }}>{t}</Txt><Txt v="med">{s.times[k]}</Txt><Icon name="chevR" size={16} color={C.muted} />
    </Pressable>
  );
  const cls = s.classes;
  return (
    <Screen>
      <Header title="Settings" />
      <Txt v="h1">Settings</Txt>
      <Sec title="You">
        <Row sq={<Avatar name={s.name} />} title={s.name || 'You'} sub={`${s.username ? '@' + s.username + ' · ' : ''}${s.sups[0]?.place || 'Profile'}`} onPress={() => router.push('/profile')} />
        <Row icon="book" title="Your classes" sub={cls ? `${cls.days.join(', ')} · ${cls.start}–${cls.end}` : 'Not added'} onPress={() => router.push('/profile')} />
      </Sec>
      <Sec title="Appearance">
        <Seg options={[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Match phone']]} value={s.theme} onChange={(v) => update((d) => { d.theme = v as Theme; })} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
          {PALETTES.map((p) => { const c = colorsFor(p.id, C.dark), on = s.pal === p.id; return (
            <Pressable key={p.id} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={p.name} onPress={() => update((d) => { d.pal = p.id; })} style={{ width: '30.5%', alignItems: 'center', padding: 10, borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? C.primary : C.border, backgroundColor: c.bg }}>
              <View style={{ flexDirection: 'row', gap: 4 }}><View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c.primary }} /><View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c.tint }} /></View>
              <Txt v="small" color={c.text} style={{ marginTop: 6, fontSize: 12 }}>{p.name}</Txt>
            </Pressable>); })}
        </View>
      </Sec>
      <Sec title="Reminders">
        <Card style={{ paddingVertical: 4 }}>
          {row('sun', 'Sunday planning', `Sundays · ${s.times.sun}`)}
          {row('mon', 'Daily check-in', `Every day · ${s.times.mon}`)}
          {row('pm', 'Afternoon check-in', `Energy changed? A nudge at ${s.times.pm}`)}
          {row('fc', 'Forecast suggestions', 'Notify me when SomaWay wants to change a day. Off: it asks when you open the app.')}
          {row('items', 'Deadlines and plans', 'Pick the timing on each item')}
          {time('sun', 'Sunday planning time')}
          {time('mon', 'Check-in time')}
          {time('pm', 'Afternoon check-in time')}
        </Card>
        <Btn kind="ghost" icon="bell" style={{ marginTop: 10 }} label="Preview a reminder in 5 seconds" onPress={async () => { const ok = await previewReminder(s); toast(ok ? 'Lock your phone. It arrives in 5 seconds.' : 'Turn on notifications in your phone settings'); }} />
      </Sec>
      <Sec title="Sleep goal">
        <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Btn small kind="light" label="−" onPress={() => update((d) => { d.sleepGoal = Math.max(5, d.sleepGoal - 0.5); })} />
          <Txt v="title" style={{ flex: 1, textAlign: 'center' }}>{fmtH(s.sleepGoal)}</Txt>
          <Btn small kind="light" label="+" onPress={() => update((d) => { d.sleepGoal = Math.min(10, d.sleepGoal + 0.5); })} />
        </Card>
      </Sec>
      <Sec title="Privacy">
        <Card>
          <Txt v="med">Friends see</Txt><Txt v="small">Only what you add to each moment.</Txt>
          <Txt v="med" style={{ marginTop: 10 }}>Supervisors see</Txt><Txt v="small">Only messages you send.</Txt>
          <Txt v="med" style={{ marginTop: 10 }}>Where your data lives</Txt><Txt v="small">On this phone only. No account, no server.</Txt>
        </Card>
      </Sec>
      <Sec title="Demo">
        {s.demo ? (
          <Card>
            <Txt v="med">You're in Sena's demo week</Txt>
            <Txt v="small" style={{ marginBottom: 10 }}>Jump to a day. This resets the demo to that day.</Txt>
            <Seg options={[['sun', 'Sun 22'], ['mon', 'Mon 23'], ['tue', 'Tue 24']]} value={s.demoDay} onChange={(d) => { setDemoDay(d as DemoDay); toast('Demo moved to ' + ({ sun: 'Sunday evening', mon: 'Monday morning', tue: 'Tuesday morning' } as Record<string, string>)[d]); router.replace('/home'); }} />
            <Btn kind="light" style={{ marginTop: 12 }} label="Leave the demo" onPress={() => { leaveDemo(); router.replace('/'); }} />
          </Card>
        ) : <Row icon="star" title="Try the demo week" sub="Sena's week, ready to explore. Your data stays safe." onPress={() => { enterDemo('sun'); router.replace('/home'); }} />}
      </Sec>
      <Sec title="Your data">
        <Btn kind="danger" label="Delete all my data" onPress={() => Alert.alert('Delete everything?', 'Your plans, check-ins and settings will be removed from this phone. This cannot be undone.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { await resetAll(); router.replace('/welcome'); } }])} />
      </Sec>
      <TimeSheet visible={!!tp} title={tp === 'sun' ? 'Sunday planning time' : tp === 'mon' ? 'Check-in time' : 'Afternoon check-in time'} value={tp ? s.times[tp] : ''}
        presets={tp === 'sun' ? ['5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM'] : tp === 'mon' ? ['6:30 AM', '7:00 AM', '7:30 AM', '8:00 AM'] : ['1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM']}
        onClose={() => setTp(null)} onDone={(t) => { if (t && tp) update((d) => { d.times[tp] = t; }); }} />
    </Screen>
  );
}
