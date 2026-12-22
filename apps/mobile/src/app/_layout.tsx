import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/hanken-grotesk';
import {
  Newsreader_400Regular,
  Newsreader_400Regular_Italic,
  Newsreader_500Medium,
  Newsreader_600SemiBold,
} from '@expo-google-fonts/newsreader';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { type ReactNode, useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppUpdates } from '@/components/app-updates';
import { PushNotifications } from '@/components/push-notifications';
import { Colors, type ThemeName } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { SYSTEM_EDGE_BLUR } from '@/lib/edge-blur';
import { queryClient } from '@/lib/query-client';
import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { ToastProvider } from '@/providers/toast-provider';

SplashScreen.preventAutoHideAsync();

function buildNavTheme(scheme: ThemeName) {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const c = Colors[scheme];
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: c.primary,
      background: c.background,
      card: c.surface,
      text: c.text,
      border: c.border,
      notification: c.primary,
    },
  };
}

function RootNavigator() {
  const { colors, isDark } = useTheme();
  return (
    <Stack
      screenOptions={{
        // From iOS 26 pages scroll beneath the bar and the system blurs them there.
        ...(SYSTEM_EDGE_BLUR
          ? { headerTransparent: true, scrollEdgeEffects: { top: 'soft' } }
          : { headerStyle: { backgroundColor: colors.background } }),
        headerTitleStyle: { color: colors.text },
        headerTintColor: colors.primary,
        headerShadowVisible: false,
        // Chevron only - never surface the previous route's raw name (e.g. "(tabs)").
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.background },
        // Built with the iOS 27 SDK, only a view controller can style the status
        // bar, so it is a screen option rather than expo-status-bar. Screens over
        // a dark hero override it (see useStackStatusBar).
        statusBarStyle: isDark ? 'light' : 'dark',
      }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="apply" options={{ headerShown: false }} />
      <Stack.Screen
        name="shift/[id]"
        options={{
          headerShown: false,
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetCornerRadius: 28,
          sheetAllowedDetents: 'fitToContents',
        }}
      />
      <Stack.Screen
        name="notice/[id]"
        options={{
          headerShown: false,
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetCornerRadius: 28,
          sheetAllowedDetents: 'fitToContents',
        }}
      />
      <Stack.Screen
        name="training/[id]"
        options={{
          headerShown: false,
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetCornerRadius: 28,
          sheetAllowedDetents: 'fitToContents',
        }}
      />
      <Stack.Screen
        name="event/[id]"
        options={{
          headerShown: false,
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetCornerRadius: 28,
          sheetAllowedDetents: 'fitToContents',
        }}
      />
      {/* These pages open with their own serif PageHeader, so the native bar
          keeps only the back chevron. `title` still names the screen for
          VoiceOver and the back button's long-press menu. */}
      <Stack.Screen name="schedule" options={{ title: 'My schedule', headerTitle: '' }} />
      <Stack.Screen name="news" options={{ title: 'Notices', headerTitle: '' }} />
      <Stack.Screen name="events" options={{ title: 'Events', headerTitle: '' }} />
      <Stack.Screen name="onboarding" options={{ title: 'Welcome', headerTitle: '' }} />
      <Stack.Screen name="profile/edit" options={{ title: 'Edit profile', presentation: 'modal' }} />
      {/* Pushed rather than presented as a modal: a modal invites a dismissive
          swipe, and this is a screen to read before acting on. */}
      <Stack.Screen name="profile/delete-account" options={{ title: 'Delete account' }} />
      <Stack.Screen name="leave/index" options={{ title: 'My leave', headerTitle: '' }} />
      <Stack.Screen name="leave/edit" options={{ title: 'Log leave', presentation: 'modal' }} />
      {/* Impact gave its tab to Messages; it opens from Home's "Your contribution". */}
      <Stack.Screen name="hours" options={{ title: 'Your impact', headerTitle: '' }} />
    </Stack>
  );
}

function ThemedRoot({ children }: { children: ReactNode }) {
  const { scheme } = useTheme();
  return (
    <ThemeProvider value={buildNavTheme(scheme)}>
      {children}
    </ThemeProvider>
  );
}

/** Holds the native splash until both fonts and the restored session are ready. */
function SplashGate({ fontsReady, children }: { fontsReady: boolean; children: ReactNode }) {
  const { initializing } = useAuth();
  const ready = fontsReady && !initializing;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return <>{children}</>;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    // Serif — Newsreader (editorial titles, headings & figures)
    Newsreader_400Regular,
    Newsreader_400Regular_Italic,
    Newsreader_500Medium,
    Newsreader_600SemiBold,
    // Text / UI — Hanken Grotesk
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    HankenGrotesk_700Bold,
  });
  // Render once fonts load, or fall back to system fonts if they fail.
  const fontsReady = loaded || Boolean(error);

  // Theme the outermost view so native stack / sheet transitions never reveal a
  // white window behind the scene in dark mode.
  const scheme = useColorScheme();
  const rootBackground = scheme === 'dark' ? Colors.dark.background : Colors.light.background;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: rootBackground }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <ThemedRoot>
              <ToastProvider>
                <SplashGate fontsReady={fontsReady}>
                  <RootNavigator />
                  <PushNotifications />
                  <AppUpdates />
                </SplashGate>
              </ToastProvider>
            </ThemedRoot>
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
