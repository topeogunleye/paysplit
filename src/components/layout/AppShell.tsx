import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import * as RD from '@radix-ui/react-dialog'
import * as DM from '@radix-ui/react-dropdown-menu'
import { ArrowLeftRight, Bell, ChevronDown, Home, LogOut, Menu, Settings, Split, Users, Wallet, X } from 'lucide-react'
import { useMe, useNotifications } from '@/api/hooks'
import { useSignOut } from '@/auth/useSignOut'
import { Avatar } from '@/components/ui/Avatar'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { cn } from '@/lib/cn'
import { Logo } from './Logo'

const NAV = [
  { to: '/', label: 'Dashboard', icon: Home, end: true },
  { to: '/rules', label: 'Split rules', icon: Split },
  { to: '/wallets', label: 'Wallets', icon: Wallet },
  { to: '/beneficiaries', label: 'Beneficiaries', icon: Users },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function NavItems({ onNavigate, unread }: { onNavigate?: () => void; unread: number }) {
  return (
    <ul className="space-y-1">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
              )
            }
          >
            <Icon className="size-5" aria-hidden />
            <span className="flex-1">{label}</span>
            {to === '/notifications' && unread > 0 && (
              <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-semibold text-white">
                {unread > 99 ? '99+' : unread}
                <span className="sr-only"> unread</span>
              </span>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

export function AppShell() {
  const me = useMe()
  const notifications = useNotifications({ limit: 1 }, { poll: true })
  const unread = notifications.data?.unreadCount ?? 0
  const [drawer, setDrawer] = useState(false)
  const [confirmOut, setConfirmOut] = useState(false)
  const { signOut, pending } = useSignOut()
  const location = useLocation()
  const user = me.data?.user

  // Move focus to the main heading on route change so screen-reader users hear the new page.
  useEffect(() => {
    const h1 = document.querySelector<HTMLElement>('main h1')
    if (h1) {
      h1.tabIndex = -1
      h1.focus({ preventScroll: true })
    }
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="min-h-dvh lg:pl-64 print:pl-0">
      <a href="#main" className="sr-only z-50 rounded-md bg-white px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-ink-200 bg-white px-4 py-5 lg:flex">
        <Link to="/" className="mb-8 px-2" aria-label="PaySplit home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex-1">
          <NavItems unread={unread} />
        </nav>
        <button
          type="button"
          onClick={() => setConfirmOut(true)}
          className="flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-600 hover:bg-ink-100 hover:text-ink-900"
        >
          <LogOut className="size-5" aria-hidden /> Sign out
        </button>
      </aside>

      {/* Top bar */}
      <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-ink-200 bg-white/90 px-4 backdrop-blur sm:px-6">
        <RD.Root open={drawer} onOpenChange={setDrawer}>
          <RD.Trigger className="grid size-10 place-items-center rounded-lg text-ink-700 hover:bg-ink-100 lg:hidden" aria-label="Open menu">
            <Menu className="size-5" aria-hidden />
          </RD.Trigger>
          <RD.Portal>
            <RD.Overlay className="fixed inset-0 z-40 bg-ink-900/50 lg:hidden" />
            <RD.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-white px-4 py-5 lg:hidden">
              <div className="mb-6 flex items-center justify-between px-2">
                <RD.Title asChild><div><Logo /></div></RD.Title>
                <RD.Close className="grid size-10 place-items-center rounded-lg hover:bg-ink-100" aria-label="Close menu">
                  <X className="size-5" aria-hidden />
                </RD.Close>
              </div>
              <nav aria-label="Main" className="flex-1 overflow-y-auto">
                <NavItems unread={unread} onNavigate={() => setDrawer(false)} />
              </nav>
              <button
                type="button"
                onClick={() => { setDrawer(false); setConfirmOut(true) }}
                className="flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-600 hover:bg-ink-100"
              >
                <LogOut className="size-5" aria-hidden /> Sign out
              </button>
            </RD.Content>
          </RD.Portal>
        </RD.Root>
        <Link to="/" className="lg:hidden" aria-label="PaySplit home"><Logo /></Link>

        <div className="ml-auto flex items-center gap-2">
          <Link
            to="/notifications"
            className="relative grid size-10 place-items-center rounded-lg text-ink-700 hover:bg-ink-100"
            aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          >
            <Bell className="size-5" aria-hidden />
            {unread > 0 && <span className="absolute top-2 right-2 size-2.5 rounded-full bg-danger-600 ring-2 ring-white" aria-hidden />}
          </Link>
          <DM.Root>
            <DM.Trigger className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-ink-100">
              <Avatar src={user?.profileImageUrl} first={user?.firstName} last={user?.lastName} size={34} />
              <span className="sr-only max-w-40 truncate text-sm font-medium text-ink-900 sm:not-sr-only">
                {user ? `${user.firstName} ${user.lastName}` : 'Account'}
              </span>
              <span className="sr-only">, account menu</span>
              <ChevronDown className="size-4 text-ink-500" aria-hidden />
            </DM.Trigger>
            <DM.Portal>
              <DM.Content align="end" sideOffset={6} className="z-50 min-w-52 rounded-xl border border-ink-200 bg-white p-1.5 shadow-lg">
                {user && (
                  <div className="px-2.5 py-2">
                    <p className="truncate text-sm font-medium">{user.firstName} {user.lastName}</p>
                    <p className="truncate text-xs text-ink-500">{user.email}</p>
                  </div>
                )}
                <DM.Separator className="my-1 h-px bg-ink-200" />
                <MenuLink to="/settings">Profile & settings</MenuLink>
                <MenuLink to="/account">Salary account</MenuLink>
                <DM.Item
                  onSelect={() => setConfirmOut(true)}
                  className="flex h-10 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm text-danger-700 outline-none data-[highlighted]:bg-danger-50"
                >
                  <LogOut className="size-4" aria-hidden /> Sign out
                </DM.Item>
              </DM.Content>
            </DM.Portal>
          </DM.Root>
        </div>
      </header>

      <main id="main" className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        <Outlet />
      </main>

      <ConfirmDialog
        open={confirmOut}
        onOpenChange={setConfirmOut}
        title="Sign out of PaySplit?"
        description="You'll be signed out on all your devices. Your split rules keep running as scheduled."
        confirmLabel="Sign out"
        loading={pending}
        onConfirm={signOut}
      />
    </div>
  )
}

function MenuLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <DM.Item asChild>
      <Link to={to} className="flex h-10 items-center rounded-md px-2.5 text-sm text-ink-700 outline-none data-[highlighted]:bg-ink-100">
        {children}
      </Link>
    </DM.Item>
  )
}
