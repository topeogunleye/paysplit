/** Response types, written against real responses from the PaySplit sandbox. Money is always kobo. */
import type { Kobo } from '@/lib/money'

export interface Paginated<T> {
  data: T[]
  pagination: { total: number; page: number; limit: number; pages: number }
}

export type KycStatus = 'not_started' | 'in_progress' | 'pending_review' | 'action_required' | 'approved' | 'rejected' | 're_verification_required'
export type StepStatus = 'not_started' | 'pending' | 'passed' | 'failed'

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  phoneNumber: string | null
  countryCode: string | null
  currencyCode: string | null
  profileImageUrl: string | null
  isEmailVerified: boolean
  kycStatus: KycStatus
  role: string
  createdAt: string
  lastLoginAt: string | null
}

export interface Onboarding {
  emailVerified: boolean
  passwordSet: boolean
  profileCompleted: boolean
  kycStatus: KycStatus
  kyc: { identityStatus: StepStatus; livenessStatus: StepStatus }
  setupChecklist: {
    salaryDateSet: boolean
    hasWallet: boolean
    hasBeneficiary: boolean
    hasSplitRule: boolean
    completed: boolean
  }
  progress: { signupCompleted: boolean; kycCompleted: boolean; setupCompleted: boolean; percent: number }
  nextStep: 'kyc' | 'setup' | 'dashboard' | string
}

export interface AuthResponse {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
  user: User
  onboarding: Onboarding
}

export interface MeResponse {
  user: User
  onboarding: Onboarding
}

export interface SignupResponse { message: string; email: string; resendAvailableInSeconds: number }
export interface VerifyEmailResponse { message: string; setupToken: string; setupTokenExpiresIn: number }
export interface ResendResponse { message?: string; resendAvailableInSeconds?: number }

// ---- KYC ----
export interface Country {
  code: string
  name: string
  dialCode: string
  currency: string
  region: 'nigeria' | 'international'
  methods: ('bvn' | 'nin' | 'passport' | 'drivers_license')[]
}

export interface KycState {
  kycStatus: KycStatus
  currentStep: 'profile' | 'identity' | 'liveness' | 'completed'
  steps: {
    profile: { completed: boolean; countryCode: string | null; phoneNumber: string | null; currencyCode: string | null }
    identity: {
      status: StepStatus
      region: 'nigeria' | 'international' | null
      method: string | null
      maskedIdNumber: string | null
      failureReason: string | null
      attemptsRemaining: number
      retryAvailableAt: string | null
    }
    liveness: { status: StepStatus; failureReason: string | null; attemptsRemaining: number; retryAvailableAt: string | null }
  }
  onboarding: Onboarding
  message?: string
  detail?: string
}

// ---- Salary account & income ----
export type SalaryAccountStatus = 'not_issued' | 'pending' | 'active' | 'failed' | 'closed'
export interface SalaryAccount {
  status: SalaryAccountStatus
  accountNumber: string | null
  maskedAccountNumber: string | null
  bankName: string | null
  accounts: { bankName: string; accountNumber: string; accountName: string }[]
  actionRequired: 'add_bvn_or_nin' | string | null
  balance: Kobo
  currency: string
  accountName: string
}

export interface Income {
  employerName: string
  monthlyAmount: Kobo
  currency: string
  paydayDay: number
  paydayLabel: string
  nextPayday: string
  updatedAt: string
}

// ---- Dashboard ----
export interface DashboardSummary {
  firstName: string
  tier: number
  salaryAccount: SalaryAccount
  income: Income | null
  splitAllocation: { amount: Kobo; activeRules: number; percentOfSalary: number }
  wallets: { total: Kobo; activeCount: number; withTargetCount: number }
  nextSplitRun: { date: string | null; fundStatus: 'available' | 'unavailable' | 'awaiting' | string }
  partition: { baselineSalary: Kobo | null; toWallets: Kobo; toBeneficiaries: Kobo; remaining: Kobo; remainingPercent: number }
  unreadNotifications: number
  onboarding: Onboarding
}

export interface CashFlowBucket { period: string; inflow: Kobo; toWallets: Kobo; toBeneficiaries: Kobo; movedBack: Kobo }
export interface CashFlow {
  from: string
  to: string
  granularity: 'month' | 'day'
  buckets: CashFlowBucket[]
  totals: Omit<CashFlowBucket, 'period'>
  monthOverMonth: { current: Kobo; previous: Kobo; changePercent: number | null }
}

// ---- Categories / wallets ----
export interface Category { id: string; name: string; slug: string }
export type AccentColor = 'green' | 'orange' | 'purple' | 'blue' | 'red' | 'yellow' | 'teal' | 'pink'
export interface AccentOption { key: AccentColor; hex: string }

export interface LinkedRule {
  id: string
  name: string
  status: RuleStatus
  priority: number
  method: RuleMethod
  value: number
  displayValue: string
  updatedAt: string
}

