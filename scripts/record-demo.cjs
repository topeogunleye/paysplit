#!/usr/bin/env node
/**
 * Records the captioned PaySplit walkthrough against the redesigned Figma UI
 * and converts the output directly to demo/paysplit-demo.mp4 via ffmpeg.
 *
 * Flows covered:
 *   Landing (/) -> Login modal validation -> Signup (mail.tm OTP + password checklist)
 *   -> Welcome modal -> KYC (BVN 22222222222 + fake camera liveness)
 *   -> Profile & Setting (Salary setup) -> Destinations (Wallets + Priority Split Rule +
 *      over-allocation guard + Beneficiaries bank lookup) -> Simulate salary & Split Run
 *   -> Dashboard cash flow & partition charts -> Transactions + Receipt modal
 *   -> Wallet Detail + Move money -> Notifications -> Profile quick popover & mobile drawer
 *   -> Keyboard focus navigation -> Admin Portal (/admin/login) preview.
 *
 * Usage:
 *   npm run demo:record
 *   DEMO_BASE_URL=http://localhost:4173 npm run demo:record
 *   npm run demo:transcode   # re-encode latest .webm in demo/recordings to .mp4
 *
 * Env:
 *   DEMO_BASE_URL      Target app URL (default https://paysplit-web.vercel.app)
 *   DEMO_OUT_DIR       Raw .webm directory (default demo/recordings)
 *   DEMO_MP4           Output .mp4 path (default demo/paysplit-demo.mp4)
 *   DEMO_PASSWORD      Password used for fresh sandbox user (default Demo#Split2026)
 *   DEMO_PACE          Caption hold multiplier (default 2)
 *   DEMO_HEADLESS      Set "0" or "false" to watch Chrome interactively
 *   DEMO_NO_MP4        Set "1" to skip ffmpeg .mp4 conversion
 *   DEMO_ADMIN_EMAIL / DEMO_ADMIN_PASSWORD  Optional sandbox admin creds to sign into /admin
 */
const { chromium } = require('playwright')
const { execFileSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const B = (process.env.DEMO_BASE_URL ?? 'https://paysplit-web.vercel.app').replace(/\/$/, '')
const VID = path.resolve(process.env.DEMO_OUT_DIR ?? 'demo/recordings')
const MP4 = path.resolve(process.env.DEMO_MP4 ?? 'demo/paysplit-demo.mp4')
const PASSWORD = process.env.DEMO_PASSWORD ?? 'Demo#Split2026'
const PACE = Number(process.env.DEMO_PACE ?? 2)
const HEADLESS = process.env.DEMO_HEADLESS !== '0' && process.env.DEMO_HEADLESS !== 'false'
const ADMIN_EMAIL = process.env.DEMO_ADMIN_EMAIL
const ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function findFiles(dir, match, depth = 3) {
  if (depth < 0 || !fs.existsSync(dir)) return []
  const hits = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) hits.push(...findFiles(full, match, depth - 1))
    else if (match(entry.name)) hits.push(full)
  }
  return hits
}

function resolveFfmpeg() {
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) return process.env.FFMPEG_PATH
  let ok = false
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' })
    return 'ffmpeg'
  } catch {
    for (const pkg of ['ffmpeg-static', '@ffmpeg-installer/win32-x64']) {
      let ok = false
  try {
        const mod = require(pkg)
        const bin = typeof mod === 'string' ? mod : mod?.path
        if (bin && fs.existsSync(bin)) return bin
      } catch {
        // optional package not installed
      }
    }
    if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
      const candidates = [
        path.join(process.env.LOCALAPPDATA, 'ffmpeg', 'ffmpeg.exe'),
        path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links', 'ffmpeg.exe'),
      ]
      for (const c of candidates) {
        if (fs.existsSync(c)) return c
      }
      const pkgRoot = path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Packages')
      const found = findFiles(pkgRoot, (n) => n.toLowerCase() === 'ffmpeg.exe', 4)
      if (found.length) return found[0]
    }
  }
  return null
}

