import { useState } from 'react'
import { useForm, useWatch, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Check, ChevronLeft, Clock, FileBadge2, ShieldCheck } from 'lucide-react'
import { kycApi } from '@/api/endpoints'
import { errorMessage, isApiError } from '@/api/client'
import { invalidateMoney, qk, useCountries, useKyc } from '@/api/hooks'
import type { Country, KycState } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { SelectField, TextField } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { Alert, ErrorState, LoadingBlock } from '@/components/ui/States'
import { cn } from '@/lib/cn'
import { formatDateTime } from '@/lib/format'
import { LivenessCapture } from './LivenessCapture'

const STEPS = [
  { key: 'profile', label: 'Profile Basics' },
  { key: 'identity', label: 'Identity Verification' },
  { key: 'liveness', label: 'Biometrics Liveness' },
] as const

export default function KycPage() {
  const kyc = useKyc()
  const qc = useQueryClient()

  function applyState(next: KycState) {
    qc.setQueryData(qk.kyc, next)
    qc.invalidateQueries({ queryKey: qk.me })
    invalidateMoney(qc)
  }

  return (
    <>
      <PageHeader
        title="Complete KYC"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Onboarding' }]}
      />
      {kyc.isPending ? (
        <Card><LoadingBlock label="Loading verification status" /></Card>
      ) : kyc.isError ? (
        <Card><ErrorState error={kyc.error} onRetry={() => kyc.refetch()} /></Card>
      ) : (
        <KycFlow state={kyc.data} onState={applyState} />
      )}
    </>
  )
}

function KycFlow({ state, onState }: { state: KycState; onState: (s: KycState) => void }) {
  if (state.kycStatus === 'approved') return <Approved />
  const current = state.currentStep === 'completed' ? 'liveness' : state.currentStep
  const doneIdx = STEPS.findIndex((s) => s.key === current)

  return (
    <Card className="overflow-hidden p-3 sm:p-4">
      <div className="grid gap-4 lg:grid-cols-[270px_1fr]">
        {/* Left soft-blue onboarding progress sidebar matching Figma */}
        <aside className="flex flex-col justify-between rounded-2xl bg-gradient-to-b from-[#eaf5fe] to-[#f7fbff] p-6 text-center">
          <div>
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-white text-[#33a7f5] shadow-xs">
              <FileBadge2 className="size-7" aria-hidden />
            </div>

            <nav aria-label="Verification progress" className="mt-7">
              <ol className="space-y-5">
                {STEPS.map((s, i) => {
                  const done = i < doneIdx
                  const active = i === doneIdx
                  return (
                    <li key={s.key} aria-current={active ? 'step' : undefined} className="flex flex-col items-center gap-1.5">
                      <span
                        className={cn(
                          'grid size-7 place-items-center rounded-full text-xs font-semibold transition-colors',
                          done
                            ? 'bg-ink-900 text-white'
                            : active
                              ? 'bg-[#1b77b5] text-white'
                              : 'border border-ink-300 bg-white text-ink-500',
                        )}
                      >
                        {done || active ? <Check className="size-3.5" aria-hidden /> : i + 1}
                      </span>
                      <span className={cn('text-sm', active ? 'font-semibold text-[#1f6493]' : done ? 'font-medium text-ink-700' : 'text-ink-500')}>
                        {s.label}
                      </span>
                      <span className="sr-only">{done ? '(completed)' : active ? '(current step)' : '(not started)'}</span>
                    </li>
                  )
                })}
              </ol>
            </nav>
          </div>

          <p className="mt-8 text-xs leading-relaxed text-ink-500">
            We&apos;ll use this information strictly for identity verification and messages about your account.
          </p>
        </aside>

        {/* Right Form Card */}
        <div className="rounded-2xl border border-ink-150 bg-white p-5 sm:p-8">
          <div className="mb-6 flex items-center justify-between text-xs font-medium">
            <Link to="/" className="inline-flex items-center gap-1 text-ink-600 hover:text-ink-900">
              <ChevronLeft className="size-3.5" aria-hidden /> Previous
            </Link>
            <Link to="/" className="font-semibold text-[#1b77b5] hover:text-[#1f6493] hover:underline">Skip step &gt;</Link>
          </div>

          {current === 'profile' && <ProfileStep state={state} onState={onState} />}
          {current === 'identity' && <IdentityStep state={state} onState={onState} />}
          {current === 'liveness' && <LivenessStep state={state} onState={onState} />}
        </div>
      </div>
    </Card>
  )
}

function StepHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h2 className="text-xl font-bold tracking-tight text-ink-900">{title}</h2>
      {children && <p className="mt-1 text-sm text-ink-500">{children}</p>}
    </div>
  )
}

