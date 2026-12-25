// The space under the tab bar on Home. Pure, so it can be tested without React Native.

/** Space between the tab labels and the top of Android's navigation bar, in points */
export const ANDROID_GAP = 6;

/**
 * The tab bar's bottom padding, in points. bottom is the phone's bottom safe area inset:
 * the iPhone's home indicator, or Android's navigation bar (Back, Home and recent apps, or the gesture line).
 * - Android draws SomaWay behind its navigation bar, so the labels sit above all of it.
 * - iPhone and the web version keep the look they had: the labels sit 7 points into the home indicator's space.
 * Every phone gets at least 10 points under the labels.
 */
export function tabBarPad(os: string, bottom: number): number {
  const b = bottom > 0 ? bottom : 0;
  return os === 'android' ? Math.max(b + ANDROID_GAP, 10) : Math.max(b - 7, 10);
}
