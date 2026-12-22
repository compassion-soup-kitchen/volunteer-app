export type ScrollFadeInput = {
  /** A native navigation bar sits above the scroll view and covers the status bar itself. */
  underNavBar: boolean;
  /** The page pads its own content clear of the status bar. */
  padsStatusBar: boolean;
  /** Height of the status bar area. */
  insetTop: number;
  /** Whether the native tab bar insets scroll content for us (iOS only). */
  nativeInsets: boolean;
};

/**
 * Where a page's header fade goes: how much of its top is the status bar, and
 * the scroll offset the page rests at. A tab page that leaves the status bar to
 * the native tabs is given a content inset, so it rests at a negative offset.
 */
export function scrollFadeGeometry({ underNavBar, padsStatusBar, insetTop, nativeInsets }: ScrollFadeInput) {
  return {
    statusBarHeight: underNavBar ? 0 : insetTop,
    restOffset: underNavBar || padsStatusBar || !nativeInsets ? 0 : -insetTop,
  };
}
