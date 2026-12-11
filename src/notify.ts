// Local reminders. Everything is set on this phone. Nothing goes to a server.
// What gets scheduled comes from src/logic/schedule.ts. How it fits together: docs/notifications.md
import { Linking, Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as N from 'expo-notifications';
import { FULL, fmtH, fromKey, localIso, wdOf } from './logic/dates';
import { fc, hours, stormDay } from './logic/forecast';
import { changes, ID, oldLearnId, sig, type Sched, type Trig } from './logic/schedule';
import { serial } from './logic/serial';
import type { LearnRem, State } from './logic/types';
import { adoptLearnRems, getState, isHydrated } from './store';

export type Perm = 'granted' | 'denied' | 'ask' | 'off';
/** How a test or preview went: on its way, blocked by the phone, or this phone or preview can't show notifications */
export type Sent = 'sent' | 'blocked' | 'off';

/** The Android channel every reminder uses. High importance, so reminders pop up. On a locked phone the text follows the phone's own privacy setting. */
export const CHANNEL = 'reminders';
const ch = () => (Platform.OS === 'android' ? { channelId: CHANNEL } : {});

let chOK = false;
/** Android shows nothing without a channel, and Android 13+ only asks for permission once one exists */
async function channel() {
  if (Platform.OS !== 'android' || chOK) return;
  await N.setNotificationChannelAsync(CHANNEL, {
    name: 'Reminders',
    description: 'Check-ins, Sunday planning, and the shifts and deadlines you asked to be reminded about.',
    importance: N.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 200, 250],
    enableVibrate: true,
    lightColor: '#6656AE',
    showBadge: false,
    lockscreenVisibility: N.AndroidNotificationVisibility.PRIVATE,
  });
  // SomaWay 1.1 used a quieter channel called 'default'. Reminders moved to the one above.
  await N.deleteNotificationChannelAsync('default').catch(() => {});
  chOK = true;
}

/* ---------- taps ---------- */
const seen = new Set<string>();
function opened(r: N.NotificationResponse, onOpen: (url: string) => void) {
  if (r.actionIdentifier !== N.DEFAULT_ACTION_IDENTIFIER) return;
  const key = `${r.notification.request.identifier}@${r.notification.date}`;
  if (seen.has(key)) return; // a tap that opened the app can arrive twice
  seen.add(key);
  try { N.clearLastNotificationResponse(); } catch { /* not on this platform */ }
  const u = r.notification.request.content.data?.url;
  if (typeof u === 'string' && u.startsWith('/')) onOpen(u);
}

/** Call once at the root. Shows reminders while SomaWay is open and reports taps, including the one that opened the app. */
export async function setupNotifications(onOpen: (url: string) => void): Promise<() => void> {
  try {
    N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
    const last = N.getLastNotificationResponse();
    const sub = N.addNotificationResponseReceivedListener((r) => opened(r, onOpen));
    if (last) opened(last, onOpen);
    return () => sub.remove();
  } catch { return () => {}; }
}

/* ---------- permission ---------- */
/** Ask the phone if SomaWay can send notifications. The phone asks once, then remembers. true when allowed. */
export async function askPermission(): Promise<boolean> {
  try {
    await channel();
    const cur = await N.getPermissionsAsync();
    if (cur.granted) return true;
    if (!cur.canAskAgain) return false;
    return (await N.requestPermissionsAsync()).granted;
  } catch { return false; }
}

/** Is SomaWay allowed to remind you? 'off' when this phone or preview can't show notifications at all. */
export async function permStatus(): Promise<Perm> {
  try {
    const p = await N.getPermissionsAsync();
    if (p.granted) return 'granted';
    return !p.canAskAgain || p.status === N.PermissionStatus.DENIED ? 'denied' : 'ask';
  } catch { return 'off'; }
}

/** Android 12+: can reminders go off right on time? Without it Android picks the moment, which can be late. */
export async function exactStatus(): Promise<boolean> {
  try { return (await N.getExactAlarmPermissionsAsync()).granted; } catch { return true; }
}
/** Opens the phone's "Alarms & reminders" switch for SomaWay. Resolves when she comes back. */
export async function askExact(): Promise<boolean> {
  try { return (await N.requestExactAlarmPermissionsAsync()).granted; } catch {
    await Linking.openSettings().catch(() => {});
    return false;
  }
}

/** SomaWay's notification settings on the phone. Falls back to the app's settings page. */
export async function openNotifSettings(): Promise<boolean> {
  const pkg = Constants.expoConfig?.android?.package;
  if (Platform.OS === 'android' && pkg && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient) {
    try { await Linking.sendIntent('android.settings.APP_NOTIFICATION_SETTINGS', [{ key: 'android.provider.extra.APP_PACKAGE', value: pkg }]); return true; } catch { /* use the settings page */ }
  }
  try { await Linking.openSettings(); return true; } catch { return false; }
}

/* ---------- scheduling ---------- */
function trigger(t: Trig): N.NotificationTriggerInput {
  const T = N.SchedulableTriggerInputTypes;
  if (t.type === 'weekly') return { type: T.WEEKLY, weekday: t.weekday, hour: t.hour, minute: t.minute, ...ch() };
  if (t.type === 'daily') return { type: T.DAILY, hour: t.hour, minute: t.minute, ...ch() };
  return { type: T.DATE, date: t.date, ...ch() };
}
const put = (x: Sched) => N.scheduleNotificationAsync({
  identifier: x.id,
  content: { title: x.title, body: x.body, sound: 'default', data: { url: x.url, kind: x.kind, sig: sig(x) } },
  trigger: trigger(x.trig),
}).catch(() => '');
const cancel = (id: string) => N.cancelScheduledNotificationAsync(id).catch(() => {});

