import { isApiError, request, type RequestOptions } from './client'
import type { Beneficiary, KycStatus, Paginated, SplitRule, StepStatus, Transaction, TransactionDetail, User, Wallet } from './types'
import { endAdminSession, getAdminToken } from '@/auth/adminSession'

type Q = Record<string, string | number | boolean | undefined>

async function adminRequest<T>(path: string, opts: Omit<RequestOptions, 'token' | 'auth'> = {}): Promise<T> {
  const token = getAdminToken()
  try {
    return await request<T>(path, { ...opts, auth: false, token: token ?? undefined })
  } catch (err) {
    if (isApiError(err) && err.status === 401 && token) endAdminSession('expired')
    throw err
  }
}

export interface AdminUserProfile {
  id: string
  email: string
  firstName: string
  lastName: string
  phoneNumber: string | null
  role: string
  createdAt: string
}

export interface AdminOverview {
  totalUsers: number
  verifiedUsers: number
  unverifiedUsers: number
  pendingVerification: number
  verificationRate: number
  totalSalaryPaid: number
  paidUsersCount: number
}

export interface AdminEmployeeRow {
  id: string
  firstName: string
  lastName: string
  email: string
  country: string
  joinedAt: string
  kycStatus: KycStatus | string
  kycSummary: string
  status: string
  bankName: string | null
  maskedAccountNumber: string | null
  currency: string
  totalSalaryPaid: number
  paydayLabel: string | null
  salaryAmount: number | null
  paidThisCycle: boolean
}

export interface AdminSalaryPayment {
  id: string
  reference: string
  userId?: string
  employeeName: string
  employeeEmail: string
  status: string
  amount: number
  currency: string
  senderName: string | null
  providerReference: string | null
  createdAt: string
}

export interface AdminUserDetail {
  id: string
  firstName: string
  lastName: string
  email: string
  country: string
  joinedAt: string
  kycStatus: string
  activeWallets: number
  cumulativeWalletBalance: number
  savedBeneficiaries: number
  beneficiaryCategoriesCount: number
  activeSplitRules: number
  expectedSalaryDate: string | null
}

export interface AdminUserVerification {
  accountNumber: string | null
  accountName: string | null
  bankName: string | null
  salaryAmount: number | null
  phoneNumber: string | null
  maskedIdNumber: string | null
  idMethod: string | null
  checklist: {
    id: string
    label: string
    submittedAt: string | null
    status: StepStatus | string
    reviewer: string | null
  }[]
}

const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})
const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback)
const optStr = (v: unknown): string | null => (typeof v === 'string' && v ? v : null)

function normalizePage<T>(raw: unknown, mapItem: (x: unknown) => T): Paginated<T> {
  const o = rec(raw)
  const list = Array.isArray(o.data) ? o.data : Array.isArray(o.items) ? o.items : Array.isArray(raw) ? raw : []
  const pg = rec(o.pagination)
  const total = num(pg.total, list.length)
  const limit = Math.max(1, num(pg.limit, 10))
  const page = Math.max(1, num(pg.page, 1))
  const pages = Math.max(1, num(pg.pages, Math.ceil(total / limit)))
  return { data: list.map(mapItem), pagination: { total, page, limit, pages } }
}

function normalizeAdminUser(raw: unknown): AdminUserProfile {
  const o = rec(raw)
  const u = rec(o.user ?? o)
  return {
    id: str(u.id),
    email: str(u.email),
    firstName: str(u.firstName, 'Admin'),
    lastName: str(u.lastName),
    phoneNumber: optStr(u.phoneNumber),
    role: str(u.role, 'Admin'),
    createdAt: str(u.createdAt),
  }
}

function normalizeOverview(raw: unknown): AdminOverview {
  const o = rec(raw)
  const s = rec(o.stats ?? o.cards ?? o)
  const totalUsers = num(s.totalUsers ?? s.total)
  const verifiedUsers = num(s.verifiedUsers ?? s.verified)
  const unverifiedUsers = num(s.unverifiedUsers ?? s.unverified, Math.max(0, totalUsers - verifiedUsers))
  return {
    totalUsers,
    verifiedUsers,
    unverifiedUsers,
    pendingVerification: num(s.pendingVerification ?? s.pendingUsers, unverifiedUsers),
    verificationRate: num(s.verificationRate, totalUsers > 0 ? Math.round((verifiedUsers / totalUsers) * 100) : 0),
    totalSalaryPaid: num(s.totalSalaryPaid ?? s.salaryPaid ?? s.totalPaid),
    paidUsersCount: num(s.paidUsersCount ?? s.paidEmployees ?? s.disbursedUsers),
  }
}

