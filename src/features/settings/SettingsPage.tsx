import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQueryClient } from '@tanstack/react-query'
import { Camera, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { accountApi, authApi } from '@/api/endpoints'
import { errorMessage, isApiError } from '@/api/client'
import { qk, useIncome, usePreferences, useProfile, useSaveIncome } from '@/api/hooks'
import type { Channel, NotificationPreferences, Profile, Topic } from '@/api/types'
import { replaceToken } from '@/auth/session'
import { useSignOut } from '@/auth/useSignOut'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { PasswordField, SelectField, TextField } from '@/components/ui/Field'
import { MoneyField } from '@/components/ui/MoneyField'
import { PageHeader } from '@/components/ui/PageHeader'
import { Alert, ErrorState, LoadingBlock } from '@/components/ui/States'
import { Switch } from '@/components/ui/Switch'
import { Tabs } from '@/components/ui/Tabs'
import { formatDate, ordinal } from '@/lib/format'
import { groupDigits, koboToInput, parseNairaToKobo } from '@/lib/money'
import { matchPasswords, nameSchema, passwordSchema } from '@/lib/validation'
import { PasswordChecklist } from '@/features/auth/components'

const TABS = [
  { value: 'profile', label: 'Profile' },
  { value: 'salary', label: 'Salary income' },
  { value: 'security', label: 'Security' },
  { value: 'notifications', label: 'Notifications' },
] as const
type Tab = (typeof TABS)[number]['value']

export default function SettingsPage() {
  const [params, setParams] = useSearchParams()
  const tab = (TABS.find((t) => t.value === params.get('tab'))?.value ?? 'profile') as Tab
  return (
    <>
      <PageHeader title="Settings" description="Manage your profile, salary, security and notifications." />
      <Tabs label="Settings sections" tabs={[...TABS]} value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })}>
        {tab === 'profile' && <ProfileTab />}
        {tab === 'salary' && <SalaryTab />}
        {tab === 'security' && <SecurityTab />}
        {tab === 'notifications' && <NotificationsTab />}
      </Tabs>
    </>
  )
}

// ---------- Profile ----------
function ProfileTab() {
  const q = useProfile()
  if (q.isPending) return <Card><LoadingBlock /></Card>
  if (q.isError) return <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>
  return <ProfileForm p={q.data} />
}

const profileSchema = z.object({
  firstName: nameSchema('first name'),
  lastName: nameSchema('last name'),
  phoneNumber: z.string().trim().regex(/^\+?[\d\s-]{7,16}$/, 'Enter a valid phone number').or(z.literal('')),
})

function ProfileForm({ p }: { p: Profile }) {
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting, isDirty } } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: p.user.firstName, lastName: p.user.lastName, phoneNumber: p.user.phoneNumber ?? '' },
  })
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

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
      <Card className="p-5 text-center">
        <Avatar src={p.user.profileImageUrl} first={p.user.firstName} last={p.user.lastName} size={88} className="mx-auto" />
        <p className="mt-3 font-semibold">{p.user.firstName} {p.user.lastName}</p>
        <p className="text-sm text-ink-500">{p.user.email}</p>
        <div className="mt-3 flex justify-center gap-2">
          <Badge tone={p.user.kycStatus === 'approved' ? 'success' : 'warn'} dot>{p.user.kycStatus === 'approved' ? 'Verified' : 'Not verified'}</Badge>
          <Badge>Tier {p.tier}</Badge>
        </div>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="secondary" size="sm" loading={uploading} onClick={() => fileRef.current?.click()}><Camera className="size-4" aria-hidden /> Change photo</Button>
          {p.user.profileImageUrl && <Button variant="ghost" size="sm" onClick={async () => {
            try { await accountApi.removeAvatar(); refresh(); toast.success('Photo removed') } catch (e) { toast.error(errorMessage(e)) }
          }}>Remove</Button>}
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => upload(e.target.files?.[0])} />
        </div>
        <dl className="mt-5 space-y-2 border-t border-ink-200 pt-4 text-left text-sm">
          <div className="flex justify-between"><dt className="text-ink-500">Account ID</dt><dd className="font-mono text-xs">{p.accountId}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-500">Member since</dt><dd>{formatDate(p.memberSince)}</dd></div>
        </dl>
      </Card>
      <Card className="p-5 sm:p-6">
        <h2 className="mb-5 font-semibold">Personal details</h2>
        <form noValidate className="space-y-5" onSubmit={handleSubmit(async (v) => {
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
        })}>
          {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
          {p.namesLocked && <Alert tone="info"><Lock className="mr-1 inline size-3.5" aria-hidden />Your name is locked because it was verified against your ID.</Alert>}
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="First name" autoComplete="given-name" readOnly={p.namesLocked} error={errors.firstName?.message} {...register('firstName')} />
            <TextField label="Last name" autoComplete="family-name" readOnly={p.namesLocked} error={errors.lastName?.message} {...register('lastName')} />
          </div>
          <TextField label="Email address" value={p.user.email} readOnly disabled hint="Contact support to change your email." />
          <TextField label="Phone number" type="tel" autoComplete="tel" error={errors.phoneNumber?.message} {...register('phoneNumber')} />
          <Button type="submit" loading={isSubmitting} disabled={!isDirty}>Save changes</Button>
        </form>
      </Card>
    </div>
  )
}

