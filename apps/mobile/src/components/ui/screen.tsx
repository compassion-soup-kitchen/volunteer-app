import { HeaderHeightContext } from 'expo-router/react-navigation';
import { type ReactNode, use, useCallback, useLayoutEffect, useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  RefreshControl,
  type StyleProp,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollViewOffset,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Kowhaiwhai } from '@/components/brand';
import { Layout, Spacing } from '@/constants/theme';
import { useStackStatusBar } from '@/hooks/use-stack-status-bar';
import { useTheme } from '@/hooks/use-theme';
import { SYSTEM_EDGE_BLUR } from '@/lib/edge-blur';
import { scrollFadeGeometry } from '@/lib/scroll-fade';

import { ScrollFade } from './scroll-fade';

export type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Gap between direct children of the content column */
  gap?: number;
  /**
   * Pad for the top safe area. Pass `false` under a native stack header or inside
   * `NativeTabs` - both already inset their content below the safe area, so adding
   * it again double-insets and pushes the first element too far down the page.
   */
  insetTop?: boolean;
  /** Extra bottom padding (e.g. to clear a sticky footer) */
  bottomInset?: number;
  /** Float a large, faint kōwhaiwhai motif behind the page (hero screens) */
  motif?: boolean;
  /**
   * A full-bleed hero rendered at the top of the page. It scrolls away with the
   * content like a normal banner, but holds its position on overscroll (pull-down)
   * for a parallax effect. See HomeVideoHeader.
   *
   * The hero is dark footage, so the status bar turns light while the hero sits
   * under it, and back to the theme's once the page scrolls up past it.
   */
  header?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  /**
   * Called when the page is scrolled to within a screen's height of its end -
   * or when it is that short to begin with - to load the next page of a list.
   * It fires again each time the content grows (or shrinks) while still near
   * the end, so the caller only has to guard against a fetch already running.
   */
  onEndReached?: () => void;
};

/**
 * Standard screen wrapper: themed paper background, deterministic safe-area
 * insets, a comfortable max reading width centred on large screens, and
 * optional pull-to-refresh. Pass `motif` to bleed a soft kōwhaiwhai watermark
 * off the top-right, echoing the marketing site's editorial pages. Content
 * softens into a blur as it scrolls up under the header (see ScrollFade).
 */
