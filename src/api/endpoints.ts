/** Thin, typed wrappers over every user-facing endpoint. No React here. */
import { request } from './client'
import type * as T from './types'

type Q = Record<string, string | number | boolean | undefined>

export const authApi = {
  signup: (b: { firstName: string; lastName: string; email: string }) =>
    request<T.SignupResponse>('/auth/signup', { method: 'POST', body: b, auth: false }),
  verifyEmail: (b: { email: string; code: string }) =>
    request<T.VerifyEmailResponse>('/auth/email/verify', { method: 'POST', body: b, auth: false }),
  resendCode: (email: string) =>
    request<T.ResendResponse>('/auth/email/resend', { method: 'POST', body: { email }, auth: false }),
  setPassword: (setupToken: string, b: { password: string; confirmPassword: string }) =>
    request<T.AuthResponse>('/auth/password/set', { method: 'POST', body: b, token: setupToken, auth: false }),
  login: (b: { email: string; password: string; rememberMe: boolean }) =>
    request<T.AuthResponse>('/auth/login', { method: 'POST', body: b, auth: false }),
  me: (signal?: AbortSignal) => request<T.MeResponse>('/auth/me', { signal }),
  logout: () => request<unknown>('/auth/logout', { method: 'POST' }),
  changePassword: (b: { currentPassword: string; newPassword: string; confirmPassword: string }) =>
    request<Partial<T.AuthResponse> & { accessToken?: string }>('/auth/password/change', { method: 'POST', body: b }),
  forgotPassword: (email: string) =>
    request<T.ResendResponse>('/auth/password/forgot', { method: 'POST', body: { email }, auth: false }),
  verifyResetCode: (b: { email: string; code: string }) =>
    request<unknown>('/auth/password/verify-code', { method: 'POST', body: b, auth: false }),
  resetPassword: (b: { email: string; newPassword: string }) =>
    request<unknown>('/auth/password/reset', { method: 'POST', body: b, auth: false }),
}

export const kycApi = {
  countries: () => request<T.Country[]>('/kyc/countries', { auth: false }),
  status: () => request<T.KycState>('/kyc/status'),
  saveProfile: (b: { countryCode: string; phoneNumber: string }) =>
    request<T.KycState>('/kyc/profile', { method: 'PUT', body: b }),
  verifyNigeria: (b: { method: 'bvn' | 'nin'; idNumber: string }) =>
    request<T.KycState>('/kyc/identity/nigeria', { method: 'POST', body: b }),
  verifyInternational: (form: FormData) =>
    request<T.KycState>('/kyc/identity/international', { method: 'POST', form }),
  liveness: (form: FormData) => request<T.KycState>('/kyc/liveness', { method: 'POST', form }),
}

export const accountApi = {
  salaryAccount: () => request<T.SalaryAccount>('/salary-account'),
  addSalaryIdentity: (b: { method: 'bvn' | 'nin'; idNumber: string }) =>
    request<T.SalaryAccount>('/salary-account/identity', { method: 'POST', body: b }),
  simulateCredit: (b: { amount: number; senderName?: string; narration?: string }) =>
    request<{ transaction: T.Transaction; autoSplit: boolean; splitRun: T.SplitRun | null }>(
      '/salary-account/simulate-credit', { method: 'POST', body: b }),
  income: () => request<{ income: T.Income | null }>('/setup/income'),
  saveIncome: (b: { employerName: string; monthlyAmount: number; paydayDay: number }) =>
    request<{ income: T.Income; onboarding: T.Onboarding }>('/setup/income', { method: 'PUT', body: b }),
  progress: () => request<{ onboarding: T.Onboarding }>('/setup/progress'),
  profile: () => request<T.Profile>('/users/me/profile'),
  updateMe: (b: { firstName?: string; lastName?: string; phoneNumber?: string }) =>
    request<unknown>('/users/me', { method: 'PATCH', body: b }),
  preferences: () => request<T.NotificationPreferences>('/users/me/notification-preferences'),
  updatePreferences: (b: Partial<Record<T.Channel, Partial<Record<T.Topic, boolean>>>>) =>
    request<T.NotificationPreferences>('/users/me/notification-preferences', { method: 'PUT', body: b }),
  uploadAvatar: (form: FormData) =>
    request<{ profileImageUrl: string }>('/users/me/profile-image', { method: 'PUT', form }),
  removeAvatar: () => request<unknown>('/users/me/profile-image', { method: 'DELETE' }),
}

