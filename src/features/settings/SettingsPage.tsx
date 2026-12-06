import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQueryClient } from '@tanstack/react-query'
import { Camera, Check, ChevronRight, Copy, HelpCircle, Lock, Wallet as WalletIcon } from 'lucide-react'
import { toast } from 'sonner'
import { accountApi, authApi } from '@/api/endpoints'
import { errorMessage, isApiError } from '@/api/client'
import { qk, useIncome, usePreferences, useProfile, useSalaryAccount, useSaveIncome, useWallets } from '@/api/hooks'
import type { Channel, NotificationPreferences, Profile, Topic } from '@/api/types'
import { replaceToken } from '@/auth/session'
import { useSignOut } from '@/auth/useSignOut'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { PasswordField, SelectField, TextField } from '@/components/ui/Field'
import { Money } from '@/components/ui/Money'
import { MoneyField } from '@/components/ui/MoneyField'
import { PageHeader } from '@/components/ui/PageHeader'
import { Segmented } from '@/components/ui/Segmented'
import { Alert, ErrorState, LoadingBlock } from '@/components/ui/States'
import { Switch } from '@/components/ui/Switch'
import { cn } from '@/lib/cn'
import { formatDate, ordinal } from '@/lib/format'
import { groupDigits, koboToInput, parseNairaToKobo } from '@/lib/money'
import { matchPasswords, nameSchema, passwordSchema } from '@/lib/validation'
import { walletPalette } from '@/lib/walletTheme'
import { PasswordChecklist } from '@/features/auth/components'

export default function SettingsPage() {
  const [params] = useSearchParams()
  const tab = params.get('tab')
  const salaryRef = useRef<HTMLDivElement>(null)
  const securityRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)
  const q = useProfile()

  useEffect(() => {
    const map = { salary: salaryRef, security: securityRef, notifications: notifRef }
    const target = tab && tab in map ? map[tab as keyof typeof map].current : null
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [tab])

  return (
    <>
      <PageHeader
        title="Profile & Setting"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Profile & Setting' }]}
      />

      {q.isPending ? (
        <Card><LoadingBlock rows={5} /></Card>
      ) : q.isError ? (
        <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[310px_1fr]">
          <LeftColumn p={q.data} />
          <div className="space-y-6">
            <PersonalDetailsCard p={q.data} />
            <div ref={salaryRef}><SalaryIncomeCard /></div>
            <div ref={notifRef}><NotificationsCard /></div>
            <div ref={securityRef}><SecurityCard p={q.data} /></div>
          </div>
        </div>
      )}
    </>
  )
}

