import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useIsFocused } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState, Icon, PageHeader, Skeleton, Text } from '@/components/ui';
import { Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { announce } from '@/hooks/use-announce';
import { useStackStatusBar } from '@/hooks/use-stack-status-bar';
import { useTheme } from '@/hooks/use-theme';
import {
  draftProblem,
  groupMessagesByDay,
  kitchenAuthorLabel,
  MESSAGE_COUNTER_FROM,
  MESSAGE_MAX_LENGTH,
  messageTime,
  newestFromKitchen,
  startsRun,
} from '@/lib/messages';
import { qk } from '@/lib/query-keys';
import { getMyThread, markMessagesRead, sendMessage } from '@/services/messages-service';
import type { MessageThread, ThreadMessage } from '@/types/models';

/** There is no socket: an open thread looks again this often, and only while it is on screen. */
const REFRESH_EVERY_MS = 15_000;
/** How close to the end still counts as "reading the latest", so a new message may scroll into view. */
const NEAR_END = 80;

function Bubble({ message, showAuthor }: { message: ThreadMessage; showAuthor: boolean }) {
  const { colors } = useTheme();
  const mine = !message.fromStaff;
  const who = mine ? 'You' : kitchenAuthorLabel(message);
  const time = messageTime(message.createdAt);

  return (
    <View
      accessible
      accessibilityLabel={`${who}, ${time}. ${message.body}`}
      style={{ alignItems: mine ? 'flex-end' : 'flex-start', gap: 3 }}>
      {showAuthor && !mine ? (
        <Text variant="caption" color="textSecondary" style={{ paddingHorizontal: Spacing.xs }}>
          {who}
        </Text>
      ) : null}
      <View
        style={{
          maxWidth: '85%',
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: Radius.xl,
          borderCurve: 'continuous',
          // The squared corner points at whoever is speaking.
          borderBottomRightRadius: mine ? Spacing.xs : Radius.xl,
          borderBottomLeftRadius: mine ? Radius.xl : Spacing.xs,
          // Their own words take the strongest pairing the theme has - ink on
          // paper, reversed - so the two sides differ by more than alignment
          // in dark mode, where the ink and muted surfaces sit a shade apart.
          backgroundColor: mine ? colors.text : colors.surfaceMuted,
        }}>
        <Text variant="body" style={{ color: mine ? colors.background : colors.text }} selectable>
          {message.body}
        </Text>
      </View>
      <Text variant="caption" color="textTertiary" style={{ paddingHorizontal: Spacing.xs }}>
        {time}
      </Text>
    </View>
  );
}

function ThreadSkeleton() {
  return (
    <View style={{ gap: Spacing.lg, paddingTop: Spacing.lg }}>
      <View style={{ alignItems: 'flex-end' }}>
        <Skeleton height={64} width="72%" radius={Radius.xl} />
      </View>
      <Skeleton height={48} width="60%" radius={Radius.xl} />
      <Skeleton height={84} width="78%" radius={Radius.xl} />
    </View>
  );
}

export default function MessagesScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  // Not a <Screen>, so it claims the shared status bar itself (see useStackStatusBar).
  useStackStatusBar(isDark ? 'light' : 'dark');
  const qc = useQueryClient();

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: qk.messages,
    queryFn: getMyThread,
    refetchInterval: focused ? REFRESH_EVERY_MS : false,
  });

  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [inputFocused, setInputFocused] = useState(false);

  // Each tab screen has its own safe-area provider, so `insets.bottom` already
  // reaches to the top of the floating tab bar. The keyboard covers the bar, so
  // the composer only has to clear it while the keyboard is away.
  const [keyboardUp, setKeyboardUp] = useState(false);
  useEffect(() => {
    const ios = process.env.EXPO_OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardUp(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardUp(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const messages = data?.messages;
  const days = useMemo(() => groupMessagesByDay(messages ?? []), [messages]);

  // Keep the newest message in view: when the thread opens, when one arrives
  // while they are at the end, and when the keyboard shrinks the page. Someone
  // who has scrolled back to reread is left where they are.
  const scroller = useRef<ScrollViewInstance>(null);
  const nearEnd = useRef(true);
  const opened = useRef(false);
  function followLatest() {
    if (!nearEnd.current) return;
    scroller.current?.scrollToEnd({ animated: opened.current });
    if (messages) opened.current = true;
  }
  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    nearEnd.current = contentSize.height - (contentOffset.y + layoutMeasurement.height) < NEAR_END;
  }

  // Tell the kitchen how far they have read - up to the newest message that
  // was actually on screen, and only while this screen is the one showing.
  const newest = messages ? newestFromKitchen(messages) : null;
  const reported = useRef<string | null>(null);
  useEffect(() => {
    if (!focused || !newest || reported.current === newest) return;
    reported.current = newest;
    void markMessagesRead(newest).then(() => qc.invalidateQueries({ queryKey: qk.messagesUnread }));
  }, [focused, newest, qc]);

  const send = useMutation({
    mutationFn: (body: string) => sendMessage(body),
    onSuccess: (result) => {
      const sent = result.message;
      if (result.error || !sent) {
        const problem = result.error ?? "That didn't send - please try again.";
        setError(problem);
        announce(problem);
        return;
      }
      setDraft('');
      setError(null);
      nearEnd.current = true;
      qc.setQueryData<MessageThread>(qk.messages, (thread) =>
        thread && !thread.messages.some((m) => m.id === sent.id)
          ? { ...thread, messages: [...thread.messages, sent] }
          : thread,
      );
      announce('Message sent');
      void qc.invalidateQueries({ queryKey: qk.messages });
    },
  });

  const problem = draftProblem(draft);
  const canSend = draft.trim().length > 0 && !problem && !send.isPending;

  function submit() {
    if (!canSend) return;
    if (process.env.EXPO_OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setError(null);
    send.mutate(draft);
  }

  const notice = problem ?? error;
  const column = { width: '100%', maxWidth: Layout.maxContentWidth, alignSelf: 'center' } as const;

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Pinned, unlike the other tabs' headers: the thread opens at its end,
          so a heading inside it would start off screen. */}
      <View
        style={{
          paddingTop: insets.top + Spacing.sm,
          paddingBottom: Spacing.md,
          paddingHorizontal: Layout.screenPadding,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          // Keeps the header's brushstroke from bleeding down over the thread.
          overflow: 'hidden',
        }}>
        <View style={column}>
          <PageHeader overline="Kōrero mai" title="Messages" illustration="korero" />
        </View>
      </View>
      <ScrollView
        ref={scroller}
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: Layout.screenPadding,
          paddingTop: Spacing.md,
          paddingBottom: Spacing.lg,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={64}
        onScroll={onScroll}
        onContentSizeChange={followLatest}
        onLayout={followLatest}>
        <View style={[column, { flexGrow: 1 }]}>
          {isLoading ? (
            <ThreadSkeleton />
          ) : !data ? (
            <View style={{ flexGrow: 1, justifyContent: 'center' }}>
              <EmptyState
                icon="alert-circle"
                title="We couldn't load your messages"
                message="Check your connection and try again."
                actionLabel={isRefetching ? 'Trying again...' : 'Try again'}
                onAction={() => refetch()}
              />
            </View>
          ) : days.length === 0 ? (
            <View style={{ flexGrow: 1, justifyContent: 'center' }}>
              <EmptyState
                icon="chatbubbles-outline"
                illustration="korero"
                tone="brand"
                title="Kōrero mai"
                message={
                  data.canMessage
                    ? "Running late, can't make a shift, or have a question? Write to the kitchen team and whoever is in will get back to you."
                    : 'Nothing here yet.'
                }
              />
            </View>
          ) : (
            <View style={{ gap: Spacing.xxl }}>
              {days.map((day) => (
                <View key={day.key} style={{ gap: Spacing.md }}>
                  <Text variant="caption" color="textTertiary" center accessibilityRole="header">
                    {day.label}
                  </Text>
                  {day.messages.map((message, i) => (
                    <Bubble key={message.id} message={message} showAuthor={startsRun(message, day.messages[i - 1])} />
                  ))}
                </View>
              ))}
              {isError ? (
                <Text variant="caption" color="textTertiary" center>
                  {"Can't reach the kitchen right now - this may be out of date."}
                </Text>
              ) : null}
            </View>
          )}
        </View>
      </ScrollView>

      {data ? (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.background,
            paddingHorizontal: Layout.screenPadding,
            paddingTop: Spacing.sm,
            paddingBottom: (keyboardUp ? 0 : insets.bottom) + Spacing.sm,
          }}>
          <View style={[column, { gap: 6 }]}>
            {!data.canMessage ? (
              <Text variant="callout" color="textSecondary" style={{ paddingVertical: Spacing.sm }}>
                {"Messages aren't open for your account right now. Call the kitchen if you need to reach the team."}
              </Text>
            ) : (
              <>
                {notice ? (
                  <Text variant="caption" color="destructive" accessibilityLiveRegion="polite">
                    {notice}
                  </Text>
                ) : null}
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm }}>
                  <TextInput
                    value={draft}
                    onChangeText={(text) => {
                      setDraft(text);
                      if (error) setError(null);
                    }}
                    onFocus={() => setInputFocused(true)}
                    onBlur={() => setInputFocused(false)}
                    multiline
                    placeholder="Write to the kitchen team"
                    placeholderTextColor={colors.textTertiary}
                    accessibilityLabel="Your message"
                    accessibilityHint={notice ?? undefined}
                    style={{
                      flex: 1,
                      minHeight: Layout.minTouchTarget,
                      maxHeight: 132,
                      borderWidth: 1.5,
                      borderColor: problem ? colors.destructive : inputFocused ? colors.ring : colors.border,
                      borderRadius: Radius.xl,
                      borderCurve: 'continuous',
                      backgroundColor: colors.surface,
                      paddingHorizontal: 14,
                      paddingTop: 10,
                      paddingBottom: 10,
                      color: colors.text,
                      fontFamily: Typography.body.fontFamily,
                      fontSize: Typography.body.fontSize,
                      lineHeight: Typography.body.lineHeight,
                      textAlignVertical: 'center',
                    }}
                  />
                  <Pressable
                    onPress={submit}
                    disabled={!canSend}
                    accessibilityRole="button"
                    accessibilityLabel="Send message"
                    accessibilityState={{ disabled: !canSend, busy: send.isPending }}
                    style={({ pressed }) => ({
                      width: Layout.minTouchTarget,
                      height: Layout.minTouchTarget,
                      borderRadius: 999,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: canSend || send.isPending ? colors.primaryFill : colors.surfaceMuted,
                      opacity: pressed ? 0.85 : 1,
                    })}>
                    {send.isPending ? (
                      <ActivityIndicator color={colors.primaryForeground} />
                    ) : (
                      <Icon name="arrow-up" size={20} raw={canSend ? colors.primaryForeground : colors.textTertiary} />
                    )}
                  </Pressable>
                </View>
                {draft.length >= MESSAGE_COUNTER_FROM ? (
                  <Text
                    variant="caption"
                    color={problem ? 'destructive' : 'textTertiary'}
                    style={{ alignSelf: 'flex-end', fontVariant: ['tabular-nums'] }}>
                    {draft.length.toLocaleString('en-NZ')} / {MESSAGE_MAX_LENGTH.toLocaleString('en-NZ')}
                  </Text>
                ) : null}
              </>
            )}
          </View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
