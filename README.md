# PaySplit Web

PaySplit automatically routes an incoming salary into savings wallets and transfers to the people you support, using rules you define. This repository is the **web app**: a React single-page app built to match the PaySplit Figma designs against the provided PaySplit API (OpenAPI + hosted sandbox).

> Live demo: [https://paysplit-web.vercel.app](https://paysplit-web.vercel.app) · API: `https://paysplit-be-dev-14573850302.europe-west1.run.app/docs`
> Demo video: [`demo/paysplit-demo.mp4`](demo/paysplit-demo.mp4) (3:22, captioned walkthrough; narration script in [`docs/DEMO-SCRIPT.md`](docs/DEMO-SCRIPT.md))
> Tool choices: [`docs/TOOL-CHOICES.md`](docs/TOOL-CHOICES.md) (frameworks, state, styling, accessibility, testing, hosting)

## What's in it

| Area | What you can do |
|---|---|
| **Landing & Auth** | Dark hero Landing Page (`/`), modal auth overlays (`/login`, `/signup`, `/forgot-password`) with inline field focus on error, 6‑digit email OTP verification, live password rules checklist, "remember me" (30‑day persistence), change password, sign out everywhere |
| **KYC** | Stepper flow (`Profile Basics` → `Identity Verification` → `Biometrics Liveness`): BVN/NIN (Nigeria) or passport/driver's licence upload (international) → selfie capture via camera (with upload fallback) → **Identity Approved** confirmation. Resumes at the right step; shows attempts left, failures and lock-outs |
| **Dashboard** | Dark hero welcome banner, stacked notification preview, salary-account balance (with hide toggle), KPI summary cards (split allocation, wallets total, next expected split — never claims a split ran just because the date passed), Cash Flow bar chart, Salary Partition donut, recent activity ledger, wallet previews, guided onboarding banner & checklist, **Simulate salary** (sandbox) |
| **Split rules** | Create/edit by **percentage or fixed ₦**, priority, active/paused. Segmented allocation bar & Spend Account Remainder, live preview of what each rule takes and what stays behind; **over-allocation is blocked in the form** before any request; server errors map to the right field. Pause/resume is optimistic. **Run now** & per-run split history with skipped-rule reasons |
| **Destinations (Wallets & Beneficiaries)** | Unified `/destinations` hub (`Wallets \| Beneficiary` toggle). **Wallets**: pastel goal cards, optional target ("Save & create split rule" jumps straight into a preset rule), target progress, move money back to salary account, all-wallet activity, guarded delete. **Beneficiaries**: searchable bank picker (500+ banks), account name auto-resolved on the 10th digit, pause/resume, edit, delete, transfer history |
| **Transactions** | Filter by type, direction, status, date range and search (synced in the URL), quick **Transaction Details** receipt modal & full receipt page, **CSV statement export**, print-to-PDF statement and receipts |
| **Notifications** | Unread feed, mark one/all read, deep-links to related split runs/transactions/KYC; header bell badge polls every 60s |
| **Profile & Settings** | Two-column profile card, dedicated salary account details, personal details, salary income source & payday, per-channel notification preferences, password change & sign-out all devices |
| **Salary account** | Virtual account numbers with copy/share, BVN/NIN top-up when required, sandbox **Simulate salary** trigger |
| **Admin console (`/admin/*`)** | Isolated `/admin/login` session (`adminSession.ts`), Overview KPIs, Recent Users & Salary Payments ledger (`/admin/salary-payments`), Manage Users roster + 5-tab User Detail view (`Transactions`, `Split`, `Wallets`, `Beneficiary`, `Profile & Verification`), and Admin Settings wired to `/api/v1/admin/*` |

## Quick start

Requires Node 20+.

```bash
npm install
cp .env.example .env    # optional — defaults already point at the hosted sandbox
npm run dev             # http://localhost:5173
```

| Script | Purpose |
|---|---|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and production bundle to `dist/` |
| `npm run preview` | Serve the production build locally (`http://localhost:4173`) |
| `npm test` | Unit & component tests (Vitest) |
| `npm run check` | Type-check, `oxlint`, and Vitest — run before pushing |
| `npm run e2e` | Playwright + `@axe-core/playwright` browser & WCAG 2.2 AA suite |
| `npm run e2e:typecheck` | Type-check Playwright E2E specs |
| `npm run demo:record` | Record captioned end-to-end Playwright walkthrough & transcode `.mp4` via `ffmpeg` |
| `npm run demo:transcode` | Re-encode latest recording in `demo/recordings/` to `demo/paysplit-demo.mp4` |

### Environment

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | hosted sandbox `/api/v1` | API base URL |
| `VITE_ENABLE_SANDBOX_TOOLS` | `true` | Shows **Simulate salary** (uses the sandbox-only `simulate-credit` endpoint). Set `false` for a production-like build |

No secrets are needed or stored by the client.

### Trying it end to end in the sandbox

1. Open `/` and click **Get Started** (or visit `/signup`) with an accessible inbox to receive the 6‑digit email verification code.
2. Complete KYC (`/kyc`): choose Nigeria, a valid mobile number, Dojah sandbox BVN `22222222222`, and a selfie.
3. Open **Profile & Setting** (`/settings?tab=salary`): set employer, monthly salary (e.g. `₦600,000`), and payday (e.g. `28th`).
4. Open **Destination** (`/destinations`): create savings wallets + split rules (e.g. `10%` to Emergency fund, `₦200,000` fixed to House rent) and add a beneficiary (Access Bank `1234567890` resolves in the sandbox). Try exceeding remaining salary to see client-side over-allocation blocking.
5. Return to **Dashboard** (`/`) and click **Simulate salary** to run automatic splits and inspect results in Transactions, Receipts, Notifications, and Wallet details.

## Tool choices overview

See the full breakdown in **[`docs/TOOL-CHOICES.md`](docs/TOOL-CHOICES.md)**. In short:

- **React 19 + TypeScript (strict) + Vite 8 + React Router 8:** Data router with lazy-loaded route chunks, crash boundaries, and separate user/admin route guards (`RootEntry`, `RequireAuth`, `RequireAdmin`).
- **TanStack Query 5:** All API server state (caching, hierarchical keys, `keepPreviousData`, optimistic updates on rule pause/resume and notification preferences) paired with lightweight `useSyncExternalStore` session stores (`session.ts` & `adminSession.ts`), eliminating extra global state libraries.
- **React Hook Form + Zod 4:** Uncontrolled form performance, live schema checks, focus-on-first-invalid-field helpers, and `Controller` wrappers for 6-digit OTP, grouped-digit kobo currency inputs, and bank comboboxes.
- **Tailwind CSS 4 + Radix UI + Recharts + Lucide:** Design tokens in `src/index.css` (`@theme`), accessible headless dialogs/menus/switches/popovers, lazy-loaded Recharts visuals + custom SVG Partition donut, and `sonner` live-region toasts.
- **Vitest + Testing Library + Playwright + `@axe-core/playwright` + `oxlint`:** Fast unit/component coverage for kobo arithmetic and over-allocation math plus automated live-browser WCAG 2.2 AA auditing.
- **Vercel (with Netlify fallback config):** Zero-config static hosting with SPA rewrites, long-lived hashed asset caching, and strict CSP/security headers (`vercel.json`).

## Approach

### Architecture

```
src/
  api/          client.ts · endpoints.ts · hooks.ts · admin.ts · types.ts (+ tests)
  auth/         session.ts · adminSession.ts · guards.tsx · safeNext.ts · welcome.ts (+ tests)
  components/   ui/ (design-system primitives) · layout/ (AppShell, AdminShell, AuthLayout, Logo)
  features/     account · admin · auth (incl. LandingPage) · beneficiaries · dashboard
                destinations · kyc · notifications · rules · settings · transactions · wallets
  lib/          money.ts · format.ts · validation.ts · focusInvalid.ts · walletTheme.ts
```

- **Figma visual alignment & contrast:** Implements Figma's `#33A7F5` (`Blue 500`) identity across icons, accents, logo mark, underline tabs, and chart bars while pairing light-surface text links and white-text button fills with accessible blues (`#1B77B5` / `#1F6493`) so WCAG 2.2 AA contrast passes everywhere.
- **Server state vs UI state:** API data stays in TanStack Query; `invalidateMoney()` refreshes dashboard metrics, allocation bars, wallets, and transaction history together after money movements. URL search params preserve transaction filters and destination tabs across reloads.
- **One request layer & safe retries:** `request()` injects bearer tokens, enforces a 20s timeout, and normalizes HTTP/network failures into `ApiError { status, code, message }` so screens bind field-level errors cleanly. Queries retry transient 5xx/network errors; mutations never auto-retry.
- **Isolated Admin Console:** `/admin/*` uses an independent session key (`paysplit.admin.session`) and `adminRequest` wrapper so admin 401 expiry never disrupts a user session and vice versa.

### Money correctness

- Amounts are stored and transmitted as **integer kobo**. User input parses straight from text strings (`"1,500,000.50"` → `150000050`), eliminating floating-point drift.
- Percentage rules compute in hundredths of a percent and floor to kobo to match server math.
- Active split rules sum against the monthly salary baseline before submission; paused rules are excluded, and over-allocations report both the excess amount and remaining unallocated salary without firing a failing POST.
- Currency uses `Intl.NumberFormat('en-NG')` with explicit Naira formatting and screen-reader sign labelling.

### Accessibility (WCAG 2.2 AA)

- Verified with `@axe-core/playwright` (`0` WCAG 2.0/2.1/2.2 A & AA violations) across all `5` public routes and all `13` authenticated app screens, dialogs, detail views, and `390×844` mobile layouts.
- Skip link, `<h1>` focus management on route changes, Radix focus traps/Escape handling, arrow-key navigation in segmented controls and comboboxes, hidden chart data tables, `>= 24×24px` interactive tap targets, and `inert` backdrop handling behind modals.

### Security on the client

- **Tokens & sessions:** JWT expiry (`exp`) is enforced proactively with expiry timers, `sessionStorage` vs `localStorage` respects "Remember for 30 days", 401 clears only the affected scope (user vs admin), and signup setup tokens live in memory only.
- **Rendering & redirects:** No `dangerouslySetInnerHTML`; open redirects via `?next=` reject protocol/external URLs (unit tested).
- **CSP & PII:** Strict `vercel.json` CSP (`font-src 'self' data:`, `connect-src` restricted to the API host) and masked display of sensitive identifiers.

### Testing

`npm test` runs **55 tests across 9 files**:
- **Money & formatting** (`18`), **allocation rules** (`9`, including the 600,000 example), **open-redirect guard** (`7`), **API client** (`5`), **Admin API normalizers & 401 isolation** (`4`), **Admin session store** (`4`), **User session store** (`3`), **Rule builder component** (`3`: blocks over-allocation without API call, live remainder preview, kobo submit shape), and **first-focus invalid field helper** (`2`).

#### Browser tests (Playwright + axe)

`npm run e2e` runs **12 Playwright specs** (auto-using bundled Chromium or system Chrome fallback):
- **Public (`e2e/public.spec.ts` — 8 tests):** WCAG 2.2 AA scans on `/`, `/login`, `/signup`, `/forgot-password`, and `/admin/login`; empty sign-in validation & `Email address` focus; protected-route `?next=` redirect; 404 screen.
- **Signed-in (`e2e/app.spec.ts` — 4 suites):** WCAG 2.2 AA scans across 13 authenticated routes, detail views, and rule dialog; zero-network over-allocation blocking; `390×844` mobile layout & drawer check.

```bash
E2E_EMAIL=you@example.com E2E_PASSWORD='…' npm run e2e
```

Set `E2E_BASE_URL=https://paysplit-web.vercel.app` to run public checks against the deployed site.

#### Re-recording the demo video

`scripts/record-demo.cjs` drives the full walkthrough against the deployed app (using a disposable [mail.tm](https://mail.tm) email, Dojah sandbox BVN `22222222222`, fake camera liveness, and sandbox salary credit) and transcodes the recording straight into `demo/paysplit-demo.mp4` via `ffmpeg`:

```bash
npm run demo:record                                    # records https://paysplit-web.vercel.app -> demo/paysplit-demo.mp4
DEMO_BASE_URL=http://localhost:4173 npm run demo:record # record against a local vite preview instead
```

Optional env flags: `DEMO_PACE` (caption multiplier, default `2`), `DEMO_NO_MP4=1` (keep `.webm` only), `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` (sign into `/admin` during the closing segment instead of previewing `/admin/login`).

## Known gaps / next steps

- **Admin Console sandbox verification & missing trigger endpoint:** The `/admin/*` UI is implemented and unit-tested against all 15 `/api/v1/admin/*` routes defined in the backend Swagger spec. Because no admin pay-salary `POST` endpoint exists in Swagger, triggering **Pay salary** from `/admin/users` is omitted, and live admin console views await sandbox admin credentials for end-to-end verification.
- **CI E2E secrets & error tracking:** Store a sandbox account in CI secrets for automated `npm run e2e` runs on PRs, and wire `RouteError` to an observability provider (e.g. Sentry).
