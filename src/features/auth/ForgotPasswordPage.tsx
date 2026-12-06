import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { authApi } from '@/api/endpoints'
import { errorMessage, isApiError } from '@/api/client'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { PasswordField, TextField } from '@/components/ui/Field'
import { Alert } from '@/components/ui/States'
import { emailSchema, matchPasswords, otpSchema, passwordSchema } from '@/lib/validation'
import { OtpField, PasswordChecklist } from './components'
import { useCountdown } from './useCountdown'

type Step = 'email' | 'code' | 'password'

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const titles: Record<Step, [string, React.ReactNode]> = {
    email: ['Reset your password', 'Enter the email you signed up with and we’ll send you a code.'],
    code: ['Enter your reset code', <>If an account exists for <strong className="text-ink-900">{email}</strong>, we sent it a 6-digit code.</>],
    password: ['Choose a new password', 'You’ll use it to sign in from now on.'],
  }
  return (
    <AuthLayout
      title={titles[step][0]}
      subtitle={titles[step][1]}
      footer={<Link to="/login" className="font-semibold text-[#1b77b5] hover:text-[#1f6493] hover:underline">Back to sign in</Link>}
    >
      {step === 'email' && <EmailStep onDone={(e) => { setEmail(e); setStep('code') }} />}
      {step === 'code' && <CodeStep email={email} onDone={() => setStep('password')} />}
      {step === 'password' && <NewPasswordStep email={email} onExpired={() => setStep('code')} />}
    </AuthLayout>
  )
}

function EmailStep({ onDone }: { onDone: (email: string) => void }) {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<{ email: string }>({
    resolver: zodResolver(z.object({ email: emailSchema })),
  })
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit(async ({ email }) => {
      try {
        await authApi.forgotPassword(email)
        onDone(email)
      } catch (err) {
        setError('root', { message: errorMessage(err) })
      }
    })}>
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      <TextField label="Email address" placeholder="Enter your email" type="email" autoComplete="email" required error={errors.email?.message} {...register('email')} />
      <Button type="submit" block size="lg" loading={isSubmitting}>Send reset code</Button>
    </form>
  )
}

function CodeStep({ email, onDone }: { email: string; onDone: () => void }) {
  const [left, setLeft] = useCountdown(60)
  const { control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<{ code: string }>({
    resolver: zodResolver(z.object({ code: otpSchema })),
    defaultValues: { code: '' },
  })
  return (
    <form noValidate className="space-y-5" onSubmit={handleSubmit(async ({ code }) => {
      try {
        await authApi.verifyResetCode({ email, code })
        onDone()
      } catch (err) {
        setError('code', { message: isApiError(err) && err.status === 401 ? 'That code is incorrect or has expired.' : errorMessage(err) })
      }
    })}>
      <Controller
        control={control}
        name="code"
        render={({ field }) => (
          <OtpField autoFocus value={field.value} onChange={field.onChange} onBlur={field.onBlur} name={field.name} error={errors.code?.message} />
        )}
      />
      <Button type="submit" block size="lg" loading={isSubmitting}>Verify code</Button>
      <p className="text-center text-sm">
        {left > 0 ? <span className="text-ink-500" aria-live="polite">Resend code in {left}s</span> : (
          <Button variant="link" onClick={async () => {
            try { await authApi.forgotPassword(email); setLeft(60); toast.success('We sent you a new code.') }
            catch (err) { toast.error(errorMessage(err)) }
          }}>Resend code</Button>
        )}
      </p>
    </form>
  )
}

const newPwSchema = z.object({ newPassword: passwordSchema, confirmPassword: z.string().min(1, 'Confirm your new password') })
  .superRefine(matchPasswords<{ newPassword: string; confirmPassword: string }>('newPassword'))

function NewPasswordStep({ email, onExpired }: { email: string; onExpired: () => void }) {
  const navigate = useNavigate()
  const { register, handleSubmit, control, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof newPwSchema>>({
    resolver: zodResolver(newPwSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  })
  const pw = useWatch({ control, name: 'newPassword' })
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit(async ({ newPassword }) => {
      try {
        await authApi.resetPassword({ email, newPassword })
        toast.success('Password updated. Sign in with your new password.')
        navigate('/login', { replace: true })
      } catch (err) {
        if (isApiError(err) && err.status === 401) { toast.error('Your reset code expired. Enter a new one.'); onExpired() }
        else setError('root', { message: errorMessage(err) })
      }
    })}>
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      <div>
        <PasswordField label="New password" autoComplete="new-password" required error={errors.newPassword?.message} aria-describedby="pw-rules" {...register('newPassword')} />
        <PasswordChecklist value={pw} id="pw-rules" />
      </div>
      <PasswordField label="Confirm new password" autoComplete="new-password" required error={errors.confirmPassword?.message} {...register('confirmPassword')} />
      <Button type="submit" block size="lg" loading={isSubmitting}>Update password</Button>
    </form>
  )
}
