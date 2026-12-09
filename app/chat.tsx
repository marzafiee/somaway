import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { F, useColors } from '../src/theme';
import { Round, Txt, toast } from '../src/ui/kit';
import { Icon } from '../src/ui/icons';
import { AvStack, Composer, FriendPic, Ideas, MomentQuote, SUG } from '../src/ui/friends';
import { chatName, sendMsg, setOpenChat, useStore } from '../src/store';

/** A chat with one friend or a group. Only the people in it see it. No sleep or energy is ever added. */
export default function Chat() {
  const s = useStore(), C = useColors(), ins = useSafeAreaInsets();
  const p = useLocalSearchParams<{ k: string; mom?: string; mode?: string }>();
  const k = String(p.k || '');
  const g = s.groups.find((x) => x.id === k), f = g ? undefined : s.friends.find((x) => x.u === k) || s.freq.find((x) => x.u === k);
  const name = chatName(s, k), M = s.chats[k] || [];
  const [txt, setTxt] = useState(''), [mom, setMom] = useState<string | undefined>(p.mom ? String(p.mom) : undefined);
  const ref = useRef<{ scrollToEnd: (o?: { animated?: boolean }) => void } | null>(null);
  useEffect(() => { setOpenChat(k); return () => setOpenChat(null); }, [k]);
  const momF = (u?: string) => (u ? s.friends.find((x) => x.u === u) : undefined);
  const send = (t: string) => { if (!t.trim()) return; sendMsg(k, t, mom); setTxt(''); setMom(undefined); };
  const mine = M.some((m) => m.me && !m.react);
  const [tk, tn] = (s.typing || '').split('|'), typer = tk === k ? tn || name : '';
  const ideas = mom ? SUG[mom] || SUG.mom : g ? SUG.group : p.mode === 'check' ? SUG.check : SUG.friend;
  const whatsapp = () => {
    const m = encodeURIComponent(txt.trim() || `Hi ${name}!`);
    Linking.openURL(`whatsapp://send?text=${m}`).catch(() => Linking.openURL(`https://wa.me/?text=${m}`).catch(() => toast("Couldn't open WhatsApp")));
  };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.border }}>
          <Round icon="chevL" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home?tab=friends'))} />
          {g ? <AvStack s={s} names={g.members} size={30} /> : <FriendPic f={f} name={name} size={38} />}
          <View style={{ flex: 1 }}>
            <Txt v="med" numberOfLines={1}>{name}</Txt>
            <Txt v="small" numberOfLines={1}>{g ? `You and ${g.members.length} friends` : f ? `@${f.u}` : ''}</Txt>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Open WhatsApp to message ${name}`} onPress={whatsapp} style={({ pressed }) => ({ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 100, borderWidth: 1, borderColor: C.border, opacity: pressed ? 0.7 : 1 })}>
            <Text style={{ fontFamily: F.med, fontSize: 12, color: C.text }}>WhatsApp</Text>
          </Pressable>
        </View>

        <ScrollView ref={ref as never} onContentSizeChange={() => ref.current?.scrollToEnd({ animated: false })} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, paddingBottom: 8 }}>
          <View style={{ alignSelf: 'center', flexDirection: 'row', gap: 6, alignItems: 'flex-start', backgroundColor: C.tint, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7, maxWidth: 300, marginBottom: 14 }}>
            <Icon name="lock" size={13} color={C.tintText} />
            <Text style={{ fontFamily: F.body, fontSize: 11.5, lineHeight: 16, color: C.tintText, flexShrink: 1 }}>Only {g ? 'this group' : `you and ${name}`} can see this chat. SomaWay never adds your sleep or energy.</Text>
          </View>
          {!M.length ? <Txt v="small" style={{ textAlign: 'center', marginTop: 16 }}>Say hi to {name}.</Txt> : null}
          {M.map((m, i) => {
            const nx = M[i + 1], pv = M[i - 1];
            const endRun = !nx || !!nx.me !== !!m.me || nx.from !== m.from;
            const showName = !!g && !m.me && (!pv || pv.me || pv.from !== m.from);
            if (m.react) return (
              <View key={m.id} style={{ alignSelf: 'flex-end', alignItems: 'flex-end', marginTop: 4, maxWidth: '80%' }}>
                <MomentQuote f={momF(m.mom)} />
                <Text style={{ fontSize: 36 }}>{m.react}</Text>
                <Txt v="small" style={{ fontSize: 11, marginTop: 2, marginBottom: 8 }}>You reacted · {m.at}</Txt>
              </View>
            );
            return (
              <View key={m.id} style={{ alignSelf: m.me ? 'flex-end' : 'flex-start', alignItems: m.me ? 'flex-end' : 'flex-start', maxWidth: '80%', marginTop: 3 }}>
                {showName ? <Txt v="small" style={{ fontSize: 11.5, marginLeft: 12, marginTop: 8, marginBottom: 3 }}>{m.from}</Txt> : null}
                <View style={{ paddingHorizontal: 13, paddingVertical: 9, borderRadius: 19, backgroundColor: m.me ? C.primary : C.surface, borderWidth: m.me ? 0 : 1, borderColor: C.border, borderBottomRightRadius: m.me ? 6 : 19, borderBottomLeftRadius: m.me ? 19 : 6 }}>
                  {m.mom ? <MomentQuote f={momF(m.mom)} light={m.me} /> : null}
                  <Text style={{ fontFamily: F.body, fontSize: 15, lineHeight: 21, color: m.me ? C.onPrimary : C.text }}>{m.text}</Text>
                </View>
                {endRun ? <Txt v="small" style={{ fontSize: 11, marginTop: 3, marginHorizontal: 6, marginBottom: 8 }}>{m.at}</Txt> : null}
              </View>
            );
          })}
          {typer && g ? <Txt v="small" style={{ fontSize: 11.5, marginLeft: 12, marginTop: 8, marginBottom: 3 }}>{typer}</Txt> : null}
          {typer ? (
            <View accessibilityLabel={`${typer} is typing`} style={{ alignSelf: 'flex-start', marginTop: 4, flexDirection: 'row', gap: 4, paddingHorizontal: 15, paddingVertical: 14, borderRadius: 19, borderBottomLeftRadius: 6, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border }}>
              {[0, 1, 2].map((i) => <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.muted, opacity: 0.5 + i * 0.2 }} />)}
            </View>
          ) : null}
        </ScrollView>

        {mom ? <View style={{ paddingHorizontal: 14, paddingTop: 8 }}><View style={{ borderWidth: 1, borderColor: C.border, borderRadius: 14, backgroundColor: C.surface, padding: 2 }}><MomentQuote f={momF(mom)} onClose={() => setMom(undefined)} /></View></View> : null}
        {!mine ? <Ideas list={ideas} onPick={send} /> : <View style={{ height: 8 }} />}
        <View style={{ borderTopWidth: 1, borderColor: C.border, paddingTop: 8, paddingBottom: ins.bottom + 10 }}>
          <Composer value={txt} onChange={setTxt} onSend={() => send(txt)} placeholder={`Message ${name}`} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
