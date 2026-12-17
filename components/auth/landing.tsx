/**
 * Public landing page at fahrschule-abgefahrn.app/ (web, signed out): logo + login
 * button on top, the app-download wheel, legal links. Native apps never show it.
 */

import React from 'react'
import { ScrollView, View, useWindowDimensions } from 'react-native'
import { useRouter } from 'expo-router'

import { Button, C, Logo, T } from '@/components/ds'
import { FooterLink } from '@/components/auth/web-shell'
import { AppWheel } from '@/components/home/app-wheel'
import { SCHOOL } from '@/lib/school'
import { useTranslation } from '@/lib/i18n'
import { webData } from '@/lib/web-data'

export function Landing() {
  const { t, locale } = useTranslation()
  const router = useRouter()
  const narrow = useWindowDimensions().width < 720
  const pad = narrow ? 20 : 40

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#040404' }} contentContainerStyle={{ flexGrow: 1 }} stickyHeaderIndices={[0]}>
      {/* header stays on top while scrolling (phones), over a blurred band */}
      <View
        style={{
          width: '100%',
          backgroundColor: 'rgba(4, 4, 4, 0.72)',
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(255, 255, 255, 0.06)',
          zIndex: 10,
          ...({ backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' } as object),
        }}
      >
      <View
        {...webData({ fsEnter: '0' })}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          width: '100%',
          maxWidth: 1728,
          alignSelf: 'center',
          paddingHorizontal: pad,
          paddingVertical: narrow ? 12 : 16,
        }}
      >
        <Logo width={narrow ? 140 : 190} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {narrow ? null : (
            <Button label={t('auth.login.signup')} variant="secondary" onPress={() => router.push('/signup' as any)} compact />
          )}
          <Button label={t('auth.login.submit')} onPress={() => router.push('/login' as any)} compact />
        </View>
      </View>
      </View>

      <View style={{ flexGrow: 1, width: '100%', maxWidth: 1728, alignSelf: 'center' }}>
        <AppWheel edge />
      </View>

      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 16,
          width: '100%',
          maxWidth: 1728,
          alignSelf: 'center',
          paddingHorizontal: pad,
          paddingVertical: 24,
        }}
      >
        <T variant="caption" color={C.dim}>© {new Date().getFullYear()} {SCHOOL.legalName}</T>
        <FooterLink
          label={t('auth.web.imprint')}
          url={locale === 'en' ? 'https://fahrschule-abgefahrn.de/en/imprint/' : SCHOOL.impressumUrl}
        />
        <FooterLink label={t('auth.web.privacy')} url={SCHOOL.datenschutzUrl} />
      </View>
    </ScrollView>
  )
}
