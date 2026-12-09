import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Linking, Pressable, Share, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { F, useColors } from '../src/theme';
import { Btn, Card, Chip, Chips, Field, Header, Row, Screen, Sec, Sheet, TCard, Toggle, Txt, toast } from '../src/ui/kit';
import { Initials } from '../src/ui/parts';
import { Icon } from '../src/ui/icons';
import { addDays, dMid, FULL, wdOf } from '../src/logic/dates';
import { fc, shiftOn, todayIso } from '../src/logic/forecast';
import { ASK_LABEL, buildMsg, dueLine, initials, noticeDays, nth, recentAsks, waNumber } from '../src/logic/ask';
import { newSupId, saveReq, saveSup, stamp, useStore } from '../src/store';
import type { AskKind, Req } from '../src/logic/types';

export default function Ask() {
  const s = useStore(), C = useColors();
  const p = useLocalSearchParams<{ iso: string; id?: string }>();
  const iso = p.iso, old = p.id ? s.reqs.find((r) => r.id === +p.id!) : undefined;
  const sh = iso ? shiftOn(s, iso) : undefined;
  const [stage, setStage] = useState<'choose' | 'message' | 'tracked'>(old ? 'message' : 'choose');
  const [kind, setKind] = useState<Req['kind']>(old ? old.kind : 'request');
  const [ask, setAsk] = useState<AskKind>(old ? old.ask : 'swap');
  const [other, setOther] = useState(old ? old.askOther : '');
  const [offer, setOffer] = useState(old ? old.offer : false);
  const [due, setDue] = useState(old ? !!old.due : false);
  const [to, setTo] = useState(old ? old.to : sh?.sup || s.sups[0]?.id || '');
  const [custom, setCustom] = useState<string | null>(old ? old.msg : null);
  const [pickTo, setPickTo] = useState(false), [did, setDid] = useState(false), [id, setId] = useState(old?.id || 0);
  const [ns, setNs] = useState<null | { name: string; role: string; phone: string }>(null);
  const sup = s.sups.find((x) => x.id === to);
  const auto = useMemo(() => (iso ? buildMsg(s, { iso, kind, ask, other, offer, due, sup }) : ''), [s, iso, kind, ask, other, offer, due, sup]);
  const msg = custom ?? auto;
  const [opened, setOpened] = useState(false), [how, setHow] = useState(false);
  useEffect(() => { const sub = AppState.addEventListener('change', (st) => { if (st === 'active' && opened) { setOpened(false); setTimeout(() => setDid(true), 300); } }); return () => sub.remove(); }, [opened]);
  if (!iso) return null;
  const day = FULL[wdOf(iso)], ds = dMid(iso);
  const nd = noticeDays(s, iso), prev = recentAsks(s, id || undefined), many = prev >= 2, dl = dueLine(s, iso);
  const save = (status: Req['status']) => { const nid = saveReq({ id: id || undefined, iso, kind, ask, askOther: other, offer, due, msg, to, status, at: stamp(s), reply: null, sentIso: status === 'sent' ? todayIso(s) : undefined }); setId(nid); return nid; };
  const send = async (how: 'wa' | 'share') => {
    save('draft');
    try {
      if (how === 'wa') { const n = waNumber(sup?.phone); setOpened(true); await Linking.openURL(`https://wa.me/${n}?text=${encodeURIComponent(msg)}`); }
      else { const r = await Share.share({ message: msg }); if (r.action === Share.sharedAction) setDid(true); else if (r.action === Share.dismissedAction) setDid(true); }
    } catch { setOpened(false); toast("Couldn't open it. Try the share option."); }
  };
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  if (stage === 'choose') return (
    <Screen footer={<><Btn label="Continue" arrow onPress={() => setStage('message')} /><Btn kind="ghost" style={{ marginTop: 10 }} label="Not now" onPress={close} /></>}>
      <Header title={`Plan for ${day}`} />
      <Txt v="kicker">{ds} · {fc(s, iso)}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>What would help?</Txt>
      <Txt v="lead">{sup ? sup.name : 'Your supervisor'} only sees the message you approve.</Txt>
      {([['headsup', 'Heads-up', `No change needed. Let ${sup ? sup.ob : 'them'} know ${day} is a heavy day.`, 'msg'], ['request', 'Request', 'Ask for a change, like a swap or a shorter shift.', 'swap']] as const).map(([k, t, sub, ic]) => (
        <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: kind === k }} onPress={() => setKind(k)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, padding: 16, borderRadius: 18, borderWidth: kind === k ? 2 : 1, borderColor: kind === k ? C.primary : C.border, backgroundColor: C.surface }}>
          <View style={{ width: 40, height: 40, borderRadius: 11, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}><Icon name={ic} size={20} color={C.tintText} /></View>
          <View style={{ flex: 1 }}><Txt v="med">{t}</Txt><Txt v="small">{sub}</Txt></View>
          <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: kind === k ? C.primary : C.border, alignItems: 'center', justifyContent: 'center' }}>{kind === k ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: C.primary }} /> : null}</View>
        </Pressable>
      ))}
    </Screen>
  );

  if (stage === 'tracked') return (
    <Screen footer={<Btn label="Done" onPress={() => router.replace('/home')} />}>
      <Header back={false} title="Marked as sent" />
      <Txt v="h1" style={{ marginTop: 10 }}>We'll keep track</Txt>
      <Txt v="lead">{kind === 'request' ? `On ${FULL[wdOf(addDays(iso, -1))]} morning we'll ask if ${sup ? sup.name : 'they'} replied. Only you see this.` : `${sup ? sup.name : 'Your supervisor'} knows ${day} is a heavy day. Only you see this record.`}</Txt>
      <Row style={{ marginTop: 16 }} icon="send" title={`${kind === 'request' ? 'Request' : 'Heads-up'} · ${stamp(s)}`} sub={`To ${sup ? sup.name : 'your supervisor'} · about ${ds}`} />
    </Screen>
  );

  return (
    <Screen footer={<>
      <Btn label="Send" icon="send" disabled={!sup || !msg.trim() || (kind === 'request' && ask === 'other' && !other.trim() && custom == null)} onPress={() => setHow(true)} />
      <Btn kind="ghost" style={{ marginTop: 10 }} label="Save for later" onPress={() => { save('draft'); toast('Saved as a draft'); router.replace('/home'); }} />
    </>}>
      <Header title={kind === 'request' ? 'Request' : 'Heads-up'} onBack={() => (old ? close() : setStage('choose'))} />
      <Txt v="kicker">For {ds}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>Check your message</Txt>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>
        <Initials text={sup ? initials(sup.name) : '?'} />
        <View style={{ flex: 1 }}><Txt v="med">To: {sup ? sup.name : 'Pick someone'}</Txt>{sup ? <Txt v="small">{sup.role}{sup.place ? `, ${sup.place}` : ''}{sup.phone ? ' · WhatsApp' : ''}</Txt> : null}</View>
        <Btn small kind="light" label="Change" onPress={() => setPickTo(true)} />
      </Card>
      {kind === 'request' ? (
        <Sec title="What would help?">
          <Chips>{(['swap', 'short', 'light', 'other'] as AskKind[]).map((k) => <Chip key={k} label={ASK_LABEL[k]} icon={k === 'other' ? 'edit' : undefined} on={ask === k} onPress={() => { setAsk(k); setCustom(null); }} />)}</Chips>
          {ask === 'other' ? <Field value={other} onChange={(t) => { setOther(t); setCustom(null); }} placeholder="e.g. Could I start an hour later that day?" multiline /> : null}
        </Sec>
      ) : null}
      <Sec title={`Help ${sup ? sup.name : 'them'} say yes`}>
        <Card>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Icon name="clock" size={20} color={nd >= 2 ? C.ok : C.muted} />
            <View style={{ flex: 1 }}><Txt v="med">{nd <= 0 ? 'Same-day notice' : nd === 1 ? "1 day's notice" : `${nd} days' notice`}</Txt><Txt v="small">{nd >= 2 ? 'Asking early makes a yes easier to give.' : 'Next time, ask when the forecast first turns Stormy.'}</Txt></View>
          </View>
          {kind === 'request' ? (
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 14 }}>
              <Icon name="send" size={20} color={many ? C.muted : C.ok} />
              <View style={{ flex: 1 }}><Txt v="med">{`Your ${nth(prev + 1)} request in 30 days`}</Txt><Txt v="small">{many ? 'Only you see this count.' : 'Asking rarely keeps each ask believable.'}</Txt></View>
            </View>
          ) : null}
        </Card>
        {kind === 'request' && many ? (
          <TCard style={{ marginTop: 10 }}>
            <Txt v="med">Is this week the new normal?</Txt>
            <Txt v="small" style={{ marginTop: 4 }}>{`If most weeks feel this heavy, a talk with ${sup ? sup.name : 'your supervisor'} about your regular hours may help more than one-off swaps.`}</Txt>
          </TCard>
        ) : null}
        {dl ? (
          <Card style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
            <View style={{ flex: 1 }}><Txt v="med">Say what's due</Txt><Txt v="small">{`Adds "${dl}" Never your sleep or energy.`}</Txt></View>
            <Toggle label="Say what's due" value={due} onChange={(v) => { setDue(v); setCustom(null); }} />
          </Card>
        ) : null}
        {kind === 'request' ? (
          <Card style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
            <View style={{ flex: 1 }}><Txt v="med">Offer to make up hours</Txt><Txt v="small">{`Adds one line. If ${sup ? sup.pr : 'they'} agree${sup && sup.pr === 'they' ? '' : 's'}, we'll put it in your week.`}</Txt></View>
            <Toggle label="Offer to make up hours" value={offer} onChange={(v) => { setOffer(v); setCustom(null); }} />
          </Card>
        ) : null}
      </Sec>
      <Sec title="Message preview" right={custom != null ? <Pressable onPress={() => setCustom(null)}><Txt v="small" style={{ textDecorationLine: 'underline' }}>Undo my edits</Txt></Pressable> : <Txt v="small">Tap to edit</Txt>}>
        <TCard style={{ padding: 4 }}>
          <TextInput value={msg} onChangeText={setCustom} multiline accessibilityLabel="Message" style={{ minHeight: 120, padding: 14, fontFamily: F.body, fontSize: 15.5, lineHeight: 22, color: C.text, textAlignVertical: 'top' }} />
        </TCard>
      </Sec>
      <Card style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <Icon name="lock" size={18} color={C.muted} />
        <View style={{ flex: 1 }}><Txt v="med">Not shared</Txt><Txt v="small">{due ? "Your sleep, energy and feelings stay private. Only what's due is in the message." : 'Your sleep, energy and reasons stay private.'}</Txt></View>
      </Card>

      <Sheet visible={pickTo} onClose={() => setPickTo(false)} title="Send to" sub={`Who should get your message about ${day}?`}>
        {s.sups.map((x) => <Row key={x.id} sq={<Initials text={initials(x.name)} />} title={`${x.name}${sh?.sup === x.id ? ' · Suggested' : ''}`} sub={`${x.role}${x.place ? ', ' + x.place : ''}`} right={to === x.id ? <Icon name="check" size={20} color={C.primary} /> : undefined} chev={false} onPress={() => { setTo(x.id); setCustom(null); setPickTo(false); }} />)}
        <Row icon="plus" title="Add supervisor" onPress={() => { setPickTo(false); setTimeout(() => setNs({ name: '', role: '', phone: '' }), 350); }} />
        <Txt v="small" style={{ marginTop: 6 }}>Suggested is the supervisor saved on your {day} shift.</Txt>
      </Sheet>
      <Sheet visible={!!ns} onClose={() => setNs(null)} title="Add supervisor">
        {ns ? <>
          <Field label="Name" value={ns.name} onChange={(t) => setNs({ ...ns, name: t })} placeholder="e.g. Mrs. Boateng" />
          <Field label="Role" opt value={ns.role} onChange={(t) => setNs({ ...ns, role: t })} placeholder="e.g. Shift supervisor" />
          <Field label="WhatsApp number" opt value={ns.phone} onChange={(t) => setNs({ ...ns, phone: t })} placeholder="e.g. 024 123 4567" keyboard="phone-pad" />
          <Btn label="Save" disabled={!ns.name.trim()} onPress={() => { const nid = newSupId(s); saveSup({ id: nid, name: ns.name.trim(), role: ns.role.trim() || 'Supervisor', place: sh?.title || '', phone: ns.phone.trim(), pr: 'they', ob: 'them' }); setTo(nid); setCustom(null); setNs(null); }} />
        </> : null}
      </Sheet>
      <Sheet visible={how} onClose={() => setHow(false)} title="Send your message" sub="SomaWay never sends anything on its own. You send it yourself.">
        <Row icon="msg" title={sup?.phone ? `WhatsApp ${sup.name}` : 'WhatsApp'} sub={sup?.phone ? 'Opens your chat with the message ready' : 'Pick the chat in WhatsApp'} onPress={() => { setHow(false); setTimeout(() => send('wa'), 300); }} />
        <Row icon="send" title="Another app" sub="SMS, email or copy, from your phone's share sheet" onPress={() => { setHow(false); setTimeout(() => send('share'), 300); }} />
      </Sheet>
      <Sheet visible={did} onClose={() => setDid(false)} title="Did you send it?" sub="SomaWay can't see your chats, so tell us and we'll keep track.">
        <Btn label="Yes, I sent it" onPress={() => { save('sent'); setDid(false); setStage('tracked'); }} />
        <Btn kind="light" style={{ marginTop: 10 }} label="Not yet" onPress={() => { setDid(false); toast('Saved as a draft. Finish it from Today.'); }} />
      </Sheet>
    </Screen>
  );
}
