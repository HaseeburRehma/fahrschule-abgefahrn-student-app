/**
 * A profile photo laid over an existing initial circle: render it as the last
 * child of the circle. While the photo loads, or when there is none / it
 * fails, the initial underneath stays visible.
 */
import React, { useEffect, useState } from 'react'
import { Image, StyleSheet } from 'react-native'

import { avatarUrl } from '@/lib/avatar'

export function AvatarPhoto({ path }: { path?: string | null }) {
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    setFailed(false)
    setUrl(null)
    if (path) void avatarUrl(path).then((u) => live && setUrl(u))
    return () => {
      live = false
    }
  }, [path])

  if (!url || failed) return null
  return (
    <Image
      source={{ uri: url }}
      onError={() => setFailed(true)}
      accessibilityIgnoresInvertColors
      style={[StyleSheet.absoluteFillObject, { borderRadius: 9999 }]}
    />
  )
}
