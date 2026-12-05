# Tool choices

Every choice optimises for the brief's two hard constraints: a **2-day timebox**, and the **qualities that are graded** (correct API integration, all UI states, clean state management, validation, WCAG 2.2 AA, safe sessions, perceived performance).

## Framework & build

| Tool | Why | Alternatives considered |
|---|---|---|
| **React 19 + TypeScript (strict)** | The most widely reviewed and staffed UI stack. Strict types plus API types written from real sandbox responses catch contract mistakes at compile time. | Vue/Svelte: equally capable, but a less common review baseline. |
| **Vite 8** | Instant dev server, simple static output, first-class route chunking. The app is a pure client of an existing API, so there's nothing for a server framework to do. | **Next.js**: SSR/BFF would let the token sit in an httpOnly cookie, but that means running a proxy for every API call, which is more infra and more surface for a 2-day build. I documented the client-side token trade-off instead (README → Security). |
| **React Router 8** (data router) | Nested layouts for the public/auth/app shells, guarded routes, `errorElement` crash boundaries, lazy routes. | TanStack Router: great types, but less familiar to most reviewers. |

## Data & state

| Tool | Why |
|---|---|
| **TanStack Query 5** | All server state: caching, deduping, background refetch, retries with backoff, `keepPreviousData` for flicker-free pagination, optimistic updates with rollback (rule pause/resume, notification preferences). It removes the need for a global store. |
| *(no Redux/Zustand)* | Once server state lives in Query, what's left is local UI state and one tiny session store (`useSyncExternalStore`, ~100 lines). Adding a store library would only add indirection. |

## Forms & validation

| Tool | Why |
|---|---|
| **React Hook Form** | Uncontrolled by default (fast on long forms), easy focus-on-first-error, `Controller` for custom inputs (money field, combobox, radio cards). |
| **Zod 4** | One schema per form; `superRefine` holds cross-field rules such as "doesn't over-allocate the salary" and "passwords match". The pure maths lives in `features/rules/allocation.ts`, where it's unit tested. |

## UI

| Tool | Why |
|---|---|
| **Tailwind CSS 4** | Design tokens in one `@theme` block, which makes matching the Figma cheap; no CSS naming overhead; tiny output. |
| **Radix primitives** (Dialog, DropdownMenu, Switch, Popover) | Accessibility details that are easy to get wrong (focus trap and restore, Esc, aria wiring, portal layering) without imposing a visual style. |
| **lucide-react** | Consistent, tree-shaken icons. |
| **sonner** | Accessible toasts (live region), with action buttons ("View split"). |
| **Recharts** | Declarative bar chart for cash flow. Lazy-loaded into its own chunk so it never blocks the first paint; paired with a hidden data table for screen readers. |

Custom components where libraries didn't fit: a single-field OTP input (works with autofill and paste), a money input that groups digits as you type, an ARIA 1.2 combobox for 500+ banks, and the camera selfie capture with an upload fallback.

## Quality

| Tool | Why |
|---|---|
| **Vitest + Testing Library + jsdom** | Same config as Vite, fast. Tests cover the money/allocation logic and the rule builder's behaviour as a user sees it. |
| **Playwright + @axe-core/playwright** | Used to drive every flow against the live sandbox and run WCAG 2.2 AA scans on every screen, at desktop and mobile widths. |
| **oxlint** | Lints in milliseconds, with React-hooks and React-compiler-compat rules. |

## Hosting

| Tool | Why |
|---|---|
| **Vercel (free)** | Zero-config Vite deploys, preview URL per push, header and rewrite config in `vercel.json`. **Netlify** config is included as an equal alternative. |

## API & sandboxes

- **Provided PaySplit API sandbox.** All screens are wired to it; no mocks in the app.
- During development, a disposable test inbox (mail.tm) was used to receive the signup code for a throwaway sandbox account, so real response shapes could be captured before typing the client.