function transcodeToMp4(webmPath, mp4Path) {
  const ffmpeg = resolveFfmpeg()
  if (!ffmpeg) {
    console.warn('ffmpeg not found on PATH or WinGet packages; kept raw recording:', webmPath)
    return false
  }
  fs.mkdirSync(path.dirname(mp4Path), { recursive: true })
  console.log('Transcoding to MP4 with ffmpeg...')
  execFileSync(
    ffmpeg,
    ['-y', '-i', webmPath, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-movflags', '+faststart', mp4Path],
    { stdio: 'inherit' },
  )
  console.log('Updated demo MP4:', mp4Path, `(${(fs.statSync(mp4Path).size / 1024 / 1024).toFixed(2)} MB)`)
  return true
}

function latestWebm(dir) {
  if (!fs.existsSync(dir)) return null
  const files = fs.readdirSync(dir)
    .filter((f) => f.endsWith('.webm'))
    .map((f) => ({ p: path.join(dir, f), m: fs.statSync(path.join(dir, f)).mtimeMs }))
    .sort((a, b) => b.m - a.m)
  return files[0]?.p ?? null
}

async function launchBrowser() {
  const args = [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
  ]
  const bundled = chromium.executablePath()
  if (fs.existsSync(bundled)) {
    return chromium.launch({ headless: HEADLESS, args })
  }
  for (const channel of ['chrome', 'msedge']) {
    let ok = false
  try {
      return await chromium.launch({ channel, headless: HEADLESS, args })
    } catch {
      // try next installed browser channel
    }
  }
  throw new Error('No Chromium, Chrome, or Edge browser available for Playwright.')
}

async function mailbox() {
  const doms = await (await fetch('https://api.mail.tm/domains')).json()
  const domain = doms['hydra:member']?.[0]?.domain
  if (!domain) throw new Error('mail.tm returned no domains')
  const address = `psdemo${Date.now()}@${domain}`
  const password = 'Demo' + Math.random().toString(36).slice(2) + '!9'
  await fetch('https://api.mail.tm/accounts', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ address, password }),
  })
  const { token } = await (await fetch('https://api.mail.tm/token', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ address, password }),
  })).json()
  return {
    address,
    async code() {
      for (let i = 0; i < 30; i++) {
        const m = (await (await fetch('https://api.mail.tm/messages', {
          headers: { Authorization: `Bearer ${token}` },
        })).json())['hydra:member'] ?? []
        const hit = m.find((x) => /\b\d{6}\b/.test(x.intro ?? ''))
        if (hit) return hit.intro.match(/\b(\d{6})\b/)[1]
        await sleep(2000)
      }
      throw new Error('Timed out waiting for 6-digit verification code from mail.tm')
    },
  }
}

