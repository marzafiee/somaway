// The username check in Profile, the pure parts. src/server/ asks the server (supabase/migrations/0003).
// The server answers one question about one exact username: free or taken. Never who has it, and never a list.

/** Wait this long after the last key before asking, so typing a name makes one call */
export const CHECK_MS = 600;

/** Can the check run here? Only with the server, outside the demo, and where you can sign in to save the name,
 *  so not in a web browser or Expo Go. Signed in or out doesn't matter: you pick your username before you sign in. */
export function nameCheckOn(o: { server: boolean; demo: boolean; google: boolean }) { return o.server && !o.demo && o.google; }

const bare = (t: string) => (t || '').trim().replace(/^@/, '').toLowerCase();
/** The username to ask about, lowercase and without the @. '' when there's nothing to ask:
 *  under 3 characters, other characters or over 24 (the server only answers for 3 to 24, like search),
 *  or the same as start, the username when Profile opened, because you haven't changed it. */
export function nameToCheck(typed: string, start: string) {
  const u = bare(typed);
  return /^[a-z0-9._]{3,24}$/.test(u) && u !== bare(start) ? u : '';
}

/** The server's answers so far, by username. null: no answer (offline, an error, or over the hourly limit). */
export type Answers = ReadonlyMap<string, boolean | null>;
/** The server's reply as an answer: true for free, false for taken, null for anything else */
export function toAnswer(r: unknown): boolean | null { return typeof r === 'boolean' ? r : null; }

/** What the line under Username shows for u. quiet: the usual hint. checking: waiting for the server. */
export type NameCheck = { k: 'quiet' } | { k: 'checking' | 'free' | 'taken'; u: string };
export function checkState(u: string, a: Answers): NameCheck {
  if (!u) return { k: 'quiet' };
  if (!a.has(u)) return { k: 'checking', u };
  const x = a.get(u);
  return x === true ? { k: 'free', u } : x === false ? { k: 'taken', u } : { k: 'quiet' };
}

/** The usual line under Username */
export const NAME_HINT = 'Friends find you with this. Letters, numbers, dots and underscores.';
/** The line under Username. It only names the username once there's an answer, so a screen reader isn't read every key. */
export function checkNote(c: NameCheck): string {
  if (c.k === 'checking') return "Checking if it's free…";
  if (c.k === 'free') return `@${c.u} is free.`;
  if (c.k === 'taken') return `@${c.u} is taken. Try another one.`;
  return NAME_HINT;
}