// ---------- Step 1 ----------
const profileSchema = z.object({
  countryCode: z.string().min(1, 'Select your country'),
  phoneNumber: z.string().trim().min(1, 'Enter your phone number')
    .regex(/^\+?[\d\s-]{7,16}$/, 'Enter a valid phone number, digits only'),
})

function ProfileStep({ state, onState }: { state: KycState; onState: (s: KycState) => void }) {
  const countries = useCountries()
  const p = state.steps.profile
  const { register, handleSubmit, control, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { countryCode: p.countryCode ?? 'NG', phoneNumber: p.phoneNumber ?? '' },
  })
  const countryCode = useWatch({ control, name: 'countryCode' })
  const country = countries.data?.find((c) => c.code === countryCode)

  return (
    <form
      noValidate
      onSubmit={handleSubmit(async (v) => {
        if (v.countryCode === 'NG' && !/^(\+?234|0)?[789][01]\d{8}$/.test(v.phoneNumber.replace(/[\s-]/g, ''))) {
          return setError('phoneNumber', { message: 'Enter a valid Nigerian mobile number, e.g. 0803 123 4567' })
        }
        try {
          onState(await kycApi.saveProfile({ ...v, phoneNumber: v.phoneNumber.replace(/[\s-]/g, '') }))
        } catch (err) {
          setError(isApiError(err) && err.status === 400 ? 'phoneNumber' : 'root', { message: errorMessage(err) })
        }
      })}
      className="space-y-5"
    >
      <StepHeading title="Profile Basics">Your country selects the default currency and ID checks for your account.</StepHeading>
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      {countries.isError ? (
        <ErrorState compact error={countries.error} onRetry={() => countries.refetch()} />
      ) : (
        <SelectField label="Country of residence" required disabled={countries.isPending} error={errors.countryCode?.message} {...register('countryCode')}>
          {countries.data?.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </SelectField>
      )}
      <TextField
        label="Mobile phone number"
        type="tel"
        autoComplete="tel-national"
        inputMode="tel"
        required
        prefix={<span className="text-xs font-medium">{country?.dialCode}</span>}
        className="pl-14"
        error={errors.phoneNumber?.message}
        {...register('phoneNumber')}
      />
      <Button type="submit" block loading={isSubmitting} size="lg">Continue</Button>
    </form>
  )
}

// ---------- Step 2 ----------
function IdentityStep({ state, onState }: { state: KycState; onState: (s: KycState) => void }) {
  const countries = useCountries()
  const country = countries.data?.find((c) => c.code === state.steps.profile.countryCode)
  const id = state.steps.identity
  if (countries.isPending) return <LoadingBlock rows={2} />
  if (!country) return <ErrorState compact error={countries.error} onRetry={() => countries.refetch()} />

  const locked = id.attemptsRemaining <= 0
  return (
    <>
      <StepHeading title="Select Verification Region">
        Provide government identification credentials corresponding to your country.
      </StepHeading>
      <div className="mb-5 grid grid-cols-2 gap-3" aria-hidden>
        <div className={cn('rounded-xl border p-3.5 text-sm', country.region === 'nigeria' ? 'border-ink-900 bg-white' : 'border-ink-200 bg-ink-50/50 text-ink-500')}>
          <p className="font-semibold">Nigeria Identity</p>
          <p className="text-xs text-ink-500">BVN • NIN</p>
        </div>
        <div className={cn('rounded-xl border p-3.5 text-sm', country.region !== 'nigeria' ? 'border-ink-900 bg-white' : 'border-ink-200 bg-ink-50/50 text-ink-500')}>
          <p className="font-semibold">International ID</p>
          <p className="text-xs text-ink-500">Passport / Driver&apos;s License</p>
        </div>
      </div>

      {id.status === 'pending' && (
        <Alert tone="info" className="mb-5" title="Under review">
          We’re checking your document. This usually takes a few minutes — you can leave this page.
        </Alert>
      )}
      {id.failureReason && (
        <Alert tone="danger" className="mb-5" title="We couldn’t verify that">{id.failureReason}</Alert>
      )}
      {locked ? (
        <Alert tone="warn" title="No attempts left today">
          {id.retryAvailableAt ? `You can try again after ${formatDateTime(id.retryAvailableAt)}.` : 'Please try again tomorrow or contact support.'}
        </Alert>
      ) : country.region === 'nigeria' ? (
        <NigeriaForm attempts={id.attemptsRemaining} onState={onState} />
      ) : (
        <InternationalForm country={country} attempts={id.attemptsRemaining} onState={onState} />
      )}
    </>
  )
}

