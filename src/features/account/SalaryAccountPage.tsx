import { useState } from 'react'
import { Link } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQueryClient } from '@tanstack/react-query'
import { Check, Clock, Copy, Landmark, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { accountApi } from '@/api/endpoints'
import { errorMessage } from '@/api/client'
import { invalidateMoney, qk, useIncome, useSalaryAccount } from '@/api/hooks'
import type { SalaryAccount } from '@/api/types'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { SelectField, TextField } from '@/components/ui/Field'
import { Money } from '@/components/ui/Money'
import { PageHeader } from '@/components/ui/PageHeader'
import { Alert, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States'
import { formatDate } from '@/lib/format'
import { SimulateCreditDialog, SIMULATION_ENABLED } from './SimulateCreditDialog'

export default function SalaryAccountPage() {
  const q = useSalaryAccount()
  const income = useIncome()
  const [sim, setSim] = useState(false)
  return (
    <>
      <PageHeader title="Salary account" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Salary Account' }]} description="Your dedicated account for receiving salary. Share it with your employer or payroll team." />
      {q.isPending ? <Card><LoadingBlock /></Card>
        : q.isError ? <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>
        : (
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <AccountCard a={q.data} onSimulate={() => setSim(true)} />
            <Card>
              <CardHeader title="Expected salary" />
              <div className="p-5 text-sm">
                {income.isPending ? <LoadingBlock rows={2} /> : income.data ? (
                  <dl className="space-y-3">
                    <div><dt className="text-ink-500">Employer</dt><dd className="font-medium">{income.data.employerName}</dd></div>
                    <div><dt className="text-ink-500">Monthly amount</dt><dd className="font-medium"><Money kobo={income.data.monthlyAmount} /></dd></div>
                    <div><dt className="text-ink-500">Payday</dt><dd className="font-medium">{income.data.paydayLabel} of each month · next {formatDate(income.data.nextPayday)}</dd></div>
                  </dl>
                ) : <p className="text-ink-600">Not set yet.</p>}
                <Link to="/settings?tab=salary" className="mt-4 inline-block font-semibold text-brand-700 hover:underline">Edit salary details</Link>
              </div>
            </Card>
          </div>
        )}
      {SIMULATION_ENABLED && <SimulateCreditDialog open={sim} onOpenChange={setSim} defaultAmount={income.data?.monthlyAmount} />}
    </>
  )
}

function AccountCard({ a, onSimulate }: { a: SalaryAccount; onSimulate: () => void }) {
  if (a.status === 'not_issued') {
    return <Card><EmptyState icon={<Landmark className="size-6" />} title="Issued after verification"
      description="Once your identity is verified, we’ll create a dedicated salary account in your name."
      action={<Link to="/kyc" className="inline-flex h-11 items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white">Verify identity</Link>} /></Card>
  }
  if (a.status === 'pending') {
    return <Card><EmptyState icon={<Clock className="size-6" />} title="Your account is being created" description="This usually takes a few minutes. We’ll notify you when it’s ready." /></Card>
  }
  if (a.actionRequired === 'add_bvn_or_nin') return <Card className="p-5"><AddIdentity /></Card>
  if (a.status === 'failed' || a.status === 'closed') {
    return <Card><Alert tone="danger" className="m-5" title={a.status === 'failed' ? 'We couldn’t create your account' : 'This account is closed'}>Please contact support and we’ll sort it out.</Alert></Card>
  }
  const details = a.accounts.map((x) => `${x.bankName}\n${x.accountNumber}\n${a.accountName}`).join('\n\n')
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3 p-5">
        <div>
          <p className="text-sm text-ink-600">Available balance</p>
          <p className="mt-1 text-3xl font-semibold"><Money kobo={a.balance} currency={a.currency} /></p>
        </div>
        <Badge tone="success" dot>Active</Badge>
      </div>
      <ul className="space-y-3 px-5">
        {a.accounts.map((x) => <AccountRow key={x.accountNumber} bank={x.bankName} number={x.accountNumber} name={a.accountName} />)}
      </ul>
      <div className="flex flex-wrap gap-2 p-5">
        <Button variant="secondary" onClick={async () => {
          if (navigator.share) { try { await navigator.share({ title: 'My salary account', text: details }) } catch { /* cancelled */ } }
          else { await navigator.clipboard.writeText(details).catch(() => {}); toast.success('Account details copied') }
        }}><Share2 className="size-4" aria-hidden /> Share details</Button>
        {SIMULATION_ENABLED && <Button variant="ghost" onClick={onSimulate}>Simulate salary (sandbox)</Button>}
      </div>
    </Card>
  )
}

function AccountRow({ bank, number, name }: { bank: string; number: string; name: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-ink-200 p-4">
      <div>
        <p className="text-xs font-medium tracking-wide text-ink-500 uppercase">{bank}</p>
        <p className="mt-0.5 font-mono text-xl font-semibold tracking-wider">{number}</p>
        <p className="text-sm text-ink-600">{name}</p>
      </div>
      <Button variant="secondary" size="sm" aria-label={`Copy ${bank} account number`}
        onClick={() => navigator.clipboard.writeText(number).then(() => { setCopied(true); toast.success('Account number copied'); setTimeout(() => setCopied(false), 2000) }, () => toast.error('Couldn’t copy'))}>
        {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied ? 'Copied' : 'Copy'}
      </Button>
    </li>
  )
}

const idSchema = z.object({ method: z.enum(['bvn', 'nin']), idNumber: z.string().regex(/^\d{11}$/, 'Enter all 11 digits') })

function AddIdentity() {
  const qc = useQueryClient()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof idSchema>>({
    resolver: zodResolver(idSchema), defaultValues: { method: 'bvn', idNumber: '' },
  })
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
      try {
        qc.setQueryData(qk.salaryAccount, await accountApi.addSalaryIdentity(v))
        invalidateMoney(qc)
        toast.success('Thanks — we’re setting up your salary account.')
      } catch (err) { setError('idNumber', { message: errorMessage(err) }) }
    })}>
      <Alert tone="warn" title="Add your BVN or NIN">Our banking partner needs it to issue your salary account. It’s checked against your verified name.</Alert>
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <SelectField label="ID type" {...register('method')}><option value="bvn">BVN</option><option value="nin">NIN</option></SelectField>
        <TextField label="Number" inputMode="numeric" maxLength={11} required error={errors.idNumber?.message} {...register('idNumber')} />
      </div>
      <Button type="submit" loading={isSubmitting}>Submit</Button>
    </form>
  )
}
