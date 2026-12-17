import '../global.css'
import '@/lib/theme/web-styles'

import React from 'react'
import { Image, Platform, View, useWindowDimensions, type DimensionValue } from 'react-native'
import { Stack, usePathname, type ErrorBoundaryProps } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { ThemeProvider } from '@/lib/theme'
import { I18nProvider } from '@/lib/i18n'
import { UserProvider, useUser } from '@/lib/user-context'
import { NotificationsProvider } from '@/lib/notifications-context'
import { AuthGuard } from '@/components/auth-guard'
import { SessionGuardRunner } from '@/components/session-guard-runner'
import { PushRegistrar } from '@/components/push-registrar'
import { BiometricGate } from '@/components/biometric-gate'
import { APP_MAX_WIDTH, C, DesktopProvider, ErrorState, ToastProvider } from '@/components/ds'
import { StudentSidebar } from '@/components/student-sidebar'
import { AppWheel } from '@/components/home/app-wheel'
import { studentDesktop } from '@/lib/desktop-layout'
import { ADMIN_SHELL_MAX_WIDTH } from '@/components/admin/kit'
import {
  AUTH_CARD_MAX_HEIGHT,
  AUTH_CARD_WIDTH,
  AuthBrandPanel,
  AuthSplitProvider,
  useAuthWebMode,
} from '@/components/auth/web-shell'
import { useT } from '@/lib/i18n'

/**
 * Root crash screen (expo-router renders this instead of the layout when a
 * render error escapes a route). It sits outside the normal provider tree, so
 * it brings its own SafeArea + i18n providers; "Erneut versuchen" re-mounts the tree.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  React.useEffect(() => {
    if (__DEV__) console.error('[ErrorBoundary]', error)
  }, [error])
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center' }}>
          <View style={{ flex: 1, width: '100%', maxWidth: APP_MAX_WIDTH, paddingHorizontal: 20, paddingVertical: 40 }}>
            <RootErrorState retry={retry} />
          </View>
        </View>
      </I18nProvider>
    </SafeAreaProvider>
  )
}

function RootErrorState({ retry }: { retry: () => Promise<void> }) {
  const t = useT()
  return (
    <ErrorState
      title={t('ds.error.title')}
      body={t('ds.error.body')}
      onRetry={() => {
        retry().catch(() => {})
      }}
    />
  )
}

export default function RootLayout() {
  // The admin dashboard gets a wide column (tables, grids); the student app stays phone-width.
  const pathname = usePathname()
  const columnWidth = pathname?.startsWith('/admin') ? ADMIN_SHELL_MAX_WIDTH : APP_MAX_WIDTH
  // Montserrat subset to Latin + punctuation (assets/fonts, ~53 KB each instead of ~335 KB):
  // 2.4 MB → 0.37 MB to load before the first screen.
  const [fontsLoaded, fontError] = useFonts({
    Montserrat_400Regular: require('../assets/fonts/Montserrat_400Regular.ttf'),
    Montserrat_500Medium: require('../assets/fonts/Montserrat_500Medium.ttf'),
    Montserrat_600SemiBold: require('../assets/fonts/Montserrat_600SemiBold.ttf'),
    Montserrat_700Bold: require('../assets/fonts/Montserrat_700Bold.ttf'),
    Montserrat_800ExtraBold: require('../assets/fonts/Montserrat_800ExtraBold.ttf'),
    Montserrat_900Black: require('../assets/fonts/Montserrat_900Black.ttf'),
    Montserrat_900Black_Italic: require('../assets/fonts/Montserrat_900Black_Italic.ttf'),
    // Tomorrow — only on the light "celebration" cards (quiz intro / mastered / streak)
    Tomorrow_500Medium: require('../assets/fonts/Tomorrow-Medium.ttf'),
    Tomorrow_600SemiBold: require('../assets/fonts/Tomorrow-SemiBold.ttf'),
    Tomorrow_700Bold: require('../assets/fonts/Tomorrow-Bold.ttf'),
  })

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <I18nProvider>
            <StatusBar style="light" />
            {!fontsLoaded && !fontError ? (
              <View style={{ flex: 1, backgroundColor: C.bg }} />
            ) : (
              <UserProvider>
                <NotificationsProvider>
                  <AppShell columnWidth={columnWidth} />
                </NotificationsProvider>
              </UserProvider>
            )}
          </I18nProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

/**
 * Width / chrome around the navigator.
 * - Phones, tablets, native: the app in a phone-width column (admin: a wide column).
 * - Signed-out web screens ≥ 720 px: a centred card, plus a brand panel from 1080 px.
 * - Signed-in student web ≥ 1024 px: a sidebar + full-width content (pages centre themselves).
 * - Web /login and /welcome in card or split mode: the screen-high shell, then the app-download
 *   wheel below it, so the page scrolls.
 * Keyed children keep the Stack mounted when the window is resized across modes.
 */
