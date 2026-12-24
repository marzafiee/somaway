import React, { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Fraunces_500Medium } from '@expo-google-fonts/fraunces';
import { Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold } from '@expo-google-fonts/rubik';
import { getState, hydrate, isHydrated, onChange, subscribe } from '../src/store';
import { reschedule, setupNotifications } from '../src/notify';
import { useGoogleSignOut } from '../src/google';
import '../src/server'; // so Log out and Delete my data always reach the friends server, even before Friends opens
import { useCalendarSync } from '../src/calendar';
import { useColors } from '../src/theme';
import { ToastHost } from '../src/ui/kit';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root() {
  const [fontsOk, fontErr] = useFonts({ Fraunces_500Medium, Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold });
  const [ready, setReady] = useState(isHydrated());
  const C = useColors();

  useEffect(() => { const u = subscribe(() => setReady(isHydrated())); hydrate(); return u; }, []);
  useEffect(() => onChange((s) => { reschedule(s); }), []);
  useGoogleSignOut();
  useCalendarSync(ready);
  // Reminders also follow your state on launch and each time SomaWay comes back to the front
  useEffect(() => { if (ready) reschedule(getState()); }, [ready]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active' && isHydrated()) reschedule(getState()); });
    return () => sub.remove();
  }, []);
  // A tapped reminder opens its screen. Wait until the app has loaded, so a tap that opened the app isn't lost.
  const [tap, setTap] = useState<string | null>(null);
  useEffect(() => {
    let off = () => {}, live = true;
    setupNotifications((url) => setTap(url)).then((f) => { if (live) off = f; else f(); });
    return () => { live = false; off(); };
  }, []);
  const show = ready && (fontsOk || !!fontErr);
  useEffect(() => { if (show) SplashScreen.hideAsync().catch(() => {}); }, [show]);
  useEffect(() => {
    if (!show || !tap) return;
    const t = setTimeout(() => {
      setTap(null);
      if (!getState().onboarded) return;
      try { if (tap.startsWith('/home')) router.navigate(tap as never); else router.push(tap as never); } catch { /* ignore */ }
    }, 400);
    return () => clearTimeout(t);
  }, [show, tap]);
  if (!show) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  return (
    <SafeAreaProvider>
      <StatusBar style={C.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: C.bg } }} />
      <ToastHost />
    </SafeAreaProvider>
  );
}
