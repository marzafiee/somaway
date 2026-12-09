import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Btn, Card, Chip, Chips, Field, Header, PickRow, Row, Screen, Sec, Seg, Sheet, TimeSheet, Txt, toast } from '../src/ui/kit';
import { Avatar, Initials } from '../src/ui/parts';
import { DAYS, durM, fmtH, type Day } from '../src/logic/dates';
import { initials } from '../src/logic/ask';
import { deleteSup, newSupId, saveSup, update, useStore } from '../src/store';
import type { Sup } from '../src/logic/types';

const PR: Record<string, [Sup['pr'], Sup['ob']]> = { she: ['she', 'her'], he: ['he', 'him'], they: ['they', 'them'] };

export default function Profile() {
  const s = useStore();
  const p = useLocalSearchParams<{ add?: string }>();
  const [ed, setEd] = useState<Sup | null>(p.add ? { id: '', name: '', role: '', place: '', phone: '', pr: 'they', ob: 'them' } : null);
  const [cls, setCls] = useState(s.classes || { days: [] as Day[], start: '8:00 AM', end: '11:00 AM' });
  const [tp, setTp] = useState<null | 'start' | 'end'>(null);
  const set = (k: 'name' | 'lastName' | 'username' | 'school', v: string) => update((d) => { d[k] = k === 'username' ? v.replace(/[^a-zA-Z0-9._]/g, '').toLowerCase() : v; });
  const saveCls = (c: typeof cls) => { setCls(c); update((d) => { d.classes = c.days.length ? c : null; }); };
  const m = durM(cls.start, cls.end);
  return (
    <Screen>
      <Header title="Profile" />
      <View style={{ alignItems: 'center', marginBottom: 8 }}><Avatar name={s.name} size={72} /></View>
      <Sec title="About you">
        <Field label="First name" value={s.name} onChange={(t) => set('name', t)} />
        <Field label="Last name" opt value={s.lastName} onChange={(t) => set('lastName', t)} />
        <Field label="Username" value={s.username} onChange={(t) => set('username', t)} prefix="@" />
        <Field label="School" opt value={s.school} onChange={(t) => set('school', t)} placeholder="e.g. Ashesi University" />
      </Sec>
      <Sec title="Where you work and who to message">
        {s.sups.map((x) => <Row key={x.id} sq={<Initials text={initials(x.name)} />} title={x.name} sub={`${x.role}${x.place ? ', ' + x.place : ''}${x.phone ? ' · ' + x.phone : ' · No WhatsApp number'}`} onPress={() => setEd({ ...x })} />)}
        <Row icon="plus" title="Add supervisor" sub="Then pick them on a shift" onPress={() => setEd({ id: '', name: '', role: '', place: s.sups[0]?.place || '', phone: '', pr: 'they', ob: 'them' })} />
        <Txt v="small">Messages open in WhatsApp or your phone's share sheet. SomaWay never sends anything on its own.</Txt>
      </Sec>
      <Sec title="Your classes">
        <Card>
          <Txt v="kicker" style={{ marginBottom: 8 }}>Days</Txt>
          <Chips>{DAYS.map((d) => <Chip key={d} small label={d} on={cls.days.includes(d)} onPress={() => saveCls({ ...cls, days: cls.days.includes(d) ? cls.days.filter((x) => x !== d) : DAYS.filter((x) => cls.days.includes(x) || x === d) })} />)}</Chips>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
            <PickRow label="First class" value={cls.start} onPress={() => setTp('start')} />
            <PickRow label="Last class ends" value={cls.end} onPress={() => setTp('end')} />
          </View>
          <Txt v="small" style={{ marginTop: 8 }}>{cls.days.length ? (m ? `${fmtH(m / 60)} of classes a day` : '') : 'No classes added. Pick days to count them in your busy hours.'}</Txt>
        </Card>
      </Sec>
      <TimeSheet visible={!!tp} title={tp === 'start' ? 'First class' : 'Last class ends'} value={tp ? cls[tp] : ''} onClose={() => setTp(null)} onDone={(t) => { if (t && tp) saveCls({ ...cls, [tp]: t }); }} />
      <Sheet visible={!!ed} onClose={() => setEd(null)} title={ed?.id ? 'Edit supervisor' : 'Add supervisor'}>
        {ed ? <>
          <Field label="Name" value={ed.name} onChange={(t) => setEd({ ...ed, name: t })} placeholder="e.g. Mrs. Boateng" />
          <Field label="Role" opt value={ed.role} onChange={(t) => setEd({ ...ed, role: t })} placeholder="e.g. Shift supervisor" />
          <Field label="Workplace" value={ed.place} onChange={(t) => setEd({ ...ed, place: t })} placeholder="e.g. Ashesi Shop" />
          <Field label="WhatsApp number" opt value={ed.phone || ''} onChange={(t) => setEd({ ...ed, phone: t })} placeholder="e.g. 024 123 4567" keyboard="phone-pad" />
          <Txt v="kicker" style={{ marginBottom: 8 }}>In messages, call them</Txt>
          <Seg options={[['she', 'She'], ['he', 'He'], ['they', 'They']]} value={ed.pr} onChange={(v) => setEd({ ...ed, pr: PR[v][0], ob: PR[v][1] })} />
          <Btn style={{ marginTop: 16 }} label="Save" disabled={!ed.name.trim()} onPress={() => { saveSup({ ...ed, id: ed.id || newSupId(s), name: ed.name.trim(), role: ed.role.trim() || 'Supervisor', place: ed.place.trim(), phone: (ed.phone || '').trim() }); setEd(null); toast('Saved'); }} />
          {ed.id ? <Btn kind="danger" style={{ marginTop: 6 }} label="Remove" onPress={() => { deleteSup(ed.id); setEd(null); toast('Removed'); }} /> : null}
          <Txt v="small" style={{ marginTop: 8 }}>Only used to address your messages.</Txt>
        </> : null}
      </Sheet>
    </Screen>
  );
}