function normalizeEmployee(raw: unknown): AdminEmployeeRow {
  const o = rec(raw)
  const sa = rec(o.salaryAccount)
  const kyc = rec(o.kyc)
  const inc = rec(o.income)
  const payIn = rec(o.payIn)
  const kycStatus = str(o.kycStatus ?? kyc.status, 'not_started')
  return {
    id: str(o.id),
    firstName: str(o.firstName),
    lastName: str(o.lastName),
    email: str(o.email),
    country: str(o.country ?? o.countryName ?? o.countryCode, '—'),
    joinedAt: str(o.createdAt ?? o.joinedAt),
    kycStatus,
    kycSummary: str(o.kycSummary ?? kyc.summary, kycStatus === 'approved' ? 'BVN + Biometrics ID' : 'Pending verification'),
    status: str(o.status, kycStatus === 'approved' ? 'Active' : 'Pending'),
    bankName: optStr(sa.bankName ?? o.bankName),
    maskedAccountNumber: optStr(sa.maskedAccountNumber ?? o.maskedAccountNumber),
    currency: str(sa.currency ?? o.currency, 'NGN'),
    totalSalaryPaid: num(o.totalSalaryPaid ?? o.totalPaid ?? o.salaryPaid),
    paydayLabel: optStr(inc.paydayLabel ?? o.paydayLabel ?? (typeof o.paydayDay === 'number' ? `${o.paydayDay}` : null)),
    salaryAmount: typeof (inc.monthlyAmount ?? o.salaryAmount) === 'number' ? num(inc.monthlyAmount ?? o.salaryAmount) : null,
    paidThisCycle: Boolean(o.paidThisCycle ?? payIn.paid),
  }
}

function normalizeSalaryPayment(raw: unknown): AdminSalaryPayment {
  const o = rec(raw)
  const emp = rec(o.employee ?? o.user)
  const firstName = str(emp.firstName)
  const lastName = str(emp.lastName)
  const fullName = `${firstName} ${lastName}`.trim()
  return {
    id: str(o.id ?? o.reference),
    reference: str(o.reference ?? o.id),
    userId: optStr(emp.id ?? o.userId) ?? undefined,
    employeeName: str(o.employeeName, fullName || 'Employee'),
    employeeEmail: str(o.employeeEmail ?? emp.email),
    status: str(o.status, 'completed'),
    amount: num(o.amount),
    currency: str(o.currency, 'NGN'),
    senderName: optStr(o.senderName ?? o.employerName),
    providerReference: optStr(o.providerReference),
    createdAt: str(o.createdAt ?? o.completedAt),
  }
}

function normalizeUserDetail(raw: unknown): AdminUserDetail {
  const o = rec(raw)
  const u = rec(o.user ?? o)
  const stats = rec(o.stats ?? o.cards ?? o)
  const wallets = rec(stats.wallets)
  const ben = rec(stats.beneficiaries)
  const rules = rec(stats.splitRules ?? stats.rules)
  return {
    id: str(u.id),
    firstName: str(u.firstName),
    lastName: str(u.lastName),
    email: str(u.email),
    country: str(u.country ?? u.countryName ?? u.countryCode, '—'),
    joinedAt: str(u.createdAt ?? u.joinedAt),
    kycStatus: str(u.kycStatus, 'not_started'),
    activeWallets: num(stats.activeWallets ?? wallets.count),
    cumulativeWalletBalance: num(stats.cumulativeWalletBalance ?? wallets.total),
    savedBeneficiaries: num(stats.savedBeneficiaries ?? ben.count),
    beneficiaryCategoriesCount: num(stats.beneficiaryCategoriesCount ?? ben.categoriesCount),
    activeSplitRules: num(stats.activeSplitRules ?? rules.activeCount),
    expectedSalaryDate: optStr(stats.expectedSalaryDate ?? stats.paydayLabel ?? o.expectedSalaryDate),
  }
}

