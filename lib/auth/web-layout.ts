/**
 * Which web layout the signed-out screens get (see components/auth/web-shell.tsx).
 * Pure, so it can be unit-tested without React Native.
 */

/** Signed-out routes that get the web card / split layout. */
const AUTH_WEB_PATHS = ['/welcome', '/login', '/signup', '/forgot', '/link-sent', '/reset-password']

/** Below this the app stays full-screen (phones, narrow windows). */
export const CARD_MIN_WIDTH = 720
/** From this width the brand panel appears next to the card. */
export const SPLIT_MIN_WIDTH = 1080
/** Card size: wide enough for the forms, tall enough that nothing has to scroll on a laptop. */
export const AUTH_CARD_WIDTH = 480
export const AUTH_CARD_MAX_HEIGHT = 860

export const APP_STORE_URL = 'https://apps.apple.com/de/app/fahrschule-abgefahrn/id6827141269'
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=de.fahrschuleabgefahrn.app'

export type AuthWebMode = 'full' | 'card' | 'split'

/** Which layout a path gets at a window width. */
export function authWebMode(pathname: string | null | undefined, width: number, isWeb: boolean): AuthWebMode {
  if (!isWeb || !pathname) return 'full'
  const path = pathname.replace(/\/+$/, '') || '/'
  if (!AUTH_WEB_PATHS.includes(path)) return 'full'
  if (width >= SPLIT_MIN_WIDTH) return 'split'
  if (width >= CARD_MIN_WIDTH) return 'card'
  return 'full'
}
