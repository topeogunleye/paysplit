import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { adminApi, type AdminUserProfile } from '@/api/admin'
import { errorMessage, isApiError } from '@/api/client'
import { replaceAdminToken } from '@/auth/adminSession'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PasswordField, TextField } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { Alert, ErrorState, LoadingBlock } from '@/components/ui/States'
import { PasswordChecklist } from '@/features/auth/components'
import { formatDate } from '@/lib/format'
import { matchPasswords, nameSchema, passwordSchema } from '@/lib/validation'
import { adminQk, useAdminMe, useAdminSignOut } from './adminHooks'

export default function AdminSettingsPage() {
  const q = useAdminMe()
  const { signOut, pending } = useAdminSignOut()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Setting"
        breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'Setting' }]}
      />

      {q.isPending ? (
        <Card><LoadingBlock rows={4} /></Card>
      ) : q.isError ? (
        <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[310px_1fr]">
          <div className="bg-kpi-tint h-fit rounded-2xl border border-[#e3effb] p-5">
            <div className="flex items-center gap-3.5">
              <Avatar first={q.data.firstName} last={q.data.lastName} size={56} />
              <div className="min-w-0">
                <p className="truncate text-lg font-bold text-ink-900">{q.data.firstName} {q.data.lastName}</p>
                <p className="text-xs font-medium text-ink-500 capitalize">{q.data.role.replace(/_/g, ' ')}</p>
              </div>
            </div>

            <dl className="mt-5 space-y-2 border-t border-[#e3effb] pt-4 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-500">Account ID:</dt>
                <dd className="truncate font-mono font-semibold text-ink-900">{q.data.email}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-500">Created:</dt>
                <dd className="font-medium text-ink-900">{q.data.createdAt ? formatDate(q.data.createdAt) : '—'}</dd>
              </div>
            </dl>

            <Button variant="outlineBrand" size="sm" block className="mt-5" loading={pending} onClick={signOut}>
              Sign Out
            </Button>
          </div>

          <div className="space-y-6">
            <AdminProfileForm admin={q.data} />
            <AdminSecurityForm />
          </div>
        </div>
      )}
    </div>
  )
}

const profileSchema = z.object({
  firstName: nameSchema('first name'),
  lastName: nameSchema('last name'),
  phoneNumber: z.string().trim().regex(/^\+?[\d\s-]{7,16}$/, 'Enter a valid phone number').or(z.literal('')),
})

function AdminProfileForm({ admin }: { admin: AdminUserProfile }) {
  const qc = useQueryClient()
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting, isDirty } } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: admin.firstName, lastName: admin.lastName, phoneNumber: admin.phoneNumber ?? '' },
  })

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="mb-4 text-base font-semibold text-ink-900">Personal details</h2>
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit(async (v) => {
          try {
            const updated = await adminApi.updateMe({
              firstName: v.firstName.trim(),
              lastName: v.lastName.trim(),
              ...(v.phoneNumber ? { phoneNumber: v.phoneNumber.replace(/[\s-]/g, '') } : {}),
            })
            qc.setQueryData(adminQk.me, updated)
            reset(v)
            toast.success('Admin profile saved')
          } catch (err) {
            if (isApiError(err) && err.code === 'INVALID_PHONE') setError('phoneNumber', { message: err.message })
            else setError('root', { message: errorMessage(err) })
          }
        })}
      >
        {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="First name" error={errors.firstName?.message} {...register('firstName')} />
          <TextField label="Last name" error={errors.lastName?.message} {...register('lastName')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Email address" value={admin.email} readOnly disabled hint="Admin email is read-only." />
          <TextField label="Phone Number" type="tel" error={errors.phoneNumber?.message} {...register('phoneNumber')} />
        </div>
        <Button type="submit" size="sm" loading={isSubmitting} disabled={!isDirty}>Save changes</Button>
      </form>
    </Card>
  )
}

const pwSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: passwordSchema,
  confirmPassword: z.string().min(1, 'Confirm your new password'),
}).superRefine(matchPasswords<{ newPassword: string; confirmPassword: string }>('newPassword'))

function AdminSecurityForm() {
  const { register, handleSubmit, control, reset, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof pwSchema>>({
    resolver: zodResolver(pwSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })
  const newPw = useWatch({ control, name: 'newPassword' })

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-base font-semibold text-ink-900">Security</h2>
      <p className="mt-0.5 text-xs text-ink-500">Password</p>

      <form
        noValidate
        className="mt-4 space-y-4"
        onSubmit={handleSubmit(async (v) => {
          try {
            const res = await adminApi.changePassword(v)
            if (res.accessToken) replaceAdminToken(res.accessToken, res.expiresIn)
            reset()
            toast.success('Password updated')
          } catch (err) {
            setError('root', { message: errorMessage(err) })
          }
        })}
      >
        {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
        <PasswordField label="Current Password" placeholder="Enter current password" error={errors.currentPassword?.message} {...register('currentPassword')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <PasswordField label="New Password" placeholder="Enter new password" error={errors.newPassword?.message} {...register('newPassword')} />
            <PasswordChecklist value={newPw} />
          </div>
          <PasswordField label="Confirm New Password" placeholder="Re-enter new password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        </div>
        <Button variant="outlineBrand" type="submit" size="sm" loading={isSubmitting}>Change password</Button>
      </form>
    </Card>
  )
}
