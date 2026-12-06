import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import * as RD from '@radix-ui/react-dialog'
import * as Popover from '@radix-ui/react-popover'
import {
  ArrowLeftRight,
  Bell,
  Check,
  Copy,
  Home,
  Landmark,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Split,
  Wallet,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { useBeneficiaries, useDashboard, useMe, useNotifications, useRules, useWallets } from '@/api/hooks'
import { useSignOut } from '@/auth/useSignOut'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog, Dialog } from '@/components/ui/Dialog'
import { SearchInput } from '@/components/ui/SearchInput'
import { cn } from '@/lib/cn'
import { cleanName } from '@/lib/format'
import { Logo } from './Logo'

const DESKTOP_TABS = [
  { to: '/', label: 'Dashboard', match: (p: string) => p === '/' },
  { to: '/transactions', label: 'Transactions', match: (p: string) => p.startsWith('/transactions') },
  {
    to: '/destinations',
    label: 'Destination',
    match: (p: string) => p.startsWith('/destinations') || p.startsWith('/wallets') || p.startsWith('/beneficiaries'),
  },
  { to: '/rules', label: 'Split Rules', match: (p: string) => p.startsWith('/rules') || p.startsWith('/split-runs') },
]

const MOBILE_PILL = [
  { to: '/', label: 'Home', icon: Home, match: (p: string) => p === '/' },
  { to: '/transactions', label: 'History', icon: ArrowLeftRight, match: (p: string) => p.startsWith('/transactions') },
  {
    to: '/destinations',
    label: 'Wallets',
    icon: Wallet,
    match: (p: string) => p.startsWith('/destinations') || p.startsWith('/wallets') || p.startsWith('/beneficiaries'),
  },
  { to: '/rules', label: 'Split Rules', icon: Split, match: (p: string) => p.startsWith('/rules') || p.startsWith('/split-runs') },
]

