import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { authApi } from '@/api/endpoints'
import { isApiError } from '@/api/client'
import { qk } from '@/api/hooks'
import { startSession } from '@/auth/session'
import { safeNext } from '@/auth/safeNext'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { PasswordField, TextField } from '@/components/ui/Field'
import { Alert } from '@/components/ui/States'
import { emailSchema } from '@/lib/validation'

const schema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password'),
  rememberMe: z.boolean(),
})
type Values = z.infer<typeof schema>

export default function LoginPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', rememberMe: false },
  })

  async function onSubmit(v: Values) {
    try {
      const res = await authApi.login(v)
      qc.setQueryData(qk.me, { user: res.user, onboarding: res.onboarding })
      startSession(res.accessToken, { persist: v.rememberMe, expiresIn: res.expiresIn })
      const next = safeNext(params.get('next'))
      navigate(next === '/' && res.onboarding.nextStep === 'kyc' ? '/' : next, { replace: true })
    } catch (err) {
      if (isApiError(err) && err.code === 'ACCOUNT_SETUP_INCOMPLETE') {
        // The API has just emailed a fresh code — resume signup at the verify step.
        navigate('/signup', { state: { email: v.email.trim(), step: 'verify' } })
        return
      }
      setError('root', { message: isApiError(err) ? err.message : 'Something went wrong. Please try again.' })
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage your salary splits."
      footer={<>New to PaySplit? <Link to="/signup" className="font-semibold text-brand-700 hover:underline">Create an account</Link></>}
    >
      {params.get('reason') === 'expired' && (
        <Alert tone="info" className="mb-5" title="Your session ended">For your security, please sign in again.</Alert>
      )}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
        <TextField label="Email address" type="email" autoComplete="email" required error={errors.email?.message} {...register('email')} />
        <PasswordField label="Password" autoComplete="current-password" required error={errors.password?.message} {...register('password')} />
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" className="size-4 rounded border-ink-300 accent-brand-600" {...register('rememberMe')} />
            Remember me for 30 days
          </label>
          <Link to="/forgot-password" className="text-sm font-semibold text-brand-700 hover:underline">Forgot password?</Link>
        </div>
        <Button type="submit" block size="lg" loading={isSubmitting}>Sign in</Button>
      </form>
    </AuthLayout>
  )
}
