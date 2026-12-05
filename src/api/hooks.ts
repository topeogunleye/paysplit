/**
 * React Query hooks. Server state lives only here — components never copy it
 * into local state. Keys are hierarchical so one invalidation refreshes every
 * view of a resource (list + detail + summaries).
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import * as api from './endpoints'
import type * as T from './types'

type Q = Record<string, string | number | boolean | undefined>

export const qk = {
  me: ['me'] as const,
  dashboard: ['dashboard'] as const,
  cashFlow: (q: object) => ['dashboard', 'cash-flow', q] as const,
  salaryAccount: ['salary-account'] as const,
  income: ['income'] as const,
  profile: ['profile'] as const,
  prefs: ['profile', 'prefs'] as const,
  kyc: ['kyc'] as const,
  countries: ['static', 'countries'] as const,
  categories: ['static', 'categories'] as const,
  accentColors: ['static', 'accent-colors'] as const,
  banks: ['static', 'banks'] as const,
  wallets: ['wallets'] as const,
  wallet: (id: string) => ['wallets', 'detail', id] as const,
  walletTx: (id: string, q: Q) => ['wallets', 'detail', id, 'tx', q] as const,
  walletActivity: (q: Q) => ['wallets', 'activity', q] as const,
  beneficiaries: (q: Q) => ['beneficiaries', 'list', q] as const,
  beneficiary: (id: string) => ['beneficiaries', 'detail', id] as const,
  beneficiaryTx: (id: string, q: Q) => ['beneficiaries', 'detail', id, 'tx', q] as const,
  rules: (q: Q) => ['rules', 'list', q] as const,
  rule: (id: string) => ['rules', 'detail', id] as const,
  rulesSummary: ['rules', 'summary'] as const,
  runs: (q: Q) => ['runs', 'list', q] as const,
  run: (id: string) => ['runs', 'detail', id] as const,
  transactions: (q: T.TxFilters) => ['transactions', 'list', q] as const,
  transaction: (id: string) => ['transactions', 'detail', id] as const,
  notifications: (q: object) => ['notifications', q] as const,
}

/** Anything that moves or reshapes money touches these views. */
export function invalidateMoney(qc: QueryClient) {
  for (const key of ['dashboard', 'rules', 'wallets', 'beneficiaries', 'transactions', 'runs', 'salary-account', 'notifications', 'me']) {
    qc.invalidateQueries({ queryKey: [key] })
  }
}

const STATIC = { staleTime: Infinity, gcTime: Infinity }

// ---------- reads ----------
export const useMe = (enabled = true) =>
  useQuery({ queryKey: qk.me, queryFn: ({ signal }) => api.authApi.me(signal), enabled, staleTime: 60_000 })
export const useDashboard = () => useQuery({ queryKey: qk.dashboard, queryFn: api.dashboardApi.summary })
export const useCashFlow = (q: { from?: string; to?: string } = {}) =>
  useQuery({ queryKey: qk.cashFlow(q), queryFn: () => api.dashboardApi.cashFlow(q), placeholderData: keepPreviousData })
export const useSalaryAccount = () => useQuery({ queryKey: qk.salaryAccount, queryFn: api.accountApi.salaryAccount })
export const useIncome = () => useQuery({ queryKey: qk.income, queryFn: api.accountApi.income, select: (d) => d.income })
export const useProfile = () => useQuery({ queryKey: qk.profile, queryFn: api.accountApi.profile })
export const usePreferences = () => useQuery({ queryKey: qk.prefs, queryFn: api.accountApi.preferences })
export const useKyc = () => useQuery({ queryKey: qk.kyc, queryFn: api.kycApi.status })
export const useCountries = () => useQuery({ queryKey: qk.countries, queryFn: api.kycApi.countries, ...STATIC })
export const useCategories = () => useQuery({ queryKey: qk.categories, queryFn: api.categoriesApi.list, ...STATIC })
export const useAccentColors = () => useQuery({ queryKey: qk.accentColors, queryFn: api.walletsApi.accentColors, ...STATIC })
export const useBanks = (enabled = true) =>
  useQuery({ queryKey: qk.banks, queryFn: api.beneficiariesApi.banks, enabled, staleTime: 24 * 3600_000 })

export const useWallets = () => useQuery({ queryKey: qk.wallets, queryFn: api.walletsApi.list })
export const useWallet = (id: string) => useQuery({ queryKey: qk.wallet(id), queryFn: () => api.walletsApi.get(id) })
export const useWalletTx = (id: string, q: Q) =>
  useQuery({ queryKey: qk.walletTx(id, q), queryFn: () => api.walletsApi.transactions(id, q), placeholderData: keepPreviousData })
export const useWalletActivity = (q: Q) =>
  useQuery({ queryKey: qk.walletActivity(q), queryFn: () => api.walletsApi.activity(q), placeholderData: keepPreviousData })

export const useBeneficiaries = (q: Q) =>
  useQuery({ queryKey: qk.beneficiaries(q), queryFn: () => api.beneficiariesApi.list(q), placeholderData: keepPreviousData })
