import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Stack, useFocusEffect, useRouter } from 'expo-router'
import { CaretRight as ChevronRight } from 'phosphor-react-native/src/icons/CaretRight'
import { Plus } from 'phosphor-react-native/src/icons/Plus'

import { useTranslation } from '@/lib/i18n'
import { createClass, fetchClasses, fetchTopics } from '@/lib/admin'
import { fetchSpotCounts } from '@/lib/rsvp'
import { formatDateTime, parseLocalDateTime } from '@/lib/format'
import { Button, Card, ErrorText, TextField } from '@/components/ui'
import { Pager, usePaged } from '@/components/admin/pager'
import { upcomingPage } from '@/lib/admin-list'
import { TopicPicker } from '@/components/admin-pickers'
import type { TheoryClass, TheoryTopic } from '@/lib/types'
import { classTitlesForTopic, defaultEndIso } from '@/lib/theory-plan'

function notify(msg: string) {
  if (Platform.OS === 'web') window.alert(msg)
  else Alert.alert(msg)
}

export default function ClassesAdmin() {
  const { t, locale } = useTranslation()
  const router = useRouter()

  const [classes, setClasses] = useState<TheoryClass[]>([])
  const { pg, setPage, pageSize, setPageSize } = usePaged(classes)
  const scrollRef = useRef<ScrollView>(null)
  const firstLoad = useRef(true)
  const goTo = (p: number) => {
    setPage(p)
    scrollRef.current?.scrollTo({ y: 0, animated: true })
  }
  // oldest first: open on the page with the next class
  useEffect(() => {
    if (!firstLoad.current || !classes.length) return
    firstLoad.current = false
    setPage(upcomingPage(classes, (x) => x.starts_at, pageSize))
  }, [classes, pageSize, setPage])
  const [topics, setTopics] = useState<TheoryTopic[]>([])
  const [showForm, setShowForm] = useState(false)

  const [titleDe, setTitleDe] = useState('')
  const [titleEn, setTitleEn] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [location, setLocation] = useState('')
  const [topicId, setTopicId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [spots, setSpots] = useState<Map<string, number>>(new Map())

  const load = useCallback(async () => {
    try {
      const [c, tp, sp] = await Promise.all([
        fetchClasses(),
        fetchTopics(),
        fetchSpotCounts().catch(() => new Map<string, number>()),
      ])
      setClasses(c)
      setTopics(tp)
      setSpots(sp)
    } catch {}
  }, [])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  /** Picking a topic fills in both titles unless the office typed their own. */
  function pickTopic(id: string | null) {
    const prev = topics.find((x) => x.id === topicId)
    const prevAuto = prev ? classTitlesForTopic(prev) : null
    setTopicId(id)
    const next = topics.find((x) => x.id === id)
    if (!next) return
    const auto = classTitlesForTopic(next)
    if (!titleDe.trim() || titleDe === prevAuto?.de) setTitleDe(auto.de)
    if (!titleEn.trim() || titleEn === prevAuto?.en) setTitleEn(auto.en)
  }

  async function create() {
    setError(null)
    if (!titleDe.trim() || !titleEn.trim()) {
      setError(t('common.required'))
      return
    }
    const iso = parseLocalDateTime(startsAt)
    if (!iso) {
      setError(t('admin.badDate'))
      return
    }
    setBusy(true)
    try {
      await createClass({
        title_de: titleDe.trim(),
        title_en: titleEn.trim(),
        starts_at: iso,
        ends_at: defaultEndIso(iso),
        location: location.trim() || null,
        topic_id: topicId,
      })
      setTitleDe('')
      setTitleEn('')
      setStartsAt('')
      setLocation('')
      setTopicId(null)
      setShowForm(false)
      notify(t('common.saved'))
      load()
    } catch (e: any) {
      setError(e?.message ?? t('common.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-black" edges={['bottom']}>
      <Stack.Screen options={{ title: t('admin.classes') }} />
      <ScrollView ref={scrollRef} contentContainerClassName="p-5 gap-3">
        <Pressable
          onPress={() => setShowForm((s) => !s)}
          className="flex-row items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3.5"
        >
          <Plus size={18} color="#0A0A0A" />
          <Text className="font-m-bold text-ink">{t('admin.newClass')}</Text>
        </Pressable>

        {showForm ? (
          <Card className="gap-3">
            <TextField
              label={t('admin.classTitleDe')}
              value={titleDe}
              onChangeText={setTitleDe}
            />
            <TextField
              label={t('admin.classTitleEn')}
              value={titleEn}
              onChangeText={setTitleEn}
            />
            <TextField
              label={t('admin.startsAt')}
              value={startsAt}
              onChangeText={setStartsAt}
              placeholder="21.12.2026 17:00"
              hint={t('admin.startsAtHint')}
              autoCapitalize="none"
            />
            <TextField
              label={t('admin.location')}
              value={location}
              onChangeText={setLocation}
            />
            <View className="gap-2">
              <Text className="text-sm font-m-bold text-neutral-300">
                {t('admin.topic')}
              </Text>
              <TopicPicker topics={topics} selected={topicId} onSelect={pickTopic} />
            </View>
            <ErrorText>{error}</ErrorText>
            <Button label={t('admin.createClass')} onPress={create} loading={busy} />
          </Card>
        ) : null}

        {classes.length === 0 ? (
          <Text className="font-m-regular mt-8 text-center text-neutral-400">
            {t('admin.noClasses')}
          </Text>
        ) : (
          pg.items.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => router.push(`/admin/classes/${c.id}`)}
              className="flex-row items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-4"
            >
              <View className="flex-1">
                <Text className="font-m-semibold text-neutral-100">
                  {locale === 'de' ? c.title_de : c.title_en}
                </Text>
                <Text className="font-m-regular text-sm text-neutral-400">
                  {formatDateTime(c.starts_at, locale)}
                  {c.location ? ` • ${c.location}` : ''}
                </Text>
                {(spots.get(c.id) ?? 0) > 0 ? (
                  <Text className="font-m-semibold mt-0.5 text-xs text-brand">
                    {t(spots.get(c.id) === 1 ? 'admin.spots' : 'admin.spotsMany', { n: spots.get(c.id) ?? 0 })}
                  </Text>
                ) : null}
              </View>
              <ChevronRight size={20} color="#9CA3AF" />
            </Pressable>
          ))
        )}
        <Pager pg={pg} onPage={goTo} pageSize={pageSize} onPageSize={setPageSize} />
      </ScrollView>
    </SafeAreaView>
  )
}
