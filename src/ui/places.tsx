// Your workplaces from the v7 prototype: a row for each, and a sheet to rename,
// make main or remove one. Ready for Profile: <WorkplacesSec />.
import React, { useState } from 'react';
import { View } from 'react-native';
import { removeWorkplace, saveWorkplace, useStore } from '../store';
import { shiftsAt, supsAt, workplaces, wpNameErr, wpSub } from '../logic/setup';
import { andJ } from '../logic/dates';
import { useColors } from '../theme';
import { Btn, Field, Row, Sec, Sheet, Txt, toast } from './kit';
import { Initials } from './parts';
import { initials } from '../logic/ask';

export function WorkplacesSec({ title = 'Where you work' }: { title?: string }) {
  const s = useStore(), C = useColors();
  const list = workplaces(s);
  const [ed, setEd] = useState<{ orig: string; name: string; del: boolean } | null>(null);
  const main = list[0];
  const save = (mk = false) => {
    if (!ed) return;
    const e = wpNameErr(s, ed.orig, ed.name);
    if (e) return toast(e);
    const nm = ed.name.trim();
    saveWorkplace(ed.orig, nm, mk);
    setEd(null);
    toast(mk ? `${nm} is now your main workplace` : ed.orig ? 'Saved' : `${nm} added`);
  };
  const del = () => { if (!ed) return; removeWorkplace(ed.orig); setEd(null); toast(ed.orig + ' removed'); };
  const n = ed ? shiftsAt(s, ed.orig).length : 0, here = ed ? supsAt(s, ed.orig) : [];
  return (
    <Sec title={title}>
      {list.map((p) => <Row key={p} icon="shift" title={p === main && list.length > 1 ? `${p} · Main` : p} sub={wpSub(s, p)} onPress={() => setEd({ orig: p, name: p, del: false })} />)}
      <Row icon="plus" title="Add a workplace" sub="Supervisors are optional" onPress={() => setEd({ orig: '', name: '', del: false })} />
      <Sheet visible={!!ed} onClose={() => setEd(null)} title={ed?.del ? `Remove ${ed.orig}?` : ed?.orig ? 'Edit workplace' : 'Add a workplace'}>
        {ed && ed.del ? <>
          <Txt v="lead">{n ? `Your ${n} shift${n > 1 ? 's' : ''} at ${ed.orig} will be removed from your week too.` : 'You can add it again any time.'}{here.length ? ` ${andJ(here.map((x) => x.name))} will stay in your supervisors.` : ''}</Txt>
          <Btn kind="danger" style={{ marginTop: 16, borderWidth: 1, borderColor: C.danger }} label={n ? 'Remove workplace and shifts' : 'Remove workplace'} onPress={del} />
          <Btn kind="ghost" style={{ marginTop: 8 }} label="Keep it" onPress={() => setEd({ ...ed, del: false })} />
        </> : ed ? <>
          <Field label="Name" value={ed.name} onChange={(t) => setEd({ ...ed, name: t })} placeholder="e.g. Library front desk" />
          {ed.orig ? <View style={{ marginBottom: 6 }}>
            <Txt v="kicker" style={{ marginBottom: 8 }}>Supervisors here</Txt>
            {here.length ? here.map((x) => (
              <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <Initials text={initials(x.name)} size={34} />
                <View><Txt v="med">{x.name}</Txt><Txt v="small">{x.role || 'Supervisor'}</Txt></View>
              </View>
            )) : <Txt v="small">No supervisor yet. You can add one in Profile.</Txt>}
          </View> : null}
          <Btn style={{ marginTop: 12 }} label="Save" onPress={() => save()} />
          {ed.orig && ed.orig !== main ? <Btn kind="ghost" style={{ marginTop: 8 }} label="Make this my main workplace" onPress={() => save(true)} /> : null}
          {ed.orig && list.length > 1 ? <Btn kind="ghost" style={{ marginTop: 8, borderWidth: 0 }} label="Remove workplace" onPress={() => setEd({ ...ed, del: true })} /> : null}
        </> : null}
      </Sheet>
    </Sec>
  );
}
