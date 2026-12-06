# PaySplit Web

PaySplit automatically routes an incoming salary into savings wallets and transfers to the people you support, using rules you define. This repository is the **web app**: a React single-page app built against the provided PaySplit API (OpenAPI + hosted sandbox).

> Live demo: [https://paysplit-web.vercel.app](https://paysplit-web.vercel.app) · API: `https://paysplit-be-dev-14573850302.europe-west1.run.app/docs`
> Demo video: [`demo/paysplit-demo.mp4`](demo/paysplit-demo.mp4) (3:35, captioned walkthrough; narration script in [`docs/DEMO-SCRIPT.md`](docs/DEMO-SCRIPT.md))

## What's in it

| Area | What you can do |
|---|---|
| **Auth** | Sign up (details → 6‑digit email code → password), sign in with "remember me", forgot/reset password, change password, sign out everywhere |
| **KYC** | Country + phone → BVN/NIN (Nigeria) or passport/driver's licence upload (international) → selfie liveness via camera (with upload fallback). Resumes at the right step; shows attempts left, failures and lock-outs |
| **Dashboard** | Salary-account balance, split allocation, wallets total, next expected split (never claims a split ran just because the date passed), this month's partition, recent activity, 9‑month cash-flow chart, setup checklist, verification banner, **Run now** |
| **Split rules** | Create/edit by **percentage or fixed ₦**, priority, active/paused. Live preview of what each rule takes and what stays behind; **over-allocation is blocked in the form** before any request; server errors map to the right field. Pause/resume is optimistic. Split history with per-run detail and skipped rules |
| **Wallets** | Create with category, colour and optional target ("Save & create split rule" jumps straight into a preset rule), target progress, move money back to the salary account, all-wallet activity, delete (guarded when not empty) |
| **Beneficiaries** | Searchable bank picker (500+ banks), account name resolved on the 10th digit, pause/resume, edit, delete, transfer history |
| **Transactions** | Filter by type, direction, status, date range and search (all in the URL), per-transaction receipt, **CSV statement export**, print-to-PDF statement and receipts |
| **Notifications** | Feed with unread filter, mark one/all read, deep-links to the related split/transaction; bell badge polls every 60s |
| **Settings** | Profile + photo, salary income source & payday, security, notification preferences per channel |
| **Salary account** | Account numbers with copy/share, BVN/NIN top-up when the bank needs it, sandbox salary simulation |

## Quick start

Requires Node 20+.

```bash
npm install
cp .env.example .env    # optional — defaults already point at the hosted sandbox
npm run dev             # http://localhost:5173
```

| Script | |
|---|---|
| `npm run dev` | Dev server with HMR |
| `npm run build` | Type-check and production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Unit + component tests (Vitest) |
| `npm run check` | Type-check, lint and test — run before pushing |

### Environment

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | hosted sandbox `/api/v1` | API base URL |
| `VITE_ENABLE_SANDBOX_TOOLS` | `true` | Shows "Simulate salary" (uses the sandbox-only `simulate-credit` endpoint). Set `false` for a production-like build |

No secrets are needed or used by the client.

### Trying it end to end in the sandbox

1. Sign up with a real inbox (you need the 6‑digit code).
2. KYC: choose Nigeria, any valid mobile number, BVN `22222222222` (Dojah sandbox), then any clear selfie.
3. Settings → Salary income: e.g. ₦600,000, payday 28th.
4. Create a wallet and a rule; add a beneficiary (Access Bank `1234567890` resolves in the sandbox).
5. Dashboard → **Simulate salary**. The salary arrives, your rules run automatically, and you'll see the split, transactions, receipts and notifications.

## Deploying

Static hosting — any free host works.

- **Vercel**: import the repo; framework "Vite". `vercel.json` adds SPA routing, long-lived caching for hashed assets and security headers.
- **Netlify**: `netlify.toml` does the same.

## Approach

### Architecture

```
src/
  api/          client.ts (fetch wrapper, errors) · endpoints.ts (typed calls) · hooks.ts (React Query) · types.ts
  auth/         session store, route guards, safe redirects, sign-out
  components/   ui/ (design-system primitives) · layout/ (app shell, auth layout)
  features/     one folder per screen area: auth, kyc, dashboard, rules, wallets, beneficiaries,
                transactions, notifications, settings, account
  lib/          money, formatting, validation, small hooks
```

- **Server state vs UI state.** Everything from the API lives in TanStack Query, never copied into component state. Query keys are hierarchical (`['wallets', 'detail', id]`), so one invalidation refreshes lists, details and summaries. A single `invalidateMoney()` runs after anything that moves or reshapes money, which keeps the dashboard, rules summary, wallets and history consistent. Local UI state is limited to what's on screen (dialogs, form inputs). Filters that matter, such as on the transactions page, live in the URL.
- **One request layer.** `request()` adds the bearer token, a 20s timeout and cancellation, and turns every failure (HTTP, validation arrays, network, timeout) into one `ApiError { status, code, message }`. Screens branch on the API's stable `code`s (`ALLOCATION_EXCEEDS_SALARY`, `WALLET_NOT_EMPTY`, `KYC_REQUIRED`…) to put the message on the right field.
- **Retries that make sense.** Queries retry network errors and 5xx with backoff, never 4xx. Mutations never auto-retry: moving money twice is worse than asking the user.
- **Every screen has four states.** Skeleton/`role=status` loading, purpose-written empty states with a next action, `ErrorState` with retry (and an offline variant), and toasts or inline confirmation for success.
- **Route-level code splitting.** Each screen is its own chunk, and the charts library (the heaviest dependency) loads only when the dashboard chart renders.

### Money correctness

- Amounts are **integer kobo** end to end, as the API expects. User input is parsed **from the string** straight into kobo (`"1,500,000.50"` → `150000050`), so `parseFloat`'s `1.15 * 100 = 114.999…` can't happen.
- Percentage rules are computed in hundredths of a percent and floored to the kobo, matching the server, so the UI never shows more than will be allocated.
- The rule form checks **total allocation of active rules against the salary** before submitting, and says by how much it's over and how much is left. Paused rules don't count. The server's own validation stays authoritative, and its errors land on the same field.
- Currency is formatted with `Intl.NumberFormat('en-NG', NGN)`. Signed amounts use a real minus sign and are also labelled "money in/out" for screen readers.

### Forms & validation

React Hook Form + Zod. Errors are specific and say how to fix things ("Enter all 11 digits", "This would allocate ₦60,000.00 more than your salary. You have ₦440,000.00 left to allocate."). The password checklist updates live. On submit, focus goes to the first invalid field. Every field is wired with `aria-invalid` / `aria-describedby`.

### Accessibility (WCAG 2.2 AA)

- Every screen and dialog passes **axe-core with zero violations** for the WCAG 2.0/2.1/2.2 A and AA rules (checked against the live sandbox with real data).
- Keyboard: skip link, visible focus everywhere, Radix dialogs/menus (focus trap, Esc, focus restore), arrow-key radio groups and tabs, ARIA 1.2 combobox for banks.
- Focus moves to the new page's `<h1>` on navigation.
- Status is never colour-only. Charts come with a hidden data table. Contrast pairs are chosen to meet 4.5:1. `prefers-reduced-motion` is respected. Touch targets are 36–44px.

### Security on the client

- **Tokens:** the API issues a bearer JWT (no refresh token, no cookie option). Without "remember me" it's kept in `sessionStorage` (gone when the tab closes). With it, `localStorage`, because the user asked for 30 days. The JWT `exp` is honoured: an expired token is never sent and a timer ends the session when it lapses. Any authenticated 401 ends the session. Sign-out clears the token and the whole query cache in every tab. The signup setup token stays in memory only.
- **Rendering:** no `dangerouslySetInnerHTML` anywhere. API content (names, notification bodies) is rendered as text.
- **Redirects:** `?next=` only accepts same-origin relative paths (tested).
- **Headers:** a strict CSP (`script-src 'self'`, `connect-src` limited to the API, `frame-ancestors 'none'`), `nosniff`, `X-Frame-Options`, a Permissions-Policy that allows only the camera for liveness, and HSTS. The app has been verified to run under this CSP with no violations.
- PII: BVN/NIN are never stored client-side and only masked numbers are displayed back.

### Testing

`npm test` runs 47 tests:
- **Money:** parsing, float-safety, formatting, percentages
- **Allocation rules:** including the brief's 600,000 example and exact-100% edge cases
- **API client:** error mapping, network failures, 401 handling, request shape
- **Session store:** storage choice, expiry, sign-out
- **Open-redirect guard**
- **Rule builder component tests:** over-allocation is blocked *without* a network call; the live preview; the exact request body sent

`npm test` also covers the focus fallback that moves keyboard users to the first invalid field they can reach.

#### Browser tests (Playwright + axe)

`npm run e2e` builds the app, serves it, and runs real-browser checks against the hosted sandbox API:

- **Signed out (always run):** axe WCAG 2.2 AA scans of sign-in, sign-up and password reset; field errors with focus moved to the first invalid field; protected routes redirect to sign-in and keep `?next=`; not-found page.
- **Signed in (run when `E2E_EMAIL` / `E2E_PASSWORD` are set):** axe scans of every screen, detail page and the rule dialog; the rule builder blocks over-allocation **without sending a request**; no horizontal overflow at 390 px; the mobile menu.

The signed-in checks are read-only, so nothing moves money. They need a KYC-approved sandbox account with some data: sign up, use BVN `22222222222`, and add a wallet or two.

```bash
npx playwright install chromium   # first time only
E2E_EMAIL=you@example.com E2E_PASSWORD='…' npm run e2e
```

Set `E2E_BASE_URL=https://your-deploy.example` to run against a deployed site instead of a local build.

#### Re-recording the demo video

`scripts/record-demo.cjs` recorded `demo/paysplit-demo.mp4`. It signs up a brand-new sandbox user through a disposable [mail.tm](https://mail.tm) inbox, passes KYC with sandbox data and Chromium's fake camera, then walks through every feature with on-screen captions:

```bash
VITE_ENABLE_SANDBOX_TOOLS=true npm run build && npx vite preview --port 4173 &
npm run demo:record                      # writes a .webm to demo/recordings/
ffmpeg -i demo/recordings/*.webm -c:v libx264 -pix_fmt yuv420p -crf 23 -movflags +faststart demo/paysplit-demo.mp4
```

`DEMO_PACE` (default `2`) scales how long each caption stays up.

## Known gaps / next steps

- **Figma fidelity:** the Figma file wasn't accessible from the build environment, so layout and tokens follow the PRD and the API's screen hints. All tokens live in `src/index.css` `@theme`, so matching the Figma's exact palette, type and spacing is mostly a token change plus per-screen spacing tweaks.
- **Admin console:** the API exposes `/admin/*`; not built in this timebox.
- Running `npm run e2e` in CI (it needs a sandbox test account stored as a secret), and an error-tracking hook (e.g. Sentry) in `RouteError`.
