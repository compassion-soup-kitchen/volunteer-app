import { describe, expect, it } from 'vitest';

import { scrollFadeGeometry } from './scroll-fade';

const tab = { underNavBar: false, padsStatusBar: false, insetTop: 59, nativeInsets: true };

describe('scrollFadeGeometry', () => {
  it('covers the status bar on a tab, which rests at its negative content inset', () => {
    expect(scrollFadeGeometry(tab)).toEqual({ statusBarHeight: 59, restOffset: -59 });
  });

  it('rests at zero when the page pads the status bar itself', () => {
    expect(scrollFadeGeometry({ ...tab, padsStatusBar: true })).toEqual({ statusBarHeight: 59, restOffset: 0 });
  });

  it('starts at the bottom edge of a native navigation bar', () => {
    expect(scrollFadeGeometry({ ...tab, underNavBar: true })).toEqual({ statusBarHeight: 0, restOffset: 0 });
  });

  it('rests at zero where the tabs add no content inset', () => {
    expect(scrollFadeGeometry({ ...tab, nativeInsets: false }).restOffset).toBe(0);
  });
});
