import { useState } from 'react'
import { useForm, useWatch, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Check, Clock, ShieldCheck } from 'lucide-react'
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
  { key: 'profile', label: 'Profile basics' },
  { key: 'identity', label: 'Identity' },
  { key: 'liveness', label: 'Liveness' },
] as const

export default function KycPage() {
  const kyc = useKyc()
  const qc = useQueryClient()

  /** Every KYC endpoint returns the full KYC state: write it straight into the cache. */
  function applyState(next: KycState) {
    qc.setQueryData(qk.kyc, next)
    qc.invalidateQueries({ queryKey: qk.me })
    invalidateMoney(qc)
  }

  return (
    <>
      <PageHeader title="Verify your identity" description="Required by Nigerian regulations before PaySplit can move money for you. Takes about 3 minutes." />
      {kyc.isPending ? <Card><LoadingBlock label="Loading verification status" /></Card>
        : kyc.isError ? <Card><ErrorState error={kyc.error} onRetry={() => kyc.refetch()} /></Card>
        : <KycFlow state={kyc.data} onState={applyState} />}
    </>
  )
}

function KycFlow({ state, onState }: { state: KycState; onState: (s: KycState) => void }) {
  if (state.kycStatus === 'approved') return <Approved />
  const current = state.currentStep === 'completed' ? 'liveness' : state.currentStep
  const doneIdx = STEPS.findIndex((s) => s.key === current)
  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <nav aria-label="Verification progress">
        <ol className="flex gap-2 lg:flex-col lg:gap-1">
          {STEPS.map((s, i) => {
            const done = i < doneIdx
            const active = i === doneIdx
            return (
              <li key={s.key} aria-current={active ? 'step' : undefined}
                className={cn('flex flex-1 items-center gap-3 rounded-lg px-3 py-2.5 text-sm', active && 'bg-white shadow-sm ring-1 ring-ink-200')}>
                <span className={cn('grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold',
                  done ? 'bg-brand-600 text-white' : active ? 'bg-brand-100 text-brand-900' : 'bg-ink-200 text-ink-600')}>
                  {done ? <Check className="size-4" aria-hidden /> : i + 1}
                </span>
                <span className={cn('hidden sm:inline', active ? 'font-semibold text-ink-900' : 'text-ink-600')}>{s.label}</span>
                <span className="sr-only">{done ? '(completed)' : active ? '(current step)' : '(not started)'}</span>
              </li>
            )
          })}
        </ol>
      </nav>
      <Card className="p-5 sm:p-8">
        {current === 'profile' && <ProfileStep state={state} onState={onState} />}
        {current === 'identity' && <IdentityStep state={state} onState={onState} />}
        {current === 'liveness' && <LivenessStep state={state} onState={onState} />}
      </Card>
    </div>
  )
}

function StepHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h2 className="text-lg font-semibold">{title}</h2>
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
    <form noValidate onSubmit={handleSubmit(async (v) => {
      // Nigerian numbers: digit count only, the API normalises "0803…" / "+234803…".
      if (v.countryCode === 'NG' && !/^(\+?234|0)?[789][01]\d{8}$/.test(v.phoneNumber.replace(/[\s-]/g, ''))) {
        return setError('phoneNumber', { message: 'Enter a valid Nigerian mobile number, e.g. 0803 123 4567' })
      }
      try {
        onState(await kycApi.saveProfile({ ...v, phoneNumber: v.phoneNumber.replace(/[\s-]/g, '') }))
      } catch (err) {
        setError(isApiError(err) && err.status === 400 ? 'phoneNumber' : 'root', { message: errorMessage(err) })
      }
    })} className="space-y-5">
      <StepHeading title="Profile basics">Your country decides how we verify you.</StepHeading>
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      {countries.isError ? <ErrorState compact error={countries.error} onRetry={() => countries.refetch()} /> : (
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
        prefix={<span className="text-xs">{country?.dialCode}</span>}
        className="pl-14"
        error={errors.phoneNumber?.message}
        {...register('phoneNumber')}
      />
      <Button type="submit" loading={isSubmitting} size="lg">Continue</Button>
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
      <StepHeading title={country.region === 'nigeria' ? 'Verify with BVN or NIN' : 'Upload an ID document'}>
        {country.region === 'nigeria'
          ? 'We check the number with the issuing authority and match it to your name. We never show your full number again.'
          : 'A clear photo of your passport or driver’s licence. The name must match your PaySplit account.'}
      </StepHeading>
      {id.status === 'pending' && <Alert tone="info" className="mb-5" title="Under review">We’re checking your document. This usually takes a few minutes — you can leave this page.</Alert>}
      {id.failureReason && <Alert tone="danger" className="mb-5" title="We couldn’t verify that">{id.failureReason}</Alert>}
      {locked ? (
        <Alert tone="warn" title="No attempts left today">
          {id.retryAvailableAt ? `You can try again after ${formatDateTime(id.retryAvailableAt)}.` : 'Please try again tomorrow or contact support.'}
        </Alert>
      ) : country.region === 'nigeria'
        ? <NigeriaForm attempts={id.attemptsRemaining} onState={onState} />
        : <InternationalForm country={country} attempts={id.attemptsRemaining} onState={onState} />}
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
    <form noValidate className="space-y-5" onSubmit={handleSubmit(async (v) => {
      try {
        onState(await kycApi.verifyNigeria(v))
      } catch (err) {
        setError(isApiError(err) && err.status === 422 ? 'idNumber' : 'root', { message: errorMessage(err) })
      }
    })}>
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      <Controller control={control} name="method" render={({ field }) => (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink-700">Verify with</legend>
          <div className="grid grid-cols-2 gap-3">
            {(['bvn', 'nin'] as const).map((m) => (
              <label key={m} className={cn('flex cursor-pointer flex-col rounded-xl border-2 p-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-600',
                field.value === m ? 'border-brand-600 bg-brand-50' : 'border-ink-200')}>
                <input type="radio" className="sr-only" name={field.name} value={m} checked={field.value === m} onChange={() => field.onChange(m)} />
                <span className="font-semibold">{m.toUpperCase()}</span>
                <span className="text-xs text-ink-500">{m === 'bvn' ? 'Bank Verification Number' : 'National Identity Number'}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )} />
      <TextField
        label={method === 'bvn' ? 'BVN' : 'NIN'}
        inputMode="numeric"
        autoComplete="off"
        maxLength={11}
        required
        hint={method === 'bvn' ? 'Dial *565*0# from your registered line to get your BVN.' : 'Dial *346# from your registered line to get your NIN.'}
        error={errors.idNumber?.message}
        {...register('idNumber')}
      />
      <p className="text-xs text-ink-500">{attempts} attempt{attempts === 1 ? '' : 's'} left today.</p>
      <Button type="submit" loading={isSubmitting} size="lg">Verify {method.toUpperCase()}</Button>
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
      <SelectField label="Document type" value={docType} onChange={(e) => setDocType(e.target.value as typeof docType)}>
        {docs.map((d) => <option key={d} value={d}>{d === 'passport' ? 'International passport' : 'Driver’s licence'}</option>)}
      </SelectField>
      <FileInput label="Front of document" file={front} onFile={setFront} required />
      {docType === 'drivers_license' && <FileInput label="Back of document" file={back} onFile={setBack} />}
      <p className="text-xs text-ink-500">{attempts} attempt{attempts === 1 ? '' : 's'} left today.</p>
      <Button type="submit" loading={submitting} size="lg">Submit document</Button>
    </form>
  )
}

function FileInput({ label, file, onFile, required }: { label: string; file?: File; onFile: (f?: File) => void; required?: boolean }) {
  const bad = file && !fileOk(file)
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-ink-700">
        {label}{!required && <span className="font-normal text-ink-500"> (optional)</span>}
        <input type="file" accept="image/png,image/jpeg" required={required}
          onChange={(e) => onFile(e.target.files?.[0])}
          className="mt-1.5 block w-full rounded-lg border border-dashed border-ink-300 bg-ink-50 p-3 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-600 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white" />
      </label>
      <p className={cn('text-xs', bad ? 'font-medium text-danger-700' : 'text-ink-500')}>
        {bad ? 'Must be a PNG or JPG under 2MB.' : 'PNG or JPG, up to 2MB. Make sure all four corners are visible.'}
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
      <StepHeading title="Quick selfie check">We confirm you’re a real person and match you to your ID.</StepHeading>
      <ul className="mb-6 grid gap-2 text-sm text-ink-600 sm:grid-cols-3">
        {['Find good, even lighting', 'Remove glasses and hats', 'Look straight at the camera'].map((t) => (
          <li key={t} className="flex items-center gap-2 rounded-lg bg-ink-50 px-3 py-2"><Check className="size-4 text-brand-700" aria-hidden />{t}</li>
        ))}
      </ul>
      {(error || l.failureReason) && <Alert tone="danger" className="mb-5" title="Let’s try that again">{error ?? l.failureReason}</Alert>}
      {l.attemptsRemaining <= 0 ? (
        <Alert tone="warn" title="No attempts left">
          {l.retryAvailableAt ? `You can try again after ${formatDateTime(l.retryAvailableAt)}.` : 'Please contact support.'}
        </Alert>
      ) : (
        <>
          <LivenessCapture onCapture={setSelfie} disabled={submitting} />
          <div className="mt-6 flex flex-col items-center gap-2">
            <Button size="lg" onClick={submit} disabled={!selfie} loading={submitting}>Verify my identity</Button>
            <p className="text-xs text-ink-500">{l.attemptsRemaining} attempt{l.attemptsRemaining === 1 ? '' : 's'} left</p>
          </div>
        </>
      )}
    </>
  )
}

function Approved() {
  return (
    <Card className="mx-auto max-w-lg p-8 text-center">
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-brand-50 text-brand-700"><ShieldCheck className="size-8" aria-hidden /></div>
      <h2 className="mt-4 text-xl font-semibold">Identity approved</h2>
      <p className="mt-2 text-sm text-ink-500">You’re verified. Your dedicated salary account is being set up — share it with your employer to start splitting automatically.</p>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <Link to="/account" className="inline-flex h-11 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">View salary account</Link>
        <Link to="/" className="inline-flex h-11 items-center justify-center rounded-lg border border-ink-300 px-4 text-sm font-semibold hover:bg-ink-50">Go to dashboard</Link>
      </div>
    </Card>
  )
}
