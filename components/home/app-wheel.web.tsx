/**
 * Web: "Your driving school, now an app" with an endlessly rotating wheel of 24 phones
 * (Figma 2605:3595 desktop, 2612:7208 mobile). Plain DOM + CSS so the spin runs on the
 * compositor: the wheel turns 120° in 24 s and the 8 screens repeat 3 times, so the loop
 * is seamless. Phone sizes are Figma's desktop units; the wheel is scaled to the width.
 */
import React, { useLayoutEffect, useRef, useState } from 'react'
import { Asset } from 'expo-asset'
import { C, F } from '@/components/ds/tokens'
import { useTranslation } from '@/lib/i18n'
import { APP_STORE_URL, PLAY_STORE_URL } from '@/lib/auth/web-layout'

const uri = (mod: number) => Asset.fromModule(mod).uri
// Order on the wheel, clockwise from the top phone (Figma "Wheel Phone 1 … 8").
const SCREENS = [
  require('@/assets/app-wheel/live.webp'),
  require('@/assets/app-wheel/home.webp'),
  require('@/assets/app-wheel/liga.webp'),
  require('@/assets/app-wheel/chat.webp'),
  require('@/assets/app-wheel/lernen.webp'),
  require('@/assets/app-wheel/fortschritt.webp'),
  require('@/assets/app-wheel/video.webp'),
  require('@/assets/app-wheel/termine.webp'),
].map(uri)
const APP_STORE_BADGE = uri(require('@/assets/app-wheel/app-store.svg'))
const PLAY_BADGE = uri(require('@/assets/app-wheel/google-play.png'))

// Figma desktop units. Screens are the 9:16 app masters, so the phone is shorter than
// Figma's 19.5:9 one; the wheel keeps Figma's radius to the phone tops.
const PHONE_W = 363.7
const INSET = 10.88
const SCREEN_W = PHONE_W - 2 * INSET
const SCREEN_H = (SCREEN_W * 16) / 9
const PHONE_H = SCREEN_H + 2 * INSET
const TOP_RADIUS = 1961 // wheel centre → top edge of the top phone
const RADIUS = TOP_RADIUS - PHONE_H / 2
const PHONES = 24
const MOBILE_MAX = 720 // narrower sections get the 430 px phone layout

const CSS = `
@keyframes fsAppWheelSpin { from { transform: rotate(0deg) } to { transform: rotate(-120deg) } }
.fs-app-wheel-spin { animation: fsAppWheelSpin 24s linear infinite; will-change: transform }
@media (prefers-reduced-motion: reduce) { .fs-app-wheel-spin { animation: none } }
.fs-app-wheel a:focus-visible { outline: 2px solid ${C.brand}; outline-offset: 3px; border-radius: 10px }
`

