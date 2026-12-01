/**
 * Signed-in student journeys. Nothing here writes to the database: the booking
 * request is never sent.
 */
import { expect, test } from '@playwright/test'

import { open, trackErrors, visibleText } from './helpers'

test('tab bar reaches every main screen', async ({ page }) => {
  const errors = trackErrors(page)
  await open(page, '/home')
  for (const [tab, path, heading] of [
    ['Theorie', '/theory', 'Deine 14 Pflichtthemen'],
    ['Termine', '/schedule', 'Deine Fahr- & Theoriestunden'],
    ['Fortschritt', '/progress', 'Dein Fahrplan'],
    ['Profil', '/profile', 'KONTO'],
    ['Start', '/home', 'Willkommen zurück'],
  ] as const) {
    await page.getByRole('tab', { name: tab }).or(page.getByRole('link', { name: tab })).first().click()
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(page.getByText(heading, { exact: true }).first()).toBeVisible()
  }
  errors.assertNone()
})

test('home quick access opens Prüfungen, Dokumente and Chat', async ({ page }) => {
  const errors = trackErrors(page)
  for (const [tile, path, check] of [
    ['Prüfungen', '/exams', 'VORAUSSETZUNGEN'],
    ['Dokumente', '/documents', 'Dokumente'],
    ['Nachrichten', '/chat', 'Fahrschule Abgefahrn'],
  ] as const) {
    await open(page, '/home', 800)
    await page.getByText(tile, { exact: true }).last().click()
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(visibleText(page, check)).toBeVisible()
  }
  errors.assertNone()
})

test('theory topic → detail, no quiz anywhere', async ({ page }) => {
  await open(page, '/theory')
  await page.getByText('Verkehrszeichen & Einrichtungen', { exact: false }).first().click()
  await expect(page).toHaveURL(/\/theory\/[0-9a-f-]+$/)
  await expect(page.getByText(/Worum geht/)).toBeVisible()
  await expect(page.getByText(/Quiz/)).toHaveCount(0)
  for (const path of ['/home', '/progress']) {
    await open(page, path)
    await expect(page.getByText(/Quiz|Liga|Abzeichen/)).toHaveCount(0)
  }
})

test('appointment: list → detail with route and cancel action (not sent)', async ({ page }) => {
  await open(page, '/schedule')
  test.skip(await page.getByText('Keine anstehenden Termine').isVisible(), 'no upcoming appointment for this account')
  await visibleText(page, 'Fahrstunde').click()
  await expect(page).toHaveURL(/\/appointment\//)
  await expect(page.getByText('FAHRLEHRER')).toBeVisible()
  await expect(page.getByText('Route öffnen')).toBeVisible()
  await page.getByRole('button', { name: 'Termin absagen' }).click()
  await expect(page.getByRole('dialog').or(page.getByText(/absagen\?/)).first()).toBeVisible()
})

test('booking form opens and offers the lesson types (request is not sent)', async ({ page }) => {
  await open(page, '/booking')
  await expect(page.getByText('Art des Termins')).toBeVisible()
  await expect(page.getByText('Fahrstunde', { exact: true })).toBeVisible()
  await expect(page.getByText('Datum', { exact: true })).toBeVisible()
  await expect(page.getByText('Uhrzeit', { exact: true })).toBeVisible()
})

test('profile: language and logout sheets open and close without changes', async ({ page }) => {
  await open(page, '/profile')
  await page.getByText('Sprache', { exact: true }).click()
  await expect(page.getByText('English')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByText('Abmelden', { exact: true }).click()
  await expect(page.getByText(/wirklich abmelden|Abmelden\?/i)).toBeVisible()
})

test('theory detail keeps long German titles unbroken', async ({ page }) => {
  await open(page, '/theory')
  await page.getByText('Vorfahrt & Verkehrsregelungen').first().click()
  await expect(page).toHaveURL(/\/theory\//)
  const title = page.getByText('Vorfahrt & Verkehrsregelungen', { exact: true }).last()
  const lines = await title.evaluate((el) => {
    const r = document.createRange()
    r.selectNodeContents(el)
    return new Set(Array.from(r.getClientRects()).map((c) => Math.round(c.top))).size
  })
  // "Vorfahrt &" + "Verkehrsregelungen" — never a third line from a split word
  expect(lines).toBeLessThanOrEqual(2)
})
