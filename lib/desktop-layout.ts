/**
 * Desktop web layout for the signed-in student app (see components/student-sidebar.tsx).
 * Kept free of React Native imports so the rules can be unit-tested.
 */

/** From this window width the web app gets a sidebar instead of the bottom tab bar. */
export const DESKTOP_MIN_WIDTH = 1024
export const STUDENT_SIDEBAR_WIDTH = 264
/** Below this the sidebar collapses to an icon rail so the page keeps its room. */
export const SIDEBAR_FULL_MIN_WIDTH = 1280
export const SIDEBAR_RAIL_WIDTH = 84

/** Sidebar width at a window width (icon rail on small laptops). */
export function sidebarWidth(windowWidth: number): number {
  return windowWidth >= SIDEBAR_FULL_MIN_WIDTH ? STUDENT_SIDEBAR_WIDTH : SIDEBAR_RAIL_WIDTH
}
/** Dashboards and grids (home, theory, appointments). */
export const CONTENT_MAX_WIDTH = 1280
/** Forms, detail pages and lists: wide enough to use the space, narrow enough to read. */
export const READING_MAX_WIDTH = 880
/** Horizontal page padding on desktop (phones use 20). */
export const DESKTOP_GUTTER = 48

/** Full-screen flows that keep their own centred layout (no sidebar). */
const STANDALONE = ['/', '/push-permission', '/account-created', '/success', '/reset-password']
const AUTH = ['/welcome', '/login', '/signup', '/forgot', '/link-sent']

/** Does this route get the desktop sidebar layout? */
export function studentDesktop(pathname: string | null | undefined, width: number, isWeb: boolean, signedIn: boolean): boolean {
  if (!isWeb || !signedIn || !pathname || width < DESKTOP_MIN_WIDTH) return false
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/admin' || path.startsWith('/admin/')) return false
  return !STANDALONE.includes(path) && !AUTH.includes(path)
}

/** Width the page content actually gets on desktop (window minus sidebar and gutters). */
export function desktopContentWidth(windowWidth: number, wide: boolean): number {
  const max = wide ? CONTENT_MAX_WIDTH : READING_MAX_WIDTH
  return Math.min(windowWidth - sidebarWidth(windowWidth) - DESKTOP_GUTTER * 2, max)
}

/** Is `href` the current section? Sub-pages count, except that /theory/plan is its own item. */
export function navActive(pathname: string | null | undefined, href: string): boolean {
  const p = (pathname ?? '').replace(/\/+$/, '') || '/'
  if (href === '/theory') return p === '/theory' || (p.startsWith('/theory/') && p !== '/theory/plan')
  if (href === '/schedule') return p === '/schedule' || p === '/booking' || p.startsWith('/appointment/')
  return p === href || p.startsWith(`${href}/`)
}
