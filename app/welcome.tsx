import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Art, WELCOME_ART } from '../src/ui/icons';
import { Btn, Note, Screen, Txt } from '../src/ui/kit';
import { enterDemo } from '../src/store';

export default function Welcome() {
  const { width } = useWindowDimensions();
  const w = Math.min(width - 40, 380);
  return (
    <Screen footer={<>
      <Btn label="Get started" arrow onPress={() => router.push('/setup')} />
      <Btn kind="ghost" style={{ marginTop: 10 }} label="Try the demo week" onPress={() => { enterDemo('sun'); router.replace('/home'); }} />
    </>}>
      <View style={{ alignItems: 'center', marginTop: 24 }}><Art xml={WELCOME_ART} width={w} height={(w * 310) / 342} /></View>
      <Txt v="big" style={{ marginTop: 18 }}>SomaWay</Txt>
      <Txt v="lead" style={{ fontSize: 16.5, lineHeight: 24, marginTop: 10 }}>Your busy week as a weather forecast. Spot the stormy days early and ask for help in time.</Txt>
      <Note>Everything stays on your phone. Supervisors only see messages you send. Friends only see moments you share.</Note>
      <Note icon="info">A guide, not a diagnosis. If you're struggling, talk to someone you trust or a campus counsellor.</Note>
    </Screen>
  );
}
