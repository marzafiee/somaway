import React from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { enterDemo, skipOnboarding } from '../src/store';
import { HelloStage, IntroStage, PrivacyStage, SignUpStage, WelcomeStage } from '../src/ui/onboarding';
import { toast } from '../src/ui/kit';

// The first run before set up. Each stage is its own screen (?s=), so the phone's back works.
export default function Welcome() {
  const p = useLocalSearchParams<{ s?: string }>();
  const s = p.s || '';
  const go = (x: string) => router.push(`/welcome?s=${x}`);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/welcome'));
  const demo = () => { enterDemo('sun'); router.replace('/home'); };

  if (s === 'ob') return <IntroStage onBack={back} onDone={() => go('signup')} />;
  if (s === 'signup' || s === 'login') {
    const login = s === 'login';
    return <SignUpStage login={login} onBack={back} onToggle={() => router.replace(`/welcome?s=${login ? 'signup' : 'login'}`)}
      onDone={() => (login ? (demo(), toast('Welcome back, Efua')) : go('privacy'))} />;
  }
  if (s === 'privacy') return <PrivacyStage onBack={back} onAgree={() => go('hello')} />;
  if (s === 'hello') return <HelloStage onNext={() => router.push('/setup')} onSkip={() => { skipOnboarding(); router.replace('/home'); }} />;
  return <WelcomeStage onStart={() => go('ob')} onLogin={() => go('login')} onDemo={demo} />;
}
