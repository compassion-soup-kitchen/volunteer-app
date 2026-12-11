import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/providers/auth-provider';

export default function AuthLayout() {
  const { user } = useAuth();

  // Already signed in — send them to the app.
  if (user) return <Redirect href="/" />;

  // Every auth screen opens on the ink masthead (AuthScreen), in both themes.
  return <Stack screenOptions={{ headerShown: false, statusBarStyle: 'light' }} />;
}