export function Screen({
  children,
  scroll = true,
  refreshing,
  onRefresh,
  gap = Spacing.xxxl,
  insetTop = true,
  bottomInset = 0,
  motif = false,
  header,
  contentStyle,
  onEndReached,
}: ScreenProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const underNavBar = (use(HeaderHeightContext) ?? 0) > 0;
  // Content runs beneath the transparent native bar, which blurs it itself.
  const systemBlur = SYSTEM_EDGE_BLUR && underNavBar;
  // Whether iOS insets the content past the status bar or transparent nav bar.
  // Asked for here because the native tabs only switch it on once, as the page
  // mounts, and miss a page that isn't in place yet.
  const nativeInsets = underNavBar ? systemBlur : !insetTop;

  // Track the live scroll offset so a hero `header` can hold its position on
  // overscroll for a parallax effect.
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollOffset = useScrollViewOffset(scrollRef);
  const [headerHeight, setHeaderHeight] = useState(0);

  // Parallax hero: the header scrolls away with the page normally, but stays put
  // on overscroll (pull-down) so the page bounces beneath it. The native-tabs
  // scroll view carries a top content inset equal to the safe area, so its resting
  // offset is `-insets.top`; `+ insets.top` normalises that to 0 at rest.
  // `Math.min(0, …)` keeps the transform at 0 while scrolling up (the header
  // travels with the content) and only counter-translates when pulled below rest.
  const heroStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.min(0, scrollOffset.value + insets.top) }],
  }));

  // Light status bar over the hero, measured to where the hero's bottom fade
  // starts (the last quarter dissolves into the paper canvas).
  const [heroUnderStatusBar, setHeroUnderStatusBar] = useState(true);
  useAnimatedReaction(
    // Before the hero is measured it is at rest, so under the status bar.
    () => headerHeight === 0 || scrollOffset.value + insets.top < headerHeight * 0.75,
    (under, previous) => {
      if (under !== previous) scheduleOnRN(setHeroUnderStatusBar, under);
    },
    [headerHeight, insets.top],
  );
  useStackStatusBar(header && heroUnderStatusBar ? 'light' : isDark ? 'light' : 'dark');

  // Infinite paging. The reaction keys on the content height while near the
  // end, so it fires once per height rather than on every scroll frame - and
  // again after a page lands if that page still leaves the end in view.
  const viewportHeight = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const onEndReachedRef = useRef(onEndReached);
  useLayoutEffect(() => {
    onEndReachedRef.current = onEndReached;
  });
  const fireEndReached = useCallback(() => onEndReachedRef.current?.(), []);
  const pagesOnScroll = Boolean(onEndReached);
  useAnimatedReaction(
    () => {
      if (!pagesOnScroll || viewportHeight.value === 0 || contentHeight.value === 0) return -1;
      const remaining = contentHeight.value - (scrollOffset.value + viewportHeight.value);
      return remaining < viewportHeight.value ? contentHeight.value : -1;
    },
    (nearEndAt, previous) => {
      if (nearEndAt !== -1 && nearEndAt !== previous) scheduleOnRN(fireEndReached);
    },
    [pagesOnScroll, fireEndReached],
  );

  const paddingTop = (insetTop ? insets.top : 0) + Spacing.sm;
  // Clear the home indicator AND the floating native tab bar (which overlays content on iOS 26).
  const paddingBottom = insets.bottom + Spacing.huge + Spacing.md + bottomInset;

  const column = (
    <View style={[{ width: '100%', maxWidth: Layout.maxContentWidth, alignSelf: 'center', gap }, contentStyle]}>
      {children}
    </View>
  );

  // Horizontal gutters + top spacing live on this wrapper so an optional
  // full-bleed `header` can sit above it and run edge-to-edge.
  const padded = (
    <View style={{ paddingTop: header ? Spacing.xl : paddingTop, paddingHorizontal: Layout.screenPadding }}>
      {column}
    </View>
  );

  // The hero flows at the top of the page and scrolls away with the content; the
  // transform only holds it in place on overscroll for a parallax stretch.
  const heroHeader = header ? (
    <Animated.View
      style={heroStyle}
      onLayout={(e: LayoutChangeEvent) => setHeaderHeight(e.nativeEvent.layout.height)}>
      {header}
    </Animated.View>
  ) : null;

  // A fixed, faint kōwhaiwhai bleeding off the upper-right edge, behind content.
  const watermark = motif ? (
    <Kowhaiwhai
      width={width * 0.86}
      tint={colors.borderStrong}
      opacity={0.5}
      style={{ position: 'absolute', top: insets.top + Spacing.huge, right: -width * 0.3 }}
    />
  ) : null;

  if (!scroll) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {watermark}
        {heroHeader}
        {padded}
      </View>
    );
  }

  // Surface the refresh spinner just below a hero so it isn't hidden behind it.
  const refreshOffset = header ? insets.top + headerHeight : insetTop ? insets.top : 0;

  const list = (
    <Animated.ScrollView
      ref={scrollRef}
      style={{ backgroundColor: motif ? 'transparent' : colors.background }}
      contentInsetAdjustmentBehavior={nativeInsets ? 'automatic' : 'never'}
      automaticallyAdjustContentInsets={nativeInsets}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom }}
      onLayout={(e: LayoutChangeEvent) => {
        viewportHeight.set(e.nativeEvent.layout.height);
      }}
      onContentSizeChange={(_width: number, height: number) => {
        contentHeight.set(height);
      }}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={Boolean(refreshing)}
            onRefresh={onRefresh}
            progressViewOffset={refreshOffset}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        ) : undefined
      }>
      {heroHeader}
      {padded}
    </Animated.ScrollView>
  );

  const { statusBarHeight, restOffset } = scrollFadeGeometry({
    underNavBar,
    padsStatusBar: insetTop,
    insetTop: insets.top,
    nativeInsets: process.env.EXPO_OS === 'ios',
  });

  // Over a hero it waits for the footage to clear the status bar, in step with
  // the status bar turning from light to dark.
  const fade = systemBlur ? null : (
    <ScrollFade
      offset={scrollOffset}
      startAt={restOffset + (header ? headerHeight * 0.75 : 0)}
      statusBarHeight={statusBarHeight}
    />
  );

  // No wrapper around the list, and the fade after it: the native tabs look for
  // the page's scroll view (to scroll it to the top) down the chain of first views.
  if (!motif) {
    return (
      <>
        {list}
        {fade}
      </>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {watermark}
      {list}
      {fade}
    </View>
  );
}
