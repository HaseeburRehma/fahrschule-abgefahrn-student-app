/**
 * Motion primitives from the Figma animation boards
 * ("09 · Anim/…" and "12 · Animationen"), each drawn there as an A → B pair:
 *
 *  - Strecke-Puls   → PulseRing on the current journey node
 *  - Streak-Puls    → PulseRing halo (120 → 176 around a 92 circle ≈ ×1.45)
 *  - Vollgas / Fortschritt → useFill: bars and rings fill up on appear
 *
 * Everything respects the OS "Reduce Motion" setting (static end state).
 */

import React, { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native'

import { C } from './tokens'

const NATIVE = Platform.OS !== 'web'

/** true when the user asked the OS to reduce motion. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    let alive = true
    AccessibilityInfo.isReduceMotionEnabled?.().then((v) => alive && setReduced(!!v)).catch(() => undefined)
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v: boolean) => setReduced(!!v))
    return () => {
      alive = false
      sub?.remove?.()
    }
  }, [])
  return reduced
}

/** 0 → 1 → 0 … forever (or a constant 0 with reduced motion). */
function useLoop(duration: number, reduced: boolean, delay = 0): Animated.Value {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reduced) {
      v.setValue(0)
      return
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: NATIVE }),
      ]),
    )
    anim.start()
    return () => anim.stop()
  }, [v, duration, reduced, delay])
  return v
}

/**
 * Expanding, fading ring centred on its parent (Strecke-Puls / Streak-Puls).
 * Place inside a container that is `alignItems/justifyContent: 'center'`.
 */
export function PulseRing({
  size,
  color = C.brand,
  scaleTo = 1.45,
  duration = 1600,
  filled = false,
}: {
  size: number
  color?: string
  scaleTo?: number
  duration?: number
  /** soft filled halo instead of a 2px ring */
  filled?: boolean
}) {
  const reduced = useReducedMotion()
  const t = useLoop(duration, reduced)
  if (reduced) return null
  return (
    <Animated.View
      testID="pulse-ring"
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: filled ? 0 : 2,
        borderColor: color,
        backgroundColor: filled ? color : 'transparent',
        opacity: t.interpolate({ inputRange: [0, 1], outputRange: [filled ? 0.35 : 0.7, 0] }),
        transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, scaleTo] }) }],
      }}
    />
  )
}

/** Pop-in on mount (feedback mascot, result cards). */
export function PopIn({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion()
  const v = useRef(new Animated.Value(reduced ? 1 : 0)).current
  useEffect(() => {
    if (reduced) {
      v.setValue(1)
      return
    }
    Animated.spring(v, { toValue: 1, delay, friction: 6, tension: 120, useNativeDriver: NATIVE }).start()
  }, [v, delay, reduced])
  return (
    <Animated.View
      testID="pop-in"
      style={[
        style,
        { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] },
      ]}
    >
      {children}
    </Animated.View>
  )
}

/**
 * Animated value that eases from its previous value to `target` (0–1) —
 * "Vollgas" / "Fortschritt" fill. JS driver: it drives widths and SVG dashes.
 */
export function useFill(target: number, duration = 900): Animated.Value {
  const reduced = useReducedMotion()
  const clamped = Number.isFinite(target) ? Math.max(0, Math.min(1, target)) : 0
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reduced) {
      v.setValue(clamped)
      return
    }
    Animated.timing(v, { toValue: clamped, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start()
  }, [v, clamped, duration, reduced])
  return v
}
