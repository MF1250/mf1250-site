import '../lib/recorder'; // first: iOS can open the app in the background just to hand it a location
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { resumeRecording } from '../lib/recorder';
import { useDemoDrive } from '../lib/route';
import { app } from '../lib/store';
import { refreshFeed, sendMessages, sendRoute, syncAll } from '../lib/sync';
import { C, F } from '../ui/theme';

void SplashScreen.preventAutoHideAsync();
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.ink, card: C.ink, text: C.cream, primary: C.sky, border: C.edge } };
const sheet = { presentation: 'modal', headerBackVisible: false, headerLeft: () => null } as const;

export default function Root() {
  const [ready, failed] = useFonts({
    'Archivo-Regular': require('../../assets/fonts/Archivo-Regular.ttf'), 'Archivo-SemiBold': require('../../assets/fonts/Archivo-SemiBold.ttf'),
    'Archivo-Bold': require('../../assets/fonts/Archivo-Bold.ttf'), 'ArchivoWide-Light': require('../../assets/fonts/ArchivoWide-Light.ttf'),
    'ArchivoWide-Bold': require('../../assets/fonts/ArchivoWide-Bold.ttf'), 'ArchivoRally-Italic': require('../../assets/fonts/ArchivoRally-Italic.ttf'),
  });
  useDemoDrive();
  useEffect(() => { if (ready || failed) void SplashScreen.hideAsync(); }, [ready, failed]);
  useEffect(() => {
    const wake = () => { if (app().session?.demo) return; void resumeRecording(); void syncAll(); };
    wake();
    const seen = AppState.addEventListener('change', (s) => { if (s === 'active') wake(); });
    const every = setInterval(() => {
      if (AppState.currentState !== 'active' || app().session?.demo) return;
      void refreshFeed(); void sendRoute(); void sendMessages();
    }, 45000);
    return () => { seen.remove(); clearInterval(every); };
  }, []);
  if (!ready && !failed) return null;
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerStyle: { backgroundColor: C.ink }, headerTintColor: C.sky, headerTitleStyle: { fontFamily: F.semi, color: C.cream }, headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal', contentStyle: { backgroundColor: C.ink } }}>
        <Stack.Screen name="index" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="code" options={{ title: 'Join your team' }} />
        <Stack.Screen name="organizer" options={{ title: 'Organizers' }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="guide/[topic]" options={{ title: '' }} />
        <Stack.Screen name="scores/[stage]" options={{ title: 'Post scores' }} />
        <Stack.Screen name="recording" options={{ ...sheet, title: 'Your route' }} />
        <Stack.Screen name="trouble" options={{ ...sheet, title: 'Car trouble' }} />
        <Stack.Screen name="alerts" options={{ ...sheet, title: 'Alerts' }} />
        <Stack.Screen name="settings" options={{ ...sheet, title: 'Settings' }} />
        <Stack.Screen name="example" options={{ ...sheet, title: 'Example day' }} />
      </Stack>
    </ThemeProvider>
  );
}
