// One tap on a battery is a check-in. "Full check-in" opens the page for sleep, feelings and a note.
// The day pill picks an earlier day: Today, Yesterday or Other day.
import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Txt, toast } from './kit';
import { BatRow, DayPill, DayPop, PastDayBody, WhichDay, type PdKey } from './pastday';
import { addDays, fmtSl, fmtT, nowT } from '../logic/dates';
import { DEMO_CLOCK, DEMO_SLEEP } from '../logic/demo';
import { fc, todayIso } from '../logic/forecast';
import { BL, bodyOf, entsOf } from '../logic/body';
import { quickToast } from '../logic/checkin';
import { getState, quickCheckin } from '../store';
import type { State } from '../logic/types';

/** `start` opens the card on an earlier day. `tint` colours the batteries like the forecast (Today). */
export function QuickCheckin({ s, inSheet, onDone, tint, start }: { s: State; inSheet?: boolean; onDone?: () => void; tint?: boolean; start?: string | null }) {
  const ti = todayIso(s), E = entsOf(bodyOf(s, ti)), last = E[E.length - 1];
  const [pd, setPd] = useState<string | null>(start && start < ti ? start : null), [pop, setPop] = useState(false), [which, setWhich] = useState(false);
  const slept = !inSheet && !last && s.demo ? Math.round(DEMO_SLEEP[s.demoDay] * 60) : null;
  const go = (u: string) => { onDone?.(); setTimeout(() => router.push(u as never), inSheet ? 60 : 0); };
  const pick = (en: number) => {
    const w0 = fc(s, ti), r = quickCheckin(ti, en, s.demo ? DEMO_CLOCK[s.demoDay] : nowT(), s.demo ? DEMO_SLEEP[s.demoDay] : null);
    toast(quickToast(r, en, w0, fc(getState(), ti)));
    onDone?.();
  };
  const pickDay = (k: PdKey) => { setPop(false); if (k === 'today') setPd(null); else if (k === 'y') setPd(addDays(ti, -1)); else setWhich(true); };
  const pill = <DayPill ti={ti} iso={pd} open={pop} onPress={() => setPop(!pop)} />;
  return (
    <View>
      {pd ? (
        <PastDayBody s={s} iso={pd} pill={pill} size={inSheet ? 28 : undefined} onSaved={() => { setPd(null); if (inSheet) onDone?.(); }} onFull={() => go(`/checkin?iso=${pd}`)} />
      ) : (
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Txt v="title" style={{ flex: 1, fontSize: 20 }}>{last ? "How's your energy now?" : "How's your body doing?"}</Txt>
            {pill}
          </View>
          <Txt v="lead" style={{ marginTop: 4, marginBottom: 12 }}>
            {last ? `Last check-in: ${BL[last.en]}${last.t ? ' at ' + fmtT(last.t) : ''}. Tap if it changed.` : `${slept != null ? `About ${fmtSl(slept)} of sleep last night. ` : ''}One tap on your energy is a check-in.`}
          </Txt>
          <BatRow value={last ? last.en : null} size={inSheet ? 28 : 30} tint={tint} onPick={pick} />
          <View style={{ marginTop: 12 }}><Btn small arrow kind="light" label="Full check-in" onPress={() => go(last ? '/checkin?again=1' : '/checkin')} /></View>
        </View>
      )}
      {pop ? <DayPop ti={ti} iso={pd} onPick={pickDay} onClose={() => setPop(false)} /> : null}
      <WhichDay visible={which} ti={ti} onPick={(iso) => { setWhich(false); setPd(iso); }} onClose={() => setWhich(false)} />
    </View>
  );
}
