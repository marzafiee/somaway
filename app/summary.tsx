// "Make a summary for a counsellor": she picks what goes in, sees it first, and shares it herself. Nothing is sent for her.
import React, { useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { F, useColors } from '../src/theme';
import { Btn, Header, Screen, Txt, toast } from '../src/ui/kit';
import { CheckRow, Paper } from '../src/ui/body';
import { summary, summaryText, SUM_ROWS, SUM_START, type SumKey } from '../src/logic/summary';
import { useStore } from '../src/store';

type Step = 'pick' | 'preview' | 'show';

export default function MakeSummary() {
  const s = useStore(), C = useColors();
  const [step, setStep] = useState<Step>('pick'), [wk, setWk] = useState<2 | 4>(2), [inc, setInc] = useState<Record<SumKey, boolean>>(SUM_START);
  const m = summary(s, wk, inc), any = Object.values(inc).some(Boolean);
  // TODO(pdf): v7 shares a PDF. That needs expo-print, which isn't installed, so for now the share sheet gets plain text.
  const share = async () => {
    try {
      const r = await Share.share({ message: summaryText(m), title: m.title });
      if (r.action === Share.sharedAction) toast('Summary shared');
    } catch { toast("Couldn't open sharing. You can show it on your phone instead."); }
  };
  if (step === 'show') {
    return (
      <Screen footer={<Btn label="Done showing" onPress={() => setStep('preview')} />}>
        <View style={{ height: 16 }} />
        <Paper m={m} />
      </Screen>
    );
  }
  if (step === 'preview') {
    return (
      <Screen footer={
        <View>
          <Btn arrow label="Share summary" onPress={share} />
          <Pressable accessibilityRole="button" onPress={() => setStep('show')} style={{ alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.med, fontSize: 14, color: C.text, textDecorationLine: 'underline' }}>Show it on my phone instead</Text>
          </Pressable>
        </View>
      }>
        <Header title="Preview" onBack={() => setStep('pick')} />
        <Txt v="lead" style={{ marginBottom: 14 }}>This is what your counsellor will see. Go back to change what goes in.</Txt>
        <Paper m={m} />
      </Screen>
    );
  }
  return (
    <Screen footer={<Btn arrow label="Preview summary" disabled={!any} onPress={() => setStep('preview')} />}>
      <Header title="Summary" />
      <Txt v="kicker">For a counsellor or doctor</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>Make a summary</Txt>
      <Txt v="lead" style={{ marginTop: 6 }}>Pick what goes in. You see it before you share. Nothing is sent for you.</Txt>
      <Txt v="sec" style={{ marginTop: 20, marginBottom: 10 }}>Time</Txt>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {([2, 4] as const).map((w) => {
          const on = wk === w;
          return (
            <Pressable key={w} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setWk(w)}
              style={({ pressed }) => ({ flex: 1, minHeight: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : C.surface, opacity: pressed ? 0.85 : 1 })}>
              <Text style={{ fontFamily: F.med, fontSize: 14.5, color: on ? C.onPrimary : C.text }}>Last {w} weeks</Text>
            </Pressable>
          );
        })}
      </View>
      <Txt v="sec" style={{ marginTop: 22, marginBottom: 6 }}>Include</Txt>
      {SUM_ROWS.map(([k, t, sub], i) => <CheckRow key={k} on={inc[k]} title={t} sub={sub} last={i === SUM_ROWS.length - 1} onPress={() => setInc({ ...inc, [k]: !inc[k] })} />)}
      {!any ? <Txt v="small" style={{ marginTop: 10 }}>Tick at least one to make a summary.</Txt> : null}
      <View style={{ height: 8 }} />
    </Screen>
  );
}