// ---------- Salary ----------
const incomeSchema = z.object({
  employerName: z.string().trim().min(1, 'Enter your employer’s name').max(120, 'Keep it under 120 characters'),
  monthly: z.string().refine((v) => (parseNairaToKobo(v) ?? 0) >= 100, 'Enter your monthly salary, e.g. 600,000'),
  paydayDay: z.string().min(1, 'Choose your payday'),
})

function SalaryTab() {
  const q = useIncome()
  if (q.isPending) return <Card><LoadingBlock /></Card>
  if (q.isError) return <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>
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
    <Card className="max-w-2xl p-5 sm:p-6">
      <h2 className="font-semibold">Salary income source</h2>
      <p className="mt-1 text-sm text-ink-500">We use this to plan your split and show your next expected payday. It’s an estimate — splits only run once salary actually arrives.</p>
      <form noValidate className="mt-5 space-y-5" onSubmit={handleSubmit(async (v) => {
        try {
          await save.mutateAsync({ employerName: v.employerName.trim(), monthlyAmount: parseNairaToKobo(v.monthly)!, paydayDay: Number(v.paydayDay) })
          toast.success('Salary details saved')
        } catch (err) { setError('root', { message: errorMessage(err) }) }
      })}>
        {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
        <TextField label="Employer" autoComplete="organization" required error={errors.employerName?.message} {...register('employerName')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Controller control={control} name="monthly" render={({ field }) => (
            <MoneyField label="Monthly salary (after tax)" required value={field.value} onChange={field.onChange} onBlur={field.onBlur} error={errors.monthly?.message} />
          )} />
          <SelectField label="Payday" placeholder="Day of the month" required error={errors.paydayDay?.message}
            hint="For short months we use the last day." {...register('paydayDay')}>
            {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{ordinal(i + 1)}</option>)}
          </SelectField>
        </div>
        {income && <p className="text-sm text-ink-600">Next expected payday: <strong>{formatDate(income.nextPayday)}</strong></p>}
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>Save salary details</Button>
      </form>
    </Card>
  )
}

// ---------- Security ----------
const pwSchema = z.object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: passwordSchema, confirmPassword: z.string().min(1, 'Confirm your new password') })
  .superRefine(matchPasswords<{ newPassword: string; confirmPassword: string }>('newPassword'))

