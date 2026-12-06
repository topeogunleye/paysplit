import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Globe } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { adminApi } from '@/api/admin'
import { isApiError } from '@/api/client'
import { startAdminSession } from '@/auth/adminSession'
import { safeNext } from '@/auth/safeNext'
import { Logo } from '@/components/layout/Logo'
import { Button } from '@/components/ui/Button'
import { PasswordField, TextField } from '@/components/ui/Field'
import { Alert } from '@/components/ui/States'
import { emailSchema } from '@/lib/validation'
import { adminQk } from './adminHooks'

const CURRENT_YEAR = new Date().getFullYear()

const schema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password'),
  rememberMe: z.boolean(),
})
type Values = z.infer<typeof schema>

export default function AdminLoginPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', rememberMe: false },
  })

  async function onSubmit(v: Values) {
    try {
      const res = await adminApi.login(v)
      qc.setQueryData(adminQk.me, res.admin)
      startAdminSession(res.accessToken, { persist: v.rememberMe, expiresIn: res.expiresIn })
      const rawNext = safeNext(params.get('next'))
      const target = rawNext.startsWith('/admin') ? rawNext : '/admin'
      navigate(target, { replace: true })
    } catch (err) {
      setError('root', { message: isApiError(err) ? err.message : 'Invalid email or password.' })
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link to="/" aria-label="PaySplit home"><Logo /></Link>
        <Link to="/login" className="text-xs font-medium text-ink-500 hover:text-ink-900 hover:underline">
          User sign in →
        </Link>
      </div>

      <main id="main" className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-6 py-10">
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">Welcome back!</h1>
          <p className="mt-1.5 text-sm text-ink-500">Please enter your details, to log in to your account</p>
        </div>

        {params.get('reason') === 'expired' && (
          <Alert tone="info" className="mt-6" title="Admin session ended">
            For your security, please sign in again.
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-7 space-y-4">
          {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
          <TextField label="Email" placeholder="Enter your email" type="email" autoComplete="email" required error={errors.email?.message} {...register('email')} />
          <PasswordField label="Password" placeholder="Enter your password" autoComplete="current-password" required error={errors.password?.message} {...register('password')} />

          <div className="flex items-center justify-between gap-3 pt-0.5">
            <label className="flex items-center gap-2 text-sm text-ink-700">
              <input type="checkbox" className="size-4 rounded border-ink-300 accent-[#33a7f5]" {...register('rememberMe')} />
              Remember for 30 days
            </label>
            <Link to="/forgot-password" className="text-sm font-semibold text-[#1b77b5] hover:text-[#1f6493] hover:underline">
              Forgot password
            </Link>
          </div>

          <div className="border-t border-ink-150 pt-4">
            <Button type="submit" block size="lg" loading={isSubmitting}>Confirm</Button>
          </div>
        </form>
      </main>

      <footer className="border-t border-ink-150">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-ink-500">
          <div className="flex flex-wrap items-center gap-4">
            <span>Paysplit {CURRENT_YEAR}</span>
            <span>Terms of Use</span>
            <span>Privacy Policy</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-ink-700">
            <Globe className="size-3.5" aria-hidden />
            <span>English · United States</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
