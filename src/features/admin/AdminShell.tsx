import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import * as RD from '@radix-ui/react-dialog'
import * as Popover from '@radix-ui/react-popover'
import { Bell, Landmark, LayoutDashboard, LogOut, Menu, Search, Settings, Users, X } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog, Dialog } from '@/components/ui/Dialog'
import { SearchInput } from '@/components/ui/SearchInput'
import { Logo } from '@/components/layout/Logo'
import { cn } from '@/lib/cn'
import { useDebounced } from '@/lib/useDebounced'
import { useAdminMe, useAdminSignOut, useAdminUsers } from './adminHooks'

const NAV_TABS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, match: (p: string) => p === '/admin' },
  { to: '/admin/users', label: 'Manage Users', icon: Users, match: (p: string) => p.startsWith('/admin/users') },
  { to: '/admin/salary-payments', label: 'Salary Payments', icon: Landmark, match: (p: string) => p.startsWith('/admin/salary-payments') },
  { to: '/admin/settings', label: 'Settings', icon: Settings, match: (p: string) => p.startsWith('/admin/settings') },
]

export function AdminShell() {
  const me = useAdminMe()
  const { signOut, pending } = useAdminSignOut()
  const [drawer, setDrawer] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [confirmOut, setConfirmOut] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const admin = me.data

  useEffect(() => {
    const h1 = document.querySelector<HTMLElement>('main h1')
    if (h1) {
      h1.tabIndex = -1
      h1.focus({ preventScroll: true })
    }
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="min-h-dvh pb-20 lg:pb-0">
      <a href="#main" className="sr-only z-50 rounded-md bg-white px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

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
                  <nav aria-label="Admin navigation" className="flex-1 space-y-1">
                    {NAV_TABS.map(({ to, label, icon: Icon, match }) => (
                      <NavLink
                        key={to}
                        to={to}
                        onClick={() => setDrawer(false)}
                        className={cn(
                          'flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium',
                          match(location.pathname) ? 'bg-brand-50 text-[#1f6493]' : 'text-ink-600 hover:bg-ink-100',
                        )}
                      >
                        <Icon className={cn('size-5', match(location.pathname) && 'text-[#33a7f5]')} aria-hidden /> {label}
                      </NavLink>
                    ))}
                  </nav>
                  <button
                    type="button"
                    onClick={() => { setDrawer(false); setConfirmOut(true) }}
                    className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-danger-700 hover:bg-danger-50"
                  >
                    <LogOut className="size-5" aria-hidden /> Sign Out
                  </button>
                </RD.Content>
              </RD.Portal>
            </RD.Root>

            <Link to="/admin" aria-label="PaySplit Admin home">
              <Logo />
            </Link>
          </div>

          <nav aria-label="Admin navigation" className="hidden h-full items-center gap-7 lg:flex">
            {NAV_TABS.map((tab) => {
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

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search users"
              className="grid size-10 place-items-center rounded-xl border border-ink-150 bg-white text-ink-700 hover:bg-ink-50"
            >
              <Search className="size-4" aria-hidden />
            </button>

            <Link
              to="/admin/salary-payments"
              aria-label="Salary payment ledger"
              className="grid size-10 place-items-center rounded-xl border border-ink-150 bg-white text-ink-700 hover:bg-ink-50"
            >
              <Bell className="size-4" aria-hidden />
            </Link>

            <Popover.Root open={profileOpen} onOpenChange={setProfileOpen}>
              <Popover.Trigger className="flex h-10 items-center gap-2 rounded-xl border border-ink-150 bg-white px-2 pr-3 hover:bg-ink-50">
                <Avatar first={admin?.firstName} last={admin?.lastName} size={28} />
                <span className="hidden max-w-28 truncate text-sm font-medium text-ink-900 sm:inline">
                  {admin?.firstName ?? 'Admin'}
                </span>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content align="end" sideOffset={8} className="z-50 w-64 rounded-2xl border border-ink-150 bg-white p-4 shadow-xl">
                  <div className="flex items-center gap-3">
                    <Avatar first={admin?.firstName} last={admin?.lastName} size={40} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink-900">
                        {admin ? `${admin.firstName} ${admin.lastName}` : 'Admin'}
                      </p>
                      <p className="truncate text-xs text-ink-500">{admin?.email ?? 'Admin Portal'}</p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Button variant="secondary" size="sm" onClick={() => { setProfileOpen(false); setConfirmOut(true) }}>
                      Sign Out
                    </Button>
                    <Button size="sm" onClick={() => { setProfileOpen(false); navigate('/admin/settings') }}>
                      Settings
                    </Button>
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

      <AdminSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />

      <ConfirmDialog
        open={confirmOut}
        onOpenChange={setConfirmOut}
        title="Sign out of Admin Portal?"
        confirmLabel="Sign Out"
        tone="primary"
        loading={pending}
        onConfirm={signOut}
      />
    </div>
  )
}

function AdminSearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [search, setSearch] = useState('')
  const debounced = useDebounced(search)
  const navigate = useNavigate()
  const q = useAdminUsers({ search: debounced || undefined, limit: 8 })

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Search Employees" description="Find an employee by name or email.">
      <div className="space-y-4">
        <SearchInput label="Search employees" placeholder="Name or email…" value={search} onChange={setSearch} />
        <ul className="divide-y divide-ink-150 rounded-xl border border-ink-150">
          {q.isPending ? (
            <li className="px-4 py-6 text-center text-sm text-ink-500">Searching…</li>
          ) : (q.data?.data ?? []).length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-ink-500">No matching users.</li>
          ) : (
            q.data?.data.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => { onOpenChange(false); setSearch(''); navigate(`/admin/users/${u.id}`) }}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm hover:bg-ink-50"
                >
                  <div>
                    <p className="font-semibold text-ink-900">{u.firstName} {u.lastName}</p>
                    <p className="text-xs text-ink-500">{u.email}</p>
                  </div>
                  <span className="text-xs font-medium text-[#1b77b5]">View →</span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </Dialog>
  )
}
