// The v7 menu: a drawer from the right with your profile, your plans, people and the app.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as ER from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { F, PALETTES, useColors } from '../theme';
import { Btn, Field, Sheet, Txt, toast } from './kit';
import { Icon } from './icons';
import { AppIcon, MyAvatar } from './buddies';
import { update } from '../store';
import { fmtH, wkOf } from '../logic/dates';
import { live, todayIso } from '../logic/forecast';
import { fullName, unameOf } from '../logic/profile';
import type { State } from '../logic/types';

/* ---------- the tour lives at /tour. Until it ships, tapping it says so instead of opening an empty screen. ---------- */
type NavState = { routeNames?: string[]; routes?: { name?: string; state?: NavState }[] } | undefined;
const useRootNav = (ER as unknown as { useRootNavigationState?: () => NavState }).useRootNavigationState || (() => undefined);
function hasRoute(st: NavState, name: string): boolean | null {
  if (!st) return null;
  if ((st.routeNames || []).some((r) => r === name || r === name + '/index')) return true;
  for (const r of st.routes || []) if (r.state && hasRoute(r.state, name)) return true;
  return st.routeNames ? false : null;
}

/** Numbers next to the menu rows */
export function menuCounts(s: State) {
  const ti = todayIso(s), wk = wkOf(ti);
  return {
    req: s.reqs.filter((r) => r.status === 'draft' || (r.status === 'sent' && !r.reply)).length,
    dl: s.items.filter((i) => i.type === 'deadline' && live(i) && i.date >= ti).length,
    sh: s.items.filter((i) => i.type === 'shift' && (i.repeat || i.date >= wk)).length,
    ac: s.items.filter((i) => i.type === 'activity' || i.type === 'other').length,
  };
}

