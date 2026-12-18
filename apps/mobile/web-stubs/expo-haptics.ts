/**
 * No-op `expo-haptics` for the web build, aliased in metro.config.js when
 * the platform is `web`. Browsers have no vibration API behind expo-haptics,
 * and the module throws on import without a native module — so swipe feedback
 * must resolve to promises that simply resolve.
 */

export const ImpactFeedbackStyle = {
  Light: 'light',
  Medium: 'medium',
  Heavy: 'heavy',
  Soft: 'soft',
  Rigid: 'rigid',
} as const

export const NotificationFeedbackType = {
  Success: 'success',
  Warning: 'warning',
  Error: 'error',
} as const

export const HapticFeedbackStyle = {
  Light: 'light',
  Medium: 'medium',
  Heavy: 'heavy',
  Success: 'success',
  Warning: 'warning',
  Error: 'error',
} as const

export async function impactAsync(_style?: string): Promise<void> {}
export async function selectionAsync(): Promise<void> {}
export async function notificationAsync(_type?: string): Promise<void> {}
export async function successAsync(): Promise<void> {}
export async function warningAsync(): Promise<void> {}
export async function errorAsync(): Promise<void> {}