export const useBeneficiary = (id: string) =>
  useQuery({ queryKey: qk.beneficiary(id), queryFn: () => api.beneficiariesApi.get(id) })
export const useBeneficiaryTx = (id: string, q: Q) =>
  useQuery({ queryKey: qk.beneficiaryTx(id, q), queryFn: () => api.beneficiariesApi.transactions(id, q), placeholderData: keepPreviousData })

export const useRules = (q: Q) =>
  useQuery({ queryKey: qk.rules(q), queryFn: () => api.rulesApi.list(q), placeholderData: keepPreviousData })
export const useRule = (id: string | undefined) =>
  useQuery({ queryKey: qk.rule(id ?? ''), queryFn: () => api.rulesApi.get(id!), enabled: !!id })
export const useRulesSummary = () => useQuery({ queryKey: qk.rulesSummary, queryFn: api.rulesApi.summary })

export const useRuns = (q: Q) =>
  useQuery({ queryKey: qk.runs(q), queryFn: () => api.runsApi.list(q), placeholderData: keepPreviousData })
export const useRun = (id: string) => useQuery({ queryKey: qk.run(id), queryFn: () => api.runsApi.get(id) })

export const useTransactions = (q: T.TxFilters) =>
  useQuery({ queryKey: qk.transactions(q), queryFn: () => api.transactionsApi.list(q), placeholderData: keepPreviousData })
export const useTransaction = (id: string | undefined) =>
  useQuery({ queryKey: qk.transaction(id ?? ''), queryFn: () => api.transactionsApi.get(id!), enabled: !!id })

export const useNotifications = (q: { page?: number; limit?: number; unreadOnly?: boolean }, opts: { poll?: boolean } = {}) =>
  useQuery({
    queryKey: qk.notifications(q),
    queryFn: () => api.notificationsApi.list(q),
    placeholderData: keepPreviousData,
    // Light polling so the bell reflects split runs and transfer updates without a reload.
    refetchInterval: opts.poll ? 60_000 : false,
    refetchIntervalInBackground: false,
  })

// ---------- writes ----------
export function useCreateWallet() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: api.walletsApi.create, onSuccess: () => invalidateMoney(qc) })
}
export function useUpdateWallet(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (b: Parameters<typeof api.walletsApi.update>[1]) => api.walletsApi.update(id, b),
    onSuccess: () => invalidateMoney(qc),
  })
}
export function useDeleteWallet() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: api.walletsApi.remove, onSuccess: () => invalidateMoney(qc) })
}
export function useMoveFromWallet(id: string) {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (amount: number) => api.walletsApi.move(id, amount), onSuccess: () => invalidateMoney(qc) })
}

export function useCreateBeneficiary() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: api.beneficiariesApi.create, onSuccess: () => invalidateMoney(qc) })
}
export function useUpdateBeneficiary(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (b: Parameters<typeof api.beneficiariesApi.update>[1]) => api.beneficiariesApi.update(id, b),
    onSuccess: () => invalidateMoney(qc),
  })
}
export function useDeleteBeneficiary() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: api.beneficiariesApi.remove, onSuccess: () => invalidateMoney(qc) })
}

export function useSaveRule(id?: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (b: T.RuleInput) => (id ? api.rulesApi.update(id, b) : (await api.rulesApi.create(b)).rule),
    onSuccess: () => invalidateMoney(qc),
  })
}

/** Pause/resume with an optimistic flip so the toggle feels instant; rolled back on error. */
export function useToggleRule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: T.RuleStatus }) => api.rulesApi.update(id, { status }),
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: ['rules', 'list'] })
      const snapshots = qc.getQueriesData<T.Paginated<T.SplitRule>>({ queryKey: ['rules', 'list'] })
      for (const [key, data] of snapshots) {
        if (data) qc.setQueryData(key, { ...data, data: data.data.map((r) => (r.id === id ? { ...r, status } : r)) })
      }
      return { snapshots }
    },
    onError: (_e, _v, ctx) => ctx?.snapshots.forEach(([key, data]) => qc.setQueryData(key, data)),
    onSettled: () => invalidateMoney(qc),
  })
}
export function useDeleteRule() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: api.rulesApi.remove, onSuccess: () => invalidateMoney(qc) })
}
export function useRunNow() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: api.runsApi.runNow, onSettled: () => invalidateMoney(qc) })
}
export function useSimulateCredit() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: api.accountApi.simulateCredit, onSettled: () => invalidateMoney(qc) })
}

export function useSaveIncome() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.accountApi.saveIncome,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.income })
      qc.invalidateQueries({ queryKey: qk.profile })
      invalidateMoney(qc)
    },
  })
}

export function useMarkNotificationRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.notificationsApi.markRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
      qc.invalidateQueries({ queryKey: qk.dashboard })
    },
  })
}
export function useMarkAllRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.notificationsApi.markAllRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
      qc.invalidateQueries({ queryKey: qk.dashboard })
    },
  })
}
