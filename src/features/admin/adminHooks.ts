import { useCallback, useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { adminApi } from '@/api/admin'
import { endAdminSession } from '@/auth/adminSession'

type Q = Record<string, string | number | boolean | undefined>

export const adminQk = {
  me: ['admin', 'me'] as const,
  overview: ['admin', 'overview'] as const,
  users: (q: Q) => ['admin', 'users', q] as const,
  user: (id: string) => ['admin', 'user', id] as const,
  userVerification: (id: string) => ['admin', 'user', id, 'verification'] as const,
  userTransactions: (id: string, q: Q) => ['admin', 'user', id, 'transactions', q] as const,
  userTransaction: (id: string, ref: string) => ['admin', 'user', id, 'transaction', ref] as const,
  userSplitRules: (id: string, q: Q) => ['admin', 'user', id, 'split-rules', q] as const,
  userWallets: (id: string) => ['admin', 'user', id, 'wallets'] as const,
  userWalletActivity: (id: string, q: Q) => ['admin', 'user', id, 'wallets-activity', q] as const,
  userBeneficiaries: (id: string, q: Q) => ['admin', 'user', id, 'beneficiaries', q] as const,
  salaryPayments: (q: Q) => ['admin', 'salary-payments', q] as const,
  salaryPayment: (ref: string) => ['admin', 'salary-payment', ref] as const,
}

export const useAdminMe = () => useQuery({ queryKey: adminQk.me, queryFn: adminApi.me, staleTime: 60_000 })
export const useAdminOverview = () => useQuery({ queryKey: adminQk.overview, queryFn: adminApi.overview })

export const useAdminUsers = (q: Q) =>
  useQuery({ queryKey: adminQk.users(q), queryFn: () => adminApi.users(q), placeholderData: keepPreviousData })

export const useAdminSalaryPayments = (q: Q) =>
  useQuery({ queryKey: adminQk.salaryPayments(q), queryFn: () => adminApi.salaryPayments(q), placeholderData: keepPreviousData })

export const useAdminSalaryPayment = (ref?: string) =>
  useQuery({ queryKey: adminQk.salaryPayment(ref ?? ''), queryFn: () => adminApi.salaryPayment(ref!), enabled: !!ref })

export const useAdminUser = (id: string) =>
  useQuery({ queryKey: adminQk.user(id), queryFn: () => adminApi.user(id) })

export const useAdminUserVerification = (id: string) =>
  useQuery({ queryKey: adminQk.userVerification(id), queryFn: () => adminApi.userVerification(id) })

export const useAdminUserTransactions = (id: string, q: Q) =>
  useQuery({ queryKey: adminQk.userTransactions(id, q), queryFn: () => adminApi.userTransactions(id, q), placeholderData: keepPreviousData })

export const useAdminUserTransaction = (id: string, ref?: string) =>
  useQuery({ queryKey: adminQk.userTransaction(id, ref ?? ''), queryFn: () => adminApi.userTransaction(id, ref!), enabled: !!ref })

export const useAdminUserSplitRules = (id: string, q: Q) =>
  useQuery({ queryKey: adminQk.userSplitRules(id, q), queryFn: () => adminApi.userSplitRules(id, q), placeholderData: keepPreviousData })

export const useAdminUserWallets = (id: string) =>
  useQuery({ queryKey: adminQk.userWallets(id), queryFn: () => adminApi.userWallets(id) })

export const useAdminUserWalletActivity = (id: string, q: Q) =>
  useQuery({ queryKey: adminQk.userWalletActivity(id, q), queryFn: () => adminApi.userWalletActivity(id, q), placeholderData: keepPreviousData })

export const useAdminUserBeneficiaries = (id: string, q: Q) =>
  useQuery({ queryKey: adminQk.userBeneficiaries(id, q), queryFn: () => adminApi.userBeneficiaries(id, q), placeholderData: keepPreviousData })

export function useAdminSignOut() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [pending, setPending] = useState(false)

  const signOut = useCallback(async () => {
    setPending(true)
    try { await adminApi.logout() } catch { /* ignore */ }
    finally {
      endAdminSession('signed_out')
      qc.removeQueries({ queryKey: ['admin'] })
      setPending(false)
      navigate('/admin/login', { replace: true })
    }
  }, [qc, navigate])

  return { signOut, pending }
}
