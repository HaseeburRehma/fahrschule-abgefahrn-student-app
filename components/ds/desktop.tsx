/**
 * Desktop web support for the student app: whether the sidebar layout is on, and a
 * simple responsive grid. Phones and native apps always get `desktop: false`.
 */

import React, { createContext, useContext } from 'react'
import { View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native'
import { desktopContentWidth } from '@/lib/desktop-layout'

const DesktopContext = createContext(false)
export const DesktopProvider = DesktopContext.Provider

/** True when the web app shows the sidebar layout (≥ 1024 px, signed in). */
export function useDesktop(): boolean {
  return useContext(DesktopContext)
}

/**
 * How many columns of at least `minWidth` px fit in a wide desktop page (1 on phones).
 * Use for grids, so a 1024 px window doesn't squeeze two columns that don't fit.
 */
export function useColumns(minWidth: number, max = 2, gap = 14): number {
  const desktop = useDesktop()
  const { width } = useWindowDimensions()
  if (!desktop) return 1
  const avail = desktopContentWidth(width, true)
  return Math.max(1, Math.min(max, Math.floor((avail + gap) / (minWidth + gap))))
}

/**
 * Lays children out in `columns` equal columns (rows of `columns`, last row padded),
 * so cards keep the same width. With one column it is a plain vertical stack.
 */
export function Grid({
  columns,
  gap = 10,
  children,
  style,
}: {
  columns: number
  gap?: number
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
}) {
  const items = React.Children.toArray(children).filter(Boolean)
  if (columns <= 1) return <View style={[{ gap }, style]}>{items}</View>
  const rows: React.ReactNode[][] = []
  for (let i = 0; i < items.length; i += columns) rows.push(items.slice(i, i + columns))
  return (
    <View style={[{ gap }, style]}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap, alignItems: 'stretch' }}>
          {row.map((child, c) => (
            <View key={c} style={{ flex: 1, minWidth: 0 }}>
              {child}
            </View>
          ))}
          {Array.from({ length: columns - row.length }).map((_, k) => (
            <View key={`pad${k}`} style={{ flex: 1 }} />
          ))}
        </View>
      ))}
    </View>
  )
}
