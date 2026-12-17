/**
 * Login — Figma DE/Login (1295:1821, EN 1296:2335) + error state 05/Login Fehler (1301:2344, EN 1314:3076).
 * Email + password. Students created before passwords existed set one via "Passwort vergessen".
 */

import React, { useCallback, useRef, useState } from 'react'
import { View, type TextInput } from 'react-native'
import { router, useFocusEffect, usePathname } from 'expo-router'
import { ArrowRight } from 'phosphor-react-native/src/icons/ArrowRight'
import { EnvelopeSimple } from 'phosphor-react-native/src/icons/EnvelopeSimple'
import { LockSimple } from 'phosphor-react-native/src/icons/LockSimple'

import { Button, C, HeroTitle, Input, LinkButton, Logo, Screen, T } from '@/components/ds'
import { FooterPrompt, Spacer } from '@/components/auth/ui'
import { getSupabase } from '@/lib/supabase/client'
import { classifyPasswordError, passwordErrorKey } from '@/lib/auth/errors'
import { useT } from '@/lib/i18n'
import { useAuthCardFit, useAuthSplit, useAuthWebMode } from '@/components/auth/web-shell'
import { TimeoutError, withTimeout } from '@/lib/async'
import { webData } from '@/lib/web-data'
import { loginLockRemainingMs, recordLoginFailure, resetLoginFailures } from '@/lib/auth/throttle'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Login() {
  const t = useT()
  // wide web: the brand panel already shows the big logo
  const split = useAuthSplit()
  // card / split web: sign-up link right under the form and the card as high as its content
  const framed = useAuthWebMode(usePathname()) !== 'full'
  const fitCard = useAuthCardFit()
  const contentH = useRef(0)
  const focused = useRef(false)
  useFocusEffect(
    useCallback(() => {
      focused.current = true
      if (framed && contentH.current) fitCard(contentH.current)
      return () => {
        focused.current = false
        fitCard(null)
      }
    }, [framed, fitCard]),
  )
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [emailErr, setEmailErr] = useState<string | null>(null)
  const [pwErr, setPwErr] = useState<string | null>(null)
  /** wrong credentials → both inputs red, message under the password (Figma "Login Fehler") */
  const [badCreds, setBadCreds] = useState(false)
  const pwRef = useRef<TextInput>(null)
  // Sync guard: the keyboard "go" key and the button can both fire before `busy` re-renders.
  const busyRef = useRef(false)

  const clear = () => {
    setEmailErr(null)
    setPwErr(null)
    setBadCreds(false)
  }

  const goForgot = () => {
    const clean = email.trim().toLowerCase()
    router.push({ pathname: '/(auth)/forgot', params: clean ? { email: clean } : {} } as any)
  }

  async function submit() {
    if (busyRef.current) return
    clear()
    const cleanEmail = email.trim().toLowerCase()
    let ok = true
    if (!cleanEmail) {
      setEmailErr(t('auth.val.emailRequired'))
      ok = false
    } else if (!EMAIL_RE.test(cleanEmail)) {
      setEmailErr(t('auth.val.emailInvalid'))
      ok = false
    }
    if (!password) {
      setPwErr(t('auth.val.passwordRequired'))
      ok = false
    }
    if (!ok) return

    const waitMs = loginLockRemainingMs(cleanEmail)
    if (waitMs > 0) {
      setPwErr(t('auth.err.lockedFor', { s: Math.ceil(waitMs / 1000) }))
      return
    }

    busyRef.current = true
    setBusy(true)
    try {
      const { data, error } = await withTimeout(
        getSupabase().auth.signInWithPassword({ email: cleanEmail, password }),
        20_000,
      )
      if (error) throw error
      resetLoginFailures(cleanEmail)
      // A deactivated account signs in fine at the auth level but has no access —
      // say so instead of silently bouncing back to this screen.
      const uid = data?.user?.id
      if (uid) {
        const { data: prof } = await getSupabase().from('profiles').select('is_active').eq('id', uid).maybeSingle()
        if (prof && prof.is_active === false) {
          await getSupabase().auth.signOut().catch(() => {})
          setPwErr(t('auth.err.deactivated'))
          return
        }
      }
      // AuthGuard sees the new session and routes to Home.
    } catch (e) {
      const kind = e instanceof TimeoutError ? 'network' : classifyPasswordError(e)
      if (kind === 'invalid_credentials') {
        setBadCreds(true)
        const lock = recordLoginFailure(cleanEmail)
        if (lock > 0) {
          setPwErr(t('auth.err.lockedFor', { s: Math.ceil(lock / 1000) }))
          return
        }
      }
      setPwErr(t(passwordErrorKey(kind)))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const signupPrompt = (
    <FooterPrompt
      text={t('auth.login.noAccount')}
      link={t('auth.login.signup')}
      onPress={() => router.push('/(auth)/signup' as any)}
    />
  )

  return (
    <Screen
      glow={-20}
      keyboard
      padded={false}
      gap={0}
      // web card: the same 32 px on every side
      contentStyle={{ paddingHorizontal: framed ? 32 : 24, paddingTop: framed ? 32 : 16 }}
      footer={framed ? undefined : signupPrompt}
    >
      <View
        onLayout={(e) => {
          if (!framed) return
          // + content padding (32 top, 32 bottom) + card border
          contentH.current = Math.ceil(e.nativeEvent.layout.height) + 66
          if (focused.current) fitCard(contentH.current)
        }}
      >
        {/* split layout: the brand panel already shows the big logo */}
        {split ? null : (
          <>
            <Logo width={170} />
            <Spacer h={framed ? 32 : 40} />
          </>
        )}
        <View {...webData({ fsEnter: '1' })}>
          <HeroTitle line1={t('auth.login.line1')} line2={t('auth.login.line2')} />
          <Spacer h={12} />
          <T variant="bodyL" color={C.muted}>{t('auth.login.body')}</T>
        </View>
        <Spacer h={28} />

        <View {...webData({ fsEnter: '2' })} style={{ gap: 16 }}>
          <Input
            label={t('auth.field.email')}
            icon={EnvelopeSimple}
            placeholder={t('auth.field.emailPh')}
            value={email}
            onChangeText={(v) => {
              setEmail(v)
              if (emailErr || badCreds) clear()
            }}
            error={emailErr ?? badCreds}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            maxLength={254}
            textContentType="username"
            keyboardType="email-address"
            inputMode="email"
            returnKeyType="next"
            onSubmitEditing={() => pwRef.current?.focus()}
            submitBehavior="submit"
          />
          <Input
            {...({ ref: pwRef } as object)}
            label={t('auth.field.password')}
            icon={LockSimple}
            placeholder={t('auth.field.passwordPh')}
            value={password}
            onChangeText={(v) => {
              setPassword(v)
              if (pwErr || badCreds) {
                setPwErr(null)
                setBadCreds(false)
              }
            }}
            error={pwErr ?? badCreds}
            secureTextEntry
            maxLength={128}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
          <LinkButton label={t('auth.login.forgot')} align="right" onPress={goForgot} />
        </View>

        <View {...webData({ fsEnter: '3' })}>
          <Spacer h={12} />
          <Button label={t('auth.login.submit')} iconRight={ArrowRight} onPress={submit} loading={busy} />
          <Spacer h={16} />
          <T variant="caption" color={C.dim} style={{ textAlign: 'center', paddingHorizontal: 8 }}>
            {t('auth.login.legacyHint')}
          </T>
        </View>
        {framed ? (
          <View {...webData({ fsEnter: '4' })}>
            {/* divider between signing in and signing up */}
            <View style={{ height: 1, backgroundColor: C.line, marginTop: 24, marginBottom: 20 }} />
            {signupPrompt}
          </View>
        ) : null}
      </View>
    </Screen>
  )
}
