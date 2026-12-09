// One tap on a battery is a check-in. "Full check-in" opens the page for sleep, feelings and a note.
import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Txt, toast } from './kit';
import { EnergyPick } from './parts';
import { fmtT, nowT } from '../logic/dates';
import { DEMO_CLOCK, DEMO_SLEEP } from '../logic/demo';
import { todayIso } from '../logic/forecast';
import { BL, bodyOf, entsOf } from '../logic/body';
import { quickCheckin } from '../store';
import type { State } from '../logic/types';

export function QuickCheckin({ s, inSheet, onDone }: { s: State; inSheet?: boolean; onDone?: () => void }) {
  const ti = todayIso(s), E = entsOf(bodyOf(s, ti)), last = E[E.length - 1];
  const pick = (en: number) => {
    const r = quickCheckin(ti, en, s.demo ? DEMO_CLOCK[s.demoDay] : nowT(), s.demo ? DEMO_SLEEP[s.demoDay] : null);
    toast(r === 'new' ? `Checked in · ${BL[en]}` : r === 'changed' ? `Energy changed to ${BL[en]}` : r === 'same' ? `Still ${BL[en]}. Saved.` : `Check-in added · ${BL[en]}`);
    onDone?.();
  };
  const full = () => { onDone?.(); setTimeout(() => router.push((last ? '/checkin?again=1' : '/checkin') as never), inSheet ? 60 : 0); };
  return (
    <View>
      <Txt v="title">{last ? "How's your energy now?" : "How's your body doing?"}</Txt>
      <Txt v="lead" style={{ marginTop: 4, marginBottom: 12 }}>
        {last ? `Last check-in: ${BL[last.en]}${last.t ? ' at ' + fmtT(last.t) : ''}. Tap if it changed.` : 'One tap on your energy is a check-in.'}
      </Txt>
      <EnergyPick value={last ? last.en : null} compact onPick={pick} />
      <View style={{ marginTop: 12 }}><Btn small arrow kind="light" label="Full check-in" onPress={full} /></View>
    </View>
  );
}
