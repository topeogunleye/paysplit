import { ArrowRight, Bell, CheckCircle2, ShieldCheck, Smartphone, Split, Wallet } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '@/components/layout/Logo'

const CURRENT_YEAR = new Date().getFullYear()

export function LandingBackdrop({ interactive = true }: { interactive?: boolean }) {
  const HeroTag = interactive ? 'main' : 'div'
  return (
    <div className="bg-hero-dark relative min-h-dvh overflow-hidden text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-28 left-1/2 h-[420px] w-[860px] -translate-x-1/2 rounded-full bg-[#1f6493]/35 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link to="/" aria-label="Paysplit home">
          <Logo darkText />
        </Link>

        <nav aria-label="Landing" className="hidden items-center gap-8 text-sm text-white/80 md:flex">
          <a href="#about" className="transition-colors hover:text-white">About PaySplit</a>
          <a href="#how-it-works" className="transition-colors hover:text-white">How it works</a>
          <Link to="/admin/login" className="transition-colors hover:text-white">Admin portal</Link>
        </nav>

        <div className="flex items-center gap-3">
          {interactive ? (
            <>
              <Link
                to="/login"
                className="inline-flex h-10 items-center gap-1.5 px-3 text-sm font-medium text-white/90 transition-colors hover:text-white"
              >
                Login <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                to="/signup"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#33a7f5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2986c4]"
              >
                Get Started <ArrowRight className="size-4" aria-hidden />
              </Link>
            </>
          ) : (
            <span className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#33a7f5] px-4 text-sm font-semibold text-white">
              Get Started <ArrowRight className="size-4" aria-hidden />
            </span>
          )}
        </div>
      </header>

      <HeroTag className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-5 pt-8 pb-16 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pt-14">
        <div>
          <h1 className="max-w-lg text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl lg:text-[54px]">
            We automate salary partitions that ignite financial clarity.
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white/70 sm:text-base">
            Every payday, PaySplit routes your salary into savings wallets and family transfers automatically using rules you control.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/signup"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#33a7f5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2986c4]"
            >
              Get Started <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              to="/login"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Sign in to account
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3" aria-label="Platform highlights">
            <span className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-black/40 px-4 py-2 text-xs text-white/85">
              <Smartphone className="size-4 text-[#33a7f5]" aria-hidden />
              <span>
                <span className="block text-[10px] text-white/60">Available on</span>
                <strong className="font-semibold text-white">Web &amp; Mobile</strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-black/40 px-4 py-2 text-xs text-white/85">
              <ShieldCheck className="size-4 text-[#34c759]" aria-hidden />
              <span>
                <span className="block text-[10px] text-white/60">Security</span>
                <strong className="font-semibold text-white">BVN &amp; Liveness KYC</strong>
              </span>
            </span>
          </div>
        </div>

        {/* Tilted MacBook dashboard preview matching Figma Landing Page */}
        <div className="relative" aria-hidden>
          <div className="rounded-2xl border border-white/15 bg-[#0e141c] p-2.5 shadow-2xl lg:rotate-[-1deg]">
            <div className="overflow-hidden rounded-xl bg-[#f7f9fc] text-ink-900">
              <div className="flex items-center justify-between border-b border-ink-150 bg-white px-4 py-2.5">
                <Logo size={18} className="text-xs" />
                <div className="flex gap-4 text-[10px] font-medium text-ink-500">
                  <span className="border-b-2 border-[#33a7f5] pb-1 font-semibold text-ink-900">Dashboard</span>
                  <span>Transactions</span>
                  <span>Destination</span>
                  <span>Split Rules</span>
                </div>
                <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[10px] font-medium text-ink-700">Paul</span>
              </div>

              <div className="bg-hero-dark px-4 py-4 text-white">
                <div className="mx-auto mb-3 max-w-[210px] rounded-xl border border-white/10 bg-[#0b1521]/90 p-2.5 shadow-lg">
                  <div className="flex items-center justify-between text-[9px] text-white/70">
                    <span className="inline-flex items-center gap-1"><Bell className="size-2.5" /> Notification</span>
                    <span className="text-[#33a7f5]">View &gt;</span>
                  </div>
                  <p className="mt-1.5 text-[10px] leading-snug text-white/90">
                    Split ₦47,500 to Emergency wallet automatically on payday.
                  </p>
                </div>
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-sm font-semibold">Good Afternoon, Paul!</p>
                    <p className="text-[10px] text-white/60">Automated payroll split active</p>
                  </div>
                  <span className="rounded-lg bg-[#33a7f5] px-2.5 py-1 text-[10px] font-semibold">+ Create Wallet</span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 p-3">
                <div className="rounded-xl bg-white p-2.5 shadow-xs">
                  <p className="text-[9px] text-ink-500">Salary Account</p>
                  <p className="mt-1 text-sm font-bold tabular">₦850,000</p>
                </div>
                <div className="bg-kpi-tint rounded-xl border border-[#ebf3fc] p-2.5">
                  <p className="text-[9px] text-ink-600">Split Allocation</p>
                  <p className="mt-1 text-sm font-bold tabular">₦612,500</p>
                  <p className="text-[8px] text-success-700">↑ 72% of Salary</p>
                </div>
                <div className="bg-kpi-tint rounded-xl border border-[#ebf3fc] p-2.5">
                  <p className="text-[9px] text-ink-600">Total in Wallets</p>
                  <p className="mt-1 text-sm font-bold tabular">₦1,610,000</p>
                </div>
                <div className="bg-kpi-tint rounded-xl border border-[#ebf3fc] p-2.5">
                  <p className="text-[9px] text-ink-600">Next Split</p>
                  <p className="mt-1 text-sm font-bold">28th</p>
                </div>
              </div>
            </div>
          </div>
          <div className="mx-auto h-3 w-[88%] rounded-b-xl bg-gradient-to-b from-[#2b313a] to-[#13171d] shadow-lg" />
        </div>
      </HeroTag>

      {interactive && (
        <section id="about" className="relative z-10 mx-auto max-w-6xl border-t border-white/10 px-5 py-10 sm:px-8">
          <div id="how-it-works" className="grid gap-4 md:grid-cols-3">
            {[
              { icon: Wallet, title: 'Dedicated Salary Account', text: 'Verify your identity to receive a dedicated account number for payroll.' },
              { icon: Split, title: 'Priority Split Rules', text: 'Allocate percentages or fixed amounts in priority order without over-allocating.' },
              { icon: CheckCircle2, title: 'Real-Time Transparency', text: 'Track every wallet deposit, beneficiary payout, and receipt in one ledger.' },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <span className="grid size-9 place-items-center rounded-xl bg-[#33a7f5]/20 text-[#5cb9f7]">
                  <Icon className="size-4" aria-hidden />
                </span>
                <h2 className="mt-3 text-base font-semibold text-white">{title}</h2>
                <p className="mt-1 text-sm text-white/70">{text}</p>
              </div>
            ))}
          </div>
          <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/60">
            <span>Paysplit {CURRENT_YEAR}</span>
            <div className="flex items-center gap-4">
              <Link to="/login" className="hover:text-white">Sign in</Link>
              <Link to="/signup" className="hover:text-white">Create account</Link>
              <Link to="/admin/login" className="hover:text-white">Admin console</Link>
            </div>
          </footer>
        </section>
      )}
    </div>
  )
}

export default function LandingPage() {
  return <LandingBackdrop interactive />
}
