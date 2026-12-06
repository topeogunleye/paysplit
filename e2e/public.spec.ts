import { expect, test } from '@playwright/test'
import { expectNoA11yViolations, settle } from './helpers.ts'

for (const path of ['/', '/login', '/signup', '/forgot-password', '/admin/login']) {
  test(`${path} has no WCAG 2.2 AA violations`, async ({ page }) => {
    await page.goto(path)
    await settle(page)
    await expectNoA11yViolations(page)
  })
}

test('empty sign-in shows field errors and focuses the first invalid field', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByLabel('Email address')).toBeFocused()
  await expect(page.getByLabel('Email address')).toHaveAttribute('aria-invalid', 'true')
  await expectNoA11yViolations(page)
})

test('signed-out visitors are sent to sign in, keeping where they were going', async ({ page }) => {
  await page.goto('/rules')
  await expect(page).toHaveURL(/\/login\?next=%2Frules/)
})

test('unknown routes show a not-found page', async ({ page }) => {
  await page.goto('/definitely-not-a-page')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})
