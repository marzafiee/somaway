import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Fraunces_500Medium } from '@expo-google-fonts/fraunces';
import { Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold } from '@expo-google-fonts/rubik';
import { hydrate, isHydrated, onChange, subscribe } from '../src/store';
import { reschedule, setupNotifications } from '../src/notify';
import { useGoogleSignOut } from '../src/google';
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
  useEffect(() => {
    let off = () => {};
    setupNotifications((url) => { try { router.push(url as never); } catch { /* ignore */ } }).then((f) => (off = f));
    return () => off();
  }, []);
  const show = ready && (fontsOk || !!fontErr);
  useEffect(() => { if (show) SplashScreen.hideAsync().catch(() => {}); }, [show]);
  if (!show) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  return (
    <SafeAreaProvider>
      <StatusBar style={C.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: C.bg } }} />
      <ToastHost />
    </SafeAreaProvider>
  );
}
