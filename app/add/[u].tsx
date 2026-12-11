import React from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, Header, Screen, Txt, toast } from '../../src/ui/kit';
import { Initials } from '../../src/ui/parts';
import { first } from '../../src/ui/friends';
import { initials } from '../../src/logic/ask';
import { DIR } from '../../src/logic/demo';
import { validUname } from '../../src/logic/code';
import { unameOf } from '../../src/logic/profile';
import { acceptFriendReq, sendFriendReq, useStore } from '../../src/store';

/** The add-friend card that a friend's code (or a somaway://add/<username> link) opens.
 *  Requests stay on this phone, like search, until SomaWay has a server. */
export default function AddFriend() {
  const s = useStore(), p = useLocalSearchParams<{ u: string }>();
  const u = validUname(String(p.u || ''));
  const known = [...s.friends, ...s.freq, ...s.sent, ...(s.demo ? DIR : [])].find((f) => f.u === u);
  const short = known ? first(known.n) : `@${u}`, asked = s.freq.find((f) => f.u === u);
  const friends = () => router.replace('/home?tab=friends' as never);
  const back = () => (router.canGoBack() ? router.back() : friends());
  let title = known ? known.n : `@${u}`, sub = `@${u} on SomaWay`, act: { label: string; go: () => void } | null = null;
  if (!s.onboarded) { title = 'Set up SomaWay first'; sub = "Then scan your friend's code again to add them."; act = { label: 'Set up SomaWay', go: () => router.replace('/') }; }
  else if (!u) { title = "This code doesn't work"; sub = 'Ask your friend to open My code in SomaWay and try again.'; }
  else if (u === unameOf(s)) { title = 'This is your code'; sub = 'Show it to a friend so they can add you.'; act = { label: 'See my code', go: () => router.replace('/code') }; }
  else if (s.friends.some((f) => f.u === u)) { sub = `You and ${short} are already friends.`; act = { label: 'Say hi', go: () => router.replace(`/chat?k=${u}` as never) }; }
  else if (asked) {
    sub = `${short} wants to be friends.`;
    act = { label: 'Accept', go: () => { acceptFriendReq({ n: first(asked.n), u }); toast(`You and ${short} are friends`); friends(); } };
  } else if (s.sent.some((f) => f.u === u)) { sub = `You asked ${short} to be friends. They show up in Friends when they say yes.`; act = { label: 'Back to Friends', go: friends }; }
  else act = { label: 'Add friend', go: () => { sendFriendReq({ n: known ? known.n : u, u }); toast(`Request sent to ${short}`); friends(); } };
  const face = !!u && s.onboarded;
  return (
    <Screen>
      <Header title="Add a friend" onBack={back} />
      <Card style={{ alignItems: 'center', marginTop: 16, paddingVertical: 26 }}>
        {face ? <Initials text={initials(known ? known.n : u)} size={72} /> : null}
        <Txt v="title" style={{ marginTop: face ? 12 : 0, textAlign: 'center' }}>{title}</Txt>
        <Txt v="lead" style={{ marginTop: 4, textAlign: 'center' }}>{sub}</Txt>
      </Card>
      {act ? <Btn label={act.label} style={{ marginTop: 18 }} onPress={act.go} /> : null}
      <Btn kind="ghost" label={act ? 'Not now' : 'Back'} style={{ marginTop: 10 }} onPress={back} />
    </Screen>
  );
}