export const dashboardApi = {
  summary: () => request<T.DashboardSummary>('/dashboard/summary'),
  cashFlow: (q: { from?: string; to?: string } = {}) => request<T.CashFlow>('/dashboard/cash-flow', { query: q }),
}

export const categoriesApi = {
  list: () => request<T.Category[]>('/categories', { auth: false }),
}

export const walletsApi = {
  list: () => request<T.Wallet[]>('/wallets'),
  accentColors: () => request<T.AccentOption[]>('/wallets/accent-colors'),
  get: (id: string) => request<T.WalletDetail>(`/wallets/${encodeURIComponent(id)}`),
  create: (b: { name: string; categoryId: string; accentColor: T.AccentColor; targetAmount: number | null }) =>
    request<T.Wallet>('/wallets', { method: 'POST', body: b }),
  update: (id: string, b: Partial<{ name: string; categoryId: string; accentColor: T.AccentColor; targetAmount: number | null }>) =>
    request<T.Wallet>(`/wallets/${encodeURIComponent(id)}`, { method: 'PATCH', body: b }),
  remove: (id: string) => request<unknown>(`/wallets/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  transactions: (id: string, q: Q) =>
    request<T.Paginated<T.Transaction>>(`/wallets/${encodeURIComponent(id)}/transactions`, { query: q }),
  activity: (q: Q) => request<T.Paginated<T.Transaction>>('/wallets/activity', { query: q }),
  move: (id: string, amount: number) =>
    request<unknown>(`/wallets/${encodeURIComponent(id)}/move`, { method: 'POST', body: { amount } }),
}

export const beneficiariesApi = {
  banks: () => request<T.Bank[]>('/banks'),
  resolve: (b: { bankCode: string; accountNumber: string }, signal?: AbortSignal) =>
    request<T.ResolvedAccount>('/beneficiaries/resolve', { method: 'POST', body: b, signal }),
  list: (q: Q) => request<T.Paginated<T.Beneficiary>>('/beneficiaries', { query: q }),
  get: (id: string) => request<T.BeneficiaryDetail>(`/beneficiaries/${encodeURIComponent(id)}`),
  create: (b: { bankCode: string; accountNumber: string; categoryId: string; narration?: string }) =>
    request<T.BeneficiaryDetail>('/beneficiaries', { method: 'POST', body: b }),
  update: (id: string, b: Partial<{ categoryId: string; narration: string | null; status: 'active' | 'paused' }>) =>
    request<T.BeneficiaryDetail>(`/beneficiaries/${encodeURIComponent(id)}`, { method: 'PATCH', body: b }),
  remove: (id: string) => request<unknown>(`/beneficiaries/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  transactions: (id: string, q: Q) =>
    request<T.Paginated<T.Transaction>>(`/beneficiaries/${encodeURIComponent(id)}/transactions`, { query: q }),
}

export const rulesApi = {
  summary: () => request<T.RuleSummary>('/split-rules/summary'),
  list: (q: Q) => request<T.Paginated<T.SplitRule>>('/split-rules', { query: q }),
  get: (id: string) => request<T.SplitRule>(`/split-rules/${encodeURIComponent(id)}`),
  create: (b: T.RuleInput) => request<{ rule: T.SplitRule; onboarding: T.Onboarding }>('/split-rules', { method: 'POST', body: b }),
  update: (id: string, b: Partial<T.RuleInput>) =>
    request<T.SplitRule>(`/split-rules/${encodeURIComponent(id)}`, { method: 'PATCH', body: b }),
  remove: (id: string) => request<unknown>(`/split-rules/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export const runsApi = {
  runNow: () => request<T.SplitRun>('/split-runs', { method: 'POST' }),
  list: (q: Q) => request<T.Paginated<T.SplitRun>>('/split-runs', { query: q }),
  get: (id: string) => request<T.SplitRun>(`/split-runs/${encodeURIComponent(id)}`),
}

export const transactionsApi = {
  list: (q: T.TxFilters) => request<T.Paginated<T.Transaction>>('/transactions', { query: { ...q } }),
  get: (id: string) => request<T.TransactionDetail>(`/transactions/${encodeURIComponent(id)}`),
  exportCsv: (q: Omit<T.TxFilters, 'page' | 'limit'>) =>
    request<Blob>('/transactions/export', { query: { ...q }, responseType: 'blob' }),
}

export const notificationsApi = {
  list: (q: { page?: number; limit?: number; unreadOnly?: boolean }) =>
    request<T.NotificationsPage>('/notifications', { query: q }),
  markRead: (id: string) => request<unknown>(`/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }),
  markAllRead: () => request<unknown>('/notifications/read-all', { method: 'POST' }),
}