function LeftColumn({ p }: { p: Profile }) {
  const qc = useQueryClient()
  const salaryAcct = useSalaryAccount()
  const wallets = useWallets()
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [copiedId, setCopiedId] = useState(false)
  const [copiedAcct, setCopiedAcct] = useState(false)

  const refresh = () => { qc.invalidateQueries({ queryKey: qk.profile }); qc.invalidateQueries({ queryKey: qk.me }) }

  async function upload(file?: File) {
    if (!file) return
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return toast.error('Choose a PNG, JPG or WebP image.')
    if (file.size > 5 * 1024 * 1024) return toast.error('That image is larger than 5MB.')
    const form = new FormData()
    form.set('image', file)
    setUploading(true)
    try { await accountApi.uploadAvatar(form); refresh(); toast.success('Profile picture updated') }
    catch (err) { toast.error(errorMessage(err)) }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = '' }
  }

  const acct = salaryAcct.data

  return (
    <div className="space-y-4">
      <div className="bg-kpi-tint rounded-2xl border border-[#e3effb] p-5">
        <div className="flex items-center gap-3.5">
          <Avatar src={p.user.profileImageUrl} first={p.user.firstName} last={p.user.lastName} size={56} />
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-ink-900">{p.user.firstName} {p.user.lastName}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-ink-500">Tier {p.tier}</span>
              <Badge tone={p.user.kycStatus === 'approved' ? 'success' : 'warn'}>
                {p.user.kycStatus === 'approved' ? 'Verified' : 'Unverified'}
              </Badge>
            </div>
          </div>
        </div>

        <dl className="mt-5 space-y-2 border-t border-[#e3effb] pt-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-ink-500">Account ID:</dt>
            <dd className="flex items-center gap-1.5 font-mono font-semibold text-ink-900">
              {p.accountId}
              <button
                type="button"
                aria-label="Copy account ID"
                onClick={() => navigator.clipboard.writeText(p.accountId).then(() => { setCopiedId(true); toast.success('Account ID copied'); setTimeout(() => setCopiedId(false), 1800) }, () => toast.error('Could not copy'))}
                className="grid size-6 place-items-center rounded hover:bg-white"
              >
                {copiedId ? <Check className="size-3.5 text-success-700" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
              </button>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-ink-500">Member since:</dt>
            <dd className="font-medium text-ink-900">{formatDate(p.memberSince)}</dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outlineBrand" size="sm" block loading={uploading} onClick={() => fileRef.current?.click()}>
            <Camera className="size-4" aria-hidden /> Change profile photo
          </Button>
          {p.user.profileImageUrl && (
            <Button
              variant="ghost"
              size="sm"
              block
              onClick={async () => {
                try { await accountApi.removeAvatar(); refresh(); toast.success('Photo removed') }
                catch (e) { toast.error(errorMessage(e)) }
              }}
            >
              Remove photo
            </Button>
          )}
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => upload(e.target.files?.[0])} />
        </div>
      </div>

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-ink-900">Account Details</h2>
        <div className="mt-3 rounded-xl border border-ink-150 bg-[#fbfbfb] p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-ink-500">Account Number:</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight text-ink-900 tabular">
                {acct?.accountNumber ?? 'Issued after KYC'}
              </p>
            </div>
            {acct?.accountNumber && (
              <button
                type="button"
                aria-label="Copy salary account number"
                onClick={() => navigator.clipboard.writeText(acct.accountNumber!).then(() => { setCopiedAcct(true); toast.success('Account number copied'); setTimeout(() => setCopiedAcct(false), 1800) }, () => toast.error('Could not copy'))}
                className="grid size-7 place-items-center rounded-md hover:bg-ink-100"
              >
                {copiedAcct ? <Check className="size-3.5 text-success-700" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
              </button>
            )}
          </div>
          <dl className="mt-3 space-y-1.5 text-xs">
            <div><dt className="text-ink-500">Account Name:</dt><dd className="font-semibold text-ink-900">{acct?.accountName ?? `${p.user.firstName} ${p.user.lastName}`}</dd></div>
            <div><dt className="text-ink-500">Bank Name:</dt><dd className="font-semibold text-ink-900">{acct?.bankName ?? 'Providus Bank / PaySplit'}</dd></div>
          </dl>
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink-900">Wallets</h2>
          <Link to="/destinations?tab=wallets" className="text-xs font-semibold text-[#1b77b5] hover:text-[#1f6493] hover:underline">View all</Link>
        </div>
        {(wallets.data ?? []).length === 0 ? (
          <p className="text-xs text-ink-500">No wallets created yet.</p>
        ) : (
          <ul className="space-y-2.5">
            {(wallets.data ?? []).slice(0, 3).map((w) => {
              const pal = walletPalette(w.accentColor, w.accentHex)
              return (
                <li key={w.id}>
                  <Link to={`/wallets/${w.id}`} className={cn('flex items-center gap-3 rounded-xl border p-2.5 text-xs hover:shadow-xs', pal.bg, pal.border)}>
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg text-white" style={{ background: pal.iconBg }} aria-hidden>
                      <WalletIcon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink-900">{w.name}</span>
                      <span className="block truncate text-[11px] text-ink-500">{w.category.name}</span>
                    </span>
                    <span className="font-bold text-ink-900 tabular"><Money kobo={w.balance} currency={w.currency} /></span>
                    <ChevronRight className="size-3.5 text-ink-400" aria-hidden />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-[#33a7f5]" aria-hidden>
            <HelpCircle className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink-900">Here to help</h2>
            <p className="mt-1 text-xs text-ink-500">Questions about your account or salary routing? View your dedicated account &amp; sandbox tools.</p>
            <Link to="/account" className="mt-2 inline-block text-xs font-semibold text-[#1b77b5] hover:text-[#1f6493] hover:underline">
              Open Salary Account →
            </Link>
          </div>
        </div>
      </Card>
    </div>
  )
}

const profileSchema = z.object({
  firstName: nameSchema('first name'),
  lastName: nameSchema('last name'),
  phoneNumber: z.string().trim().regex(/^\+?[\d\s-]{7,16}$/, 'Enter a valid phone number').or(z.literal('')),
})

function PersonalDetailsCard({ p }: { p: Profile }) {
  const qc = useQueryClient()
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting, isDirty } } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: p.user.firstName, lastName: p.user.lastName, phoneNumber: p.user.phoneNumber ?? '' },
  })
  const refresh = () => { qc.invalidateQueries({ queryKey: qk.profile }); qc.invalidateQueries({ queryKey: qk.me }) }

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="mb-4 text-base font-semibold text-ink-900">Personal details</h2>
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit(async (v) => {
          try {
            await accountApi.updateMe({
              ...(p.namesLocked ? {} : { firstName: v.firstName.trim(), lastName: v.lastName.trim() }),
              ...(v.phoneNumber ? { phoneNumber: v.phoneNumber.replace(/[\s-]/g, '') } : {}),
            })
            refresh(); reset(v); toast.success('Profile saved')
          } catch (err) {
            if (isApiError(err) && err.code === 'INVALID_PHONE') setError('phoneNumber', { message: err.message })
            else setError('root', { message: errorMessage(err) })
          }
        })}
      >
        {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
        {p.namesLocked && (
          <Alert tone="info">
            <Lock className="mr-1 inline size-3.5" aria-hidden />
            Your name is locked because it was verified against your ID.
          </Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="First name" autoComplete="given-name" readOnly={p.namesLocked} error={errors.firstName?.message} {...register('firstName')} />
          <TextField label="Last name" autoComplete="family-name" readOnly={p.namesLocked} error={errors.lastName?.message} {...register('lastName')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Email address" value={p.user.email} readOnly disabled hint="Contact support to change your email." />
          <TextField label="Phone Number" type="tel" autoComplete="tel" error={errors.phoneNumber?.message} {...register('phoneNumber')} />
        </div>
        <Button type="submit" size="sm" loading={isSubmitting} disabled={!isDirty}>Save changes</Button>
      </form>
    </Card>
  )
}

const incomeSchema = z.object({
  employerName: z.string().trim().min(1, 'Enter your employer’s name').max(120, 'Keep it under 120 characters'),
  monthly: z.string().refine((v) => (parseNairaToKobo(v) ?? 0) >= 100, 'Enter your monthly salary, e.g. 600,000'),
  paydayDay: z.string().min(1, 'Choose your payday'),
})

function SalaryIncomeCard() {
  const q = useIncome()
  if (q.isPending) return <Card className="p-5"><LoadingBlock rows={2} /></Card>
  if (q.isError) return <Card className="p-5"><ErrorState compact error={q.error} onRetry={() => q.refetch()} /></Card>
  return <SalaryForm key={q.data?.updatedAt ?? 'new'} income={q.data} />
}

function SalaryForm({ income }: { income: ReturnType<typeof useIncome>['data'] }) {
  const save = useSaveIncome()
  const { register, handleSubmit, control, setError, formState: { errors, isSubmitting, isDirty } } = useForm<z.infer<typeof incomeSchema>>({
    resolver: zodResolver(incomeSchema),
    defaultValues: {
      employerName: income?.employerName ?? '',
      monthly: income ? groupDigits(koboToInput(income.monthlyAmount)) : '',
      paydayDay: income ? String(income.paydayDay) : '',
    },
  })
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-base font-semibold text-ink-900">Salary Income Source</h2>
      <p className="mt-1 text-xs text-ink-500">Used to plan your split and show your next expected payday.</p>
      <form
        noValidate
        className="mt-4 space-y-4"
        onSubmit={handleSubmit(async (v) => {
          try {
            await save.mutateAsync({ employerName: v.employerName.trim(), monthlyAmount: parseNairaToKobo(v.monthly)!, paydayDay: Number(v.paydayDay) })
            toast.success('Salary details saved')
          } catch (err) { setError('root', { message: errorMessage(err) }) }
        })}
      >
        {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
        <TextField label="Employer" autoComplete="organization" required error={errors.employerName?.message} {...register('employerName')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            control={control}
            name="monthly"
            render={({ field }) => (
              <MoneyField label="Monthly Salary Amount" required value={field.value} onChange={field.onChange} onBlur={field.onBlur} error={errors.monthly?.message} />
            )}
          />
          <SelectField label="Expected Payday Day of Month" placeholder="Day of the month" required error={errors.paydayDay?.message} {...register('paydayDay')}>
            {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{ordinal(i + 1)}</option>)}
          </SelectField>
        </div>
        {income && <p className="text-xs text-ink-500">Next expected payday: <strong className="text-ink-900">{formatDate(income.nextPayday)}</strong></p>}
        <Button type="submit" size="sm" loading={isSubmitting} disabled={!isDirty}>Save salary details</Button>
      </form>
    </Card>
  )
}

const CHANNELS: { key: Channel; label: string }[] = [
  { key: 'push', label: 'Push Notifications' },
  { key: 'sms', label: 'SMS Alerts' },
  { key: 'email', label: 'Email Notifications' },
]

function NotificationsCard() {
  const q = usePreferences()
  const qc = useQueryClient()
  const [channel, setChannel] = useState<Channel>('email')

  if (q.isPending) return <Card className="p-5"><LoadingBlock rows={2} /></Card>
  if (q.isError) return <Card className="p-5"><ErrorState compact error={q.error} onRetry={() => q.refetch()} /></Card>
  const prefs = q.data
  const topics = Object.keys(prefs.topics) as Topic[]

  async function toggle(ch: Channel, topic: Topic, on: boolean) {
    const prev = qc.getQueryData<NotificationPreferences>(qk.prefs)
    qc.setQueryData<NotificationPreferences>(qk.prefs, (d) => d && ({ ...d, preferences: { ...d.preferences, [ch]: { ...d.preferences[ch], [topic]: on } } }))
    try {
      await accountApi.updatePreferences({ [ch]: { [topic]: on } })
    } catch (err) {
      qc.setQueryData(qk.prefs, prev)
      toast.error(errorMessage(err))
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-base font-semibold text-ink-900">Notifications</h2>
      <div className="mt-3">
        <Segmented
          label="Notification channel"
          value={channel}
          onChange={setChannel}
          options={CHANNELS.map((c) => ({ value: c.key, label: c.label }))}
        />
      </div>
      {!prefs.deliveredChannels.includes(channel) && (
        <p className="mt-2.5 text-xs text-ink-500">Email delivery is live today; push &amp; SMS choices are saved for launch.</p>
      )}
      <ul className="mt-4 divide-y divide-ink-150">
        {topics.map((t) => (
          <li key={t} className="flex items-center justify-between gap-4 py-3">
            <span className="text-sm text-ink-700">{prefs.topics[t]}</span>
            <Switch
              checked={prefs.preferences[channel][t]}
              label={`${channel}: ${prefs.topics[t]}`}
              onCheckedChange={(on) => toggle(channel, t, on)}
            />
          </li>
        ))}
      </ul>
    </Card>
  )
}

const pwSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: passwordSchema,
  confirmPassword: z.string().min(1, 'Confirm your new password'),
}).superRefine(matchPasswords<{ newPassword: string; confirmPassword: string }>('newPassword'))

function SecurityCard({ p }: { p: Profile }) {
  const [confirmOut, setConfirmOut] = useState(false)
  const { signOut, pending } = useSignOut()
  const { register, handleSubmit, control, reset, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof pwSchema>>({
    resolver: zodResolver(pwSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })
  const newPw = useWatch({ control, name: 'newPassword' })

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink-900">Security</h2>
          <p className="mt-0.5 text-xs text-ink-500">
            Password {p.security.passwordLastUpdated ? `· Last updated ${formatDate(p.security.passwordLastUpdated)}` : ''}
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setConfirmOut(true)}>Sign out all devices</Button>
      </div>

      <form
        noValidate
        className="mt-4 space-y-4"
        onSubmit={handleSubmit(async (v) => {
          try {
            const res = await authApi.changePassword(v)
            if (res.accessToken) replaceToken(res.accessToken, res.expiresIn)
            reset()
            toast.success('Password changed. Other devices have been signed out.')
          } catch (err) {
            const code = isApiError(err) ? err.code : ''
            if (code === 'INVALID_CURRENT_PASSWORD') setError('currentPassword', { message: 'That’s not your current password.' })
            else if (code === 'PASSWORD_UNCHANGED') setError('newPassword', { message: 'Choose a password different from your current one.' })
            else setError('root', { message: errorMessage(err) })
          }
        })}
      >
        {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
        <PasswordField label="Current password" autoComplete="current-password" required error={errors.currentPassword?.message} {...register('currentPassword')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <PasswordField label="New password" autoComplete="new-password" required aria-describedby="new-pw-rules" error={errors.newPassword?.message} {...register('newPassword')} />
            <PasswordChecklist value={newPw} id="new-pw-rules" />
          </div>
          <PasswordField label="Confirm new password" autoComplete="new-password" required error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        </div>
        <Button variant="outlineBrand" type="submit" size="sm" loading={isSubmitting}>Change password</Button>
      </form>

      <ConfirmDialog
        open={confirmOut}
        onOpenChange={setConfirmOut}
        title="Sign out of all devices?"
        confirmLabel="Sign out"
        tone="primary"
        loading={pending}
        onConfirm={signOut}
      />
    </Card>
  )
}