const ngSchema = z.object({
  method: z.enum(['bvn', 'nin']),
  idNumber: z.string().trim().regex(/^\d{11}$/, 'Enter all 11 digits'),
})

function NigeriaForm({ attempts, onState }: { attempts: number; onState: (s: KycState) => void }) {
  const { register, handleSubmit, control, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof ngSchema>>({
    resolver: zodResolver(ngSchema),
    defaultValues: { method: 'bvn', idNumber: '' },
  })
  const method = useWatch({ control, name: 'method' })

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={handleSubmit(async (v) => {
        try {
          onState(await kycApi.verifyNigeria(v))
        } catch (err) {
          setError(isApiError(err) && err.status === 422 ? 'idNumber' : 'root', { message: errorMessage(err) })
        }
      })}
    >
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      <Controller
        control={control}
        name="method"
        render={({ field }) => (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink-700">Select Identity Verification Method *</legend>
            <div className="inline-flex flex-wrap gap-2">
              {(['bvn', 'nin'] as const).map((m) => (
                <label
                  key={m}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#33a7f5]',
                    field.value === m ? 'border-ink-900 bg-ink-100 text-ink-900' : 'border-ink-200 bg-white text-ink-600 hover:bg-ink-50',
                  )}
                >
                  <input type="radio" className="sr-only" name={field.name} value={m} checked={field.value === m} onChange={() => field.onChange(m)} />
                  {m === 'bvn' ? 'Bank Verification Number (BVN)' : 'National ID (NIN)'}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      />

      <TextField
        label={method === 'bvn' ? 'BVN' : 'NIN'}
        placeholder="e.g., 22234918239"
        inputMode="numeric"
        autoComplete="off"
        maxLength={11}
        required
        hint={method === 'bvn'
          ? 'Dial *565*0# on your registered mobile number to check BVN. Your identifier is strictly encrypted and never logged in plaintext.'
          : 'Dial *346# from your registered line to check your NIN.'}
        error={errors.idNumber?.message}
        {...register('idNumber')}
      />
      <p className="text-xs text-ink-500">{attempts} attempt{attempts === 1 ? '' : 's'} left today.</p>
      <Button type="submit" block loading={isSubmitting} size="lg">Verify {method.toUpperCase()}</Button>
    </form>
  )
}

const MAX = 2 * 1024 * 1024
const fileOk = (f: File | undefined) => !f || (/^image\/(png|jpe?g)$/.test(f.type) && f.size <= MAX)

function InternationalForm({ country, attempts, onState }: { country: Country; attempts: number; onState: (s: KycState) => void }) {
  const docs = country.methods.filter((m) => m === 'passport' || m === 'drivers_license')
  const [docType, setDocType] = useState(docs[0] ?? 'passport')
  const [front, setFront] = useState<File>()
  const [back, setBack] = useState<File>()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!front) return setError('Add a photo of the front of your document.')
    if (!fileOk(front) || !fileOk(back)) return setError('Photos must be PNG or JPG and under 2MB.')
    const form = new FormData()
    form.set('documentType', docType)
    form.set('front', front)
    if (back) form.set('back', back)
    setSubmitting(true)
    try { onState(await kycApi.verifyInternational(form)) }
    catch (err) { setError(errorMessage(err)) }
    finally { setSubmitting(false) }
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-5">
      {error && <Alert tone="danger">{error}</Alert>}
      <SelectField label="Select Identity Verification Method" value={docType} onChange={(e) => setDocType(e.target.value as typeof docType)}>
        {docs.map((d) => <option key={d} value={d}>{d === 'passport' ? 'Passport' : 'Driver’s licence'}</option>)}
      </SelectField>
      <FileInput label="Front of document" file={front} onFile={setFront} required />
      {docType === 'drivers_license' && <FileInput label="Back of document" file={back} onFile={setBack} />}
      <p className="text-xs text-ink-500">{attempts} attempt{attempts === 1 ? '' : 's'} left today.</p>
      <Button type="submit" block loading={submitting} size="lg">Submit Document</Button>
    </form>
  )
}

function FileInput({ label, file, onFile, required }: { label: string; file?: File; onFile: (f?: File) => void; required?: boolean }) {
  const bad = file && !fileOk(file)
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-ink-700">
        {label}{!required && <span className="font-normal text-ink-500"> (optional)</span>}
        <input
          type="file"
          accept="image/png,image/jpeg"
          required={required}
          onChange={(e) => onFile(e.target.files?.[0])}
          className="mt-1.5 block w-full rounded-xl border border-dashed border-ink-300 bg-ink-50 p-3.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#1b77b5] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
        />
      </label>
      <p className={cn('text-xs', bad ? 'font-medium text-danger-700' : 'text-ink-500')}>
        {bad ? 'Must be a PNG or JPG under 2MB.' : 'PNG or JPG (up to 2MB). Make sure all four corners are visible.'}
      </p>
    </div>
  )
}

