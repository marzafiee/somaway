import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Linking, Pressable, Share, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { F, useColors } from '../src/theme';
import { Btn, Card, Chip, Chips, Field, GradBox, Header, Row, Screen, Sheet, Sq, TCard, Toggle, Txt, toast } from '../src/ui/kit';
import { Initials } from '../src/ui/parts';
import { Icon } from '../src/ui/icons';
import { dMid, FULL, wdOf } from '../src/logic/dates';
import { fc, shiftOn, todayIso } from '../src/logic/forecast';
import { ASK_LABEL, askDay, buildMsg, dueLine, initials, noticeDays, nth, recentAsks, waNumber } from '../src/logic/ask';
import { newSupId, saveReq, saveSup, stamp, useStore } from '../src/store';
import type { AskKind, Req } from '../src/logic/types';

export default function Ask() {
  const s = useStore(), C = useColors();
  const p = useLocalSearchParams<{ iso: string; id?: string }>();
  const iso = p.iso, old = p.id ? s.reqs.find((r) => r.id === +p.id!) : undefined;
  const sh = iso ? shiftOn(s, iso) : undefined;
  const [stage, setStage] = useState<'choose' | 'message' | 'tracked'>(old ? 'message' : 'choose');
  const [pick, setKind] = useState<Req['kind'] | null>(old ? old.kind : null);
  const kind: Req['kind'] = pick || 'request';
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
  const [opened, setOpened] = useState(false), [how, setHow] = useState(false), [app, setApp] = useState<'wa' | 'share'>('wa');
  const [own, setOwn] = useState<string | null>(null);
  useEffect(() => { const sub = AppState.addEventListener('change', (st) => { if (st === 'active' && opened) { setOpened(false); setTimeout(() => setDid(true), 300); } }); return () => sub.remove(); }, [opened]);
  if (!iso) return null;
  const day = FULL[wdOf(iso)], ds = dMid(iso);
  const nd = noticeDays(s, iso), prev = recentAsks(s, id || undefined), many = prev >= 2, dl = dueLine(s, iso);
  const save = (status: Req['status']) => { const nid = saveReq({ id: id || undefined, iso, kind, ask, askOther: other, offer, due, msg, to, status, at: stamp(s), reply: null, sentIso: status === 'sent' ? todayIso(s) : undefined }); setId(nid); return nid; };
  const send = async (how: 'wa' | 'share') => {
    save('draft');
    try {
      setApp(how);
      if (how === 'wa') { const n = waNumber(sup?.phone); setOpened(true); await Linking.openURL(`https://wa.me/${n}?text=${encodeURIComponent(msg)}`); }
      else { const r = await Share.share({ message: msg }); if (r.action === Share.sharedAction) setDid(true); else if (r.action === Share.dismissedAction) setDid(true); }
    } catch { setOpened(false); toast("Couldn't open it. Try the share option."); }
  };
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  const nm = sup ? sup.name : 'your supervisor', Nm = sup ? sup.name : 'Your supervisor';
  const link = (label: string, onPress: () => void) => <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={{ alignSelf: 'center', marginTop: 18 }}><Txt v="med" style={{ fontSize: 13.5, textDecorationLine: 'underline' }}>{label}</Txt></Pressable>;
  const tog = (ic: string, t: string, sub: string, on: boolean, set: (v: boolean) => void) => (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, padding: 14 }}>
      <Sq icon={ic} /><View style={{ flex: 1 }}><Txt v="med">{t}</Txt><Txt v="small" style={{ marginTop: 2 }}>{sub}</Txt></View>
      <Toggle label={t} value={on} onChange={(v) => { set(v); setCustom(null); }} />
    </Card>
  );
  const trr = (ic: string, t: string, sub: string, ok: boolean, top = 0) => (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginTop: top }}>
      <View style={{ paddingTop: 1 }}><Icon name={ic} size={18} color={ok ? C.primary : C.muted} /></View>
      <View style={{ flex: 1 }}><Txt v="med">{t}</Txt><Txt v="small" style={{ marginTop: 1 }}>{sub}</Txt></View>
    </View>
  );

  if (stage === 'choose') return (
    <Screen footer={<Btn label="Continue" arrow disabled={!pick} onPress={() => setStage('message')} />}>
      <Header title={`Plan for ${day}`} />
      <Txt v="kicker">{ds} · {fc(s, iso)}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>What would help?</Txt>
      <Txt v="lead">{Nm} only sees the message you approve.</Txt>
      <View style={{ marginTop: 18 }}>
        {([['headsup', 'Heads-up', `No change needed. Let ${sup ? sup.ob : 'them'} know ${day} is a heavy day.`, 'info'], ['request', 'Request', 'Ask for a change, like a swap or a shorter shift.', 'swap']] as const).map(([k, t, sub, ic]) => {
          const on = pick === k;
          return (
            <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setKind(k)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 10, paddingVertical: 16, paddingHorizontal: 16, borderRadius: 18, borderWidth: on ? 1.5 : 1, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.tint : C.surface }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: on ? C.primary : C.muted, alignItems: 'center', justifyContent: 'center' }}>{on ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: C.primary }} /> : null}</View>
              <View style={{ flex: 1 }}><Txt v="med">{t}</Txt><Txt v="small" style={{ marginTop: 2 }}>{sub}</Txt></View>
              <Icon name={ic} size={18} color={C.muted} />
            </Pressable>
          );
        })}
      </View>
      {link('Not now', close)}
    </Screen>
  );

  if (stage === 'tracked') return (
    <Screen footer={<Btn label="Done" onPress={() => router.replace('/home?tab=week')} />}>
      <View style={{ alignItems: 'center', paddingTop: 110 }}>
        <View style={{ width: 66, height: 66, borderRadius: 33, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={28} color={C.onPrimary} /></View>
        <Txt v="kicker" style={{ marginTop: 22 }}>Marked as sent</Txt>
        <Txt v="h1" style={{ marginTop: 12, textAlign: 'center' }}>We'll keep track</Txt>
        <Txt v="lead" style={{ marginTop: 10, textAlign: 'center' }}>{kind === 'request' ? `On ${askDay(iso)} morning we'll ask if ${nm} replied. Only you see this.` : `${Nm} knows ${day} is a heavy day. Only you see this record.`}</Txt>
      </View>
      <View style={{ backgroundColor: C.tint, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 18, marginTop: 26 }}>
        <Txt v="small" color={C.tintText} style={{ fontSize: 12, opacity: 0.85 }}>{`${kind === 'request' ? 'Request' : 'Heads-up'} · ${stamp(s)}`}</Txt>
        <Txt v="med" color={C.tintText} style={{ marginTop: 3 }}>{`To ${nm} · about ${ds}`}</Txt>
      </View>
    </Screen>
  );

  return (
    <Screen footer={<>
      <Btn label="Send" arrow disabled={!sup || !msg.trim() || (kind === 'request' && ask === 'other' && !other.trim() && custom == null)} onPress={() => setHow(true)} />
      <Btn kind="ghost" arrow style={{ marginTop: 10 }} label="Save for later" onPress={() => { save('draft'); toast('Saved as a draft'); router.replace('/home?tab=week'); }} />
    </>}>
      <Header title={kind === 'request' ? 'Request' : 'Heads-up'} onBack={() => (old ? close() : setStage('choose'))} />
      <Txt v="kicker">For {ds}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>Check your message</Txt>
      <Card onPress={() => setPickTo(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, padding: 14 }}>
        <Initials text={sup ? initials(sup.name) : '?'} />
        <View style={{ flex: 1 }}><Txt v="med">To: {sup ? sup.name : 'Pick someone'}</Txt>{sup ? <Txt v="small">{sup.role}{sup.place ? `, ${sup.place}` : ''}</Txt> : null}</View>
        <Txt v="med" style={{ fontSize: 13.5, textDecorationLine: 'underline' }}>Change</Txt>
      </Card>
      {kind === 'request' ? <>
        <Txt v="sec" style={{ marginTop: 22, marginBottom: 10 }}>What would help?</Txt>
        <Chips>
          {(['swap', 'short', 'light'] as AskKind[]).map((k) => <Chip key={k} label={ASK_LABEL[k]} on={ask === k} onPress={() => { setAsk(k); setCustom(null); }} />)}
          <Chip label={ask === 'other' && other.trim() ? other.trim().slice(0, 22) + (other.trim().length > 22 ? '…' : '') : ASK_LABEL.other} icon="edit" on={ask === 'other'} onPress={() => setOwn(other)} />
        </Chips>
      </> : null}
      <Txt v="sec" style={{ marginTop: 18, marginBottom: 10 }}>{`Help ${sup ? sup.name : 'them'} say yes`}</Txt>
      <Card style={{ padding: 16 }}>
        {trr('clock', nd <= 0 ? 'Same-day notice' : nd === 1 ? "1 day's notice" : `${nd} days' notice`, nd >= 2 ? 'Asking early makes a yes easier to give.' : 'Next time, ask when the forecast first turns Stormy.', nd >= 2)}
        {kind === 'request' ? trr('send', `Your ${nth(prev + 1)} request in 30 days`, many ? 'Only you see this count.' : 'Asking rarely keeps each ask believable.', !many, 14) : null}
      </Card>
      {kind === 'request' && many ? (
        <TCard style={{ marginTop: 10 }}>
          <Txt v="med">Is this week the new normal?</Txt>
          <Txt v="small" style={{ marginTop: 4 }}>{`If most weeks feel this heavy, a talk with ${nm} about your regular hours may help more than one-off swaps.`}</Txt>
        </TCard>
      ) : null}
      {dl ? tog('flag', "Say what's due", `Adds "${dl}" Never your sleep or energy.`, due, setDue) : null}
      {kind === 'request' ? tog('shift', 'Offer to make up hours', `Adds one line. If ${sup ? sup.pr : 'they'} agree${!sup || sup.pr === 'they' ? '' : 's'}, we'll put it in your week.`, offer, setOffer) : null}
      <GradBox g={C.hero} style={{ borderRadius: 22, padding: 20, marginTop: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Txt v="small" color={C.heroMuted} style={{ flex: 1, fontSize: 12 }}>Message preview</Txt>
          {custom != null ? <Pressable accessibilityRole="button" onPress={() => setCustom(null)} hitSlop={8}><Txt v="small" color="#FFFFFF" style={{ fontSize: 12, textDecorationLine: 'underline' }}>Undo my edits</Txt></Pressable>
            : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Icon name="edit" size={14} color={C.heroMuted} /><Txt v="small" color={C.heroMuted} style={{ fontSize: 12 }}>Tap to edit</Txt></View>}
        </View>
        <TextInput value={msg} onChangeText={setCustom} multiline accessibilityLabel="Message" style={{ minHeight: 140, marginTop: 10, fontFamily: F.body, fontSize: 17, lineHeight: 24, color: '#FFFFFF', textAlignVertical: 'top', padding: 0 }} />
      </GradBox>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 16, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.border }}>
        <Icon name="lock" size={18} color={C.text} />
        <View style={{ flex: 1 }}><Txt v="med">Not shared</Txt><Txt v="small">{due ? "Your sleep, energy and feelings stay private. Only what's due is in the message." : 'Your sleep, energy and reasons stay private.'}</Txt></View>
      </View>

      <Sheet visible={own != null} onClose={() => setOwn(null)} title="Your own ask" sub="Write it the way you'd say it. We'll add it to your message, and you can still edit the whole thing.">
        <Field label="What would help?" value={own || ''} onChange={setOwn} placeholder="e.g. Could I start at 1:00 instead of 12:00?" multiline />
        <Btn label="Add to message" disabled={!(own || '').trim()} onPress={() => { setOther((own || '').trim()); setAsk('other'); setCustom(null); setOwn(null); }} />
      </Sheet>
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
      <Sheet visible={did} onClose={() => setDid(false)} title="Did you send it?">
        <Txt v="lead" style={{ marginTop: 0, marginBottom: 16 }}><Txt v="med" style={{ fontSize: 14 }}>{app === 'wa' ? 'Opened in WhatsApp.' : 'Shared from your phone.'}</Txt> SomaWay can't see your chats, so tell us and we'll keep track.</Txt>
        <Btn label="Yes, I sent it" onPress={() => { save('sent'); setDid(false); setStage('tracked'); }} />
        <Btn kind="ghost" style={{ marginTop: 10 }} label="Not yet" onPress={() => { save('draft'); setDid(false); toast('Saved as a draft'); router.replace('/home?tab=week'); }} />
      </Sheet>
    </Screen>
  );
}