/** `edge`: full-bleed band (landing page) instead of a rounded card (home). */
export function AppWheel({ edge = false }: { edge?: boolean } = {}) {
  /** landing page only: staggered entrance (web.css [data-fs-enter]) */
  const enter = (step: string) => (edge ? { 'data-fs-enter': step } : {})
  const { t } = useTranslation()
  const ref = useRef<HTMLElement>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setWidth(el.getBoundingClientRect().width)
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const mobile = width < MOBILE_MAX
  // Desktop: Figma section is 1728 wide. Mobile: 430 wide with the wheel at 0.5514×.
  // (desktop phones never get smaller than 0.6×, so tablets still see big screens)
  const scale = mobile ? (0.5514 * width) / 430 : Math.max(0.6, width / 1728)
  // Text follows Figma's 1240 px content column, but never below the mobile sizes.
  const ts = mobile ? 1 : Math.max(0.75, Math.min(1, width / 1240))
  const visible = mobile ? PHONE_H + 47 : PHONE_H * 0.89 // how much of the top phone shows
  const gapToWheel = (mobile ? 112 : 75) * scale

  const bullets = [t('home.v2.app.b1'), t('home.v2.app.b2'), t('home.v2.app.b3'), t('home.v2.app.b4')]
  const badgeH = mobile ? 44 : 60 * ts

  return (
    <section
      ref={ref}
      className="fs-app-wheel"
      aria-labelledby="fs-app-wheel-title"
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: edge ? 0 : 24,
        backgroundColor: '#040404',
        backgroundImage: [
          // vertical "curtain" folds (Figma CTA BG: 21 stripes over the glow)
          `repeating-linear-gradient(90deg, rgba(4,4,4,0) 0, rgba(4,4,4,0.82) ${(100 / 21) * 0.7}%, rgba(255,255,255,0.05) ${100 / 21}%)`,
          // green glow: a column up the middle and a pool at the bottom edge
          'radial-gradient(ellipse 24% 66% at 50% 100%, rgba(0,255,36,0.7), rgba(0,255,36,0) 100%)',
          'radial-gradient(ellipse 60% 34% at 50% 100%, rgba(0,255,36,0.55), rgba(0,255,36,0) 100%)',
        ].join(', '),
        paddingTop: mobile ? 48 : 56 * ts,
        paddingLeft: mobile ? 20 : 32,
        paddingRight: mobile ? 20 : 32,
        boxSizing: 'border-box',
        minHeight: 200,
        // landing page: grow to the window height, the extra room goes to the wheel
        ...(edge ? { flexGrow: 1, display: 'flex', flexDirection: 'column' as const } : null),
      }}
    >
      <style>{CSS}</style>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: mobile ? 18 : 24 * ts, textAlign: 'center', position: 'relative', zIndex: 1 }}>
        {/* on phones the headline shrinks below Figma's 430 px frame so each line stays whole */}
        <h2
          {...enter('1')}
          id="fs-app-wheel-title"
          style={{ margin: 0, fontSize: mobile ? Math.max(24, Math.min(36, (36 * (width - 40)) / 356)) : 64 * ts, lineHeight: 1.15, whiteSpace: 'nowrap', letterSpacing: mobile ? 0 : '-0.01em', fontWeight: 'normal' }}
        >
          <span style={{ display: 'block', fontFamily: F.medium, color: '#fff' }}>{t('home.v2.app.title1')}</span>
          <span style={{ display: 'block', fontFamily: F.blackItalic, color: C.brand }}>{t('home.v2.app.title2')}</span>
        </h2>

        <p {...enter('2')} style={{ margin: 0, maxWidth: mobile ? 360 : 720, fontFamily: F.regular, fontSize: mobile ? 15 : 16, lineHeight: 1.2, letterSpacing: -0.5, color: 'rgba(255,255,255,0.7)' }}>
          {t('home.v2.app.sub')}
        </p>

        <ul
          {...enter('3')}
          style={{
            listStyle: 'none',
            margin: 0,
            padding: 0,
            // one row like Figma when it fits, else 2 × 2; a single column on phones
            display: 'grid',
            gridTemplateColumns: mobile ? 'auto' : width >= 1240 ? 'repeat(4, auto)' : 'repeat(2, auto)',
            justifyContent: 'center',
            columnGap: 32,
            rowGap: mobile ? 10 : 12,
          }}
        >
          {bullets.map((b) => (
            <li key={b} style={{ display: 'flex', alignItems: 'center', gap: mobile ? 8 : 10, fontFamily: F.medium, fontSize: mobile ? 14 : 16, color: '#fff', textAlign: 'left' }}>
              <CheckIcon size={mobile ? 18 : 20} />
              {b}
            </li>
          ))}
        </ul>

        <div {...enter('4')} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: mobile ? 10 : 12 }}>
          <span style={{ fontFamily: F.semibold, fontSize: mobile ? 13 : 15, letterSpacing: '0.02em', color: C.brand }}>{t('home.v2.app.cta')}</span>
          <div style={{ display: 'flex', gap: mobile ? 12 : 16, flexWrap: 'wrap', justifyContent: 'center' }}>
            <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" aria-label="App Store" data-fs-lift="">
              <img src={APP_STORE_BADGE} alt="" height={badgeH} width={(badgeH * 179.5) / 60} style={{ display: 'block' }} />
            </a>
            <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" aria-label="Google Play" data-fs-lift="">
              <img src={PLAY_BADGE} alt="" height={badgeH} width={(badgeH * 200) / 60} style={{ display: 'block' }} />
            </a>
          </div>
        </div>
      </div>

      {/* the wheel: decorative, clipped at the bottom edge like the Figma frame */}
      <div {...enter('wheel')} aria-hidden style={{ position: 'relative', [edge ? 'minHeight' : 'height']: width ? visible * scale : 0, flexGrow: edge ? 1 : undefined, marginTop: gapToWheel, marginLeft: mobile ? -20 : -32, marginRight: mobile ? -20 : -32 }}>
        {width ? (
          <div style={{ position: 'absolute', left: '50%', top: TOP_RADIUS * scale, width: 0, height: 0, transform: `scale(${scale})` }}>
            <div className="fs-app-wheel-spin" style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}>
              {Array.from({ length: PHONES }, (_, i) => (
                <Phone key={i} src={SCREENS[i % SCREENS.length]} angle={i * 15} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}

function Phone({ src, angle }: { src: string; angle: number }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: -PHONE_W / 2,
        top: -PHONE_H / 2,
        width: PHONE_W,
        height: PHONE_H,
        transform: `rotate(${angle}deg) translateY(${-RADIUS}px)`,
        borderRadius: 57.5,
        padding: 3.36,
        boxSizing: 'border-box',
        background: 'linear-gradient(135deg, #8c9199 0%, #383b40 35%, #9ea3ab 70%, #404247 100%)',
        boxShadow: '0 33.6px 67.2px rgba(0,0,0,0.6)',
      }}
    >
      {/* side buttons */}
      <span style={{ position: 'absolute', left: -3.9, top: 150, width: 3.9, height: 54, borderRadius: 2.3, background: '#383838' }} />
      <span style={{ position: 'absolute', left: -3.9, top: 225, width: 3.9, height: 85, borderRadius: 2.3, background: '#383838' }} />
      <span style={{ position: 'absolute', right: -3.9, top: 190, width: 3.9, height: 116, borderRadius: 2.3, background: '#383838' }} />
      <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 54.1, background: '#0d0d0d', padding: INSET - 3.36, boxSizing: 'border-box' }}>
        <img
          src={src}
          alt=""
          draggable={false}
          decoding="async"
          style={{ display: 'block', width: SCREEN_W, height: SCREEN_H, borderRadius: 46.63, objectFit: 'cover', background: '#000' }}
        />
        <span style={{ position: 'absolute', left: (PHONE_W - 3.36 * 2 - 99.5) / 2, top: 20 - 3.36, width: 99.5, height: 29.5, borderRadius: 14.77, background: '#000' }} />
      </div>
    </div>
  )
}

function CheckIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden style={{ flexShrink: 0 }}>
      <circle cx="10" cy="10" r="10" fill="rgba(0,255,36,0.16)" />
      <path d="M5.9 10.1 L8.6 12.9 L14.1 7.1" fill="none" stroke={C.brand} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
