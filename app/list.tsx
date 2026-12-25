import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '../src/theme';
import { Btn, Card, Chip, Chips, Header, Row, Screen, Sec, Sheet, Sq, Txt, toast } from '../src/ui/kit';
import { Icon } from '../src/ui/icons';
import { addDays, dLabel, dMid, FULL, fmtR, fmtT, wdOf } from '../src/logic/dates';
import { focusMon, todayIso } from '../src/logic/forecast';
import { remSum } from '../src/logic/labels';
import { ASK_LABEL, reqName, reqPr } from '../src/logic/ask';
import { BRK_OPTS, brkOf, brkSub, classesNow, classesSub } from '../src/logic/content';
import { inkFor } from '../src/logic/colors';
import { clsMovedSeen, setBrk, toggleDone, useStore } from '../src/store';
import type { Item, Req } from '../src/logic/types';

/** Settings > Your classes: each course with its days and times, and how long a break between classes has to be */
function YourClasses() {
  const s = useStore(), C = useColors();
  const [brk, setBrkOpen] = useState(false);
  // the note about class times from Settings shows the first time only
  const [moved] = useState(!!s.clsMoved);
  useEffect(() => { clsMovedSeen(); }, []);
  const cs = classesNow(s);
  return (
    <Screen footer={<Btn label="Add class" icon="plus" onPress={() => router.push('/edit?type=class')} />}>
      <Header title="Your classes" />
      <Txt v="kicker">{classesSub(s)}</Txt>
      <Txt v="h1" style={{ marginTop: 10 }}>Your classes</Txt>
      <Txt v="lead">Classes add to your busy hours. Tap a course to change its days, times or colour.</Txt>
      {moved ? <Card style={{ marginTop: 16 }}><Txt v="med">Your class times moved here</Txt><Txt v="small" style={{ marginTop: 4 }}>They're now one class called Classes, on the same days and times. Tap it to rename it or split it into courses.</Txt></Card> : null}
      <Sec title="Courses">
        {cs.length ? cs.map((c) => {
          const k = c.color ? inkFor(c.color, C) : null;
          return <Row key={c.key} sq={<Sq icon="book" bg={k?.fill} color={k?.ink} />} title={c.title} sub={c.sub} onPress={() => router.push(`/edit?id=${(c.items.find((i) => i.repeat) || c.items[0]).id}`)} />;
        }) : <Txt v="small" style={{ paddingHorizontal: 4, paddingBottom: 8 }}>No classes yet. Add each course with its days and times, and SomaWay counts them in your busy hours.</Txt>}
      </Sec>
      <Sec title="Breaks">
        <Row icon="sun" title="Breaks between classes" sub={brkSub(s)} onPress={() => setBrkOpen(true)} />
      </Sec>
      <Sheet visible={brk} onClose={() => setBrkOpen(false)} title="Breaks between classes" sub="Free time this long between two classes counts as a break. Today suggests a walk outside in it.">
        <Chips>{BRK_OPTS.map(([m, l]) => <Chip key={m} tall label={l} on={brkOf(s) === m} onPress={() => { setBrk(m); setBrkOpen(false); }} />)}</Chips>
      </Sheet>
    </Screen>
  );
}

export default function List() {
  const s = useStore(), C = useColors();
  const { kind = 'deadlines' } = useLocalSearchParams<{ kind?: string }>();
  const [f, setF] = useState('All');
  const ti = todayIso(s), end = addDays(focusMon(s), 6);
  const sup = (id?: string) => s.sups.find((x) => x.id === id)?.name || 'your supervisor';

  if (kind === 'classes') return <YourClasses />;

  if (kind === 'requests') {
    const open = s.reqs.filter((r) => r.iso >= ti).reverse();
    const past = s.reqs.filter((r) => r.iso < ti).reverse();
    const stat = (r: Req) => r.status === 'draft' ? 'Draft' : r.reply === 'agreed' ? `${reqName(s, r)} agreed` : r.reply === 'no' ? `${reqPr(s, r)} said no` : r.kind === 'headsup' ? 'Sent' : 'Waiting for a reply';
    const go = (r: Req) => router.push(r.status === 'draft' ? `/ask?iso=${r.iso}&id=${r.id}` : r.kind === 'request' && !r.reply ? `/reply?id=${r.id}` : `/day/${r.iso}`);
    const row = (r: Req, now: boolean) => {
      const dk = r.reply === 'agreed', nm = reqName(s, r);
      const sub = now || r.kind === 'headsup' ? `To ${nm}${r.status === 'sent' && r.at ? ' · Sent ' + r.at : ''}` : `${r.ask === 'other' && r.askOther ? r.askOther : ASK_LABEL[r.ask]} · To ${nm}`;
      const inner = <>
        <Sq icon={r.kind === 'request' ? 'swap' : 'info'} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="med">{`${r.kind === 'request' ? 'Request' : 'Heads-up'} · ${dMid(r.iso)}`}</Txt>
          <Txt v="small">{sub}</Txt>
          <View style={{ alignSelf: 'flex-start', marginTop: 5, borderRadius: 100, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: dk ? C.primary : C.seg }}><Txt v="small" color={dk ? C.onPrimary : C.text} style={{ fontSize: 12 }}>{stat(r)}</Txt></View>
        </View>
        {now ? <Icon name="chevR" size={16} color={C.muted} /> : null}
      </>;
      const st = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 17, padding: 14, marginBottom: 9 };
      return now ? <Pressable key={r.id} accessibilityRole="button" onPress={() => go(r)} style={({ pressed }) => [st, { opacity: pressed ? 0.8 : 1 }]}>{inner}</Pressable> : <View key={r.id} style={st}>{inner}</View>;
    };
    return (
      <Screen>
        <Header />
        <Txt v="h1">Your requests</Txt>
        <Txt v="lead">Messages you sent or saved for later. SomaWay never sends anything on its own.</Txt>
        <Sec title="Open">{open.length ? open.map((r) => row(r, true)) : <Txt v="small" style={{ paddingHorizontal: 4, paddingBottom: 8 }}>No open requests. Tap a stormy day in Your week to plan it.</Txt>}</Sec>
        <Sec title="Earlier">{past.length ? past.map((r) => row(r, false)) : <Txt v="small" style={{ paddingHorizontal: 4, paddingBottom: 8 }}>Nothing yet.</Txt>}</Sec>
      </Screen>
    );
  }

  if (kind === 'deadlines') {
    const all = s.items.filter((i) => i.type === 'deadline').sort((a, b) => (a.date + (a.due || '')).localeCompare(b.date + (b.due || '')));
    const vis = all.filter((i) => f === 'All' || (f === 'Done' ? i.done : i.course === f));
    const n = (f === 'Done' ? vis : vis.filter((i) => !i.done)).length;
    const secs: [string, Item[]][] = [['This week', vis.filter((i) => !i.done && i.date <= end)], ['Coming up', vis.filter((i) => !i.done && i.date > end)], ['Done', vis.filter((i) => i.done)]];
    const sec = (t: string, a: Item[]) => <Sec key={t} title={t}>{a.map((i) => (
      <Row key={i.id} title={i.title} sub={`${i.course ? i.course + ' · ' : ''}${dLabel(i.date)} · ${i.due ? 'Due ' + fmtT(i.due) : 'No set time'}${!i.done && remSum(i) ? ' · ' + remSum(i) : ''}`}
        sq={<Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!i.done }} accessibilityLabel={`${i.done ? 'Mark as not done' : 'Mark as done'}: ${i.title}`} hitSlop={8} onPress={() => { toggleDone(i.id); toast(i.done ? 'Back on your list' : 'Done. Taken out of your forecast'); }}
          style={{ width: 28, height: 28, borderRadius: 9, borderWidth: 2, borderColor: i.done ? C.primary : C.border, backgroundColor: i.done ? C.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{i.done ? <Icon name="check" size={16} color={C.onPrimary} /> : null}</Pressable>}
        onPress={() => router.push(`/edit?id=${i.id}`)} />))}</Sec>;
    const shown = secs.filter(([, a]) => a.length);
    return (
      <Screen footer={<Btn label="Add deadline" icon="plus" onPress={() => router.push('/edit?type=deadline')} />}>
        <Header />
        <Txt v="kicker">{f === 'Done' ? `${n} done` : `${n} to do`}</Txt>
        <Txt v="h1" style={{ marginTop: 10 }}>Deadlines</Txt>
        <Chips style={{ marginTop: 12 }}>{['All', ...s.courses, 'Done'].map((c) => <Chip key={c} small label={c} on={f === c} onPress={() => setF(c)} />)}</Chips>
        {shown.length ? shown.map(([t, a]) => sec(t, a)) : <Txt v="small" style={{ marginTop: 16 }}>No deadlines here yet.</Txt>}
        <Txt v="small" style={{ marginTop: 16 }}>Tick a deadline when it's done. It stops counting toward your forecast.</Txt>
      </Screen>
    );
  }

  const types = kind === 'shifts' ? ['shift'] : ['activity', 'other'];
  const its = s.items.filter((i) => types.includes(i.type) && (i.repeat ? !i.until || i.until >= ti : i.date >= ti));
  const rep = its.filter((i) => i.repeat), one = its.filter((i) => !i.repeat).sort((a, b) => a.date.localeCompare(b.date));
  const r = (i: Item) => <Row key={i.id} icon={i.type === 'shift' ? 'shift' : 'star'} title={i.repeat ? (i.type === 'shift' ? `Every ${FULL[wdOf(i.date)]}` : i.title) : i.title}
    sub={`${i.type === 'shift' && i.repeat ? i.title + ' · ' : i.repeat ? `Every ${FULL[wdOf(i.date)]} · ` : dLabel(i.date) + ' · '}${i.start ? fmtR(i.start, i.end) : 'Any time'}${remSum(i) ? ' · ' + remSum(i) : ''}${i.sup ? ' · ' + sup(i.sup) : ''}`} onPress={() => router.push(`/edit?id=${i.id}`)} />;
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
