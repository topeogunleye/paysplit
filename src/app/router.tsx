import { lazy, Suspense, type ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import { PublicOnly, RequireAuth, RootEntry } from '@/auth/guards'
import { AdminPublicOnly, RequireAdmin } from '@/features/admin/AdminGuards'
import { AdminShell } from '@/features/admin/AdminShell'
import { LoadingBlock } from '@/components/ui/States'
import { NotFound, RouteError } from './RouteStates'

/** Route-level code splitting: each screen ships as its own chunk. */
function page(loader: () => Promise<{ default: ComponentType }>) {
  const C = lazy(loader)
  return (
    <Suspense fallback={<LoadingBlock label="Loading page" rows={4} />}>
      <C />
    </Suspense>
  )
}

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      // Root: dark Landing Page when signed out, Dashboard shell when signed in
      {
        path: '/',
        element: <RootEntry />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: page(() => import('@/features/dashboard/DashboardPage')) },
        ],
      },

      // Auth routes
      {
        element: <PublicOnly />,
        children: [
          { path: '/login', element: page(() => import('@/features/auth/LoginPage')) },
          { path: '/signup', element: page(() => import('@/features/auth/SignupPage')) },
          { path: '/forgot-password', element: page(() => import('@/features/auth/ForgotPasswordPage')) },
        ],
      },

      // Authenticated user app routes
      {
        element: <RequireAuth />,
        children: [
          {
            element: <RootEntry />,
            errorElement: <RouteError />,
            children: [
              { path: 'kyc', element: page(() => import('@/features/kyc/KycPage')) },
              { path: 'rules', element: page(() => import('@/features/rules/RulesPage')) },
              { path: 'destinations', element: page(() => import('@/features/destinations/DestinationsPage')) },
              { path: 'wallets', element: page(() => import('@/features/wallets/WalletsPage')) },
              { path: 'wallets/:id', element: page(() => import('@/features/wallets/WalletDetailPage')) },
              { path: 'beneficiaries', element: page(() => import('@/features/beneficiaries/BeneficiariesPage')) },
              { path: 'beneficiaries/:id', element: page(() => import('@/features/beneficiaries/BeneficiaryDetailPage')) },
              { path: 'transactions', element: page(() => import('@/features/transactions/TransactionsPage')) },
              { path: 'transactions/:id', element: page(() => import('@/features/transactions/TransactionDetailPage')) },
              { path: 'split-runs/:id', element: page(() => import('@/features/rules/SplitRunPage')) },
              { path: 'notifications', element: page(() => import('@/features/notifications/NotificationsPage')) },
              { path: 'settings', element: page(() => import('@/features/settings/SettingsPage')) },
              { path: 'account', element: page(() => import('@/features/account/SalaryAccountPage')) },
            ],
          },
        ],
      },

      // Admin portal routes
      {
        element: <AdminPublicOnly />,
        children: [
          { path: '/admin/login', element: page(() => import('@/features/admin/AdminLoginPage')) },
        ],
      },
      {
        path: '/admin',
        element: <RequireAdmin />,
        errorElement: <RouteError />,
        children: [
          {
            element: <AdminShell />,
            errorElement: <RouteError />,
            children: [
              { index: true, element: page(() => import('@/features/admin/AdminOverviewPage')) },
              { path: 'users', element: page(() => import('@/features/admin/AdminUsersPage')) },
              { path: 'users/:id', element: page(() => import('@/features/admin/AdminUserDetailPage')) },
              { path: 'salary-payments', element: page(() => import('@/features/admin/AdminSalaryPaymentsPage')) },
              { path: 'settings', element: page(() => import('@/features/admin/AdminSettingsPage')) },
            ],
          },
        ],
      },

      { path: '*', element: <NotFound /> },
    ],
  },
])
