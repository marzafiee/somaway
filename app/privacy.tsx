// "Your week stays yours": what SomaWay shares, what it keeps, and that it is only a guide.
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, GradBox, Ink, Txt } from '../src/ui/kit';
import { Icon } from '../src/ui/icons';
import { usePal } from '../src/ui/buddies';

const LOCK = (ink: string, spark: string) => `<svg viewBox="0 0 120 100" fill="none"><circle cx="8" cy="34" r="4" fill="#FFFFFF"/><path transform="translate(112 18) scale(0.8)" d="M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z" fill="${spark}"/><path d="M38 44V32a22 22 0 0 1 44 0v12" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/><rect x="26" y="42" width="68" height="56" rx="16" fill="#FFFFFF"/><circle cx="48" cy="64" r="4" fill="${ink}"/><circle cx="72" cy="64" r="4" fill="${ink}"/><path d="M50 76q10 8 20 0" stroke="${ink}" stroke-width="4" stroke-linecap="round"/></svg>`;

const PARTS: [string, string][] = [
  ['You choose who sees what', 'Supervisors only see messages you send. Friends only see the moments you share.'],
  ['We keep it private', "Things about you (your sleep, energy, check-ins and plans) stay on your phone unless you choose to share them with people you pick. Friends features, like finding friends and sharing moments, go through our online server. When you type a new username in Profile, SomaWay sends it to our server to check if it's free. We never sell your data or use it for ads. You can delete everything in Settings, on this phone and on our server. When you scan a friend's code, the camera is only on while you scan, and nothing is saved."],
  ['Signing in with Google', 'Google shares your name, email and profile photo with SomaWay. They stay on this phone with the rest of your week. If you sign in to find friends, our server also keeps your email to sign you in, plus your username and the name friends see. SomaWay never sees your Google password.'],
  ['Google Calendar', "If you connect it, SomaWay reads the calendars you pick: their names and colours, and each event's name, day and times. It never reads descriptions, places or guests, and never changes your Google Calendar. The copies stay on this phone."],
  ['Just a guide', "The forecast helps you plan. It isn't medical advice. If you're struggling, talk to someone you trust or a campus counsellor."],
];

export default function Privacy() {
  const t = usePal(), ins = useSafeAreaInsets();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/settings'));
  return (
    <GradBox g={t.wel} style={{ flex: 1 }}>
      <Ink.Provider value={{ text: '#FFFFFF', muted: 'rgba(255,255,255,0.86)' }}>
        <ScrollView contentContainerStyle={{ paddingTop: ins.top + 8, paddingHorizontal: 20, paddingBottom: 24, flexGrow: 1 }}>
          <View style={{ minHeight: 56, justifyContent: 'center', marginLeft: -6 }}><Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={back} hitSlop={6}
            style={({ pressed }) => ({ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
            <Icon name="chevL" size={20} color="#FFFFFF" />
          </Pressable></View>
          <View style={{ marginTop: 18 }}><SvgXml xml={LOCK(t.art.k, t.art.spark)} width={96} height={80} /></View>
          <Txt v="h1" style={{ marginTop: 18 }}>Your week stays yours</Txt>
          {PARTS.map(([h, p]) => (
            <View key={h} style={{ marginTop: 22 }}>
              <Txt v="title">{h}</Txt>
              <Txt v="body" color="rgba(255,255,255,0.86)" style={{ marginTop: 8, lineHeight: 22 }}>{p}</Txt>
            </View>
          ))}
        </ScrollView>
      </Ink.Provider>
      <View style={{ paddingHorizontal: 20, paddingBottom: ins.bottom + 14 }}><Btn kind="light" label="Got it" onPress={back} /></View>
    </GradBox>
  );
}
