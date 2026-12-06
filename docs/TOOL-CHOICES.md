# Tool choices

Every choice optimises for the brief's constraints: a **2-day timebox** plus faithful Figma delivery and the **graded engineering qualities** (strict API integration, loading/empty/error/success states, client money validation, WCAG 2.2 AA accessibility, safe JWT sessions, and perceived performance).

## Framework & build

| Tool | Why | Alternatives considered |
|---|---|---|
| **React 19 + TypeScript (strict)** | Widely reviewed UI stack. Strict TypeScript interfaces plus defensive normalizers built directly from OpenAPI responses catch payload mismatches early. | Vue/Svelte: equally capable, less common review baseline. |
| **Vite 8** | Instant dev HMR, fast static bundle output, clean route-level splitting. As a pure SPA client of an existing API, zero SSR infra is needed. | **Next.js**: BFF routes could wrap JWTs in httpOnly cookies, adding server/proxy surface outside the 2-day SPA brief; documented client-side session trade-offs in `README.md`. |
| **React Router 8** (data router) | Clean separation between public Landing (`/`), modal auth routes, authenticated `AppShell`, and isolated `AdminShell`, with route guards and `errorElement` boundaries. | TanStack Router: strong types, less universal reviewer familiarity. |

## Data & state

| Tool | Why |
|---|---|
| **TanStack Query 5** | Manages all server state: hierarchical cache keys, background updates, backoff retries, `keepPreviousData` pagination, and optimistic mutations (rule pause/resume, notification toggles) with `invalidateMoney()` consistency. |
| *(no Redux/Zustand)* | With server state in Query and filters in URL params, only tiny external session stores (`useSyncExternalStore` in `session.ts` and `adminSession.ts`) were needed. |

## Forms & validation

| Tool | Why |
|---|---|
| **React Hook Form** | Uncontrolled inputs stay fast on multi-step KYC and settings forms, while `Controller` integrates custom money fields, 6-digit OTP boxes, and ARIA bank comboboxes. Focus automatically jumps to the first enabled invalid field. |
| **Zod 4** | Declarative schemas with `superRefine` enforcing cross-field checks (password matching, over-allocation math tested cleanly in pure helpers). |

## UI & design system

| Tool | Why |
|---|---|
| **Tailwind CSS 4** | Central `@theme` design tokens implemented Figma's `#33A7F5` brand palette, gradients, pastel wallet themes, and accessible `#1B77B5` / `#1F6493` button/text pairings in one place (`src/index.css`) with minimal CSS size. |
| **Radix primitives** (Dialog, Popover, Switch) | Focus trapping, `inert` backdrop handling, Escape dismissal, and accessible keyboard semantics for modals, account cards, and switches. |
| **lucide-react** | Crisp, tree-shaken UI icons matching Figma. |
| **sonner** | Accessible live-region toasts supporting inline CTA actions (*"View split"*). |
| **Recharts + custom SVG** | Recharts handles the diverging salary cash-flow bar chart (lazy-loaded into its own chunk with an accessible hidden `<table>`); a lightweight custom SVG component renders Figma's Salary Partition donut. |

Custom components where off-the-shelf UI didn't match Figma/WCAG requirements: a single accessible `<input>` wrapped by 6 visual OTP cells, string-to-kobo grouped money inputs, an ARIA 1.2 searchable bank combobox (500+ banks), and camera liveness capture with file-upload fallback.

## Quality & demo automation

| Tool | Why |
|---|---|
| **Vitest + Testing Library + jsdom** | Shares Vite config; runs **55** unit & component tests across money math, allocation guards, API/admin normalizers, session expiry, and form dialogs. |
| **Playwright + `@axe-core/playwright`** | Runs **12** automated browser checks covering WCAG 2.2 AA audits on every public (`/`, `/login`, `/signup`, `/forgot-password`, `/admin/login`) and signed-in route, plus mobile `390×844` drawer/overflow checks; configured with system Chrome fallback if Playwright Chromium isn't pre-installed. |
| **`scripts/record-demo.cjs` + `ffmpeg`** | Reproducible Playwright walkthrough script driving a real sandbox email OTP (`mail.tm`), BVN + fake-camera KYC, salary splits, receipts, and `/admin/login`, auto-transcoding directly to `demo/paysplit-demo.mp4`. |
| **oxlint** | Fast TypeScript/React linting across `src/`. |

## Hosting

| Tool | Why |
|---|---|
| **Vercel (free)** | Zero-config Git-integrated Vite builds, public production preview URL (`https://paysplit-web.vercel.app`), SPA rewrites, immutable asset caching, and strict CSP/security headers in `vercel.json` (plus `netlify.toml` alternative). |