export function AppShell() {
  const me = useMe()
  const dash = useDashboard()
  const notifications = useNotifications({ limit: 1 }, { poll: true })
  const unread = notifications.data?.unreadCount ?? 0
  const [drawer, setDrawer] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [confirmOut, setConfirmOut] = useState(false)
  const [copiedAcct, setCopiedAcct] = useState(false)
  const { signOut, pending } = useSignOut()
  const location = useLocation()
  const navigate = useNavigate()
  const user = me.data?.user
  const salaryAcct = dash.data?.salaryAccount
  const tier = dash.data?.tier ?? 1

  useEffect(() => {
    const h1 = document.querySelector<HTMLElement>('main h1')
    if (h1) {
      h1.tabIndex = -1
      h1.focus({ preventScroll: true })
    }
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="min-h-dvh pb-24 lg:pb-0">
      <a href="#main" className="sr-only z-50 rounded-md bg-white px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      {/* Figma Desktop & Mobile Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-ink-150 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <RD.Root open={drawer} onOpenChange={setDrawer}>
              <RD.Trigger className="grid size-10 place-items-center rounded-xl border border-ink-150 text-ink-700 hover:bg-ink-100 lg:hidden" aria-label="Open menu">
                <Menu className="size-5" aria-hidden />
              </RD.Trigger>
              <RD.Portal>
                <RD.Overlay className="fixed inset-0 z-40 bg-black/50 lg:hidden" />
                <RD.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-white px-4 py-5 shadow-xl lg:hidden">
                  <div className="mb-6 flex items-center justify-between px-2">
                    <RD.Title asChild><div><Logo /></div></RD.Title>
                    <RD.Close className="grid size-10 place-items-center rounded-lg hover:bg-ink-100" aria-label="Close menu">
                      <X className="size-5" aria-hidden />
                    </RD.Close>
                  </div>
                  <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto">
                    {[
                      { to: '/', label: 'Dashboard', icon: Home, match: (p: string) => p === '/' },
                      { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight, match: (p: string) => p.startsWith('/transactions') },
                      { to: '/destinations', label: 'Destination', icon: Wallet, match: (p: string) => p.startsWith('/destinations') || p.startsWith('/wallets') || p.startsWith('/beneficiaries') },
                      { to: '/rules', label: 'Split Rules', icon: Split, match: (p: string) => p.startsWith('/rules') || p.startsWith('/split-runs') },
                      { to: '/notifications', label: 'Notifications', icon: Bell, match: (p: string) => p.startsWith('/notifications') },
                      { to: '/account', label: 'Salary account', icon: Landmark, match: (p: string) => p.startsWith('/account') },
                      { to: '/settings', label: 'Profile & setting', icon: Settings, match: (p: string) => p.startsWith('/settings') },
                    ].map(({ to, label, icon: Icon, match }) => {
                      const active = match(location.pathname)
                      return (
                        <NavLink
                          key={to}
                          to={to}
                          onClick={() => setDrawer(false)}
                          className={cn(
                            'flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
                            active ? 'bg-brand-50 text-[#1f6493]' : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
                          )}
                        >
                          <Icon className={cn('size-5', active && 'text-[#33a7f5]')} aria-hidden />
                          <span className="flex-1">{label}</span>
                          {to === '/notifications' && unread > 0 && (
                            <span className="rounded-full bg-[#1b77b5] px-2 py-0.5 text-xs font-semibold text-white">{unread > 99 ? '99+' : unread}</span>
                          )}
                        </NavLink>
                      )
                    })}
                  </nav>
                  <div className="border-t border-ink-150 pt-3">
                    <Link
                      to="/admin/login"
                      onClick={() => setDrawer(false)}
                      className="mb-1 flex h-10 items-center gap-3 rounded-xl px-3 text-xs font-medium text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                    >
                      <ShieldCheck className="size-4" aria-hidden /> Admin portal
                    </Link>
                    <button
                      type="button"
                      onClick={() => { setDrawer(false); setConfirmOut(true) }}
                      className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-danger-600 hover:bg-danger-50"
                    >
                      <LogOut className="size-5" aria-hidden /> Sign out
                    </button>
                  </div>
                </RD.Content>
              </RD.Portal>
            </RD.Root>

            <Link to="/" aria-label="PaySplit home">
              <Logo />
            </Link>
          </div>

          {/* Centered Top Navigation Links matching Figma */}
          <nav aria-label="Main" className="hidden h-full items-center gap-7 lg:flex">
            {DESKTOP_TABS.map((tab) => {
              const active = tab.match(location.pathname)
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative inline-flex h-full items-center px-1 text-sm transition-colors',
                    active ? 'font-semibold text-ink-900' : 'font-medium text-ink-500 hover:text-ink-900',
                  )}
                >
                  {tab.label}
                  {active && <span className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-[#33a7f5]" aria-hidden />}
                </Link>
              )
            })}
          </nav>

          {/* Right Utilities: Search + Bell + User Pill Popover */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="grid size-10 place-items-center rounded-xl border border-ink-150 bg-white text-ink-700 transition-colors hover:bg-ink-50"
            >
              <Search className="size-4" aria-hidden />
            </button>

            <Link
              to="/notifications"
              className="relative grid size-10 place-items-center rounded-xl border border-ink-150 bg-white text-ink-700 transition-colors hover:bg-ink-50"
              aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
            >
              <Bell className="size-4" aria-hidden />
              {unread > 0 && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-danger-600 ring-2 ring-white" aria-hidden />}
            </Link>

            <Popover.Root open={accountOpen} onOpenChange={setAccountOpen}>
              <Popover.Trigger className="flex h-10 items-center gap-2 rounded-xl border border-ink-150 bg-white px-2 pr-3 transition-colors hover:bg-ink-50">
                <Avatar src={user?.profileImageUrl} first={user?.firstName} last={user?.lastName} size={28} />
                <span className="hidden max-w-28 truncate text-sm font-medium text-ink-900 sm:inline">
                  {user?.firstName ?? 'Account'}
                </span>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content align="end" sideOffset={8} className="z-50 w-80 rounded-2xl border border-ink-150 bg-white p-4 shadow-xl">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <Avatar src={user?.profileImageUrl} first={user?.firstName} last={user?.lastName} size={40} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink-900">
                          {user ? `${user.firstName} ${user.lastName}` : 'PaySplit User'}
                        </p>
                        <p className="text-xs text-ink-500">Tier {tier}</p>
                      </div>
                    </div>
                    <Popover.Close className="grid size-7 place-items-center rounded-lg text-ink-500 hover:bg-ink-100" aria-label="Close account card">
                      <X className="size-4" aria-hidden />
                    </Popover.Close>
                  </div>

                  <div className="mt-4 rounded-xl border border-ink-150 bg-[#fbfbfb] p-3.5 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-ink-500">Account Number:</p>
                        <p className="mt-0.5 text-xl font-bold tracking-tight text-ink-900 tabular">
                          {salaryAcct?.accountNumber ?? 'Not issued yet'}
                        </p>
                      </div>
                      {salaryAcct?.accountNumber && (
                        <button
                          type="button"
                          aria-label="Copy salary account number"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(salaryAcct.accountNumber!)
                              setCopiedAcct(true)
                              toast.success('Account number copied')
                              setTimeout(() => setCopiedAcct(false), 1800)
                            } catch {
                              toast.error('Could not copy account number')
                            }
                          }}
                          className="grid size-7 place-items-center rounded-md text-success-700 hover:bg-success-50"
                        >
                          {copiedAcct ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                        </button>
                      )}
                    </div>
                    <div className="mt-2.5 space-y-1.5 text-xs">
                      <div>
                        <span className="block text-ink-500">Account Name:</span>
                        <span className="font-medium text-ink-900">
                          {salaryAcct?.accountName ?? (user ? `${user.firstName} ${user.lastName}` : '—')}
                        </span>
                      </div>
                      <div>
                        <span className="block text-ink-500">Bank Name:</span>
                        <span className="font-medium text-ink-900">{salaryAcct?.bankName ?? 'Providus Bank / PaySplit'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => { setAccountOpen(false); setConfirmOut(true) }}
                    >
                      Log Out
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => { setAccountOpen(false); navigate('/settings') }}
                    >
                      View Profile
                    </Button>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-ink-150 pt-2.5 text-xs text-ink-500">
                    <Link to="/account" onClick={() => setAccountOpen(false)} className="hover:text-ink-900 hover:underline">
                      Salary account &amp; sandbox
                    </Link>
                    <Link to="/admin/login" onClick={() => setAccountOpen(false)} className="hover:text-ink-900 hover:underline">
                      Admin portal
                    </Link>
                  </div>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        <Outlet />
      </main>

      {/* Figma Mobile Floating Bottom Capsule Pill Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="no-print fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-md items-center justify-between rounded-full border border-ink-150 bg-white/95 px-2 py-1.5 shadow-lg backdrop-blur lg:hidden"
      >
        {MOBILE_PILL.map(({ to, label, icon: Icon, match }) => {
          const active = match(location.pathname)
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[11px] font-medium transition-colors',
                active ? 'bg-brand-50 text-[#1f6493]' : 'text-ink-600 hover:text-ink-900',
              )}
            >
              <Icon className={cn('size-4', active && 'text-[#33a7f5]')} aria-hidden />
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>

      <QuickSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />

      <ConfirmDialog
        open={confirmOut}
        onOpenChange={setConfirmOut}
        title="Sign out of Paysplit?"
        description="If you sign out you'll need to sign in again to access your account."
        confirmLabel="Sign out"
        tone="primary"
        loading={pending}
        onConfirm={signOut}
      />
    </div>
  )
}

function QuickSearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const wallets = useWallets()
  const beneficiaries = useBeneficiaries({ limit: 25 })
  const rules = useRules({ limit: 25 })

  const items = useMemo(() => {
    const base = [
      { label: 'Dashboard', sub: 'Overview & cash flow', to: '/' },
      { label: 'Transactions', sub: 'Full ledger & CSV export', to: '/transactions' },
      { label: 'Destination · Wallets', sub: 'Goal pots', to: '/destinations?tab=wallets' },
      { label: 'Destination · Beneficiaries', sub: 'Saved bank recipients', to: '/destinations?tab=beneficiaries' },
      { label: 'Split Rules', sub: 'Salary allocation rules', to: '/rules' },
      { label: 'Salary Account', sub: 'Account details & simulate credit', to: '/account' },
      { label: 'Profile & Setting', sub: 'Personal details, salary & security', to: '/settings' },
      { label: 'KYC Verification', sub: 'Identity & biometric liveness', to: '/kyc' },
      { label: 'Notifications', sub: 'Activity feed', to: '/notifications' },
      ...(wallets.data ?? []).map((w) => ({ label: w.name, sub: `Wallet · ${w.category.name}`, to: `/wallets/${w.id}` })),
      ...(beneficiaries.data?.data ?? []).map((b) => ({ label: cleanName(b.accountName), sub: `Beneficiary · ${b.bankName}`, to: `/beneficiaries/${b.id}` })),
      ...(rules.data?.data ?? []).map((r) => ({ label: r.name, sub: `Split rule · ${r.displayValue}`, to: '/rules' })),
    ]
    const q = query.trim().toLowerCase()
    if (!q) return base.slice(0, 8)
    return base.filter((x) => x.label.toLowerCase().includes(q) || x.sub.toLowerCase().includes(q)).slice(0, 10)
  }, [query, wallets.data, beneficiaries.data, rules.data])

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Quick search" description="Jump to a screen, wallet, beneficiary, or split rule.">
      <div className="space-y-4">
        <SearchInput label="Search PaySplit" placeholder="Type wallet, beneficiary, rule, or page…" value={query} onChange={setQuery} />
        <ul className="divide-y divide-ink-150 rounded-xl border border-ink-150">
          {items.length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-ink-500">No matching results.</li>
          ) : (
            items.map((item) => (
              <li key={`${item.to}-${item.label}`}>
                <button
                  type="button"
                  onClick={() => { onOpenChange(false); setQuery(''); navigate(item.to) }}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm hover:bg-ink-50"
                >
                  <span className="font-medium text-ink-900">{item.label}</span>
                  <span className="text-xs text-ink-500">{item.sub}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </Dialog>
  )
}
