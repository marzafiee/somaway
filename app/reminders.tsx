// Your reminders: what's coming up, the switches, and reminders you set from Learn.
import React, { useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '../src/theme';
import { Btn, Card, Header, Note, Round, Row, Screen, Sq, Txt, toast } from '../src/ui/kit';
import { RemindRows } from '../src/ui/remind';
import { ItemRemChip, RemRow, SettingTimeChip } from '../src/ui/remtime';
import { update, useStore } from '../src/store';
import { askPermission, cancelReminder, otherReminders, permStatus, previewReminder } from '../src/notify';
import { comingUp, remNow, type RemKind } from '../src/logic/reminders';

const IC: Record<RemKind, string> = { sun: 'cal', mon: 'clock', pm: 'reset', storm: 'moon', fc: 'swap', item: 'bell' };
type Perm = 'granted' | 'denied' | 'ask' | 'off';

export default function Reminders() {
  const s = useStore(), C = useColors();
  const [perm, setPerm] = useState<Perm | null>(null);
  const [other, setOther] = useState<{ id: string; title: string; body: string }[]>([]);
  const load = () => { permStatus().then(setPerm); otherReminders().then(setOther); };
  useEffect(() => {
    load();
    // back from the phone's settings: check again
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') load(); });
    return () => sub.remove();
  }, []);
  const off = perm === 'off', blocked = perm === 'denied', allowed = perm === 'granted' && s.notifOK;
  const now = remNow(s), up = comingUp(s, now, 6);
  // a chip for every time you can change here. Stormy day and forecast reminders have set times.
  const upChip = (r: (typeof up)[number]) => {
    if (r.kind === 'sun' || r.kind === 'mon' || r.kind === 'pm') return <SettingTimeChip s={s} k={r.kind} />;
    const [, id, on] = r.key.split(':'), it = r.kind === 'item' ? s.items.find((i) => i.id === +id) : undefined;
    return it ? <ItemRemChip item={it} on={on} /> : null;
  };
  const turnOn = async () => {
    if (blocked) { Linking.openSettings().catch(() => toast('Open your phone settings, then Notifications, then SomaWay')); return; }
    const ok = await askPermission();
    update((d) => { d.notifOK = ok; });
    setPerm(ok ? 'granted' : 'denied');
    toast(ok ? 'Reminders are on' : 'Okay, reminders stay off');
  };

  return (
    <Screen>
      <Header />
      <Txt v="h1" style={{ marginTop: 6 }}>Reminders</Txt>
      <Txt v="lead" style={{ marginTop: 10 }}>SomaWay reminds you from this phone, even when the app is closed. Nothing goes to a server.</Txt>

      {perm && !allowed && !s.demo ? (
        <Card style={{ marginTop: 18 }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Sq icon="bell" />
            <View style={{ flex: 1 }}>
              <Txt v="med">{off ? "Reminders can't run here" : 'Notifications are off'}</Txt>
              <Txt v="small" style={{ marginTop: 2 }}>{off ? 'This phone or preview has no notifications. Your settings still save.' : blocked ? 'Your phone is blocking them. Turn them on for SomaWay in your phone settings.' : 'Turn them on to get your Sunday planning and check-in reminders.'}</Txt>
            </View>
          </View>
          {off ? null : <Btn style={{ marginTop: 14 }} small label={blocked ? 'Open phone settings' : 'Turn on notifications'} onPress={turnOn} />}
        </Card>
      ) : null}

      <Txt v="sec" style={{ marginTop: 26, marginBottom: 4 }}>Coming up</Txt>
      <Txt v="small" style={{ marginBottom: 10 }}>{s.demo ? "This is Efua's demo week, so nothing is set on your phone. Here is what Efua gets." : 'The next few, soonest first. Tap a time to change it, or a row to see what it opens.'}</Txt>
      {up.length ? up.map((r) => {
        const c = upChip(r);
        return <RemRow key={r.key} sq={<Sq icon={IC[r.kind]} />} title={r.title} sub={c ? r.repeat || undefined : `${r.when}${r.repeat ? ' · ' + r.repeat : ''}`}
          lead={`${r.when.split(' · ')[0]} at`} chip={c} onPress={() => router.push(r.url as never)} />;
      }) : <Card><Txt v="small">Nothing coming up. Turn on a reminder below, or add a reminder to a shift or deadline.</Txt></Card>}

      <Txt v="sec" style={{ marginTop: 26, marginBottom: 10 }}>What SomaWay reminds you about</Txt>
      <RemindRows s={s} />

      {other.length ? <>
        <Txt v="sec" style={{ marginTop: 26, marginBottom: 10 }}>Set from Learn</Txt>
        {other.map((r) => (
          <Row key={r.id} sq={<Sq icon="book" />} title={r.title} sub={r.body} chev={false}
            right={<Round icon="x" size={34} label={`Remove ${r.title}`} bg={C.seg} onPress={async () => { const ok = await cancelReminder(r.id); toast(ok ? 'Reminder removed' : "Couldn't remove it. Try again."); load(); }} />} />
        ))}
      </> : null}

      <Btn kind="ghost" icon="bell" style={{ marginTop: 18 }} label="Preview a reminder in 5 seconds" onPress={async () => { const ok = await previewReminder(s); toast(ok ? 'Lock your phone. It arrives in 5 seconds.' : 'Turn on notifications in your phone settings'); }} />
      <Note icon="info">Deadlines and plans use the timing you pick on each one. Deleting SomaWay removes every reminder it set.</Note>
    </Screen>
  );
}