function SecurityTab() {
  const profile = useProfile()
  const [confirmOut, setConfirmOut] = useState(false)
  const { signOut, pending } = useSignOut()
  const { register, handleSubmit, control, reset, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof pwSchema>>({
    resolver: zodResolver(pwSchema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })
  const newPw = useWatch({ control, name: 'newPassword' })
  return (
    <div className="grid max-w-3xl gap-6">
      <Card className="p-5 sm:p-6">
        <h2 className="font-semibold">Change password</h2>
        {profile.data?.security.passwordLastUpdated && <p className="mt-1 text-sm text-ink-500">Last changed {formatDate(profile.data.security.passwordLastUpdated)}. Changing it signs you out on other devices.</p>}
        <form noValidate className="mt-5 space-y-5" onSubmit={handleSubmit(async (v) => {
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
        })}>
          {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
          <PasswordField label="Current password" autoComplete="current-password" required error={errors.currentPassword?.message} {...register('currentPassword')} />
          <div>
            <PasswordField label="New password" autoComplete="new-password" required aria-describedby="new-pw-rules" error={errors.newPassword?.message} {...register('newPassword')} />
            <PasswordChecklist value={newPw} id="new-pw-rules" />
          </div>
          <PasswordField label="Confirm new password" autoComplete="new-password" required error={errors.confirmPassword?.message} {...register('confirmPassword')} />
          <Button type="submit" loading={isSubmitting}>Update password</Button>
        </form>
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div>
          <h2 className="font-semibold">Sign out everywhere</h2>
          <p className="text-sm text-ink-500">Ends every PaySplit session on all your devices, including this one.</p>
        </div>
        <Button variant="secondary" onClick={() => setConfirmOut(true)}>Sign out all devices</Button>
      </Card>
      <ConfirmDialog open={confirmOut} onOpenChange={setConfirmOut} title="Sign out of all devices?" confirmLabel="Sign out" loading={pending} onConfirm={signOut} />
    </div>
  )
}

// ---------- Notification preferences ----------
const CHANNELS: { key: Channel; label: string }[] = [{ key: 'email', label: 'Email' }, { key: 'push', label: 'Push' }, { key: 'sms', label: 'SMS' }]

function NotificationsTab() {
  const q = usePreferences()
  const qc = useQueryClient()
  if (q.isPending) return <Card><LoadingBlock /></Card>
  if (q.isError) return <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>
  const prefs = q.data

  async function toggle(channel: Channel, topic: Topic, on: boolean) {
    const prev = qc.getQueryData<NotificationPreferences>(qk.prefs)
    // Optimistic: flip immediately, roll back on failure.
    qc.setQueryData<NotificationPreferences>(qk.prefs, (d) => d && ({ ...d, preferences: { ...d.preferences, [channel]: { ...d.preferences[channel], [topic]: on } } }))
    try {
      await accountApi.updatePreferences({ [channel]: { [topic]: on } })
    } catch (err) {
      qc.setQueryData(qk.prefs, prev)
      toast.error(errorMessage(err))
    }
  }

  const topics = Object.keys(prefs.topics) as Topic[]
  return (
    <Card className="max-w-3xl overflow-hidden">
      <div className="p-5 sm:p-6">
        <h2 className="font-semibold">Notification preferences</h2>
        <p className="mt-1 text-sm text-ink-500">In-app notifications are always on. Today we deliver by email; push and SMS choices are saved for when they launch.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Notification channels per topic</caption>
          <thead className="border-y border-ink-200 bg-ink-50 text-xs font-medium tracking-wide text-ink-500 uppercase">
            <tr>
              <th scope="col" className="px-5 py-3 text-left">Topic</th>
              {CHANNELS.map((c) => (
                <th key={c.key} scope="col" className="px-3 py-3">
                  {c.label}{!prefs.deliveredChannels.includes(c.key) && <span className="block text-[10px] font-normal normal-case">coming soon</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-200">
            {topics.map((t) => (
              <tr key={t}>
                <th scope="row" className="px-5 py-4 text-left font-normal text-ink-700">{prefs.topics[t]}</th>
                {CHANNELS.map((c) => (
                  <td key={c.key} className="px-3 py-4 text-center">
                    <Switch checked={prefs.preferences[c.key][t]} label={`${c.label}: ${prefs.topics[t]}`} onCheckedChange={(on) => toggle(c.key, t, on)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
