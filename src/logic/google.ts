// Signing in with Google: the parts that don't need a phone, so they can be tested.
import type { GoogleUser, State } from './types';

/** Save the Google account you signed in with. Your name and photo come from Google only where you haven't added your own. */
export function withGoogle(d: State, g: GoogleUser) {
  d.google = g;
  const first = g.given || g.name.trim().split(/\s+/)[0] || '';
  if (!d.name.trim() && first) d.name = first;
  if (!d.lastName.trim() && g.family) d.lastName = g.family;
  if (!d.avatar && g.photo) d.avatar = { k: 'photo', uri: g.photo };
}

/** Is your picture the photo from your Google account? */
export function usesGooglePhoto(s: State) {
  return !!s.google?.photo && s.avatar?.k === 'photo' && s.avatar.uri === s.google.photo;
}