export interface Wallet {
  id: string
  name: string
  category: Category
  accentColor: AccentColor
  accentHex: string
  targetAmount: Kobo | null
  balance: Kobo
  progressPercent: number | null
  currency: string
  createdAt: string
  updatedAt: string
}

export interface WalletDetail extends Wallet {
  stats: { availableBalance: Kobo; totalAllocated: Kobo; totalMovedBack: Kobo }
  linkedRule: LinkedRule | null
}

// ---- Beneficiaries ----
export interface Bank { code: string; name: string }
export interface ResolvedAccount { bankCode: string; bankName: string; accountNumber: string; accountName: string }

export interface Beneficiary {
  id: string
  accountName: string
  bankCode: string
  bankName: string
  maskedAccountNumber: string
  category: Category
  status: 'active' | 'paused'
  nextSplitDate: string | null
  createdAt: string
}

export interface BeneficiaryDetail extends Beneficiary {
  accountNumber: string
  narration: string | null
  totalAllocated: Kobo
  linkedRule: LinkedRule | null
}

// ---- Split rules ----
export type RuleStatus = 'active' | 'paused'
export type RuleMethod = 'fixed' | 'percentage'
export type DestinationType = 'wallet' | 'beneficiary'

export interface SplitRule {
  id: string
  name: string
  priority: number
  status: RuleStatus
  destinationType: DestinationType
  destination: { type: DestinationType; id: string; name: string; label: string; color: string | null; paused: boolean }
  method: RuleMethod
  /** fixed: kobo. percentage: percent (e.g. 12.5). */
  value: number
  displayValue: string
  plannedAmount: Kobo
  allocatedThisMonth: Kobo
  createdAt: string
  updatedAt: string
}

export interface RuleSummary {
  baselineSalary: Kobo | null
  totalAllocated: Kobo
  allocatedPercent: number
  remainder: Kobo
  remainderPercent: number
  overAllocated: boolean
  activeRules: number
  toWallets: Kobo
  toBeneficiaries: Kobo
  segments: {
    ruleId: string
    name: string
    destinationName: string
    destinationType: DestinationType
    color: string | null
    amount: Kobo
    percent: number
  }[]
}

export interface RuleInput {
  name: string
  priority: number
  destinationType: DestinationType
  walletId?: string
  beneficiaryId?: string
  method: RuleMethod
  value: number
  status?: RuleStatus
}

// ---- Transactions ----
export type TxType = 'salary_credit' | 'wallet_allocation' | 'wallet_withdrawal' | 'beneficiary_payout' | string
export type TxStatus = 'pending' | 'processing' | 'success' | 'failed' | 'reversed' | 'retrying' | string

export interface Transaction {
  id: string
  reference: string
  type: TxType
  status: TxStatus
  title: string
  direction: 'in' | 'out'
  amount: Kobo
  signedAmount: Kobo
  fee: Kobo
  currency: string
  category: Category | null
  destination: { type: 'salary_account' | 'wallet' | 'beneficiary'; id: string | null; name: string }
  narration: string | null
  createdAt: string
  completedAt: string | null
}

export interface TransactionDetail extends Transaction {
  recipient: { name: string; type: string; bankName: string | null; maskedAccountNumber: string | null }
  settlementReference: string | null
  providerReference: string | null
  splitRuleId: string | null
}

export interface TxFilters {
  page?: number
  limit?: number
  type?: 'all' | 'wallet' | 'beneficiary' | 'salary'
  direction?: 'all' | 'in' | 'out'
  status?: 'pending' | 'success' | 'failed' | 'reversed'
  search?: string
  from?: string
  to?: string
}

// ---- Split runs ----
export interface SplitRun {
  id: string
  trigger: 'auto' | 'manual' | string
  status: 'completed' | 'partial' | 'failed' | 'processing' | string
  baseAmount: Kobo
  availableAmount: Kobo
  toWallets: Kobo
  toBeneficiaries: Kobo
  fees: Kobo
  skipped: { ruleId?: string; name?: string; reason?: string; amount?: Kobo }[]
  creditTransactionId: string | null
  createdAt: string
  completedAt: string | null
  transactions?: Transaction[]
}

// ---- Notifications ----
export interface AppNotification {
  id: string
  type: string
  title: string
  body: string
  data: Record<string, unknown> | null
  read: boolean
  readAt: string | null
  createdAt: string
}
export type NotificationsPage = Paginated<AppNotification> & { unreadCount: number }

// ---- Profile ----
export type Channel = 'push' | 'sms' | 'email'
export type Topic = 'salaryReceived' | 'splitCompleted' | 'transferUpdates' | 'accountUpdates'
export interface NotificationPreferences {
  preferences: Record<Channel, Record<Topic, boolean>>
  topics: Record<Topic, string>
  deliveredChannels: Channel[]
}

export interface Profile {
  user: User
  accountId: string
  memberSince: string
  tier: number
  namesLocked: boolean
  salaryAccount: SalaryAccount
  income: Income | null
  security: { passwordLastUpdated: string | null }
  notificationPreferences: NotificationPreferences
  onboarding: Onboarding
}