export function Menu({ s, open, onClose, go, onTab }: { s: State; open: boolean; onClose: () => void; go: (url: string) => void; onTab: (t: 'friends' | 'body') => void }) {
  const C = useColors(), ins = useSafeAreaInsets(), { width } = useWindowDimensions();
  const W = Math.min(320, width - 48);
  const x = useRef(new Animated.Value(W)).current;
  const [fb, setFb] = useState(false), [fbT, setFbT] = useState('');
  const nav = useRootNav();
  useEffect(() => { if (open) { x.setValue(W); Animated.timing(x, { toValue: 0, duration: 240, useNativeDriver: true }).start(); } }, [open]);
  const n = menuCounts(s), pal = PALETTES.find((p) => p.id === s.pal)?.name || 'Midnight', un = unameOf(s);

  const tour = () => {
    if (hasRoute(nav, 'tour') === false) { onClose(); toast('The tour is on its way. Look around in the meantime.'); return; }
    try { go('/tour'); } catch { toast('The tour is on its way. Look around in the meantime.'); }
  };
  const sendFb = async () => {
    const t = fbT.trim(); if (!t) return;
    try {
      const r = await Share.share({ message: `SomaWay feedback: ${t}` });
      if (r.action !== Share.dismissedAction) { setFb(false); setFbT(''); toast('Thanks for your feedback'); }
    } catch { toast("Couldn't open sharing. Try again in a moment."); }
  };

  const row = (k: string, ic: string, label: string, onPress: () => void, right?: React.ReactNode, first?: boolean) => (
    <Pressable key={k} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 44, paddingHorizontal: 16, borderTopWidth: first ? 0 : StyleSheet.hairlineWidth, borderColor: C.border, opacity: pressed ? 0.6 : 1 })}>
      <Icon name={ic} size={19} color={C.text} />
      <Text style={{ flex: 1, fontFamily: F.body, fontSize: 15, color: C.text }}>{label}</Text>
      {right}
      <Icon name="chevR" size={14} color={C.muted} />
    </Pressable>
  );
  const cnt = (v: number | string) => <Text style={{ fontFamily: F.body, fontSize: 13.5, color: C.muted }}>{v}</Text>;
  const grp = (title: string, rows: React.ReactNode[]) => (
    <View style={{ backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 20, paddingTop: 12, paddingBottom: 2, marginBottom: 12 }}>
      <Txt v="kicker" style={{ fontSize: 13, paddingHorizontal: 16, marginBottom: 2 }}>{title}</Txt>
      {rows}
    </View>
  );
  const btn = (ic: string, label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
      style={({ pressed }) => ({ width: 34, height: 34, borderRadius: 17, backgroundColor: C.seg, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Icon name={ic} size={16} color={C.text} />
    </Pressable>
  );
  // the web preview only animates opacity, so the drawer slides in on phones only
  const slide = Platform.OS === 'web' ? null : { transform: [{ translateX: x }] };

  return (
    <>
      <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <Pressable accessibilityLabel="Close menu" onPress={onClose} style={{ flex: 1, backgroundColor: C.scrim }} />
          <Animated.View accessibilityLabel="SomaWay menu" style={[{ position: 'absolute', right: 0, top: 0, bottom: 0, width: W, backgroundColor: C.bg, borderTopLeftRadius: 28, borderBottomLeftRadius: 28, overflow: 'hidden',
            shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 24, shadowOffset: { width: -6, height: 0 }, elevation: 12 }, slide]}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: ins.top + 14, paddingBottom: ins.bottom + 20, paddingHorizontal: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16, paddingLeft: 2 }}>
                <AppIcon size={34} />
                <Text style={{ flex: 1, fontFamily: F.med, fontSize: 27, letterSpacing: -0.6, color: C.tabOnIcon }} numberOfLines={1}>SomaWay</Text>
                {btn(C.dark ? 'sun' : 'moon', C.dark ? 'Switch to light mode' : 'Switch to dark mode', () => update((d) => { d.theme = C.dark ? 'light' : 'dark'; }))}
                {btn('x', 'Close menu', onClose)}
              </View>

              <Pressable accessibilityRole="button" accessibilityLabel={`${fullName(s)}. Your profile`} onPress={() => go('/profile')}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 20, padding: 14, marginBottom: 12, opacity: pressed ? 0.8 : 1 })}>
                <MyAvatar size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: F.med, fontSize: 17, color: C.text }} numberOfLines={1}>{s.name || 'You'}</Text>
                  <Txt v="small" style={{ fontSize: 13 }} numberOfLines={1}>{un ? `@${un} · ` : ''}Your profile</Txt>
                </View>
                <Icon name="chevR" size={14} color={C.muted} />
              </Pressable>

              {grp('Your body', [row('sleep', 'moon', 'Your sleep', () => go('/settings'), cnt(fmtH(s.sleepGoal)), true)])}
              {grp('Your plans', [
                row('requests', 'send', 'Your requests', () => go('/list?kind=requests'), n.req ? <View style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.med, fontSize: 12, color: C.onPrimary }}>{n.req}</Text></View> : null, true),
                row('deadlines', 'flag', 'Deadlines', () => go('/list?kind=deadlines'), cnt(n.dl)),
                row('shifts', 'shift', 'Shifts', () => go('/list?kind=shifts'), cnt(n.sh)),
                row('activities', 'star', 'Extracurriculars', () => go('/list?kind=activities'), cnt(n.ac)),
              ])}
              {grp('People', [
                row('sups', 'user', 'Supervisors', () => go('/profile'), cnt(s.sups.length), true),
                row('friends', 'people', 'Friends and groups', () => { onClose(); onTab('friends'); }, cnt(s.groups.length)),
              ])}
              {grp('App', [
                row('themes', 'palette', 'Theme', () => go('/themes'), cnt(pal), true),
                row('widget', 'grid', 'Widget', () => go('/widgets')),
                row('settings', 'sliders', 'Settings', () => go('/settings')),
                row('tour', 'route', 'Take the tour', tour),
                row('how', 'info', 'How SomaWay works', () => go('/learn/about')),
                row('feedback', 'msg', 'Send feedback', () => { onClose(); setTimeout(() => setFb(true), 400); }),
              ])}
              <Txt v="small" style={{ textAlign: 'center', marginTop: 4 }}>SomaWay 1.0 · made by SomaLab{s.demo ? ' · Demo week' : ''}</Txt>
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>

      <Sheet visible={fb} onClose={() => setFb(false)} title="Send feedback" sub="What's working, and what isn't? You pick how to send it to the SomaLab team.">
        <Field label="Your feedback" value={fbT} onChange={setFbT} placeholder="e.g. The forecast felt right for Wednesday" multiline maxLength={600} />
        <Btn label="Send" icon="send" disabled={!fbT.trim()} onPress={sendFb} />
      </Sheet>
    </>
  );
}
