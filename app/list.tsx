import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '../src/theme';
import { Btn, Chip, Chips, Header, Row, Screen, Sec, Txt, toast } from '../src/ui/kit';
import { Icon } from '../src/ui/icons';
import { addDays, dLabel, dMid, FULL, fmtR, fmtT, wdOf } from '../src/logic/dates';
import { focusMon, todayIso } from '../src/logic/forecast';
import { REMS } from '../src/logic/labels';
import { ASK_LABEL } from '../src/logic/ask';
import { toggleDone, useStore } from '../src/store';
import type { Item } from '../src/logic/types';

export default function List() {
  const s = useStore(), C = useColors();
  const { kind = 'deadlines' } = useLocalSearchParams<{ kind?: string }>();
  const [f, setF] = useState('All');
  const ti = todayIso(s), end = addDays(focusMon(s), 6);
  const sup = (id?: string) => s.sups.find((x) => x.id === id)?.name || 'your supervisor';

  if (kind === 'requests') {
    const open = s.reqs.filter((r) => r.iso >= ti && !r.reply && r.kind === 'request').reverse();
    const rest = s.reqs.filter((r) => !open.includes(r)).reverse();
    const row = (r: typeof s.reqs[number]) => <Row key={r.id} icon={r.kind === 'headsup' ? 'msg' : 'send'} title={`${r.kind === 'headsup' ? 'Heads-up' : 'Request'} · ${dMid(r.iso)}`}
      sub={`${r.kind === 'request' ? ASK_LABEL[r.ask] + ' · ' : ''}To ${sup(r.to)} · ${r.status === 'draft' ? 'Draft' : r.reply === 'agreed' ? 'They agreed' : r.reply === 'no' ? 'They said no' : r.kind === 'headsup' ? 'Sent ' + r.at : 'Sent ' + r.at + ' · Waiting'}`}
      onPress={() => router.push(r.status === 'draft' ? `/ask?iso=${r.iso}&id=${r.id}` : r.kind === 'request' && !r.reply && r.iso >= ti ? `/reply?id=${r.id}` : `/day/${r.iso}`)} />;
    return (
      <Screen>
        <Header title="Your requests" />
        <Txt v="h1">Your requests</Txt>
        <Txt v="lead">Messages you sent or saved for later. SomaWay never sends anything on its own.</Txt>
        {open.length ? <Sec title="Open">{open.map(row)}</Sec> : null}
        {rest.length ? <Sec title="Earlier">{rest.map(row)}</Sec> : null}
        {!s.reqs.length ? <Txt v="lead" style={{ marginTop: 20 }}>Nothing yet. Open a Stormy day and tap Plan to write one.</Txt> : null}
      </Screen>
    );
  }

  if (kind === 'deadlines') {
    const all = s.items.filter((i) => i.type === 'deadline').sort((a, b) => (a.date + (a.due || '')).localeCompare(b.date + (b.due || '')));
    const vis = all.filter((i) => f === 'All' || (f === 'Done' ? i.done : i.course === f));
    const todo = all.filter((i) => !i.done && i.date >= ti).length;
    const sec = (t: string, a: Item[]) => a.length ? <Sec title={t}>{a.map((i) => (
      <Row key={i.id} title={i.title} sub={`${i.course ? i.course + ' · ' : ''}${dLabel(i.date)} · ${i.due ? 'Due ' + fmtT(i.due) : 'No set time'}${!i.done && i.rem && i.rem !== 'none' ? ' · ' + REMS[i.rem] : ''}`}
        sq={<Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!i.done }} accessibilityLabel={`Mark ${i.title} done`} hitSlop={8} onPress={() => { toggleDone(i.id); toast(i.done ? 'Back on your list' : 'Done. It stops counting toward your forecast'); }}
          style={{ width: 28, height: 28, borderRadius: 9, borderWidth: 2, borderColor: i.done ? C.primary : C.border, backgroundColor: i.done ? C.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{i.done ? <Icon name="check" size={16} color="#FFFFFF" /> : null}</Pressable>}
        onPress={() => router.push(`/edit?id=${i.id}`)} />))}</Sec> : null;
    return (
      <Screen footer={<Btn label="Add deadline" icon="plus" onPress={() => router.push('/edit?type=deadline')} />}>
        <Header title="Deadlines" />
        <Txt v="kicker">{todo} to do</Txt>
        <Txt v="h1" style={{ marginTop: 4 }}>Deadlines</Txt>
        <Chips style={{ marginTop: 12 }}>{['All', ...s.courses, 'Done'].map((c) => <Chip key={c} small label={c} on={f === c} onPress={() => setF(c)} />)}</Chips>
        {f === 'Done' ? sec('Done', vis) : <>
          {sec('This week', vis.filter((i) => !i.done && i.date >= ti && i.date <= end))}
          {sec('Coming up', vis.filter((i) => !i.done && i.date > end))}
          {sec('Missed', vis.filter((i) => !i.done && i.date < ti))}
          {sec('Done', vis.filter((i) => i.done))}
        </>}
        {!all.length ? <Txt v="lead" style={{ marginTop: 20 }}>No deadlines yet.</Txt> : null}
        <Txt v="small" style={{ marginTop: 10 }}>Tick a deadline when it's done. It stops counting toward your forecast.</Txt>
      </Screen>
    );
  }

  const types = kind === 'shifts' ? ['shift'] : ['activity', 'other'];
  const its = s.items.filter((i) => types.includes(i.type) && (i.repeat ? !i.until || i.until >= ti : i.date >= ti));
  const rep = its.filter((i) => i.repeat), one = its.filter((i) => !i.repeat).sort((a, b) => a.date.localeCompare(b.date));
  const r = (i: Item) => <Row key={i.id} icon={i.type === 'shift' ? 'shift' : 'star'} title={i.repeat ? (i.type === 'shift' ? `Every ${FULL[wdOf(i.date)]}` : i.title) : i.title}
    sub={`${i.type === 'shift' && i.repeat ? i.title + ' · ' : i.repeat ? `Every ${FULL[wdOf(i.date)]} · ` : dLabel(i.date) + ' · '}${i.start ? fmtR(i.start, i.end) : 'Any time'}${i.rem && i.rem !== 'none' ? ' · ' + REMS[i.rem] : ''}${i.sup ? ' · ' + sup(i.sup) : ''}`} onPress={() => router.push(`/edit?id=${i.id}`)} />;
  return (
    <Screen footer={<View style={{ gap: 8 }}>{kind === 'shifts' ? <Btn label="Add shift" icon="plus" onPress={() => router.push('/edit?type=shift')} /> : <>
      <Btn label="Add activity" icon="plus" onPress={() => router.push('/edit?type=activity')} /><Btn kind="light" label="Add other plan" onPress={() => router.push('/edit?type=other')} /></>}</View>}>
      <Header title={kind === 'shifts' ? 'Shifts' : 'Extracurriculars'} />
      <Txt v="h1">{kind === 'shifts' ? 'Shifts' : 'Extracurriculars'}</Txt>
      <Txt v="lead">{kind === 'shifts' ? 'Your usual shifts. Change a single week from This week, or here.' : 'Clubs, rehearsals and other plans. They count toward your forecast, a little less than a shift.'}</Txt>
      {rep.length ? <Sec title="Every week">{rep.map(r)}</Sec> : null}
      {one.length ? <Sec title="Coming up">{one.map(r)}</Sec> : null}
      {!its.length ? <Txt v="lead" style={{ marginTop: 20 }}>Nothing here yet.</Txt> : null}
    </Screen>
  );
}