/** Set by SomaWay 1.1, before every id started with sw: */
const legacy = (r: N.NotificationRequest) => !r.identifier.startsWith('sw:');
/** SomaWay 1.1 tip reminders had no data. These are the words they used. */
const oldTip = (c: N.NotificationContent) => (c.title === 'Lights out soon' && (c.body || '').startsWith('Lights out by ')) || c.title === 'Step outside for a bit';
/** Rebuilt from your state every time: plan, tip and Learn reminders, and the 1.1 plan and tip reminders */
function ours(r: N.NotificationRequest) {
  if (!legacy(r)) return r.identifier.startsWith(ID.auto) || r.identifier.startsWith(ID.tip) || r.identifier.startsWith(ID.learn);
  const u = r.content.data?.url;
  return (typeof u === 'string' && !r.content.data?.keep) || (!u && oldTip(r.content));
}
/** When a scheduled one-time notification goes off, from what the phone reports */
function whenOf(t: unknown): Date | null {
  if (!t || typeof t !== 'object') return null;
  const v = 'value' in t ? t.value : 'date' in t ? t.date : null;
  return typeof v === 'number' ? new Date(v) : v instanceof Date ? v : null;
}
/** SomaWay 1.1 put Learn reminders only on the phone. Move them into your state once, so they come back after a log out. */
async function adoptOld(all: N.NotificationRequest[]) {
  const found: Record<string, LearnRem> = {};
  for (const r of all) {
    const id = legacy(r) && !r.content.data?.url ? oldLearnId(r.content.title, r.content.body) : null, d = whenOf(r.trigger);
    if (!id || !d) continue;
    found[id] = { iso: localIso(d), time: fromKey(d.getHours() * 60 + d.getMinutes()) };
    await cancel(r.identifier);
  }
  if (Object.keys(found).length) adoptLearnRems(found);
}

let armed = false, lastExact: boolean | null = null;
async function sync() {
  const s0 = getState();
  if (s0.demo) return;
  if (!s0.onboarded) { await cancelAll(); return; } // before setup, after log out and after "Delete all my data"
  await channel();
  const exact = await exactStatus();
  // Once per launch, and when on-time reminders get allowed or blocked, set everything again.
  // This brings reminders back after Android drops them (force stop, a revoked permission) and lets them use exact timing.
  const full = !armed || (lastExact !== null && lastExact !== exact);
  const all = await N.getAllScheduledNotificationsAsync();
  await adoptOld(all);
  const s = getState();
  if (s.demo || !s.onboarded) return; // changed while this ran: the next run picks it up
  const c = changes(s, new Date(), all.filter(ours).map((r) => ({ id: r.identifier, sig: r.content.data?.sig })), full);
  for (const id of c.cancel) await cancel(id);
  for (const x of c.put) await put(x);
  armed = true; lastExact = exact;
}

const runs = serial(sync);
/**
 * Make the phone's reminders match your state. Runs after every change, on launch and when SomaWay comes back.
 * One run at a time. It only adds, changes or removes what changed, so calling it often is fine.
 * It always uses the latest state. The demo never touches the phone.
 */
export async function reschedule(s: State): Promise<void> {
  if (isHydrated() && !s.demo) await runs.run();
}

const cancelAll = () => N.cancelAllScheduledNotificationsAsync().catch(() => {});
/**
 * Cancel every reminder SomaWay set on this phone, for logging out and deleting your data.
 * It waits for a reschedule that is running and drops the one queued after it, so nothing comes back after the cancel.
 */
export async function cancelAllReminders(): Promise<void> {
  await runs.halt(cancelAll);
}

/* ---------- trying it ---------- */
async function inFive(title: string, body: string, url: string): Promise<Sent> {
  if (!(await askPermission())) return (await permStatus()) === 'off' ? 'off' : 'blocked';
  try {
    await N.scheduleNotificationAsync({ identifier: ID.test, content: { title, body, sound: 'default', data: { url, kind: 'test' } }, trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, ...ch() } });
    return 'sent';
  } catch { return 'off'; }
}
/** A test notification in 5 seconds. Asks for permission first. Tapping it opens the Reminders page. */
export function sendTest(): Promise<Sent> { return inFive('Test from SomaWay', 'Notifications work. Tap to see your reminders.', '/reminders'); }
/** For the demo: what one of Efua's reminders looks like, in 5 seconds */
export function previewReminder(s: State): Promise<Sent> {
  const sd = stormDay(s);
  return sd ? inFive(`Your ${FULL[wdOf(sd)]} looks ${fc(s, sd)}`, `${fmtH(hours(s, sd))} busy. Tap to plan it.`, `/day/${sd}`)
    : inFive('Plan your week', 'Two minutes to see your forecast for the week ahead.', '/plan');
}

// Temporary, removed in the next commit: lines from the old notify.ts so GitHub can merge main into this branch.
export const MERGE_ANCHOR = `
export async function cancelReminder(id: string) {
  const n = mod(); if (!n || !n.cancelScheduledNotificationAsync) return false;
  try { await n.cancelScheduledNotificationAsync(id); return true; } catch { return false; }
}
/** Cancel every reminder SomaWay set on this phone, for logging out and deleting your data */
export async function cancelAllReminders(): Promise<void> {
  const n = mod(); if (!n || !n.cancelAllScheduledNotificationsAsync) return;
  try { await n.cancelAllScheduledNotificationsAsync(); } catch { /* best effort */ }
}

let busy = false, again: State | null = null;
`;
