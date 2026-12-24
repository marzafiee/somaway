// Ask before doing something that can't be undone.
// Phones show their own dialog. In a web browser Alert.alert does nothing, so the browser's own yes or no box is used.
import { Alert, Platform } from 'react-native';
import { confirmText } from './logic/web';

/** Ask "title" with msg, and run run() only when she taps ok. Cancel does nothing. */
export function confirm(title: string, msg: string, ok: string, run: () => void): void {
  if (Platform.OS === 'web') {
    const ask = (globalThis as { confirm?: (m: string) => boolean }).confirm;
    if (ask?.(confirmText(title, msg))) run();
    return;
  }
  Alert.alert(title, msg, [{ text: 'Cancel', style: 'cancel' }, { text: ok, style: 'destructive', onPress: run }]);
}