function AppShell({ columnWidth }: { columnWidth: DimensionValue }) {
  const pathname = usePathname()
  const { session } = useUser()
  const { width: winW, height: winH } = useWindowDimensions()
  const authMode = useAuthWebMode(pathname)
  const framed = authMode !== 'full'
  const split = authMode === 'split'
  const desktop = studentDesktop(pathname, winW, Platform.OS === 'web', !!session)
  const row = split || desktop
  const path = (pathname ?? '').replace(/\/+$/, '')
  const wheel = framed && (path === '/login' || path === '/welcome')
  return (
    <View style={[{ flex: 1, width: '100%', backgroundColor: C.bg }, wheel ? ({ overflowY: 'auto' } as object) : null]}>
      <View
        key="shell"
        style={{ flex: wheel ? undefined : 1, height: wheel ? winH : undefined, width: '100%', flexDirection: row ? 'row' : 'column', alignItems: row ? 'stretch' : 'center' }}
      >
        {split ? <AuthBrandPanel key="brand" compact={winW < 1320} /> : null}
        {desktop ? <StudentSidebar key="sidebar" /> : null}
        <View
          key="column"
          style={
            framed
              ? { flex: split ? undefined : 1, width: split ? (winW < 1320 ? 560 : 640) : '100%', alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', padding: 32, overflow: 'hidden' }
              : { flex: 1, width: desktop ? undefined : '100%', alignItems: 'center' }
          }
        >
          {authMode === 'card' ? (
            <View key="glow" pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
              <Image
                source={require('@/assets/brand/hero-glow.png')}
                resizeMode="stretch"
                style={{ position: 'absolute', width: 1100, height: 1100, top: -520, left: '50%', marginLeft: -550, opacity: 0.8 }}
              />
            </View>
          ) : null}
          <View
            key="app"
            style={
              framed
                ? { flex: 1, width: '100%', maxWidth: AUTH_CARD_WIDTH, maxHeight: AUTH_CARD_MAX_HEIGHT, borderRadius: 28, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, overflow: 'hidden' }
                : { flex: 1, width: '100%', maxWidth: desktop ? undefined : columnWidth }
            }
          >
            <AuthSplitProvider value={split}>
              <DesktopProvider value={desktop}>
                <ToastProvider>
                  <AuthGuard>
                    <SessionGuardRunner />
                    <PushRegistrar />
                    <BiometricGate>
                      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
                        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
                      </Stack>
                    </BiometricGate>
                  </AuthGuard>
                </ToastProvider>
              </DesktopProvider>
            </AuthSplitProvider>
          </View>
        </View>
      </View>
      {wheel ? (
        <View key="wheel" style={{ width: '100%', maxWidth: 1240, alignSelf: 'center', paddingHorizontal: 32, paddingBottom: 48 }}>
          <AppWheel />
        </View>
      ) : null}
    </View>
  )
}
