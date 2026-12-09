import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '../src/theme';
import { Header, Screen, Txt } from '../src/ui/kit';
import { Battery } from '../src/ui/icons';
import { Composer, Reactions } from '../src/ui/friends';
import { BL } from '../src/logic/body';
import { PICS } from '../src/logic/pics';
import { reactTo, sendMsg, useStore } from '../src/store';

/** A friend's moment, big. React with one tap, or reply. Replies go to your chat with them. */
export default function MomentScreen() {
  const s = useStore(), C = useColors();
  const { u } = useLocalSearchParams<{ u: string }>();
  const f = s.friends.find((x) => x.u === u);
  const [txt, setTxt] = useState(''), [note, setNote] = useState('');
  if (!f || !f.cap) return <Screen><Header title="Moment" /><Txt v="lead">This moment is no longer here.</Txt></Screen>;
  const send = () => {
    const t = txt.trim();
    if (t) sendMsg(f.u, t, f.u);
    router.replace(t ? `/chat?k=${f.u}` : `/chat?k=${f.u}&mom=${f.u}`);
  };
  return (
    <Screen footer={<><Composer pad={0} value={txt} onChange={setTxt} onSend={send} placeholder={`Reply to ${f.n}`} /><Txt v="small" style={{ textAlign: 'center', marginTop: 8 }}>{note ? note + ' ' : ''}Your reply goes to your chat with {f.n}.</Txt></>}>
      <Header title={`${f.n}'s moment`} />
      {f.pic && PICS[f.pic] ? <Image source={PICS[f.pic]} resizeMode="cover" accessibilityLabel={`${f.n}'s photo`} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 18, marginTop: 4 }} /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
        <Txt v="med" style={{ flex: 1 }}>{f.n}<Txt v="small"> · {f.t || ''}</Txt></Txt>
        {f.en != null ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Battery n={f.en} size={22} color={C.text} /><Txt v="small" color={C.text}>{BL[f.en]}</Txt></View> : null}
      </View>
      <Txt v="title" style={{ marginTop: 6 }}>{f.cap}</Txt>
      <View style={{ marginTop: 18 }}>
        <Reactions big name={f.n} on={s.react[f.u]} onReact={(e) => setNote(reactTo(f.u, e) ? `${f.n} will see your ${e} in your chat.` : '')} />
      </View>
    </Screen>
  );
}
