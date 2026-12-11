import { type NativeStackNavigationOptions, useIsFocused, useNavigation } from 'expo-router';
import { useEffect } from 'react';

/** The slice of a navigation object this hook needs, at any level of nesting. */
type NavigationLevel = {
  getState(): { type?: string } | undefined;
  getParent(): NavigationLevel | undefined;
  setOptions(options: Partial<NativeStackNavigationOptions>): void;
  addListener(event: 'state', callback: () => void): () => void;
};

/** The navigation object of the native stack screen that `navigation` sits in. */
function hostingStackScreen(navigation: NavigationLevel | undefined): NavigationLevel | undefined {
  let current = navigation;
  while (current && current.getState()?.type !== 'stack') current = current.getParent();
  return current;
}

/**
 * Sets the status bar style on the native stack screen that hosts the caller,
 * while the caller is focused.
 *
 * Apps built with the iOS 27 SDK can only style the status bar from a view
 * controller, so `expo-status-bar` (the app-wide setter) does nothing here: the
 * style is whatever the topmost react-native-screens screen with a
 * `statusBarStyle` asks for. A tab under `NativeTabs` has no such option, so a
 * tab sets it on the stack screen that hosts the tabs - which every tab shares.
 * So each tab screen calls this with its own style, and only the focused one
 * writes: switching tabs hands the bar to the new tab, while a sheet opened over
 * a tab (which unfocuses it, but doesn't take the status bar) leaves it alone.
 */
export function useStackStatusBar(style: NativeStackNavigationOptions['statusBarStyle']) {
  const navigation = useNavigation<NavigationLevel>();
  const focused = useIsFocused();

  useEffect(() => {
    if (!focused) return;
    const apply = () => {
      const host = hostingStackScreen(navigation);
      host?.setOptions({ statusBarStyle: style });
      return host !== undefined;
    };
    if (apply()) return;
    // On a cold start the first render sees the navigators' initial, partial
    // state, which has no `type` yet, so the stack can't be found. Try again
    // once the state has settled.
    const unsubscribe = navigation.addListener('state', () => {
      if (apply()) unsubscribe();
    });
    return unsubscribe;
  }, [navigation, style, focused]);
}
