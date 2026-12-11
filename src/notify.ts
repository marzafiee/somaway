// Local reminders. Nothing is sent to a server. Works in Expo Go (local notifications only).
import { Platform } from 'react-native';
import { FULL, fmtH, wdOf } from './logic/dates';
import { fc, hours, stormDay } from './logic/forecast';
import { at, planReminders } from './logic/reminders';
import { tipRems } from './logic/content';
import type { State } from './logic/types';

/* eslint-disable @typescript-eslint/no-explicit-any */
let N: any = null;
function mod(): any {
  if (N !== null) return N || null;
  try { N = require('expo-notifications'); } catch { N = false; }
  return N || null;
}

export async function setupNotifications(onOpen: (url: string) => void) {
  const n = mod(); if (!n) return () => {};
  try {
    n.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false, shouldShowAlert: true }) });
    if (Platform.OS === 'android') await n.setNotificationChannelAsync('default', { name: 'Reminders', importance: n.AndroidImportance?.DEFAULT ?? 3 });
    const sub = n.addNotificationResponseReceivedListener((r: any) => { const u = r?.notification?.request?.content?.data?.url; if (typeof u === 'string') onOpen(u); });
    const last = await n.getLastNotificationResponseAsync?.();
    const u = last?.notification?.request?.content?.data?.url; if (typeof u === 'string') setTimeout(() => onOpen(u), 400);
    return () => sub?.remove?.();
  } catch { return () => {}; }
}

export async function askPermission(): Promise<boolean> {
  const n = mod(); if (!n) return false;
  try {
    if (Platform.OS === 'android') await n.setNotificationChannelAsync('default', { name: 'Reminders', importance: n.AndroidImportance?.DEFAULT ?? 3 });
    const cur = await n.getPermissionsAsync();
    if (cur.granted || cur.status === 'granted') return true;
    const r = await n.requestPermissionsAsync();
    return !!(r.granted || r.status === 'granted');
  } catch { return false; }
}

const T = (n: any) => n.SchedulableTriggerInputTypes || {};

/** Is SomaWay allowed to remind you? 'off' when this phone can't show reminders at all. */
export async function permStatus(): Promise<'granted' | 'denied' | 'ask' | 'off'> {
  const n = mod(); if (!n) return 'off';
  try {
    const p = await n.getPermissionsAsync();
    if (p.granted || p.status === 'granted') return 'granted';
    return p.canAskAgain === false || p.status === 'denied' ? 'denied' : 'ask';
  } catch { return 'off'; }
}

/** Reminders SomaWay sets from your plans carry a url and no `keep`. Others (like tips from Learn) stay put. */
const isAuto = (r: any) => { const d = r?.content?.data; return !!(d && typeof d.url === 'string' && !d.keep); };
async function clearAuto(n: any) {
  if (!n.getAllScheduledNotificationsAsync || !n.cancelScheduledNotificationAsync) { await n.cancelAllScheduledNotificationsAsync(); return; }
  const all: any[] = (await n.getAllScheduledNotificationsAsync()) || [];
  for (const r of all) if (isAuto(r) && r.identifier) await n.cancelScheduledNotificationAsync(r.identifier).catch(() => {});
}

/** Reminders you set yourself, outside your plans (for example a tip from Learn) */
export async function otherReminders(): Promise<{ id: string; title: string; body: string }[]> {
  const n = mod(); if (!n || !n.getAllScheduledNotificationsAsync) return [];
  try {
    const all: any[] = (await n.getAllScheduledNotificationsAsync()) || [];
    return all.filter((r) => !isAuto(r) && !r?.content?.data?.keep).map((r) => ({ id: String(r.identifier || ''), title: String(r.content?.title || 'Reminder'), body: String(r.content?.body || '') })).filter((r) => r.id);
  } catch { return []; }
}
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
/** Cancel and re-add every reminder from the current plans. Called after changes. */
export async function reschedule(s: State) {
  const n = mod(); if (!n || !s.onboarded || !s.notifOK) return;
  if (busy) { again = s; return; }
  busy = true;
  try {
    if (s.demo) return;            // the demo never touches your real reminders
    await clearAuto(n);
    const ch = Platform.OS === 'android' ? { channelId: 'default' } : {};
    const tt = T(n);
    for (const p of planReminders(s)) {
      const trigger = p.repeat === 'weekly' ? { type: tt.WEEKLY ?? 'weekly', weekday: p.weekday ?? 1, hour: p.hour, minute: p.minute }
        : p.repeat === 'daily' ? { type: tt.DAILY ?? 'daily', hour: p.hour, minute: p.minute }
        : { type: tt.DATE ?? 'date', date: p.date };
      await n.scheduleNotificationAsync({ content: { title: p.title, body: p.body, data: { url: p.url, key: p.key } }, trigger: { ...trigger, ...ch } }).catch(() => {});
    }
    // reminders she set from a tip on Today, kept in her state so they come back after every rebuild
    for (const r of tipRems(s)) {
      const w = at(r.iso, r.min);
      if (w.getTime() > Date.now()) await n.scheduleNotificationAsync({ content: { title: r.title, body: r.body, data: { url: '/home', key: 'tip' } }, trigger: { type: tt.DATE ?? 'date', date: w, ...ch } }).catch(() => {});
    }
  } catch { /* reminders are best effort */ } finally {
    busy = false;
    if (again) { const x = again; again = null; reschedule(x); }
  }
}

/** For demos: show what a reminder looks like, 5 seconds from now */
export async function previewReminder(s: State) {
  const n = mod(); if (!n) return false;
  const ok = await askPermission(); if (!ok) return false;
  const sd = stormDay(s);
  const title = sd ? `Your ${FULL[wdOf(sd)]} looks ${fc(s, sd)}` : 'Plan your week';
  const body = sd ? `${fmtH(hours(s, sd))} busy. Tap to plan it.` : 'Two minutes to see your forecast for the week ahead.';
  try {
    await n.scheduleNotificationAsync({ content: { title, body, data: { url: sd ? `/day/${sd}` : '/plan', keep: true } }, trigger: { type: T(n).TIME_INTERVAL ?? 'timeInterval', seconds: 5, ...(Platform.OS === 'android' ? { channelId: 'default' } : {}) } });
    return true;
  } catch { return false; }
}
