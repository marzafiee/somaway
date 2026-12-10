// The theme picker from v7: light, dark or match phone, then every theme in its group.
import React from 'react';
import { Pressable, View } from 'react-native';
import { GradBox, Header, Note, Screen, Seg, Txt, toast } from '../src/ui/kit';
import { Icon } from '../src/ui/icons';
import { DEFAULT_THEME, GROUPS, THEMES, useColors, type Theme as Pal } from '../src/theme';
import { setAic, update, useStore } from '../src/store';
import { AppIcon } from '../src/ui/buddies';
import { AICS } from '../src/logic/profile';
import type { Theme } from '../src/logic/types';

function Preview({ t, on, dark }: { t: Pal; on: boolean; dark: boolean }) {
  const C = useColors(), v = t.pv, tiles = dark ? v.td : v.t;
  return (
    <View style={{ height: 104, padding: 10, gap: 7, borderRadius: 16, borderWidth: on ? 0 : 1, borderColor: C.border, backgroundColor: dark ? v.paperD : v.paper, overflow: 'hidden',
      ...(on ? { borderWidth: 2.5, borderColor: C.tabOnIcon, padding: 8.5 } : null) }}>
      <GradBox g={t.wel} style={{ height: 38, borderRadius: 10, justifyContent: 'center', alignItems: 'flex-end', paddingRight: 10 }}>
        <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: v.sun }} />
      </GradBox>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {tiles.map((c, i) => <View key={i} style={{ flex: 1, height: 16, borderRadius: 5, backgroundColor: c }} />)}
      </View>
      <View style={{ width: '46%', height: 12, borderRadius: 10, backgroundColor: dark && v.btnD ? v.btnD : v.btn }} />
      {on ? <View style={{ position: 'absolute', right: 8, bottom: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' }}>
        <Icon name="check" size={13} color={C.onPrimary} />
      </View> : null}
    </View>
  );
}

export default function Themes() {
  const s = useStore(), C = useColors();
  const pick = (t: Pal) => { if (t.id !== s.pal) update((d) => { d.pal = t.id; }); };
  const icon = (id: string, n: string) => { if (id === s.aic) return; setAic(id); toast(`App icon changed to ${n}`); };
  return (
    <Screen>
      <Header />
      <Txt v="h1" style={{ marginTop: 6 }}>Theme</Txt>
      <Txt v="lead" style={{ marginTop: 10 }}>Pick the colours you like. Every theme works in light and dark mode.</Txt>
      <Txt v="sec" style={{ marginTop: 22, marginBottom: 10 }}>Mode</Txt>
      <Seg options={[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Match phone']]} value={s.theme} onChange={(v) => update((d) => { d.theme = v as Theme; })} />
      <Txt v="sec" style={{ marginTop: 26 }}>App icon</Txt>
      <Txt v="small" style={{ fontSize: 13, lineHeight: 19, marginTop: 2, marginBottom: 14 }}>Changes the icon on your home screen, the launch screen and your notifications.</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
        {AICS.map(([id, n]) => {
          const on = (s.aic || 'sunny') === id;
          return (
            <Pressable key={id} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${n} app icon`} onPress={() => icon(id, n)}
              style={({ pressed }) => ({ width: '33.33%', alignItems: 'center', gap: 6, opacity: pressed ? 0.85 : 1 })}>
              <View style={{ padding: 3, borderRadius: 20, borderWidth: 2.5, borderColor: on ? C.tabOnIcon : 'transparent' }}><AppIcon id={id} size={64} /></View>
              <Txt v="body" style={{ fontSize: 13.5 }}>{n}</Txt>
            </Pressable>
          );
        })}
      </View>
      <Note icon="info">Expo Go keeps its own icon, so for now you see your pick in SomaWay's menu. The home screen icon changes in the full app.</Note>
      {GROUPS.map(([g, desc]) => (
        <View key={g} style={{ marginTop: 26 }}>
          <Txt v="sec">{g}</Txt>
          <Txt v="small" style={{ fontSize: 13, lineHeight: 19, marginTop: 2, marginBottom: 12 }}>{desc}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {THEMES.filter((t) => t.group === g).map((t) => {
              const on = t.id === s.pal;
              return (
                <Pressable key={t.id} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${t.name} theme`} onPress={() => pick(t)}
                  style={({ pressed }) => ({ width: '47.8%', gap: 8, opacity: pressed ? 0.85 : 1 })}>
                  <Preview t={t} on={on} dark={C.dark} />
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 2 }}>
                    <Txt v="med" style={{ fontSize: 14 }}>{t.name}</Txt>
                    {t.id === DEFAULT_THEME ? <Txt v="small" style={{ fontSize: 11.5 }}>Default</Txt> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </Screen>
  );
}
