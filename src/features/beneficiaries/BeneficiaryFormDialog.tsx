import { useEffect, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { errorMessage, isApiError } from '@/api/client'
import { beneficiariesApi } from '@/api/endpoints'
import { useBanks, useCategories, useCreateBeneficiary, useUpdateBeneficiary } from '@/api/hooks'
import type { BeneficiaryDetail, ResolvedAccount } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Combobox } from '@/components/ui/Combobox'
import { Dialog } from '@/components/ui/Dialog'
import { SelectField, TextField } from '@/components/ui/Field'
import { Alert } from '@/components/ui/States'
import { cleanName } from '@/lib/format'

const schema = z.object({
  bankCode: z.string().min(1, 'Choose the bank'),
  accountNumber: z.string().regex(/^\d{10}$/, 'Account numbers are 10 digits'),
  categoryId: z.string().min(1, 'Choose a category'),
  narration: z.string().max(100, 'Keep the note under 100 characters'),
})
type Values = z.infer<typeof schema>

export function BeneficiaryFormDialog({ open, onOpenChange, beneficiary }: { open: boolean; onOpenChange: (o: boolean) => void; beneficiary?: BeneficiaryDetail }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={beneficiary ? 'Edit beneficiary' : 'Add a beneficiary'}
      description={beneficiary ? undefined : 'Someone you send money to every payday — family, landlord, a business.'}>
      {open && (beneficiary ? <EditForm b={beneficiary} onDone={() => onOpenChange(false)} /> : <CreateForm onDone={() => onOpenChange(false)} />)}
    </Dialog>
  )
}

type Lookup = { state: 'idle' } | { state: 'loading' } | { state: 'ok'; account: ResolvedAccount } | { state: 'error'; message: string; kyc?: boolean }
type Result = { key: string; lookup: Exclude<Lookup, { state: 'idle' | 'loading' }> }

