import { lazy, Suspense, type ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import { PublicOnly, RequireAuth } from '@/auth/guards'
import { AppShell } from '@/components/layout/AppShell'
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
      {
        element: <PublicOnly />,
        children: [
          { path: '/login', element: page(() => import('@/features/auth/LoginPage')) },
          { path: '/signup', element: page(() => import('@/features/auth/SignupPage')) },
          { path: '/forgot-password', element: page(() => import('@/features/auth/ForgotPasswordPage')) },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            errorElement: <RouteError />,
            children: [
              { index: true, element: page(() => import('@/features/dashboard/DashboardPage')) },
              { path: 'kyc', element: page(() => import('@/features/kyc/KycPage')) },
              { path: 'rules', element: page(() => import('@/features/rules/RulesPage')) },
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
              { path: '*', element: <NotFound /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])
