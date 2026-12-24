// The Week tab's view and filter, saved on this phone under their own key, apart from your week.
// Delete all my data forgets them too (src/session.ts).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PREFS_KEY, readPrefs, type WeekPrefs } from './logic/calview';

let saved: WeekPrefs | null = null, gen = 0;
/** The saved view and filter once they've been read this app start, otherwise null */
export const weekViewNow = (): WeekPrefs | null => saved;
/** Reads the saved view and filter once per app start */
export async function loadWeekView(): Promise<WeekPrefs> {
  if (saved) return saved;
  const g = gen, p = readPrefs(await AsyncStorage.getItem(PREFS_KEY).catch(() => null));
  if (g === gen && !saved) saved = p;   // a delete while reading wins
  return saved || p;
}
export function saveWeekView(p: WeekPrefs): void {
  saved = p;
  AsyncStorage.setItem(PREFS_KEY, JSON.stringify(p)).catch(() => {});
}
/** For Delete all my data. Removes this one key and nothing else, and the Week tab goes back to the list with everything. */
export async function forgetWeekView(): Promise<void> {
  saved = null; gen++;
  await AsyncStorage.removeItem(PREFS_KEY);
}
