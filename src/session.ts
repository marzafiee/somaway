// Your session on this phone: log out, log back in and delete your data.
// Your week lives on this phone, so logging out keeps it here and logging in brings it back.
// signOut() is the one place a session ends. Google (#16) and the friends server (src/server) add their own sign out with onSignOut().
import { Alert, Platform } from 'react-native';
import { router, type Href } from 'expo-router';
import { forgetKeptWeek, logInLocal, logOutLocal, logOutPlan, resetAll } from './store';
import { cancelAllReminders } from './notify';
import { finishesWithin, logOutCopy, SIGN_OUT_WAIT_MS } from './logic/session';
import { toast } from './ui/kit';

type Hook = () => unknown;
const hooks = new Set<Hook>();
/** Run something when a session ends, before your week is put away (for example, signing out of Google) */
export function onSignOut(f: Hook): () => void { hooks.add(f); return () => { hooks.delete(f); }; }

type Remote = () => Promise<string>;
const remotes = new Set<Remote>();
/** Delete what a server keeps about you, before Delete my data clears this phone (for example, the friends server).
 *  f gives '' when it worked or there was nothing to delete, or what to tell you. */
export function onDeleteData(f: Remote): () => void { remotes.add(f); return () => { remotes.delete(f); }; }

/** Every hook runs side by side and gets SIGN_OUT_WAIT_MS, so a slow or offline one never blocks logging out */
async function runHooks(): Promise<void> {
  await Promise.all([...hooks].map((f) => finishesWithin(f, SIGN_OUT_WAIT_MS)));
}

// Reminders are cancelled last, once the week is put away, so a late reschedule has nothing left to add.
/** Log out. Ends the session and keeps your week on this phone for when you log back in. true when a week was kept. */
export async function signOut(): Promise<boolean> {
  await runHooks();
  const kept = await logOutLocal();
  await cancelAllReminders();
  return kept;
}
/** Delete my data. Ends the session and removes everything SomaWay saved on this phone. */
export async function deleteMyData(): Promise<void> {
  await runHooks();
  await forgetKeptWeek();
  await resetAll();
  await cancelAllReminders();
}
/** Log back in on this phone. Your first name ('' if you never added one) when your week came back, null when none was kept. */
export async function logBackIn(): Promise<string | null> { const w = await logInLocal(); return w ? w.name.trim() : null; }

/** Go to href with nothing behind it, so Back can't lead into the app */
export function resetTo(href: Href): void {
  if (router.canDismiss()) router.dismissAll();
  router.replace(href);
}

/** Ask first. Phones show their own dialog, and the web preview uses the browser's. */
function confirm(title: string, msg: string, ok: string, run: () => void): void {
  if (Platform.OS === 'web') { if ((globalThis as { confirm?: (m: string) => boolean }).confirm?.(`${title}\n\n${msg}`)) run(); return; }
  Alert.alert(title, msg, [{ text: 'Cancel', style: 'cancel' }, { text: ok, style: 'destructive', onPress: run }]);
}

const LOG_OUT_FAILED = "Couldn't log out. Try again.";
/** Log out, from Settings or the menu */
export async function askLogOut(): Promise<void> {
  const p = await logOutPlan().catch(() => null);
  if (!p) { toast(LOG_OUT_FAILED); return; }
  confirm('Log out of SomaWay?', logOutCopy(p), 'Log out', async () => {
    try {
      const kept = await signOut();
      resetTo('/welcome');
      toast(kept ? "You're logged out. Your week is saved on this phone." : "You're logged out.");
    } catch { toast(LOG_OUT_FAILED); }
  });
}
/** Delete all my data, from Settings */
export function askDeleteData(): void {
  confirm('Delete everything?', 'Your plans, check-ins and settings will be removed from this phone, and you will be logged out. If you signed in to find friends, your account on our server is deleted too. This cannot be undone.', 'Delete', deleteEverywhere);
}
/** The server goes first. If that fails, nothing is deleted until it works or you choose this phone only. */
async function deleteEverywhere(): Promise<void> {
  const msg = (await Promise.all([...remotes].map((f) => f().catch(() => "Couldn't reach SomaWay's server.")))).find(Boolean);
  if (!msg) { await wipe(); return; }
  const title = "Couldn't delete your account on our server", body = `${msg}\n\nNothing has been deleted yet. Your data is still on this phone.`;
  if (Platform.OS === 'web') { if ((globalThis as { confirm?: (m: string) => boolean }).confirm?.(`${title}\n\n${body}\n\nDelete from this phone only?`)) await wipe(); return; }
  Alert.alert(title, body, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Try again', onPress: () => { void deleteEverywhere(); } },
    { text: 'Delete from this phone only', style: 'destructive', onPress: () => { void wipe(); } },
  ]);
}
async function wipe(): Promise<void> {
  try {
    await deleteMyData();
    resetTo('/welcome');
  } catch { toast("Couldn't delete your data. Try again."); }
}