async function main() {
  if (process.argv.includes('--transcode-only')) {
    const src = latestWebm(VID)
    if (!src) throw new Error(`No .webm recordings found in ${VID}`)
    if (!transcodeToMp4(src, MP4)) process.exit(1)
    return
  }

  console.log('Recording PaySplit demo against:', B)
  const inbox = await mailbox()
  fs.mkdirSync(VID, { recursive: true })
  console.log('Demo sandbox account:', inbox.address, '/ password:', PASSWORD)

  const browser = await launchBrowser()
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: VID, size: { width: 1280, height: 800 } },
    permissions: ['camera', 'clipboard-read', 'clipboard-write'],
  })

  // Persistent caption overlay synced across SPA navigations and reloads.
  await ctx.addInitScript(() => {
    window.__cap = (text) => {
      let el = document.getElementById('__cap')
      if (!el) {
        el = document.createElement('div')
        el.id = '__cap'
        el.style.cssText = [
          'position:fixed',
          'left:50%',
          'bottom:22px',
          'transform:translateX(-50%)',
          'z-index:99999',
          'max-width:82%',
          'background:rgba(9,19,29,.92)',
          'border:1px solid rgba(51,167,245,.45)',
          'color:#fff',
          'font:600 16px/1.4 Inter,system-ui,sans-serif',
          'padding:10px 18px',
          'border-radius:12px',
          'text-align:center',
          'pointer-events:none',
          'box-shadow:0 8px 28px rgba(0,0,0,.35)',
        ].join(';')
        document.body.appendChild(el)
      }
      el.textContent = text
      el.style.display = text ? 'block' : 'none'
    }
    window.addEventListener('DOMContentLoaded', () => {
      if (window.__lastCap) window.__cap(window.__lastCap)
    })
  })

  const page = await ctx.newPage()
  page.setDefaultTimeout(30000)
  page.setDefaultNavigationTimeout(45000)
  const topBar = page.locator('header.sticky')
  const mainNav = topBar.getByRole('navigation', { name: 'Main' })
  let current = ''
  const cap = async (text, hold = 1800) => {
    current = text
    await page.evaluate((x) => { window.__lastCap = x; window.__cap && window.__cap(x) }, text).catch(() => {})
    await sleep(hold * PACE)
  }
  page.on('load', () => {
    page.evaluate((x) => { window.__lastCap = x; window.__cap && window.__cap(x) }, current).catch(() => {})
  })
  const type = (loc, text) => loc.pressSequentially(text, { delay: 45 })

  let ok = false
  try {
    // ---- 1. Landing Page -> Login modal -> Signup ----
    await page.goto(B + '/', { waitUntil: 'domcontentloaded' })
    await page.getByRole('heading', { level: 1 }).waitFor()
    await cap('PaySplit automates salary partitions into savings wallets and transfers — built on our Figma design system.', 2200)
    await page.mouse.wheel(0, 260)
    await sleep(900)
    await page.mouse.wheel(0, -260)

    await page.locator('header').getByRole('link', { name: /Login/ }).click()
    await page.getByRole('button', { name: 'Sign in' }).waitFor()
    await cap('Accessible WCAG 2.2 AA auth modals validate clearly and focus the first invalid field.', 1100)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await sleep(1100)
    await page.getByRole('link', { name: 'Create One' }).click()

    await cap('Sign-up Step 1: enter your details to receive a live verification code.', 900)
    await type(page.getByLabel('First Name'), 'Tolu')
    await type(page.getByLabel('Last Name'), 'Adeyemi')
    await type(page.getByLabel('Email address'), inbox.address)
    await page.getByRole('button', { name: 'Confirm' }).click()

    const otpInput = page.getByLabel('6-digit code')
    await otpInput.waitFor({ timeout: 25000 })
    await cap('Step 2: real sandbox email arrives with a 6-digit OTP code.', 1000)
    const code = await inbox.code()
    await otpInput.click()
    await type(otpInput, code)
    await page.getByRole('button', { name: 'Verify email' }).click()

    await page.getByLabel('Password', { exact: true }).waitFor()
    await cap('Step 3: password rules validate live as you type.', 700)
    await type(page.getByLabel('Password', { exact: true }), PASSWORD)
    await sleep(700)
    await type(page.getByLabel('Confirm password'), PASSWORD)
    await page.getByRole('button', { name: 'Create account' }).click()

    // ---- 2. Welcome Modal & KYC ----
    const welcomeDlg = page.getByRole('dialog')
    await welcomeDlg.waitFor({ timeout: 30000 })
    await cap('Welcome to PaySplit! Complete KYC to unlock automated salary splitting and your account number.', 1800)
    await welcomeDlg.getByRole('button', { name: 'Continue to KYC' }).click()

    await page.getByLabel('Mobile phone number').waitFor()
    await cap('KYC Step 1: Nigeria selects BVN/NIN & liveness verification; international routes upload ID.', 1400)
    await type(page.getByLabel('Mobile phone number'), '08031234567')
    await page.getByRole('button', { name: 'Continue' }).click()

    await page.getByLabel('BVN', { exact: true }).waitFor()
    await cap('KYC Step 2: Dojah sandbox BVN check matches your legal identity.', 1000)
    await type(page.getByLabel('BVN', { exact: true }), '22222222222')
    await page.getByRole('button', { name: 'Verify BVN' }).click()

    await page.getByRole('button', { name: 'Open camera' }).waitFor({ timeout: 35000 })
    await cap('KYC Step 3: biometric liveness capture via camera (with upload fallback).', 1100)
    await page.getByRole('button', { name: 'Open camera' }).click()
    await page.getByRole('button', { name: 'Take shot' }).waitFor()
    await sleep(1400)
    await page.getByRole('button', { name: 'Take shot' }).click()
    await sleep(700)
    await page.getByRole('button', { name: 'Verify my identity' }).click()

    await page.getByRole('heading', { name: /Identity Approved/i }).waitFor({ timeout: 45000 })
    await cap('Identity Approved — a dedicated salary account number is provisioned automatically.', 1800)
    await page.getByRole('link', { name: 'Continue to Dashboard' }).click()

    // ---- 3. Dashboard & Salary Setup ----
    await page.getByRole('heading', { name: /Good /i }).waitFor({ timeout: 30000 })
    await cap('Dashboard: dark hero banner, stacked notifications, KPI cards, and guided setup banner.', 1800)

    await page.getByRole('link', { name: /Finish Setup|Complete Onboarding/ }).click()
    await page.getByLabel('Employer').waitFor()
    await cap('Profile & Setting: set your employer, monthly salary baseline, and payday.', 900)
    await type(page.getByLabel('Employer'), 'Talent Nation')
    await type(page.getByLabel('Monthly Salary Amount'), '600000')
    await page.getByLabel('Expected Payday Day of Month').selectOption('28')
    await page.getByRole('button', { name: 'Save salary details' }).click()
    await page.getByText('Salary details saved').waitFor({ timeout: 20000 })
    await sleep(900)

    // ---- 4. Destinations: Wallets + Split Rule ----
    await mainNav.getByRole('link', { name: 'Destination' }).click()
    await page.getByRole('button', { name: 'Create Wallet' }).first().click()
    const wd1 = page.getByRole('dialog')
    await cap('Destinations -> Wallets: create a goal wallet and jump directly into its split rule.', 800)
    await type(wd1.getByLabel('Wallet name'), 'Emergency fund')
    await wd1.getByLabel('Category').selectOption({ label: 'Emergency' })
    await type(wd1.getByLabel(/Target amount/), '1500000')
    await wd1.getByRole('button', { name: 'Save & create split rule' }).click()

    const rd1 = page.getByRole('dialog')
    await rd1.getByLabel('Rule name').waitFor()
    await rd1.getByRole('textbox', { name: 'Percentage' }).waitFor()
    await cap('Percentage or fixed rules update a live preview against your monthly salary.', 900)
    await type(rd1.getByRole('textbox', { name: 'Percentage' }), '10')
    await sleep(1400)
    await rd1.getByRole('button', { name: 'Activate split rule' }).click()
    await page.getByText('Split rule activated').waitFor({ timeout: 20000 })
    await sleep(900)

    // ---- 5. Over-Allocation Client Validation Demo ----
    await mainNav.getByRole('link', { name: 'Destination' }).click()
    await page.getByRole('button', { name: 'Create Wallet' }).first().click()
    const wd2 = page.getByRole('dialog')
    await type(wd2.getByLabel('Wallet name'), 'House rent')
    await wd2.getByLabel('Category').selectOption({ label: 'Rent & Housing' })
    await wd2.locator('label', { hasText: 'blue' }).click()
    await wd2.getByRole('button', { name: 'Save & create split rule' }).click()

    const rd2 = page.getByRole('dialog')
    await rd2.getByLabel('Rule name').waitFor()
    await rd2.getByText('Fixed amount (₦)').waitFor()
    await rd2.getByText('Fixed amount (₦)').click()
    await cap('Over-allocation protection blocks rules exceeding remaining salary before any network call.', 700)
    await type(rd2.getByRole('textbox', { name: 'Amount' }), '700000')
    await rd2.getByRole('button', { name: 'Activate split rule' }).click()
    await sleep(2400)
    await rd2.getByRole('textbox', { name: 'Amount' }).fill('')
    await type(rd2.getByRole('textbox', { name: 'Amount' }), '200000')
    await cap('Within budget: preview shows exact remaining balance in your salary account.', 1500)
    await rd2.getByRole('button', { name: 'Activate split rule' }).click()
    await page.getByText('Split rule activated').waitFor({ timeout: 20000 })
    await sleep(900)

    // ---- 6. Destinations: Beneficiary + Bank Account Resolution ----
    await mainNav.getByRole('link', { name: 'Destination' }).click()
    await page.getByRole('radio', { name: 'Beneficiary' }).click()
    await page.getByRole('button', { name: 'Add beneficiary' }).first().click()
    const bd = page.getByRole('dialog')
    await cap('Beneficiary lookup resolves account owner names automatically on the 10th digit.', 900)
    const bank = bd.getByRole('combobox', { name: 'Bank' })
    await bank.click()
    await type(bank, 'access')
    await sleep(700)
    await page.keyboard.press('Enter')
    await type(bd.getByLabel('Account number'), '1234567890')
    await bd.locator('button:has-text("Save & create split rule"):not([disabled])').waitFor({ timeout: 25000 })
    await sleep(1200)
    await bd.getByLabel('Category').selectOption({ label: 'Family Support' })
    await type(bd.getByLabel(/Narration/), 'Monthly upkeep')
    await bd.getByRole('button', { name: 'Save & create split rule' }).click()

    const rd3 = page.getByRole('dialog')
    await rd3.getByLabel('Rule name').waitFor()
    await rd3.getByText('Fixed amount (₦)').waitFor()
    await rd3.getByText('Fixed amount (₦)').click()
    await type(rd3.getByRole('textbox', { name: 'Amount' }), '100000')
    await sleep(1000)
    await rd3.getByRole('button', { name: 'Activate split rule' }).click()
    await page.getByText('Split rule activated').waitFor({ timeout: 20000 })
    await cap('Split Rules: segmented allocation bar, Spend Account Remainder, and priority rules table.', 2000)

    // ---- 7. Payday Simulation & Dashboard Charts ----
    await mainNav.getByRole('link', { name: 'Dashboard' }).click()
    const simBtn = page.getByRole('button', { name: 'Simulate salary' })
    await simBtn.waitFor({ timeout: 30000 })
    await cap('Payday: trigger a sandbox ₦600,000 salary credit to watch priority splits execute.', 1000)
    await simBtn.click()
    await sleep(700)
    await page.getByRole('dialog').getByRole('button', { name: 'Send test salary' }).click()
    await page.getByText(/split automatically/i).waitFor({ timeout: 45000 })
    await cap('Salary received and split across your wallets and beneficiary automatically.', 900)
    await page.getByRole('button', { name: 'View split' }).click({ force: true })
    await page.getByRole('heading', { name: /Automatic split|Manual split/i }).waitFor({ timeout: 25000 })
    await cap('Split Run Detail: full movement breakdown, transfer fees, and timestamps.', 2000)

    await mainNav.getByRole('link', { name: 'Dashboard' }).click()
    await page.getByRole('heading', { name: /Good /i }).waitFor({ timeout: 25000 })
    await sleep(800)
    await cap('Dashboard: Cash Flow bar chart, Partition donut, Recent Activity table, and Wallet cards.', 1300)
    await page.mouse.wheel(0, 560)
    await sleep(2000)
    await page.mouse.wheel(0, -560)

    // ---- 8. Transactions & Receipt Modal ----
    await mainNav.getByRole('link', { name: 'Transactions' }).click()
    await page.getByRole('heading', { level: 1, name: 'Transactions' }).waitFor()
    await sleep(800)
    await cap('Transactions: URL-synced filters, CSV statement export, PDF print, and receipt modal.', 1400)
    await page.getByRole('radio', { name: 'Beneficiary' }).click()
    await sleep(1200)
    const firstRow = page.locator('main tbody tr').first()
    await firstRow.waitFor({ timeout: 20000 }).catch(() => {})
    if (await firstRow.count()) {
      await firstRow.click()
      await page.getByRole('dialog').getByText('Settlement Reference').waitFor({ timeout: 15000 })
      await cap('Transaction Details receipt modal with settlement reference copy & full receipt page link.', 1800)
      await page.keyboard.press('Escape')
      await sleep(600)
    }

    // ---- 9. Wallet Detail & Move to Salary Account ----
    await mainNav.getByRole('link', { name: 'Destination' }).click()
    await page.getByRole('link', { name: /Emergency fund/ }).first().click()
    await page.getByRole('heading', { level: 1, name: 'Emergency fund' }).waitFor()
    await page.getByRole('button', { name: 'Move to Salary Account' }).waitFor()
    await cap('Wallet Detail: KPI cards, goal target progress bar, linked rule, and Move to Salary Account.', 1600)
    await page.getByRole('button', { name: 'Move to Salary Account' }).click()
    await type(page.getByRole('dialog').getByRole('textbox', { name: 'Amount' }), '10000')
    await page.getByRole('dialog').getByRole('button', { name: 'Move money' }).click()
    await page.getByText(/moved to your salary account/i).waitFor({ timeout: 20000 })
    await sleep(1200)

    // ---- 10. Notifications, Account Card & Profile/Settings ----
    await topBar.getByRole('link', { name: /^Notifications/ }).click()
    await page.getByRole('heading', { level: 1, name: 'Notifications' }).waitFor()
    await sleep(800)
    await cap('Notifications: live feed deep-linking straight to splits, receipts, and KYC.', 1600)

    await topBar.getByRole('button', { name: /Tolu|Account/ }).click()
    await page.getByRole('button', { name: 'View Profile' }).waitFor()
    await cap('Header Account Card: copy account number, view profile, or open the Admin Portal.', 1500)
    await page.getByRole('button', { name: 'View Profile' }).click()
    await page.getByRole('heading', { level: 1, name: /Profile & Setting/i }).waitFor()
    await sleep(800)
    await cap('Profile & Setting: personal details, salary source, channel notifications, and security.', 1300)
    await page.mouse.wheel(0, 480)
    await sleep(1400)
    await page.mouse.wheel(0, -480)

    // ---- 11. Keyboard Focus & Mobile Layout ----
    await mainNav.getByRole('link', { name: 'Split Rules' }).click()
    await page.getByRole('heading', { level: 1, name: 'Split Rules' }).waitFor()
    await cap('WCAG 2.2 AA: full keyboard operability and accessible blue focus indicators.', 700)
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab')
      await sleep(300)
    }

    await page.setViewportSize({ width: 390, height: 800 })
    await sleep(800)
    await cap('Responsive down to phone width with bottom capsule navigation and drawer menu.', 1400)
    await page.getByRole('button', { name: 'Open menu' }).click()
    await sleep(1300)
    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 1280, height: 800 })

    // ---- 12. Admin Portal Preview ----
    await topBar.getByRole('button', { name: /Tolu|Account/ }).click()
    await page.getByRole('button', { name: 'Log Out' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click()
    await page.waitForURL(/\/login/)

    await page.goto(B + '/admin/login', { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: 'Confirm' }).waitFor()
    if (ADMIN_EMAIL && ADMIN_PASSWORD) {
      await type(page.getByLabel('Email'), ADMIN_EMAIL)
      await type(page.getByLabel('Password', { exact: true }), ADMIN_PASSWORD)
      await page.getByRole('button', { name: 'Confirm' }).click()
      await page.waitForURL(/\/admin\/overview|\/admin$/)
      await cap('PaySplit Admin Console: Overview KPIs, employee KYC roster, and salary payment ledger.', 2400)
    } else {
      await cap('PaySplit Admin Console (/admin/login): dedicated portal with isolated admin session and ledgers.', 2400)
    }

    await cap('PaySplit — React, TypeScript, TanStack Query, Tailwind CSS, and Playwright WCAG 2.2 AA.', 2200)
    ok = true
  } finally {
    const videoHandle = page.video()
    await page.close().catch(() => {})
    await ctx.close()
    await browser.close()

    const webmPath = videoHandle ? await videoHandle.path().catch(() => latestWebm(VID)) : latestWebm(VID)
    console.log('Raw WebM recording:', webmPath)
    if (ok && webmPath && process.env.DEMO_NO_MP4 !== '1') {
      transcodeToMp4(webmPath, MP4)
    }
  }
}

main().catch((e) => {
  console.error('FAIL', e)
  process.exit(1)
})
