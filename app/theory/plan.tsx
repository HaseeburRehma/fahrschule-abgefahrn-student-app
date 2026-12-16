/**
 * Theorieplan: every upcoming theory lesson of the school, grouped by day. The office
 * keeps it current under Admin → Unterricht → Theorieunterricht; a link opens the
 * monthly plan picture on the school's website.
 */

import React, { useCallback, useRef, useState } from 'react'
import { RefreshControl, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { ArrowSquareOut } from 'phosphor-react-native/src/icons/ArrowSquareOut'
import { CalendarDots } from 'phosphor-react-native/src/icons/CalendarDots'
import { CaretRight } from 'phosphor-react-native/src/icons/CaretRight'
import { MapPin } from 'phosphor-react-native/src/icons/MapPin'

import { Button, C, Card, EmptyState, ErrorState, Screen, Skeleton, T, TopBar, useToast } from '@/components/ds'
import { Pressable } from '@/components/ds/pressable'
import { useTranslation } from '@/lib/i18n'
import { fetchTheoryPlan } from '@/lib/data'
import { invalidateCache } from '@/lib/cache'
import { classEnd, planWebsiteUrl, upcomingByDay } from '@/lib/theory-plan'
import type { TheoryClass } from '@/lib/types'
import { hhmm, shortDate } from '@/components/theory/dates'
import { useRequestGuard } from '@/lib/use-request-guard'

export default function TheoryPlanScreen() {
  const { t, locale } = useTranslation()
  const toast = useToast()
  const guard = useRequestGuard()
  const [classes, setClasses] = useState<TheoryClass[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(false)
  const loadedOnce = useRef(false)

  const load = useCallback(async (): Promise<boolean> => {
    const req = guard.begin()
    try {
      const rows = await fetchTheoryPlan()
      if (!guard.isCurrent(req)) return true
      setClasses(rows)
      setError(false)
      loadedOnce.current = true
      return true
    } catch {
      if (guard.isCurrent(req) && !loadedOnce.current) setError(true)
      return false
    } finally {
      if (guard.isCurrent(req)) setLoading(false)
    }
  }, [guard])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  const onRefresh = useCallback(async () => {
    invalidateCache('theory-plan')
    setRefreshing(true)
    try {
      if (!(await load())) toast.show(t('ds.error.refresh'), 'error')
    } finally {
      if (guard.isMounted()) setRefreshing(false)
    }
  }, [load, toast, t, guard])

  const openWebsite = () => WebBrowser.openBrowserAsync(planWebsiteUrl(locale)).catch(() => {})
  const header = <TopBar title={t('theory.v2.plan.title')} />
  const refresh = <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.brand} colors={[C.brand]} />

  if (loading) {
    return (
      <Screen header={header} gap={14}>
        <Skeleton width={220} height={14} />
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} height={96} radius={18} />
        ))}
      </Screen>
    )
  }

  if (error) {
    return (
      <Screen header={header} refreshControl={refresh}>
        <ErrorState
          onRetry={() => {
            setError(false)
            setLoading(true)
            load()
          }}
        />
      </Screen>
    )
  }

  const days = upcomingByDay(classes)

  return (
    <Screen header={header} gap={14} refreshControl={refresh}>
      <T variant="bodyM" color={C.muted}>{t('theory.v2.plan.subtitle')}</T>

      {days.length === 0 ? (
        <EmptyState icon={CalendarDots} title={t('theory.v2.plan.empty.title')} body={t('theory.v2.plan.empty.body')} />
      ) : (
        days.map((d) => (
          <View key={d.key} style={{ gap: 8 }}>
            <T variant="titleM">{shortDate(d.day, locale)}</T>
            {d.items.map((c) => {
              const title = (locale === 'en' ? c.title_en : c.title_de) || c.title_de || c.title_en
              const start = new Date(c.starts_at)
              const time = t('theory.v2.plan.time', { from: hhmm(start), to: hhmm(classEnd(c)) })
              const body = (
                <Card radius={16} style={{ gap: 4, flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <T variant="caption" color={C.brand}>{time}</T>
                    <T variant="titleM">{title}</T>
                    {c.location ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <MapPin size={14} color={C.dim} />
                        <T variant="bodyS" color={C.muted} style={{ flex: 1 }}>{c.location}</T>
                      </View>
                    ) : null}
                    {c.notes ? <T variant="bodyS" color={C.muted}>{c.notes}</T> : null}
                  </View>
                  {c.topic_id ? <CaretRight size={20} color={C.dim} /> : null}
                </Card>
              )
              return c.topic_id ? (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${shortDate(d.day, locale)}, ${time}, ${title}`}
                  onPress={() => router.push(`/theory/${c.topic_id}` as any)}
                  style={({ pressed }) => (pressed ? { opacity: 0.85 } : null)}
                >
                  {body}
                </Pressable>
              ) : (
                <View key={c.id}>{body}</View>
              )
            })}
          </View>
        ))
      )}

      <Button label={t('theory.v2.plan.website')} variant="secondary" iconLeft={ArrowSquareOut} onPress={openWebsite} />
    </Screen>
  )
}
