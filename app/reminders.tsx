// Your reminders: what's coming up, the switches, and reminders you set from Learn.
import React from 'react';
import { router } from 'expo-router';
import { useColors } from '../src/theme';
import { Card, Header, Note, Round, Row, Screen, Sq, Txt, toast } from '../src/ui/kit';
import { RemindRows } from '../src/ui/remind';
import { clearLearnRem, useStore } from '../src/store';
import { NotifBanner, TestNotifButton } from '../src/ui/notif';
import { comingUp, remNow, whenLabel, type RemKind } from '../src/logic/reminders';
import { learnRems } from '../src/logic/schedule';

const IC: Record<RemKind, string> = { sun: 'cal', mon: 'clock', pm: 'reset', storm: 'moon', fc: 'swap', item: 'bell' };

export default function Reminders() {
  const s = useStore(), C = useColors();
  const now = remNow(s), up = comingUp(s, now, 6), learn = learnRems(s, now);

  return (
    <Screen>
      <Header />
      <Txt v="h1" style={{ marginTop: 6 }}>Reminders</Txt>
      <Txt v="lead" style={{ marginTop: 10 }}>SomaWay reminds you from this phone, even when the app is closed. Nothing goes to a server.</Txt>

      <NotifBanner style={{ marginTop: 18 }} />

      <Txt v="sec" style={{ marginTop: 26, marginBottom: 4 }}>Coming up</Txt>
      <Txt v="small" style={{ marginBottom: 10 }}>{s.demo ? "This is Efua's demo week, so nothing is set on your phone. Here is what Efua gets." : 'The next few, soonest first. Tap one to see what it opens.'}</Txt>
      {up.length ? up.map((r) => (
        <Row key={r.key} sq={<Sq icon={IC[r.kind]} />} title={r.title} sub={`${r.when}${r.repeat ? ' · ' + r.repeat : ''}`} onPress={() => router.push(r.url as never)} />
      )) : <Card><Txt v="small">Nothing coming up. Turn on a reminder below, or add a reminder to a shift or deadline.</Txt></Card>}

      <Txt v="sec" style={{ marginTop: 26, marginBottom: 10 }}>What SomaWay reminds you about</Txt>
      <RemindRows s={s} />

      {learn.length ? <>
        <Txt v="sec" style={{ marginTop: 26, marginBottom: 10 }}>Set from Learn</Txt>
        {learn.map((r) => (
          <Row key={r.id} sq={<Sq icon="book" />} title={r.title} sub={whenLabel(r.date, now)} chev={false}
            right={<Round icon="x" size={34} label={`Remove ${r.title}`} bg={C.seg} onPress={() => { clearLearnRem(r.id); toast('Reminder removed'); }} />} />
        ))}
      </> : null}

      <TestNotifButton />
      <Note icon="info">Deadlines and plans use the timing you pick on each one. Deleting SomaWay removes every reminder it set.</Note>
    </Screen>
  );
}

