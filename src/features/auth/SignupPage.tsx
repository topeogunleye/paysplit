import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { authApi } from '@/api/endpoints'
import { errorMessage, isApiError } from '@/api/client'
import { qk } from '@/api/hooks'
import { startSession } from '@/auth/session'
import { markWelcome } from '@/auth/welcome'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { PasswordField, TextField } from '@/components/ui/Field'
import { Alert } from '@/components/ui/States'
import { emailSchema, matchPasswords, nameSchema, otpSchema, passwordSchema } from '@/lib/validation'
import { OtpField, PasswordChecklist } from './components'
import { useCountdown } from './useCountdown'

type Step = 'details' | 'verify' | 'password'

/**
 * Three-step signup that mirrors the API: details -> emailed code -> password.
 * The short-lived setup token is held in memory only, never persisted.
 */
export default function SignupPage() {
  const location = useLocation()
  const resume = location.state as { email?: string; step?: Step } | null
  const [step, setStep] = useState<Step>(resume?.step ?? 'details')
  const [email, setEmail] = useState(resume?.email ?? '')
  const [setupToken, setSetupToken] = useState('')
  const [resendIn, setResendIn] = useState(resume?.step === 'verify' ? 60 : 0)

  const stepIndex = { details: 1, verify: 2, password: 3 }[step]
  const titles = {
    details: ['Create an account', 'Enter your details to create your account'],
    verify: ['Please check your email', <>We&apos;ve sent a code to <strong className="text-ink-900">{email}</strong></>],
    password: ['Create a password', 'Use a strong password you don’t use anywhere else.'],
  } as const

  return (
    <AuthLayout
      title={titles[step][0]}
      subtitle={titles[step][1]}
      footer={step === 'details' && <>Already have an account? <Link to="/login" className="font-semibold text-[#1b77b5] hover:text-[#1f6493] hover:underline">Sign in</Link></>}
    >
      <p className="mb-4 text-center text-xs font-semibold tracking-wide text-ink-500 uppercase" aria-live="polite">Step {stepIndex} of 3</p>
      {step === 'details' && (
        <DetailsStep
          defaultEmail={email}
          onDone={(e, wait) => { setEmail(e); setResendIn(wait); setStep('verify') }}
        />
      )}
      {step === 'verify' && (
        <VerifyStep
          email={email}
          initialWait={resendIn}
          onBack={() => setStep('details')}
          onDone={(token) => { setSetupToken(token); setStep('password') }}
        />
      )}
      {step === 'password' && (
        <PasswordStep token={setupToken} onExpired={() => setStep('verify')} />
      )}
    </AuthLayout>
  )
}

const detailsSchema = z.object({ firstName: nameSchema('first name'), lastName: nameSchema('last name'), email: emailSchema })

function DetailsStep({ defaultEmail, onDone }: { defaultEmail: string; onDone: (email: string, wait: number) => void }) {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof detailsSchema>>({
    resolver: zodResolver(detailsSchema),
    defaultValues: { firstName: '', lastName: '', email: defaultEmail },
  })
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit(async (v) => {
        try {
          const res = await authApi.signup(v)
          onDone(res.email ?? v.email, res.resendAvailableInSeconds ?? 60)
        } catch (err) {
          if (isApiError(err) && err.status === 409) {
            setError('email', { message: 'An account with this email already exists. Sign in instead.' })
          } else setError('root', { message: errorMessage(err) })
        }
      })}
    >
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="First Name" placeholder="Enter first name" autoComplete="given-name" required error={errors.firstName?.message} {...register('firstName')} />
        <TextField label="Last Name" placeholder="Enter last name" autoComplete="family-name" required error={errors.lastName?.message} {...register('lastName')} />
      </div>
      <TextField
        label="Email address"
        placeholder="Enter your email"
        type="email"
        autoComplete="email"
        required
        hint="Use the name on your BVN/NIN or ID — we match it during verification."
        error={errors.email?.message}
        {...register('email')}
      />
      <Button type="submit" block size="lg" loading={isSubmitting}>Confirm</Button>
    </form>
  )
}

function VerifyStep({ email, initialWait, onBack, onDone }: {
  email: string; initialWait: number; onBack: () => void; onDone: (setupToken: string) => void
}) {
  const [left, setLeft] = useCountdown(initialWait)
  const [resending, setResending] = useState(false)
  const schema = z.object({ code: otpSchema })
  const { control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<{ code: string }>({
    resolver: zodResolver(schema),
    defaultValues: { code: '' },
  })

  async function resend() {
    setResending(true)
    try {
      const res = await authApi.resendCode(email)
      setLeft(res.resendAvailableInSeconds ?? 60)
      toast.success('We sent you a new code.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setResending(false)
    }
  }

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={handleSubmit(async ({ code }) => {
        try {
          const res = await authApi.verifyEmail({ email, code })
          onDone(res.setupToken)
        } catch (err) {
          setError('code', {
            message: isApiError(err) && err.status === 401 ? 'That code is incorrect or has expired. Check it, or request a new one.' : errorMessage(err),
          })
        }
      })}
    >
      <Controller
        control={control}
        name="code"
        render={({ field }) => (
          <OtpField
            autoFocus
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            name={field.name}
            error={errors.code?.message}
          />
        )}
      />
      <div className="text-center text-sm">
        {left > 0 ? (
          <span className="text-ink-500" aria-live="polite">Didn&apos;t get a code? Resend in {left}s</span>
        ) : (
          <span className="text-ink-500">
            Didn&apos;t get a code?{' '}
            <Button variant="link" onClick={resend} loading={resending}>Click to resend.</Button>
          </span>
        )}
      </div>
      <Button type="submit" block size="lg" loading={isSubmitting}>Verify email</Button>
      <div className="text-center text-xs">
        <button type="button" onClick={onBack} className="font-medium text-ink-500 hover:text-ink-900 hover:underline">
          Use a different email
        </button>
      </div>
    </form>
  )
}

const pwSchema = z.object({ password: passwordSchema, confirmPassword: z.string().min(1, 'Confirm your password') })
  .superRefine(matchPasswords<{ password: string; confirmPassword: string }>('password'))

function PasswordStep({ token, onExpired }: { token: string; onExpired: () => void }) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { register, handleSubmit, control, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof pwSchema>>({
    resolver: zodResolver(pwSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })
  const pw = useWatch({ control, name: 'password' })
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit(async (v) => {
        try {
          const res = await authApi.setPassword(token, v)
          qc.setQueryData(qk.me, { user: res.user, onboarding: res.onboarding })
          markWelcome()
          startSession(res.accessToken, { persist: false, expiresIn: res.expiresIn })
          navigate('/', { replace: true })
        } catch (err) {
          if (isApiError(err) && err.status === 401) {
            toast.error('Your verification expired. Enter a new code to continue.')
            onExpired()
          } else setError('root', { message: errorMessage(err) })
        }
      })}
    >
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      <div>
        <PasswordField label="Password" autoComplete="new-password" required error={errors.password?.message} aria-describedby="pw-rules" {...register('password')} />
        <PasswordChecklist value={pw} id="pw-rules" />
      </div>
      <PasswordField label="Confirm password" autoComplete="new-password" required error={errors.confirmPassword?.message} {...register('confirmPassword')} />
      <Button type="submit" block size="lg" loading={isSubmitting}>Create account</Button>
    </form>
  )
}
