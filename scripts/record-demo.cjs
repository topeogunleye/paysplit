#!/usr/bin/env node
/**
 * Records the captioned PaySplit walkthrough (demo/paysplit-demo.mp4 was made with this).
 *
 * What it does: signs up a brand-new sandbox user via a disposable mail.tm inbox (to receive
 * the email code), passes KYC with Dojah sandbox data (BVN 22222222222, Chromium's fake camera),
 * then sets up salary, wallets, rules and a beneficiary, simulates a salary credit and tours the app.
 *
 * Needs: a build served with VITE_ENABLE_SANDBOX_TOOLS=true (for "Simulate salary"), e.g.
 *   VITE_ENABLE_SANDBOX_TOOLS=true npm run build && npx vite preview --port 4173
 *   npm run demo:record
 * Env: DEMO_BASE_URL (default http://localhost:4173), DEMO_OUT_DIR (default demo/recordings),
 *      DEMO_PASSWORD (default Demo#Split2026). Output is a .webm; convert with ffmpeg:
 *   ffmpeg -i demo/recordings/<file>.webm -c:v libx264 -pix_fmt yuv420p -crf 23 -movflags +faststart demo/paysplit-demo.mp4
 */
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const B = process.env.DEMO_BASE_URL ?? 'http://localhost:4173'
const VID = path.resolve(process.env.DEMO_OUT_DIR ?? 'demo/recordings')
const PASSWORD = process.env.DEMO_PASSWORD ?? 'Demo#Split2026'
const PACE = Number(process.env.DEMO_PACE ?? 2) // caption hold multiplier
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function mailbox() {
  const doms = await (await fetch('https://api.mail.tm/domains')).json()
  const address = `psdemo${Date.now()}@${doms['hydra:member'][0].domain}`
  const password = 'Demo' + Math.random().toString(36).slice(2) + '!9'
  await fetch('https://api.mail.tm/accounts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address, password }) })
  const { token } = await (await fetch('https://api.mail.tm/token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address, password }) })).json()
  return {
    address,
    async code() {
      for (let i = 0; i < 30; i++) {
        const m = (await (await fetch('https://api.mail.tm/messages', { headers: { Authorization: `Bearer ${token}` } })).json())['hydra:member']
        const hit = m.find((x) => /\b\d{6}\b/.test(x.intro))
        if (hit) return hit.intro.match(/\b(\d{6})\b/)[1]
        await sleep(2000)
      }
      throw new Error('no code')
    },
  }
}

;(async () => {
  const inbox = await mailbox()
  fs.mkdirSync(VID, { recursive: true })
  console.log('Demo account:', inbox.address, '/ password:', PASSWORD)
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: VID, size: { width: 1280, height: 800 } },
    permissions: ['camera', 'clipboard-read', 'clipboard-write'],
  })
  // Caption overlay that survives navigations.
  await ctx.addInitScript(() => {
    window.__cap = (text) => {
      let el = document.getElementById('__cap')
      if (!el) {
        el = document.createElement('div'); el.id = '__cap'
        el.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:99999;max-width:80%;background:rgba(16,24,40,.88);color:#fff;font:600 17px/1.4 Inter,system-ui,sans-serif;padding:10px 18px;border-radius:12px;text-align:center;pointer-events:none;box-shadow:0 6px 24px rgba(0,0,0,.25)'
        document.body.appendChild(el)
      }
      el.textContent = text; el.style.display = text ? 'block' : 'none'
    }
    window.addEventListener('DOMContentLoaded', () => { if (window.__lastCap) window.__cap(window.__lastCap) })
  })
  const page = await ctx.newPage()
  let current = ''
  const cap = async (t, hold = 2200) => { current = t; await page.evaluate((x) => { window.__lastCap = x; window.__cap(x) }, t).catch(() => {}); await sleep(hold * PACE) }
  page.on('load', () => page.evaluate((x) => { window.__lastCap = x; window.__cap && window.__cap(x) }, current).catch(() => {}))
  const type = (loc, text) => loc.pressSequentially(text, { delay: 45 })

  // ---- Sign up ----
  await page.goto(B + '/login')
  await cap('PaySplit splits your salary into savings wallets and transfers — automatically, every payday.', 3200)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await cap('Forms validate clearly and accessibly — errors are announced and tied to their fields.', 2600)
  await page.getByRole('link', { name: 'Create an account' }).click()
  await cap('Sign-up step 1: your details.', 1200)
  await type(page.getByLabel('First name'), 'Tolu')
  await type(page.getByLabel('Last name'), 'Adeyemi')
  await type(page.getByLabel('Email address'), inbox.address)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByLabel('6-digit code').waitFor()
  await cap('Step 2: a 6-digit code is emailed (real sandbox email) — with a resend countdown.', 1500)
  const code = await inbox.code()
  await type(page.getByLabel('6-digit code'), code)
  await page.getByRole('button', { name: 'Verify email' }).click()
  await page.getByLabel('Password', { exact: true }).waitFor()
  await cap('Step 3: a password, with requirements checked live as you type.', 800)
  await type(page.getByLabel('Password', { exact: true }), PASSWORD)
  await sleep(800)
  await type(page.getByLabel('Confirm password'), PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.getByRole('dialog').waitFor()
  await cap('Account created. Next: identity verification (KYC), which unlocks money movement.', 2600)
  await page.getByRole('button', { name: 'Continue to KYC' }).click()

  // ---- KYC ----
  await page.getByLabel('Mobile phone number').waitFor()
  await cap('KYC step 1 — country decides the verification path (Nigeria: BVN/NIN; elsewhere: ID upload).', 2400)
  await type(page.getByLabel('Mobile phone number'), '08031234567')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByLabel('BVN', { exact: true }).waitFor()
  await cap('Step 2 — BVN checked with the provider (Dojah sandbox) and matched to your name.', 1400)
  await type(page.getByLabel('BVN', { exact: true }), '22222222222')
  await page.getByRole('button', { name: 'Verify BVN' }).click()
  await page.getByRole('button', { name: 'Open camera' }).waitFor({ timeout: 30000 })
  await cap('Step 3 — liveness: a selfie from the camera (upload fallback if the camera is blocked).', 1600)
  await page.getByRole('button', { name: 'Open camera' }).click()
  await page.getByRole('button', { name: 'Take shot' }).waitFor()
  await sleep(1500)
  await page.getByRole('button', { name: 'Take shot' }).click()
  await sleep(800)
  await page.getByRole('button', { name: 'Verify my identity' }).click()
  await page.getByText('Identity approved').waitFor({ timeout: 40000 })
  await cap('Identity approved — a dedicated salary account is issued automatically.', 2600)
  await page.getByRole('link', { name: 'Go to dashboard' }).click()
  await page.waitForLoadState('networkidle')
  await cap('The dashboard guides setup with a checklist until everything is in place.', 2800)

  // ---- Salary ----
  await page.getByRole('link', { name: 'Add your salary & payday' }).click()
  await cap('Tell PaySplit your expected salary and payday.', 1000)
  await type(page.getByLabel('Employer'), 'Talent Nation')
  await type(page.getByRole('textbox', { name: 'Monthly salary (after tax)' }), '600000')
  await page.getByLabel('Payday').selectOption('28')
  await page.getByRole('button', { name: 'Save salary details' }).click()
  await page.getByText('Salary details saved').waitFor()
  await sleep(1000)

  // ---- Wallet + rule ----
  await page.getByRole('link', { name: 'Wallets' }).first().click()
  await page.getByRole('button', { name: 'New wallet' }).click()
  await cap('Create a goal wallet with an optional target.', 900)
  const wd = page.getByRole('dialog')
  await type(wd.getByLabel('Wallet name'), 'Emergency fund')
  await wd.getByLabel('Category').selectOption({ label: 'Emergency' })
  await type(wd.getByRole('textbox', { name: /Target amount/ }), '1500000')
  await cap('“Save & create split rule” goes straight into a rule for this wallet.', 1800)
  await wd.getByRole('button', { name: 'Save & create split rule' }).click()
  const rd = page.getByRole('dialog')
  await rd.getByLabel('Rule name').waitFor(); await page.waitForLoadState('networkidle')
  await cap('Rules allocate by percentage or fixed amount — with a live preview.', 900)
  await type(rd.getByRole('textbox', { name: 'Percentage' }), '10')
  await sleep(1800)
  await rd.getByRole('button', { name: 'Activate split rule' }).click()
  await page.getByText('Split rule activated').waitFor()
  await sleep(1200)

  // ---- Over-allocation demo with a second wallet ----
  await page.getByRole('link', { name: 'Wallets' }).first().click()
  await page.getByRole('button', { name: 'New wallet' }).click()
  const wd2 = page.getByRole('dialog')
  await type(wd2.getByLabel('Wallet name'), 'House rent')
  await wd2.getByLabel('Category').selectOption({ label: 'Rent & Housing' })
  await wd2.getByText('blue').click({ force: true })
  await wd2.getByRole('button', { name: 'Save & create split rule' }).click()
  const rd2 = page.getByRole('dialog')
  await rd2.getByLabel('Rule name').waitFor(); await page.waitForLoadState('networkidle')
  await rd2.getByText('Fixed amount (₦)').click()
  await cap('Rules can never over-allocate the salary — caught in the form, before any request.', 600)
  await type(rd2.getByRole('textbox', { name: 'Amount' }), '700000')
  await rd2.getByRole('button', { name: 'Activate split rule' }).click()
  await sleep(3200)
  await rd2.getByRole('textbox', { name: 'Amount' }).fill('')
  await type(rd2.getByRole('textbox', { name: 'Amount' }), '200000')
  await cap('Fix the amount and the preview shows what stays in the salary account.', 2200)
  await rd2.getByRole('button', { name: 'Activate split rule' }).click()
  await page.getByText('Split rule activated').waitFor()

  // ---- Beneficiary ----
  await page.getByRole('link', { name: 'Beneficiaries' }).first().click()
  await page.getByRole('button', { name: 'Add beneficiary' }).first().click()
  const bd = page.getByRole('dialog')
  await cap('Add a beneficiary: searchable bank list, and the account name resolves on the 10th digit.', 900)
  const bank = bd.getByRole('combobox', { name: 'Bank' })
  await bank.click(); await type(bank, 'access')
  await sleep(700); await page.keyboard.press('Enter')
  await type(bd.getByLabel('Account number'), '1234567890')
  await bd.getByText('Ahamad Musa').waitFor({ timeout: 20000 })
  await sleep(1500)
  await bd.getByLabel('Category').selectOption({ label: 'Family Support' })
  await type(bd.getByLabel(/Narration/), 'Monthly upkeep')
  await bd.getByRole('button', { name: 'Save & create split rule' }).click()
  const rd3 = page.getByRole('dialog')
  await rd3.getByLabel('Rule name').waitFor(); await page.waitForLoadState('networkidle')
  await rd3.getByText('Fixed amount (₦)').click()
  await type(rd3.getByRole('textbox', { name: 'Amount' }), '100000')
  await sleep(1200)
  await rd3.getByRole('button', { name: 'Activate split rule' }).click()
  await page.getByText('Split rule activated').waitFor()
  await sleep(800)
  await cap('Rules run in priority order. Pause/resume is instant; the allocation bar shows the split.', 3400)

  // ---- Payday ----
  await page.getByRole('link', { name: 'Dashboard' }).first().click()
  await page.waitForLoadState('networkidle')
  await cap('Payday: simulate a ₦600,000 salary arriving (sandbox).', 1400)
  await page.getByRole('button', { name: 'Simulate salary' }).click()
  await sleep(800)
  await page.getByRole('dialog').getByRole('button', { name: 'Send test salary' }).click()
  await page.getByText(/split automatically/).waitFor({ timeout: 40000 })
  await cap('Salary received and split automatically by your rules.', 1200)
  await page.getByRole('button', { name: 'View split' }).click({ force: true })
  await page.waitForLoadState('networkidle')
  await cap('Every split run is recorded: amounts, fees, and each movement.', 3000)

  // ---- Dashboard ----
  await page.getByRole('link', { name: 'Dashboard' }).first().click()
  await page.waitForLoadState('networkidle'); await sleep(1200)
  await cap('Dashboard: balance, allocation, wallets, next split, recent activity and cash flow.', 2600)
  await page.mouse.wheel(0, 700); await sleep(2200); await page.mouse.wheel(0, -700)

  // ---- Transactions ----
  await page.getByRole('link', { name: 'Transactions' }).first().click()
  await page.waitForLoadState('networkidle')
  await cap('Full history with filters kept in the URL, CSV statement export and printable PDF.', 2200)
  await page.getByRole('radio', { name: 'Beneficiary' }).click(); await sleep(1500)
  await page.locator('main ul a').first().click(); await page.waitForLoadState('networkidle')
  await cap('Each transaction has a receipt you can download.', 2600)

  // ---- Wallet detail ----
  await page.getByRole('link', { name: 'Wallets' }).first().click()
  await page.getByRole('link', { name: /Emergency fund/ }).click(); await page.waitForLoadState('networkidle')
  await cap('Wallets show target progress and their linked rule, which you can reconfigure in place.', 2400)
  await page.getByRole('button', { name: 'Move to salary account' }).click()
  await type(page.getByRole('dialog').getByRole('textbox', { name: 'Amount' }), '10000')
  await page.getByRole('dialog').getByRole('button', { name: 'Move money' }).click()
  await page.getByText(/moved to your salary account/).waitFor()
  await sleep(1500)

  // ---- Notifications & settings ----
  await page.getByRole('link', { name: /^Notifications/ }).first().click(); await page.waitForLoadState('networkidle')
  await cap('Notifications for salary, splits, transfers and verification — each links to the details.', 2800)
  await page.getByRole('link', { name: 'Settings' }).first().click(); await page.waitForLoadState('networkidle')
  await cap('Settings: profile, salary, security and notification preferences.', 1500)
  await page.getByRole('tab', { name: 'Notifications' }).click(); await sleep(1800)

  // ---- Keyboard & mobile ----
  await page.getByRole('link', { name: 'Split rules' }).first().click(); await page.waitForLoadState('networkidle')
  await cap('Fully keyboard operable with visible focus (WCAG 2.2 AA, axe-tested on every screen).', 500)
  for (let i = 0; i < 9; i++) { await page.keyboard.press('Tab'); await sleep(350) }
  await page.setViewportSize({ width: 390, height: 800 }); await sleep(800)
  await cap('Responsive down to phone widths.', 1800)
  await page.getByRole('button', { name: 'Open menu' }).click(); await sleep(1800)
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1280, height: 800 })
  await cap('PaySplit — built with React, TypeScript, TanStack Query and Tailwind, against the provided API.', 3500)
  await ctx.close(); await browser.close()
  console.log('video saved in', VID, fs.readdirSync(VID))
})().catch((e) => { console.error('FAIL', e); process.exit(1) })
