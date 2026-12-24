// Sign in with Google (#16), with @react-native-google-signin/google-signin.
// Its native code isn't in Expo Go, so it loads lazily, like expo-notifications in notify.ts.
// Google stays hidden when it can't work: in Expo Go, on the web, or in a build without
// Google client IDs (see docs/google-setup.md).
import { useEffect } from 'react';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type * as GSI from '@react-native-google-signin/google-signin';
import { update } from './store';
import { onSignOut } from './session';
import { withGoogle } from './logic/google';
import type { GoogleUser } from './logic/types';

type Mod = typeof GSI;
export type GUser = NonNullable<ReturnType<Mod['GoogleSignin']['getCurrentUser']>>;
let G: Mod | false | null = null;
/** The Google sign-in library, set up. null when this build can't use Google. */
export function googleLib(): Mod | null {
  if (G !== null) return G || null;
  G = false;
  const ids = (Constants.expoConfig?.extra?.google || {}) as { webClientId?: string; iosClientId?: string };
  const web = ids.webClientId || '', ios = ids.iosClientId || '';
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return null;
  if (!web || (Platform.OS === 'ios' && !ios)) return null;
  try {
    const m = require('@react-native-google-signin/google-signin') as Mod;
    m.GoogleSignin.configure({ webClientId: web, ...(ios ? { iosClientId: ios } : {}) });
    G = m;
  } catch { G = false; }
  return G || null;
}

/** Can this build sign in with Google? False in Expo Go, on the web, or without client IDs. */
export function googleAvailable() { return !!googleLib(); }

/** What to tell you when Google didn't work. '' when you closed the Google sheet yourself. */
export function googleError(e: unknown): string {
  const m = googleLib();
  if (m && m.isErrorWithCode(e)) {
    const c = String(e.code);
    if (c === m.statusCodes.SIGN_IN_CANCELLED || c === m.statusCodes.IN_PROGRESS) return '';
    if (c === m.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) return 'Update Google Play services on this phone, then try again.';
    if (c === '10' || c === 'DEVELOPER_ERROR') return "Google sign-in isn't set up for this version of the app yet.";
    if (c === '7' || c === 'NETWORK_ERROR') return "Couldn't reach Google. Check your connection and try again.";
  }
  return "Couldn't sign in with Google. Try again.";
}

/** Shows the Google sign-in sheet. user is null when it didn't work, with msg saying why ('' when you cancelled).
 *  idToken proves the sign-in to SomaWay's friends server (src/server). It stays in memory and is never saved. */
export async function googleSignIn(): Promise<{ user: GoogleUser | null; msg: string; idToken?: string }> {
  const m = googleLib();
  if (!m) return { user: null, msg: "Google sign-in isn't available in this version of the app." };
  try {
    await m.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const r = await m.GoogleSignin.signIn();
    if (!m.isSuccessResponse(r)) return { user: null, msg: '' };
    return { user: toUser(r.data), msg: '', idToken: r.data.idToken || undefined };
  } catch (e) { return { user: null, msg: googleError(e) }; }
}

/** The account as SomaWay keeps it */
export function toUser(u: GUser): GoogleUser {
  const p = u.user;
  return { id: p.id, email: p.email, name: p.name || '', given: p.givenName || '', family: p.familyName || '', photo: p.photo || '' };
}

/** Keep the account on this phone. Fills in your name and photo where you haven't added your own. */
export function saveGoogle(g: GoogleUser) { update((d) => withGoogle(d, g)); }

/** Signs out of Google whenever your session ends (Log out, Delete my data). Call once, from the root layout.
 *  The account leaves your week first, so the week kept on the phone never holds it, even offline. */
export function useGoogleSignOut() {
  useEffect(() => onSignOut(async () => {
    update((d) => { d.google = null; });
    await googleLib()?.GoogleSignin.signOut();
  }), []);
}