// ---------- Step 3 ----------
function LivenessStep({ state, onState }: { state: KycState; onState: (s: KycState) => void }) {
  const [selfie, setSelfie] = useState<File>()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const l = state.steps.liveness

  async function submit() {
    if (!selfie) return
    setError(null)
    setSubmitting(true)
    const form = new FormData()
    form.set('selfie', selfie)
    try { onState(await kycApi.liveness(form)) }
    catch (err) { setError(errorMessage(err)) }
    finally { setSubmitting(false) }
  }

  if (l.status === 'pending') {
    return (
      <div className="py-6 text-center">
        <Clock className="mx-auto size-10 text-warn-700" aria-hidden />
        <h2 className="mt-3 text-lg font-semibold">Verification pending</h2>
        <p className="mt-1 text-sm text-ink-500">We’re waiting for the result from our verification partner. We’ll notify you as soon as it’s in.</p>
      </div>
    )
  }

  return (
    <>
      <StepHeading title="Biometric Liveness Verification">
        Ensure you are in good lighting. Look directly into the camera frame.
      </StepHeading>
      <ul className="mb-6 grid gap-2 text-xs text-ink-600 sm:grid-cols-3">
        {['Find good, even lighting', 'Remove glasses and hats', 'Position face inside oval'].map((t) => (
          <li key={t} className="flex items-center gap-2 rounded-xl bg-brand-50/70 px-3 py-2 font-medium">
            <Check className="size-4 text-[#33a7f5]" aria-hidden />{t}
          </li>
        ))}
      </ul>
      {(error || l.failureReason) && (
        <Alert tone="danger" className="mb-5" title="Let’s try that again">{error ?? l.failureReason}</Alert>
      )}
      {l.attemptsRemaining <= 0 ? (
        <Alert tone="warn" title="No attempts left">
          {l.retryAvailableAt ? `You can try again after ${formatDateTime(l.retryAvailableAt)}.` : 'Please contact support.'}
        </Alert>
      ) : (
        <>
          <LivenessCapture onCapture={setSelfie} disabled={submitting} />
          <div className="mt-6 flex flex-col items-center gap-2">
            <Button block size="lg" onClick={submit} disabled={!selfie} loading={submitting}>Verify my identity</Button>
            <p className="text-xs text-ink-500">{l.attemptsRemaining} attempt{l.attemptsRemaining === 1 ? '' : 's'} left</p>
          </div>
        </>
      )}
    </>
  )
}

function Approved() {
  return (
    <Card className="bg-radial-rays mx-auto max-w-lg p-8 text-center">
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-gradient-to-b from-[#33a7f5] to-[#0f324a] text-white shadow-md">
        <ShieldCheck className="size-8" aria-hidden />
      </div>
      <h2 className="mt-5 text-2xl font-bold text-ink-900">Identity Approved</h2>
      <p className="mt-2 text-sm text-ink-500">
        Your identity and liveness check have been authenticated by the provider.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
        <Link to="/account" className="inline-flex h-11 items-center justify-center rounded-xl border border-ink-200 bg-white px-5 text-sm font-semibold text-ink-900 hover:bg-ink-50">
          View salary account
        </Link>
        <Link to="/" className="inline-flex h-11 items-center justify-center rounded-xl bg-[#1b77b5] px-5 text-sm font-semibold text-white hover:bg-[#1f6493]">
          Continue to Dashboard
        </Link>
      </div>
    </Card>
  )
}
