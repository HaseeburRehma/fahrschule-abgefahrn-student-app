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

export function Landing() {
  const { t, locale } = useTranslation()
  const router = useRouter()
  const narrow = useWindowDimensions().width < 720
  const pad = narrow ? 20 : 40

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#040404' }} contentContainerStyle={{ flexGrow: 1 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          width: '100%',
          maxWidth: 1728,
          alignSelf: 'center',
          paddingHorizontal: pad,
          paddingVertical: narrow ? 14 : 20,
        }}
      >
        <Logo width={narrow ? 140 : 190} />
        <Button label={t('auth.login.submit')} onPress={() => router.push('/login' as any)} compact />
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
