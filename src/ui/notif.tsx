// Notification status and the test button, shared by Settings and the Reminders page.
import React, { useEffect, useState } from 'react';
import { AppState, View, type StyleProp, type ViewStyle } from 'react-native';
import { Btn, Card, Sq, Txt, toast } from './kit';
import { Icon } from './icons';
import { useColors } from '../theme';
import { getState, update, useStore } from '../store';
import { askExact, askPermission, CAN_RING, exactStatus, openNotifSettings, permStatus, previewReminder, reschedule, sendTest, type Perm } from '../notify';

/** The toast for a reminder set in the demo week, which never puts anything on the phone */
export const DEMO_SET = "Saved. The demo week doesn't send notifications.";
/** In a web browser reminders save but never ring. The Android app rings them. */
export const RINGS_IN_APP = 'Reminders only ring in the Android app';
/** The toast when turning a reminder on didn't work: in a browser it never can, on a phone she said no */
export const REMS_OFF = CAN_RING ? 'Okay, reminders stay off' : RINGS_IN_APP;
/** When a reminder is saved but the phone blocks notifications. reschedule() still sets it, so it can go off once she allows them. */
export const savedBlocked = (time: string) => (CAN_RING
  ? `Reminder saved for ${time}. Turn on notifications in your phone settings to get it`
  : `Reminder saved for ${time}. ${RINGS_IN_APP}`);

// so every banner on screen checks again after the test button asks for permission
const subs = new Set<() => void>();
const refresh = () => subs.forEach((f) => f());

/**
 * Shows only when something stops reminders from reaching you: notifications are off or blocked,
 * or (Android 12 and up) the phone may send them late. Each case has one button that fixes it.
 */
export function NotifBanner({ style }: { style?: StyleProp<ViewStyle> }) {
  const s = useStore();
  const [perm, setPerm] = useState<Perm | null>(null), [exact, setExact] = useState(true);
  useEffect(() => {
    const load = () => { permStatus().then(setPerm); exactStatus().then(setExact); };
    load(); subs.add(load);
    // back from the phone's settings: check again
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') load(); });
    return () => { subs.delete(load); sub.remove(); };
  }, [s.notifOK]);
  if (!perm || s.demo) return null;

  const off = perm === 'off', blocked = perm === 'denied', on = perm === 'granted' && s.notifOK;
  const anyOn = Object.values(s.remind).some(Boolean) || Object.keys({ ...s.tipRem, ...s.learnRem }).length > 0;
  if (on && (exact || !anyOn)) return null;

  const late = on && !exact;
  const title = !CAN_RING ? RINGS_IN_APP : off ? "Reminders can't run here" : late ? 'Reminders might come late' : 'Notifications are off';
  const sub = !CAN_RING ? "This browser can't send notifications. Your settings still save."
    : off ? "This phone or preview can't show notifications. Your settings still save."
    : late ? 'Your phone can hold reminders back for a while to save battery. Allow on-time reminders so they arrive at the times you picked.'
    : blocked ? 'Your phone is blocking notifications from SomaWay. Turn them on in your phone settings to get your reminders.'
    : 'Turn them on to get your Sunday planning and check-in reminders.';
  const label = late ? 'Allow on-time reminders' : blocked ? 'Open phone settings' : 'Turn on notifications';
  const fix = async () => {
    if (late) { const ok = await askExact(); setExact(ok || (await exactStatus())); reschedule(getState()); return; }
    if (blocked) { if (!(await openNotifSettings())) toast('Open your phone settings, then Notifications, then SomaWay'); return; }
    const ok = await askPermission();
    update((d) => { d.notifOK = ok; });
    setPerm(await permStatus());
    toast(ok ? 'Reminders are on' : REMS_OFF);
  };
  return (
    <Card style={style}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Sq icon={late ? 'clock' : 'bell'} />
        <View style={{ flex: 1 }}>
          <Txt v="med">{title}</Txt>
          <Txt v="small" style={{ marginTop: 2 }}>{sub}</Txt>
        </View>
      </View>
      {off ? null : <Btn style={{ marginTop: 14 }} small label={label} onPress={fix} />}
    </Card>
  );
}

/** Sends a test notification in 5 seconds. In the demo it shows one of Efua's reminders instead. */
export function TestNotifButton({ style }: { style?: StyleProp<ViewStyle> }) {
  const s = useStore();
  const [busy, setBusy] = useState(false);
  if (!CAN_RING) return null; // a browser can't send one
  const go = async () => {
    if (busy) return;
    setBusy(true);
    const r = await (s.demo ? previewReminder(s) : sendTest());
    setBusy(false); refresh();
    toast(r === 'sent' ? 'On its way. It arrives in about 5 seconds.' : r === 'blocked' ? 'Your phone is blocking notifications. Turn them on in your phone settings.' : "This phone or preview can't show notifications.");
  };
  return <Btn kind="ghost" icon="bell" style={[{ marginTop: 18 }, style]} label={s.demo ? 'Preview a reminder in 5 seconds' : 'Send me a test notification'} disabled={busy} onPress={go} />;
}

/** One quiet line where reminders are set, shown only in a web browser, where they never ring */
export function RingsNote({ style }: { style?: StyleProp<ViewStyle> }) {
  const C = useColors();
  if (CAN_RING) return null;
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }, style]}>
      <Icon name="bell" size={15} color={C.muted} /><Txt v="small" style={{ flex: 1 }}>{RINGS_IN_APP}.</Txt>
    </View>
  );
}
