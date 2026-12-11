// Logging out and back in on this phone. SomaWay has no server yet, so logging out keeps your week
// aside on the phone and logging back in brings it back. Delete my data is the way to wipe it.
import { defaults } from './state';
import type { State } from './types';

/** The week to keep when you log out: your own, even when you log out from inside the demo.
 *  null when there is nothing of yours to keep, like a demo opened before setting up. */
export function weekToKeep(s: State, own: State | null): State | null {
  const mine = s.demo ? own : s;
  return mine && mine.onboarded ? { ...mine, typing: null } : null;
}

/** The app right after you log out: the first run again, in the look you picked */
export function loggedOut(s: State): State {
  return { ...defaults(), theme: s.theme, pal: s.pal };
}

/** The week that comes back when you log in. null when nothing was kept, or when this is
 *  a replay of the first run from Settings > Demo (your week is already safe there). */
export function weekToRestore(s: State, kept: State | null): State | null {
  if (!kept || s.demo || s.onboarded) return null;
  return { ...defaults(), ...kept, demo: false, typing: null };
}

/** What logging out will do. `replaces`: a week kept from an earlier log out gets replaced. */
export interface LogOutPlan { keeps: boolean; replaces: boolean }
export function planLogOut(s: State, own: State | null, kept: State | null): LogOutPlan {
  const keeps = !!weekToKeep(s, own);
  return { keeps, replaces: keeps && !!kept };
}

/** The line under "Log out of SomaWay?" */
export function logOutCopy(p: LogOutPlan): string {
  if (!p.keeps) return 'This ends the demo week and takes you back to the start.';
  if (p.replaces) return 'Your week stays saved on this phone. It replaces the week you saved when you last logged out.';
  return 'Your week stays saved on this phone. Log in again to pick up where you left off.';
}

/** How long each sign out step (like signing out of Google) gets before logging out carries on without it */
export const SIGN_OUT_WAIT_MS = 3000;
/** Run a step, waiting at most ms. true when it finished in time, false when it failed or was too slow. */
export async function finishesWithin(run: () => unknown, ms: number): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<false>((res) => { timer = setTimeout(() => res(false), ms); });
  try { return await Promise.race([Promise.resolve().then(run).then(() => true as const), late]); }
  catch { return false; }
  finally { clearTimeout(timer); }
}
