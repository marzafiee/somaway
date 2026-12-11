// Your session on this phone: log out, log back in and delete your data.
// SomaWay has no server yet, so logging out keeps your week on this phone and logging in brings it back.
// signOut() is the one place a session ends. Sign in with Google (#16) adds its own sign out with onSignOut().
import { Alert, Platform } from 'react-native';
import { router, type Href } from 'expo-router';
import { forgetKeptWeek, logInLocal, logOutLocal, logOutPlan, resetAll } from './store';
import { cancelAllReminders } from './notify';
import { logOutCopy } from './logic/session';
import { toast } from './ui/kit';

type Hook = () => unknown;
const hooks = new Set<Hook>();
/** Run something when a session ends, before your week is put away (for example, signing out of Google) */
export function onSignOut(f: Hook) { hooks.add(f); return () => { hooks.delete(f); }; }

async function endSession() {
  for (const f of hooks) { try { await f(); } catch { /* logging out still works offline */ } }
  await cancelAllReminders();
}

/** Log out. Ends the session and keeps your week on this phone for when you log back in. true when a week was kept. */
export async function signOut() { await endSession(); return logOutLocal(); }
/** Delete my data. Ends the session and removes everything SomaWay saved on this phone. */
export async function deleteMyData() { await endSession(); await resetAll(); await forgetKeptWeek(); }
/** Log back in on this phone. Your first name ('' if you never added one) when your week came back, null when none was kept. */
export async function logBackIn(): Promise<string | null> { const w = await logInLocal(); return w ? w.name.trim() : null; }

/** Go to href with nothing behind it, so Back can't lead into the app */
export function resetTo(href: Href) {
  if (router.canDismiss()) router.dismissAll();
  router.replace(href);
}

/** Ask first. Phones show their own dialog, and the web preview uses the browser's. */
function confirm(title: string, msg: string, ok: string, run: () => void) {
  if (Platform.OS === 'web') { if ((globalThis as { confirm?: (m: string) => boolean }).confirm?.(`${title}\n\n${msg}`)) run(); return; }
  Alert.alert(title, msg, [{ text: 'Cancel', style: 'cancel' }, { text: ok, style: 'destructive', onPress: run }]);
}

/** Log out, from Settings or the menu */
export async function askLogOut() {
  const p = await logOutPlan();
  confirm('Log out of SomaWay?', logOutCopy(p), 'Log out', async () => {
    const kept = await signOut();
    resetTo('/welcome');
    toast(kept ? "You're logged out. Your week is saved on this phone." : "You're logged out.");
  });
}
/** Delete all my data, from Settings */
export function askDeleteData() {
  confirm('Delete everything?', 'Your plans, check-ins and settings will be removed from this phone, and you will be logged out. This cannot be undone.', 'Delete', async () => {
    await deleteMyData();
    resetTo('/welcome');
  });
}
