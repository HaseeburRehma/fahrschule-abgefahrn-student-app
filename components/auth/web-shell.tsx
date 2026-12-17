/**
 * Web layout for the signed-out screens (welcome, login, sign-up, password reset).
 *
 * Phones get the normal full-screen app. On wider web windows the screen sits in a
 * centred card instead of a stretched phone column; from SPLIT_MIN_WIDTH on, a brand
 * panel (headline, features, app-store links, legal links) fills the left side.
 */

import React, { createContext, useContext } from 'react'
import { Image, Linking, Platform, View, useWindowDimensions } from 'react-native'
import type { Icon as PhosphorIcon } from 'phosphor-react-native'
import { AppleLogo } from 'phosphor-react-native/src/icons/AppleLogo'
import { BookOpenText } from 'phosphor-react-native/src/icons/BookOpenText'
import { CalendarDots } from 'phosphor-react-native/src/icons/CalendarDots'
import { ChatCircleDots } from 'phosphor-react-native/src/icons/ChatCircleDots'
import { GooglePlayLogo } from 'phosphor-react-native/src/icons/GooglePlayLogo'

import { C, Logo, T } from '@/components/ds'
import { Pressable } from '@/components/ds/pressable'
import { ONBOARDING_EMPHASIS } from '@/components/auth/ui'
import { SCHOOL } from '@/lib/school'
import { useTranslation } from '@/lib/i18n'
import { APP_STORE_URL, PLAY_STORE_URL, authWebMode, type AuthWebMode } from '@/lib/auth/web-layout'
import { webData } from '@/lib/web-data'

export { AUTH_CARD_MAX_HEIGHT, AUTH_CARD_WIDTH } from '@/lib/auth/web-layout'

export function useAuthWebMode(pathname: string | null | undefined): AuthWebMode {
  const { width } = useWindowDimensions()
  return authWebMode(pathname, width, Platform.OS === 'web')
}

const SplitContext = createContext(false)
/** True when the brand panel (with the big logo) is visible, so screens can drop their own logo. */
export const useAuthSplit = () => useContext(SplitContext)
export const AuthSplitProvider = SplitContext.Provider

const CardFitContext = createContext<(height: number | null) => void>(() => {})
/** Card / split web: a short screen reports its content height so the card shrinks to it (null = default). */
export const useAuthCardFit = () => useContext(CardFitContext)
export const AuthCardFitProvider = CardFitContext.Provider

const GLOW_IMG = require('@/assets/brand/hero-glow.png')

function openUrl(url: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.open(url, '_blank', 'noopener,noreferrer')
  else Linking.openURL(url).catch(() => {})
}

function Feature({ icon: Icon, title, body }: { icon: PhosphorIcon; title: string; body: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 14,
          backgroundColor: C.tile,
          borderWidth: 1,
          borderColor: C.line,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={24} color={C.brand} />
      </View>
      <View style={{ flex: 1, gap: 4, paddingTop: 2 }}>
        <T variant="titleM">{title}</T>
        <T variant="bodyS" color={C.muted}>{body}</T>
      </View>
    </View>
  )
}

function StoreButton({ icon: Icon, label, url }: { icon: PhosphorIcon; label: string; url: string }) {
  return (
    <Pressable
      onPress={() => openUrl(url)}
      accessibilityRole="link"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        height: 48,
        paddingHorizontal: 18,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: C.line,
        backgroundColor: pressed ? C.surface : C.card,
      })}
    >
      <Icon size={22} color={C.white} weight="fill" />
      <T variant="labelL">{label}</T>
    </Pressable>
  )
}

export function FooterLink({ label, url }: { label: string; url: string }) {
  return (
    <Pressable onPress={() => openUrl(url)} accessibilityRole="link" hitSlop={8}>
      {({ hovered }: any) => (
        <T variant="caption" color={hovered ? C.muted : C.dim} style={{ textDecorationLine: hovered ? 'underline' : 'none' }}>
          {label}
        </T>
      )}
    </Pressable>
  )
}

/** Left side of the split layout. */
export function AuthBrandPanel({ compact }: { compact: boolean }) {
  const { t, locale } = useTranslation()
  return (
    <View style={{ flex: 1, alignSelf: 'stretch', overflow: 'hidden' }}>
      {/* big hero glow from the top left corner */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        <Image
          source={GLOW_IMG}
          resizeMode="stretch"
          style={{ position: 'absolute', width: 1300, height: 1300, top: -560, left: -420, opacity: 0.9 }}
        />
      </View>
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          paddingHorizontal: compact ? 48 : 72,
          paddingVertical: 48,
        }}
      >
        <View {...webData({ fsEnter: '0' })} style={{ maxWidth: 520, gap: 0 }}>
          <Logo width={compact ? 200 : 240} />
          <View style={{ height: compact ? 40 : 56 }} />
          <T variant="displayXL">{t('auth.onb.1.line1')}</T>
          <T style={[ONBOARDING_EMPHASIS, { fontSize: 44, lineHeight: 50 }]} color={C.brand}>
            {t('auth.onb.1.line2')}
          </T>
          <View style={{ height: 16 }} />
          <T variant="bodyL" color={C.muted} style={{ maxWidth: 440 }}>{t('auth.onb.1.body')}</T>
          <View style={{ height: compact ? 32 : 44 }} />
          <View style={{ gap: 22 }}>
            <Feature icon={BookOpenText} title={t('auth.web.f1.title')} body={t('auth.web.f1.body')} />
            <Feature icon={CalendarDots} title={t('auth.web.f2.title')} body={t('auth.web.f2.body')} />
            <Feature icon={ChatCircleDots} title={t('auth.web.f3.title')} body={t('auth.web.f3.body')} />
          </View>
          <View style={{ height: compact ? 32 : 44 }} />
          <T variant="labelM" color={C.dim}>{t('auth.web.apps').toUpperCase()}</T>
          <View style={{ height: 12 }} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            <StoreButton icon={AppleLogo} label={t('auth.web.appStore')} url={APP_STORE_URL} />
            <StoreButton icon={GooglePlayLogo} label={t('auth.web.playStore')} url={PLAY_STORE_URL} />
          </View>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, paddingHorizontal: compact ? 48 : 72, paddingBottom: 28 }}>
        <T variant="caption" color={C.dim}>© {new Date().getFullYear()} {SCHOOL.legalName}</T>
        <FooterLink
          label={t('auth.web.imprint')}
          url={locale === 'en' ? 'https://fahrschule-abgefahrn.de/en/imprint/' : SCHOOL.impressumUrl}
        />
        <FooterLink label={t('auth.web.privacy')} url={SCHOOL.datenschutzUrl} />
      </View>
    </View>
  )
}
