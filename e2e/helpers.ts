import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

export const E2E_EMAIL = process.env.E2E_EMAIL
export const E2E_PASSWORD = process.env.E2E_PASSWORD
export const hasAccount = Boolean(E2E_EMAIL && E2E_PASSWORD)
export const NO_ACCOUNT_REASON =
  'Set E2E_EMAIL and E2E_PASSWORD to a KYC-approved sandbox account to run signed-in checks.'

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/** Fails with a readable list of WCAG 2.2 AA violations, if any. */
export async function expectNoA11yViolations(page: Page) {
  // @axe-core/playwright bundles its own playwright-core types; the runtime Page is compatible.
  const { violations } = await new AxeBuilder({ page: page as never }).withTags(WCAG_TAGS).analyze()
  const summary = violations.map(
    (v) => `${v.id} (${v.impact}) ×${v.nodes.length}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`,
  )
  expect(summary, 'axe WCAG 2.2 AA violations').toEqual([])
}

export async function settle(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(400) // let entrance transitions finish before scanning
}

export async function signIn(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Email address').fill(E2E_EMAIL!)
  await page.getByLabel('Password', { exact: true }).fill(E2E_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL((url) => url.pathname === '/')
}
