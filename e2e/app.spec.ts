import { expect, test } from '@playwright/test'
import { expectNoA11yViolations, hasAccount, NO_ACCOUNT_REASON, settle, signIn } from './helpers.ts'

// Read-only checks against a signed-in, KYC-approved sandbox account. Nothing here moves money.
test.describe('signed in', () => {
  test.skip(!hasAccount, NO_ACCOUNT_REASON)
  test.beforeEach(async ({ page }) => signIn(page))

  const routes = [
    '/',
    '/rules',
    '/destinations',
    '/wallets',
    '/beneficiaries',
    '/transactions',
    '/notifications',
    '/settings',
    '/settings?tab=salary',
    '/settings?tab=security',
    '/settings?tab=notifications',
    '/account',
    '/kyc',
  ]

  test('every screen has no WCAG 2.2 AA violations', async ({ page }) => {
    for (const route of routes) {
      await test.step(route, async () => {
        await page.goto(route)
        await settle(page)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await expectNoA11yViolations(page)
      })
    }
  })

  test('detail pages and dialogs have no WCAG 2.2 AA violations', async ({ page }) => {
    for (const [list, label] of [
      ['/wallets', 'wallet detail'],
      ['/beneficiaries', 'beneficiary detail'],
      ['/transactions', 'transaction detail'],
    ] as const) {
      await test.step(label, async () => {
        await page.goto(list)
        await settle(page)
        const first = page.locator('main ul a, main table a').first()
        if ((await first.count()) === 0) return // empty account: nothing to open
        await first.click()
        await settle(page)
        await expectNoA11yViolations(page)
      })
    }
    await test.step('rule dialog', async () => {
      await page.goto('/rules')
      await settle(page)
      await page.getByRole('button', { name: 'New rule' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await settle(page)
      await expectNoA11yViolations(page)
    })
  })

  test('the rule builder blocks over-allocation before sending anything', async ({ page }) => {
    await page.goto('/rules')
    await settle(page)
    let ruleCreated = false
    page.on('request', (r) => {
      if (r.method() === 'POST' && /\/split-rules\/?$/.test(new URL(r.url()).pathname)) ruleCreated = true
    })
    await page.getByRole('button', { name: 'New rule' }).click()
    const dialog = page.getByRole('dialog')
    await settle(page)
    await dialog.getByLabel('Rule name').fill('E2E over-allocation check')
    await dialog.getByText('Fixed amount (₦)').click()
    await dialog.getByRole('textbox', { name: 'Amount' }).fill('999999999')
    await dialog.getByRole('button', { name: 'Activate split rule' }).click()
    await expect(dialog.getByRole('textbox', { name: 'Amount' })).toHaveAttribute('aria-invalid', 'true')
    // Focus moves to the first invalid field so keyboard and screen-reader users land on the problem.
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('aria-invalid'))).toBe('true')
    expect(ruleCreated).toBe(false)
    await page.keyboard.press('Escape')
  })

  test('phone width: no horizontal overflow and the menu opens', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    for (const route of ['/', '/rules', '/destinations', '/wallets', '/transactions', '/settings']) {
      await test.step(route, async () => {
        await page.goto(route)
        await settle(page)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        expect(overflow, `horizontal overflow on ${route}`).toBeLessThanOrEqual(0)
      })
    }
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expectNoA11yViolations(page)
  })
})
