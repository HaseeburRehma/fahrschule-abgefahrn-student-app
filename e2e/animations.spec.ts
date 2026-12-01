/**
 * Figma animation boards ("09 · Anim/…", "12 · Animationen") → components/ds/motion.tsx:
 * Strecke-Puls (PulseRing), Fortschritt/Vollgas (useFill) — and the Reduce Motion fallback.
 */
import { expect, test } from '@playwright/test'

import { column, moves, open, recordFromLoad, recorded, sample } from './helpers'

test('Strecke-Puls: the current step on Home breathes', async ({ page }) => {
  await open(page, '/home')
  const ring = page.getByTestId('pulse-ring')
  await expect(ring.first()).toBeAttached()
  expect(moves(await sample(ring, 'transform'))).toBe(true)
  expect(moves(await sample(ring, 'opacity'))).toBe(true)
})

test('Fortschritt: the Home ring arc fills up from empty', async ({ page }) => {
  await page.goto('/home')
  const arc = page.getByTestId('progress-ring-arc').locator('circle')
  await expect(arc.first()).toBeAttached()
  const offsets = (await sample(arc, 'stroke-dashoffset', 10, 120)).map((v) => parseFloat(v))
  const first = offsets[0]
  const last = offsets[offsets.length - 1]
  expect(last).toBeLessThan(first) // offset shrinks = arc grows
  // and it settles (no endless loop)
  await page.waitForTimeout(800)
  const settled = (await sample(arc, 'stroke-dashoffset', 3, 150)).map((v) => parseFloat(v))
  expect(new Set(settled).size).toBe(1)
})

test('Vollgas: Fortschritt bars grow from 0', async ({ page }) => {
  await recordFromLoad(page, 'progress-bar-fill', 'width', 1500)
  await open(page, '/progress', 2000)
  const frames = await recorded(page)
  expect(frames.length).toBeGreaterThan(5)
  // the widest bar (Gesamtfortschritt) must start narrower than it ends
  const last = frames[frames.length - 1].map(parseFloat)
  const widest = last.indexOf(Math.max(...last))
  const widths = column(frames, widest).map(parseFloat)
  expect(Math.min(...widths)).toBeLessThan(widths[widths.length - 1] * 0.5)
})

test.describe('Reduce Motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('no pulse rings', async ({ page }) => {
    await open(page, '/home')
    await expect(page.getByTestId('pulse-ring')).toHaveCount(0)
  })
})
