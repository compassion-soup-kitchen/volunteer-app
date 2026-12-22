import { Platform } from 'react-native';

/**
 * Whether iOS blurs scrolling content under the status bar and native bars by
 * itself (its "scroll edge effect", from iOS 26). Where it does, the navigation
 * bar is transparent and pages scroll beneath it; elsewhere the bar is opaque.
 */
export const SYSTEM_EDGE_BLUR = Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) >= 26;