function CreateForm({ onDone }: { onDone: () => void }) {
  const banks = useBanks()
  const categories = useCategories()
  const create = useCreateBeneficiary()
  const navigate = useNavigate()
  const [result, setResult] = useState<Result | null>(null)
  const { register, handleSubmit, control, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { bankCode: '', accountNumber: '', categoryId: '', narration: '' },
  })
  const [bankCode, accountNumber] = useWatch({ control, name: ['bankCode', 'accountNumber'] })

  // Resolve the account name as soon as the 10th digit is in (API guidance); cancel stale lookups.
  const key = bankCode && /^\d{10}$/.test(accountNumber) ? `${bankCode}:${accountNumber}` : null
  useEffect(() => {
    if (!key) return
    const [bc, an] = key.split(':')
    const ctrl = new AbortController()
    beneficiariesApi.resolve({ bankCode: bc, accountNumber: an }, ctrl.signal)
      .then((account) => setResult({ key, lookup: { state: 'ok', account } }))
      .catch((err) => {
        if (ctrl.signal.aborted) return
        setResult({ key, lookup: { state: 'error', message: errorMessage(err), kyc: isApiError(err) && err.code === 'KYC_REQUIRED' } })
      })
    return () => ctrl.abort()
  }, [key])
  const lookup: Lookup = !key ? { state: 'idle' } : result?.key === key ? result.lookup : { state: 'loading' }

  const submit = (andRule: boolean) => handleSubmit(async (v) => {
    if (lookup.state !== 'ok') return setError('accountNumber', { message: 'We need to confirm the account name before saving.' })
    try {
      const b = await create.mutateAsync({ ...v, narration: v.narration.trim() || undefined })
      toast.success(`${cleanName(b.accountName)} added`)
      onDone()
      if (andRule) navigate(`/rules?new=1&destinationType=beneficiary&beneficiaryId=${b.id}&name=${encodeURIComponent(cleanName(b.accountName))}`)
    } catch (err) {
      if (isApiError(err) && err.code === 'BENEFICIARY_EXISTS') setError('accountNumber', { message: 'You’ve already added this account.' })
      else setError('root', { message: errorMessage(err) })
    }
  })

  return (
    <form noValidate onSubmit={submit(false)} className="space-y-5">
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      {banks.isError ? (
        <Alert tone="danger" title="We couldn’t load the bank list" action={<Button size="sm" variant="secondary" onClick={() => banks.refetch()}>Retry</Button>}>
          {errorMessage(banks.error)}
        </Alert>
      ) : (
        <Controller control={control} name="bankCode" render={({ field }) => (
          <Combobox label="Bank" required placeholder={banks.isPending ? 'Loading banks…' : 'Search for a bank'} disabled={banks.isPending}
            options={(banks.data ?? []).map((b) => ({ value: b.code, label: b.name }))}
            value={field.value} onChange={field.onChange} error={errors.bankCode?.message} />
        )} />
      )}
      <div>
        <TextField label="Account number" inputMode="numeric" autoComplete="off" maxLength={10} required
          error={errors.accountNumber?.message} {...register('accountNumber', { setValueAs: (v: string) => v.replace(/\D/g, '') })} />
        <div aria-live="polite" className="mt-2 min-h-6 text-sm">
          {lookup.state === 'loading' && <span className="flex items-center gap-2 text-ink-500"><Loader2 className="size-4 animate-spin" aria-hidden /> Checking account…</span>}
          {lookup.state === 'ok' && <span className="flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 font-semibold text-brand-900"><CheckCircle2 className="size-4 text-brand-700" aria-hidden /> {cleanName(lookup.account.accountName)}</span>}
          {lookup.state === 'error' && (
            <span className="font-medium text-danger-700">
              {lookup.message} {lookup.kyc && <Link to="/kyc" className="underline">Verify now</Link>}
            </span>
          )}
        </div>
      </div>
      <SelectField label="Category" placeholder="Choose a category" required error={errors.categoryId?.message} {...register('categoryId')}>
        {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </SelectField>
      <TextField label="Narration" optional maxLength={100} placeholder="e.g. Monthly upkeep" hint="Shown on their bank statement." error={errors.narration?.message} {...register('narration')} />
      <div className="flex flex-col-reverse gap-2 border-t border-ink-200 pt-4 sm:flex-row sm:justify-end">
        <Button type="submit" variant="secondary" loading={isSubmitting} disabled={lookup.state !== 'ok'}>Save beneficiary</Button>
        <Button onClick={submit(true)} loading={isSubmitting} disabled={lookup.state !== 'ok'}>Save & create split rule</Button>
      </div>
    </form>
  )
}

function EditForm({ b, onDone }: { b: BeneficiaryDetail; onDone: () => void }) {
  const categories = useCategories()
  const update = useUpdateBeneficiary(b.id)
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Pick<Values, 'categoryId' | 'narration'>>({
    resolver: zodResolver(schema.pick({ categoryId: true, narration: true })),
    defaultValues: { categoryId: b.category.id, narration: b.narration ?? '' },
  })
  return (
    <form noValidate className="space-y-5" onSubmit={handleSubmit(async (v) => {
      try {
        await update.mutateAsync({ categoryId: v.categoryId, narration: v.narration.trim() || null })
        toast.success('Beneficiary updated')
        onDone()
      } catch (err) { setError('root', { message: errorMessage(err) }) }
    })}>
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      <div className="rounded-xl bg-ink-50 p-4 text-sm">
        <p className="font-semibold">{cleanName(b.accountName)}</p>
        <p className="text-ink-600">{b.bankName} · {b.accountNumber}</p>
        <p className="mt-1 text-xs text-ink-500">To change bank details, delete this beneficiary and add them again.</p>
      </div>
      <SelectField label="Category" required error={errors.categoryId?.message} {...register('categoryId')}>
        {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </SelectField>
      <TextField label="Narration" optional maxLength={100} error={errors.narration?.message} {...register('narration')} />
      <div className="flex justify-end border-t border-ink-200 pt-4"><Button type="submit" loading={isSubmitting}>Save changes</Button></div>
    </form>
  )
}
