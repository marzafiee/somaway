// Pieces for talking with friends: photo avatars, reactions, the message box, a quoted moment.
import React from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { F, useColors } from '../theme';
import { Icon } from './icons';
import { Txt } from './kit';
import { Initials } from './parts';
import { PICS } from '../logic/pics';
import type { Friend, State } from '../logic/types';

export const RX = ['❤️', '😂', '🙏', '💪'];
/** Ideas to start a chat. Moments get ideas that fit what the friend shared. */
export const SUG: Record<string, string[]> = {
  friend: ["How's your week going?", 'Study together later?', 'Proud of you 💪'],
  check: ['How are you holding up?', 'Want to grab food later?', 'Sending you energy 🔋'],
  group: ["Who's free this week?", 'Study session tomorrow?', "How's everyone holding up?"],
  mom: ["You've got this 💪", 'Need anything?', 'Want food later?'],
  'ama.k': ['Praying for you 🙏', "You've got this 💪", 'Coffee after?'],
  'kofi.a': ['Need a hand? I can come by', "You've got this 💪", 'Want food later?'],
  'esi.b': ["You've got this 💪", 'Want to study together?', 'Coffee after?'],
};

export const first = (n: string) => n.split(' ')[0];
export const friendByName = (s: State, n: string) => s.friends.find((f) => first(f.n) === n);

export function FriendPic({ f, name, size = 46, ring }: { f?: Friend; name?: string; size?: number; ring?: string }) {
  const n = f ? f.n : name || '?';
  const src = f && f.pic ? PICS[f.pic] : undefined;
  const r = ring ? { borderWidth: 2, borderColor: ring } : null;
  return src
    ? <Image source={src} resizeMode="cover" style={[{ width: size, height: size, borderRadius: size / 2 }, r]} />
    : <View style={[{ borderRadius: size / 2 }, r]}><Initials text={n.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()} size={ring ? size - 4 : size} /></View>;
}
/** Up to three faces, overlapping, for a group */
export function AvStack({ s, names, size = 32 }: { s: State; names: string[]; size?: number }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row' }}>
      {(names.length ? names.slice(0, 3) : ['+']).map((n, i) => <View key={n + i} style={{ marginLeft: i ? -size * 0.34 : 0 }}><FriendPic f={friendByName(s, n)} name={n} size={size} ring={C.surface} /></View>)}
    </View>
  );
}
export function Badge({ n }: { n: number }) {
  return <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: '#D2463C', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.med, fontSize: 11.5, color: '#FFFFFF' }}>{n}</Text></View>;
}
export function Reactions({ on, onReact, big, name }: { on?: string; onReact: (e: string) => void; big?: boolean; name: string }) {
  const C = useColors();
  return (
    <View accessibilityLabel={`React to ${name}'s moment`} style={{ flexDirection: 'row', gap: big ? 0 : 6, justifyContent: big ? 'space-between' : 'flex-start' }}>
      {RX.map((e) => (
        <Pressable key={e} accessibilityRole="button" accessibilityLabel={`React ${e}`} accessibilityState={{ selected: on === e }} onPress={() => onReact(e)} hitSlop={4}
          style={({ pressed }) => ({ width: big ? 66 : 40, height: big ? 48 : 34, borderRadius: big ? 24 : 17, alignItems: 'center', justifyContent: 'center', borderWidth: on === e ? 2 : 1, borderColor: on === e ? C.primary : C.border, backgroundColor: on === e ? C.tint : 'transparent', opacity: pressed ? 0.7 : 1 })}>
          <Text style={{ fontSize: big ? 24 : 17 }}>{e}</Text>
        </Pressable>
      ))}
    </View>
  );
}
/** A friend's moment, small, inside a message or above the message box */
export function MomentQuote({ f, light, onClose }: { f?: Friend; light?: boolean; onClose?: () => void }) {
  const C = useColors();
  if (!f) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 6, paddingRight: 10, borderRadius: 12, backgroundColor: light ? 'rgba(255,255,255,0.16)' : C.tint, marginBottom: onClose ? 0 : 6 }}>
      {f.pic && PICS[f.pic] ? <Image source={PICS[f.pic]} style={{ width: 38, height: 38, borderRadius: 8 }} /> : null}
      <View style={{ flexShrink: 1 }}>
        <Text style={{ fontFamily: F.med, fontSize: 12, color: light ? '#FFFFFF' : C.text }}>{onClose ? `Replying to ${f.n}'s moment` : `${f.n}'s moment`}</Text>
        <Text numberOfLines={1} style={{ fontFamily: F.body, fontSize: 12, color: light ? 'rgba(255,255,255,0.8)' : C.muted }}>{f.cap}</Text>
      </View>
      {onClose ? <Pressable accessibilityRole="button" accessibilityLabel="Don't reply to the moment" onPress={onClose} hitSlop={8} style={{ marginLeft: 'auto', width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={14} color={C.text} /></Pressable> : null}
    </View>
  );
}
export function Ideas({ list, onPick }: { list: string[]; onPick: (t: string) => void }) {
  const C = useColors();
  return (
    <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, paddingHorizontal: 14, paddingVertical: 8 }}>
      {list.map((t) => <Pressable key={t} accessibilityRole="button" onPress={() => onPick(t)} style={({ pressed }) => ({ paddingHorizontal: 13, paddingVertical: 8, borderRadius: 100, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, opacity: pressed ? 0.75 : 1 })}><Text style={{ fontFamily: F.med, fontSize: 13, color: C.text }}>{t}</Text></Pressable>)}
    </ScrollView>
  );
}
export function Composer({ value, onChange, onSend, placeholder, pad = 14 }: { value: string; onChange: (t: string) => void; onSend: () => void; placeholder: string; pad?: number }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: pad }}>
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.muted} onSubmitEditing={onSend} returnKeyType="send" blurOnSubmit={false}
        accessibilityLabel={placeholder} style={{ flex: 1, height: 46, borderRadius: 23, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, paddingHorizontal: 16, fontFamily: F.body, fontSize: 15, color: C.text }} />
      <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={onSend} style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 23, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
        <Icon name="send" size={19} color={C.onPrimary} />
      </Pressable>
    </View>
  );
}
export { Txt };
