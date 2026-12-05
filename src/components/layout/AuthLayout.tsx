import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { CheckCircle2 } from 'lucide-react'
import { Logo } from './Logo'

/** Split layout: form on the left, product promise on the right (hidden on small screens). */
export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Link to="/login" aria-label="PaySplit home" className="self-start"><Logo /></Link>
        <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-ink-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-ink-600">{footer}</div>}
        </main>
      </div>
      <aside className="hidden bg-brand-900 p-12 text-white lg:flex lg:flex-col lg:justify-center" aria-label="About PaySplit">
        <div className="mx-auto max-w-md">
          <p className="text-sm font-semibold tracking-wide text-brand-200 uppercase">Salary, sorted</p>
          <p className="mt-4 text-3xl leading-tight font-semibold">Your salary lands. PaySplit sends every naira where it belongs.</p>
          <ul className="mt-8 space-y-4 text-brand-100">
            {['Save to goal wallets automatically', 'Pay family and bills on payday', 'A clear record of every movement'].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <CheckCircle2 className="size-5 text-brand-200" aria-hidden /> {t}
              </li>
            ))}
          </ul>
          <div className="mt-10 rounded-2xl bg-white/10 p-5" aria-hidden>
            <p className="text-sm text-brand-100">₦600,000 salary</p>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full">
              <span className="w-[10%] bg-brand-200" /><span className="w-[17%] bg-amber-300" /><span className="w-[33%] bg-sky-300" /><span className="flex-1 bg-white/30" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-brand-100">
              <span>Savings · 10%</span><span>Mum · ₦100,000</span><span>Rent · ₦200,000</span><span>Remaining · ₦240,000</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  )
}
