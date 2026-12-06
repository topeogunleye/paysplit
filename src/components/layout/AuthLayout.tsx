import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '@/components/layout/Logo'
import { LandingBackdrop } from '@/features/auth/LandingPage'

/** Figma auth layout: dark Landing backdrop with blurred overlay and centered white modal card. */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="relative h-dvh overflow-hidden">
      <div aria-hidden inert className="pointer-events-none select-none">
        <LandingBackdrop interactive={false} />
      </div>

      <div className="fixed inset-0 z-20 grid place-items-center overflow-y-auto bg-black/45 p-4 backdrop-blur-sm">
        <main
          id="main"
          className="relative w-full max-w-[460px] rounded-2xl border border-ink-150 bg-white p-6 text-ink-900 shadow-2xl sm:p-8"
        >
          <Link
            to="/"
            aria-label="Close and return to home"
            className="absolute top-4 right-4 grid size-9 place-items-center rounded-lg text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
          >
            <X className="size-5" aria-hidden />
          </Link>

          <div className="mb-6 text-center">
            <div className="mb-3 flex justify-center">
              <Logo markOnly markTone="black" size={38} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-ink-900">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-ink-500">{subtitle}</p>}
          </div>

          <div>{children}</div>
          {footer && <div className="mt-5 text-center text-sm text-ink-600">{footer}</div>}
        </main>
      </div>
    </div>
  )
}
