import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '../src/theme';
import { Btn, Card, Chip, Chips, Field, Header, OwnChip, PickRow, Screen, Sec, TimeSheet, Txt, toast } from '../src/ui/kit';
import { EnergyPick } from '../src/ui/parts';
import { Icon } from '../src/ui/icons';
import { addDays, dLabel, dNum, FULL, fmtSl, nowT, wdOf } from '../src/logic/dates';
import { DEMO_CLOCK, DEMO_SLEEP } from '../src/logic/demo';
import { todayIso } from '../src/logic/forecast';
import { BL, bodyOf, entsOf, FW, TAGS } from '../src/logic/body';
import { deleteCheckin, saveCheckin, useStore } from '../src/store';

export default function Checkin() {
  const s = useStore(), C = useColors();
  const p = useLocalSearchParams<{ iso?: string; idx?: string; again?: string; en?: string; pick?: string }>();
  const ti = todayIso(s);
  const [iso, setIso] = useState(p.iso || (p.pick ? addDays(ti, -1) : ti));
  const b = bodyOf(s, iso), E = entsOf(b);
  const editIdx = p.idx != null && E[+p.idx] ? +p.idx : null;
  const ed = editIdx != null ? E[editIdx] : null;
  const again = editIdx == null && iso === ti && E.length > 0;
  const firstOfDay = editIdx === 0 || (editIdx == null && E.length === 0);
  const other = iso !== ti;
  const [en, setEn] = useState<number | null>(ed ? ed.en : p.en != null ? +p.en : null);
  const [fw, setFw] = useState<string[]>(ed ? ed.fw : []);
  const [tg, setTg] = useState<string[]>(ed ? ed.tg : []);
  const [note, setNote] = useState(ed ? ed.note : '');
  const [t, setT] = useState(ed && ed.t ? ed.t : s.demo ? (again ? '2:00 PM' : DEMO_CLOCK[s.demoDay]) : nowT());
  const [sl, setSl] = useState<number>(b && b.sl != null ? b.sl : s.demo && iso === ti ? DEMO_SLEEP[s.demoDay] : s.sleepGoal);
  const [tp, setTp] = useState(false);
  const words = [...FW, ...s.myWords.filter((w) => !FW.includes(w)), ...fw.filter((w) => !FW.includes(w) && !s.myWords.includes(w))];
  const tags = [...TAGS, ...s.myTags.filter((w) => !TAGS.includes(w)), ...tg.filter((w) => !TAGS.includes(w) && !s.myTags.includes(w))];
  const tog = (a: string[], set: (x: string[]) => void, w: string) => set(a.includes(w) ? a.filter((x) => x !== w) : [...a, w]);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  const save = () => {
    if (en == null) return;
    saveCheckin({ iso, idx: editIdx ?? undefined, t: other && editIdx == null ? '' : t, en, fw, tg, note: note.trim(), sl: firstOfDay ? Math.round(sl * 60) / 60 : null });
    toast(other ? `Saved for ${FULL[wdOf(iso)]}` : `Checked in · ${BL[en]}`);
    close();
  };
  const del = () => Alert.alert('Delete this check-in?', 'This cannot be undone.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { deleteCheckin(iso, editIdx as number); toast('Check-in deleted'); close(); } }]);
  const title = other ? `How was ${FULL[wdOf(iso)]}?` : again ? "How's your body now?" : "How's your body doing?";
  const step = (d: number) => setSl(Math.max(0, Math.min(14, Math.round((sl + d) * 4) / 4)));

  return (
    <Screen footer={<>
      <Btn label={editIdx != null ? 'Save' : other ? `Save for ${FULL[wdOf(iso)]}` : again ? 'Add check-in' : 'Done'} disabled={en == null} onPress={save} />
      {editIdx != null ? <Btn kind="danger" style={{ marginTop: 6 }} label="Delete this check-in" onPress={del} /> : null}
    </>}>
      <Header title="Check-in" />
      <Txt v="kicker">{dLabel(iso)}{again ? ` · Check-in ${E.length + 1} of ${E.length + 1}` : editIdx != null && E.length > 1 ? ` · Check-in ${editIdx + 1} of ${E.length}` : ''}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>{title}</Txt>

      {p.pick && editIdx == null ? (
        <Sec title="Which day?">
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[6, 5, 4, 3, 2, 1, 0].map((k) => { const d = addDays(ti, -k), on = d === iso, has = !!(bodyOf(s, d)?.en != null); return (
              <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setIso(d)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : C.surface }}>
                <Txt v="small" color={on ? '#FFFFFF' : C.muted} style={{ fontSize: 12 }}>{wdOf(d)}</Txt>
                <Txt v="med" color={on ? '#FFFFFF' : C.text}>{dNum(d)}</Txt>
                <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 3, backgroundColor: has ? (on ? '#FFFFFF' : C.primary) : 'transparent' }} />
              </Pressable>); })}
          </View>
          {E.length && iso !== ti ? <Txt v="small" style={{ marginTop: 8 }}>You already checked in that day. This adds another check-in.</Txt> : null}
        </Sec>
      ) : null}

      {(again || (editIdx != null && !other)) ? <Sec title="Time"><View style={{ flexDirection: 'row' }}><PickRow label="Checked in at" value={t} onPress={() => setTp(true)} /></View></Sec> : null}

      <Sec title="Energy"><EnergyPick value={en} onPick={setEn} /></Sec>

      <Sec title="How do you feel?" opt>
        <Chips>{words.map((w) => <Chip key={w} label={w} on={fw.includes(w)} onPress={() => tog(fw, setFw, w)} />)}<OwnChip label="Your word" placeholder="e.g. Hopeful" onAdd={(w) => { if (!fw.includes(w)) setFw([...fw, w]); }} /></Chips>
      </Sec>

      {firstOfDay ? (
        <Sec title={other ? `Sleep the night before` : 'Sleep last night'}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Less sleep" onPress={() => step(-0.25)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}><Icon name="minus" size={20} color={C.tintText} /></Pressable>
            <Txt v="h2" style={{ flex: 1, textAlign: 'center' }}>{fmtSl(Math.round(sl * 60))}</Txt>
            <Pressable accessibilityRole="button" accessibilityLabel="More sleep" onPress={() => step(0.25)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={20} color={C.tintText} /></Pressable>
          </Card>
          <Txt v="small" style={{ marginTop: 6 }}>Your best guess is fine. Tap − or + to change it by 15 minutes.</Txt>
        </Sec>
      ) : null}

      <Sec title="Anything going on?" opt>
        <Chips>{tags.map((w) => <Chip key={w} label={w} on={tg.includes(w)} onPress={() => tog(tg, setTg, w)} />)}<OwnChip label="Own tag" placeholder="e.g. Long walk" onAdd={(w) => { if (!tg.includes(w)) setTg([...tg, w]); }} /></Chips>
      </Sec>
      <Sec title="Note" opt><Field value={note} onChange={setNote} placeholder="e.g. Felt better after lunch" multiline /></Sec>
      <TimeSheet visible={tp} title="Check-in time" value={t} onClose={() => setTp(false)} onDone={(x) => x && setT(x)} />
    </Screen>
  );
}