function normalizeVerification(raw: unknown): AdminUserVerification {
  const o = rec(raw)
  const acct = rec(o.account ?? o.salaryAccount)
  const details = rec(o.details ?? o.otherDetails ?? o)
  const listRaw = Array.isArray(o.checklist) ? o.checklist : Array.isArray(o.kycChecklist) ? o.kycChecklist : []
  const checklist = listRaw.map((item, i) => {
    const c = rec(item)
    return {
      id: str(c.id ?? c.type, `item-${i}`),
      label: str(c.label ?? c.title ?? c.type, 'Check'),
      submittedAt: optStr(c.submittedAt ?? c.updatedAt),
      status: str(c.status, 'pending'),
      reviewer: optStr(c.reviewer ?? c.verifiedBy),
    }
  })

  if (checklist.length === 0) {
    const liveness = rec(o.liveness)
    const identity = rec(o.identity)
    if (Object.keys(liveness).length > 0) {
      checklist.push({
        id: 'liveness',
        label: 'Biometric Selfie',
        submittedAt: optStr(liveness.submittedAt ?? liveness.updatedAt),
        status: str(liveness.status, 'not_started'),
        reviewer: optStr(liveness.reviewer) ?? 'Automated Liveness AI',
      })
    }
    if (Object.keys(identity).length > 0) {
      checklist.push({
        id: 'identity',
        label: str(identity.method, 'BVN').toUpperCase(),
        submittedAt: optStr(identity.submittedAt ?? identity.updatedAt),
        status: str(identity.status, 'not_started'),
        reviewer: optStr(identity.reviewer),
      })
    }
  }

  return {
    accountNumber: optStr(acct.accountNumber),
    accountName: optStr(acct.accountName),
    bankName: optStr(acct.bankName),
    salaryAmount: typeof (details.salaryAmount ?? details.monthlySalary) === 'number' ? num(details.salaryAmount ?? details.monthlySalary) : null,
    phoneNumber: optStr(details.phoneNumber),
    maskedIdNumber: optStr(details.maskedIdNumber ?? details.governmentId),
    idMethod: optStr(details.idMethod ?? details.method),
    checklist,
  }
}

export const adminApi = {
  login: async (b: { email: string; password: string; rememberMe: boolean }) => {
    const res = await request<{ accessToken: string; expiresIn?: number; user: User }>('/admin/auth/login', {
      method: 'POST',
      body: b,
      auth: false,
    })
    return { ...res, admin: normalizeAdminUser(res.user) }
  },
  me: async () => normalizeAdminUser(await adminRequest<unknown>('/admin/me')),
  updateMe: async (b: { firstName?: string; lastName?: string; phoneNumber?: string }) =>
    normalizeAdminUser(await adminRequest<unknown>('/admin/me', { method: 'PATCH', body: b })),
  changePassword: (b: { currentPassword: string; newPassword: string; confirmPassword: string }) =>
    adminRequest<{ accessToken?: string; expiresIn?: number }>('/auth/password/change', { method: 'POST', body: b }),
  logout: () => adminRequest<unknown>('/auth/logout', { method: 'POST' }),

  overview: async () => normalizeOverview(await adminRequest<unknown>('/admin/overview')),
  salaryPayments: async (q: Q) => normalizePage(await adminRequest<unknown>('/admin/salary-payments', { query: q }), normalizeSalaryPayment),
  salaryPayment: async (reference: string) =>
    normalizeSalaryPayment(await adminRequest<unknown>(`/admin/salary-payments/${encodeURIComponent(reference)}`)),
  users: async (q: Q) => normalizePage(await adminRequest<unknown>('/admin/users', { query: q }), normalizeEmployee),
  user: async (id: string) => normalizeUserDetail(await adminRequest<unknown>(`/admin/users/${encodeURIComponent(id)}`)),
  userVerification: async (id: string) =>
    normalizeVerification(await adminRequest<unknown>(`/admin/users/${encodeURIComponent(id)}/verification`)),
  userTransactions: (id: string, q: Q) =>
    adminRequest<Paginated<Transaction>>(`/admin/users/${encodeURIComponent(id)}/transactions`, { query: q }),
  userTransaction: (id: string, reference: string) =>
    adminRequest<TransactionDetail>(`/admin/users/${encodeURIComponent(id)}/transactions/${encodeURIComponent(reference)}`),
  userSplitRules: (id: string, q: Q) =>
    adminRequest<Paginated<SplitRule>>(`/admin/users/${encodeURIComponent(id)}/split-rules`, { query: q }),
  userWallets: async (id: string) => {
    const raw = await adminRequest<unknown>(`/admin/users/${encodeURIComponent(id)}/wallets`)
    if (Array.isArray(raw)) return raw as Wallet[]
    const o = rec(raw)
    return (Array.isArray(o.data) ? o.data : Array.isArray(o.wallets) ? o.wallets : []) as Wallet[]
  },
  userWalletActivity: (id: string, q: Q) =>
    adminRequest<Paginated<Transaction>>(`/admin/users/${encodeURIComponent(id)}/wallets/activity`, { query: q }),
  userBeneficiaries: (id: string, q: Q) =>
    adminRequest<Paginated<Beneficiary>>(`/admin/users/${encodeURIComponent(id)}/beneficiaries`, { query: q }),
}
