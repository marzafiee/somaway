// /tour opens Home and starts the guided tour (the tour itself lives on Home, over the tab bar).
import { useEffect } from 'react';
import { router } from 'expo-router';
import { startTour } from '../src/ui/tour';

export default function TourRoute() {
  useEffect(() => {
    if (router.canGoBack()) router.back(); else router.replace('/home');
    const t = setTimeout(startTour, 350);
    return () => clearTimeout(t);
  }, []);
  return null;
}
