import { useQuery } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useEffect, useState } from 'react';
import { DynamicColorIOS } from 'react-native';

import { Colors } from '@/constants/theme';
import { canMessageKitchen, unreadBadge } from '@/lib/messages';
import { qk } from '@/lib/query-keys';
import { useAuth } from '@/providers/auth-provider';
import { unreadMessageCount } from '@/services/messages-service';

/** How often the Messages tab looks for a reply while the thread itself is not open. */
const UNREAD_CHECK_EVERY_MS = 60_000;

/**
 * How long the tab bar is left alone after it mounts before the unread badge
 * may appear. On iOS 26 a badge that lands while the bar is still doing its
 * first layout (measured: within ~100ms of mounting) makes UIKit lay the items
 * out against the wrong metrics - at worst the labels drop and clip to
 * "Mes...", "Trai...", "Prof..." until the app is restarted. A badge set from
 * 500ms on is always clean, so this leaves twice that. The unread count is a
 * network answer anyway, so nobody is waiting on it.
 */
const TAB_BAR_SETTLE_MS = 1_000;

// Brand red, adapting to light/dark on iOS so it reads against the liquid-glass bar.
const tabTint =
  process.env.EXPO_OS === 'ios'
    ? DynamicColorIOS({ light: Colors.light.primary, dark: Colors.dark.primary })
    : Colors.light.primary;

export default function TabsLayout() {
  const { user } = useAuth();

  // Auth gate — unauthenticated users go to the sign-in flow.
  if (!user) return <Redirect href="/login" />;

  // Applicants (PUBLIC) haven't been approved yet — they complete and track
  // their volunteer application instead of seeing the volunteer tabs.
  if (user.role === 'PUBLIC') return <Redirect href="/apply" />;

  // The kitchen team answer from the shared inbox on the website, so the tab is
  // for volunteers only. A role does not change within a session, which keeps
  // the tab set stable once the navigator has mounted.
  return <Tabs messagesOpen={canMessageKitchen(user.role)} />;
}

/**
 * The tab bar itself, apart from the gates above so that its clock starts when
 * the bar mounts rather than when the layout first renders.
 */
function Tabs({ messagesOpen }: { messagesOpen: boolean }) {
  const { data: unread } = useQuery({
    queryKey: qk.messagesUnread,
    queryFn: unreadMessageCount,
    enabled: messagesOpen,
    refetchInterval: UNREAD_CHECK_EVERY_MS,
  });

  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), TAB_BAR_SETTLE_MS);
    return () => clearTimeout(timer);
  }, []);

  const badge = settled ? unreadBadge(unread ?? 0) : null;

  return (
    <NativeTabs tintColor={tabTint} minimizeBehavior="never">
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="shifts">
        <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
        <NativeTabs.Trigger.Label>Shifts</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      {/* Messages holds the tab Impact used to: reaching a person matters more
          day to day than a tally, which is still one tap away from Home. The
          screen pins its own header and composer, so it takes the insets itself. */}
      <NativeTabs.Trigger name="messages" hidden={!messagesOpen} disableAutomaticContentInsets>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'bubble.left.and.bubble.right', selected: 'bubble.left.and.bubble.right.fill' }}
          md="forum"
        />
        <NativeTabs.Trigger.Label>Messages</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Badge hidden={!badge}>{badge ?? undefined}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="training">
        <NativeTabs.Trigger.Icon sf={{ default: 'graduationcap', selected: 'graduationcap.fill' }} md="school" />
        <NativeTabs.Trigger.Label>Training</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }}
          md="account_circle"
        />
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
