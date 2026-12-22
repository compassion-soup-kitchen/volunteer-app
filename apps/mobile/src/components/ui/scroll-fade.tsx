import { Host, Mask, Rectangle } from '@expo/ui/swift-ui';
import { foregroundStyle } from '@expo/ui/swift-ui/modifiers';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { type Ref, use, useCallback } from 'react';
import { type ScrollViewInstance, type ScrollViewProps, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollViewOffset,
} from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';
import { SYSTEM_EDGE_BLUR } from '@/lib/edge-blur';

/** How far below the header the fade reaches before the page is clear again. */
const FADE_REACH = 40;
/** Scrolling this far brings the fade fully in, so a page at rest stays crisp. */
const FADE_IN_OVER = 16;
/**
 * Strength of our blur where iOS already blurs the status bar. The material
 * carries a grey tint of its own, so at full strength it covers the system's
 * clear blur with a flat band; this much only softens the edge below it.
 */
const TAIL_OPACITY = '73';

export type ScrollFadeProps = {
  /** Live offset of the scroll view underneath. */
  offset: SharedValue<number>;
  /** Offset at which the fade starts to appear: where the page rests, or the end of a hero. */
  startAt?: number;
  /** Status bar height to cover. Leave at 0 under a pinned header. */
  statusBarHeight?: number;
  /** The header's colour (a hex) when it is dark in both themes. Defaults to the paper canvas. */
  tint?: string;
};

/**
 * Softens content as it scrolls up under the header. Lay it over a scroll view,
 * as a later sibling - the native tabs only find a scroll view that comes first.
 *
 * Under the status bar it is only ever a blur, never a band of colour. Under a
 * header the app draws itself, content also melts into that header's colour, so
 * there is no line where the two meet.
 *
 * The blur is a SwiftUI material behind a gradient mask, from the `@expo/ui`
 * the app already ships, so it needs no native module of its own. Elsewhere a
 * translucent fade stands in for it.
 */
export function ScrollFade({ offset, startAt = 0, statusBarHeight = 0, tint }: ScrollFadeProps) {
  const { colors, scheme } = useTheme();
  const ios = process.env.EXPO_OS === 'ios';
  const color = tint ?? colors.background;
  const height = statusBarHeight + FADE_REACH;
  // The blur holds across the status bar and only then lets go.
  const holdUntil = statusBarHeight / height;
  const meetsHeader = statusBarHeight === 0 || tint !== undefined;

  const fadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [startAt, startAt + FADE_IN_OVER], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ position: 'absolute', top: 0, left: 0, right: 0, height }, fadeStyle]}>
      {ios ? (
        <Host
          style={StyleSheet.absoluteFill}
          ignoreSafeArea="all"
          colorScheme={tint ? 'dark' : scheme}
          pointerEvents="none">
          <Mask>
            <Rectangle modifiers={[foregroundStyle({ type: 'material', material: 'ultraThin' })]} />
            <Mask.Content>
              <Rectangle
                modifiers={[
                  foregroundStyle({
                    type: 'linearGradient',
                    colors: [`#000000${SYSTEM_EDGE_BLUR ? TAIL_OPACITY : 'FF'}`, '#00000000'],
                    startPoint: { x: 0.5, y: holdUntil },
                    endPoint: { x: 0.5, y: 1 },
                  }),
                ]}
              />
            </Mask.Content>
          </Mask>
        </Host>
      ) : null}
      {meetsHeader || !ios ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              experimental_backgroundImage: `linear-gradient(180deg, ${color}F2 0%, ${color}99 ${Math.max(holdUntil * 100, 40)}%, ${color}00 100%)`,
            },
          ]}
        />
      ) : null}
    </Animated.View>
  );
}

export type FadingScrollViewProps = ScrollViewProps &
  Pick<ScrollFadeProps, 'startAt' | 'statusBarHeight' | 'tint'> & { ref?: Ref<ScrollViewInstance> };

/** A ScrollView whose content fades out under the header above it. */
export function FadingScrollView({ ref, startAt, statusBarHeight, tint, style, ...props }: FadingScrollViewProps) {
  const animatedRef = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollViewOffset(animatedRef);
  // Content runs beneath the transparent native bar, which blurs it itself.
  const systemBlur = SYSTEM_EDGE_BLUR && (use(HeaderHeightContext) ?? 0) > 0;

  const attach = useCallback(
    (node: Animated.ScrollView | null) => {
      if (node) animatedRef(node);
      const instance = node as ScrollViewInstance | null;
      if (typeof ref === 'function') ref(instance);
      else if (ref) ref.current = instance;
    },
    [animatedRef, ref],
  );

  return (
    // Shrinks like a bare ScrollView does, so it still fits inside a sheet that
    // sizes itself to its content.
    <View style={[{ flexGrow: 1, flexShrink: 1 }, style]}>
      <Animated.ScrollView
        ref={attach}
        contentInsetAdjustmentBehavior={systemBlur ? 'automatic' : undefined}
        {...props}
      />
      {systemBlur ? null : (
        <ScrollFade offset={offset} startAt={startAt} statusBarHeight={statusBarHeight} tint={tint} />
      )}
    </View>
  );
}
