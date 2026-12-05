import { focusFirstInvalid } from '@/lib/focusInvalid'
import { useEffect, useId, useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { errorMessage, isApiError } from '@/api/client'
import { useBeneficiaries, useRules, useRulesSummary, useSaveRule, useWallets } from '@/api/hooks'
import type { DestinationType, RuleMethod, SplitRule } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { SelectField, TextField } from '@/components/ui/Field'
import { MoneyField } from '@/components/ui/MoneyField'
import { Switch } from '@/components/ui/Switch'
import { Alert } from '@/components/ui/States'
import { cn } from '@/lib/cn'
import { cleanName } from '@/lib/format'
import { formatMoney, groupDigits, koboToInput } from '@/lib/money'
import { checkAllocation, parseRuleValue } from './allocation'

export interface RulePreset { destinationType?: DestinationType; walletId?: string; beneficiaryId?: string; name?: string }

const base = z.object({
  name: z.string().trim().min(1, 'Give this rule a name').max(80, 'Keep the name under 80 characters'),
  destinationType: z.enum(['wallet', 'beneficiary']),
  destinationId: z.string().min(1, 'Choose where the money goes'),
  method: z.enum(['fixed', 'percentage']),
  value: z.string(),
  priority: z.string().regex(/^\d+$/, 'Enter a whole number').refine((v) => +v >= 1 && +v <= 100, 'Priority must be between 1 and 100'),
  active: z.boolean(),
})
type Values = z.infer<typeof base>

export function RuleFormDialog({ open, onOpenChange, rule, preset }: {
  open: boolean; onOpenChange: (o: boolean) => void; rule?: SplitRule; preset?: RulePreset
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg"
      title={rule ? 'Edit split rule' : 'New split rule'}
      description="Rules run in priority order every time your salary arrives.">
      {open && <RuleForm rule={rule} preset={preset} onDone={() => onOpenChange(false)} />}
    </Dialog>
  )
}

function RuleForm({ rule, preset, onDone }: { rule?: SplitRule; preset?: RulePreset; onDone: () => void }) {
  const summary = useRulesSummary()
  const rules = useRules({ limit: 100 })
  const wallets = useWallets()
  const beneficiaries = useBeneficiaries({ limit: 100 })
  const save = useSaveRule(rule?.id)

  const salary = summary.data?.baselineSalary ?? null
  // Allocation by other active rules (exclude this rule's current share when editing).
  const otherActiveTotal = (summary.data?.totalAllocated ?? 0) - (rule && rule.status === 'active' ? rule.plannedAmount : 0)
  const nextPriority = Math.min(100, Math.max(0, ...(rules.data?.data.map((r) => r.priority) ?? [0])) + 1)
  const taken = useMemo(() => new Set(rules.data?.data.filter((r) => r.id !== rule?.id).map((r) => r.destination.id)), [rules.data, rule?.id])

  const schema = useMemo(() => base.superRefine((v, ctx) => {
    const parsed = parseRuleValue(v.method, v.value)
    if ('error' in parsed) return ctx.addIssue({ code: 'custom', path: ['value'], message: parsed.error })
    const check = checkAllocation({ salary, otherActiveTotal, method: v.method, value: parsed.value, active: v.active })
    if (check.error) ctx.addIssue({ code: 'custom', path: ['value'], message: check.error })
    if (taken.has(v.destinationId)) ctx.addIssue({ code: 'custom', path: ['destinationId'], message: 'This destination already has a rule. Edit that rule instead.' })
  }), [salary, otherActiveTotal, taken])

  const { register, handleSubmit, control, setValue, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      name: rule?.name ?? preset?.name ?? '',
      destinationType: rule?.destinationType ?? preset?.destinationType ?? 'wallet',
      destinationId: rule?.destination.id ?? preset?.walletId ?? preset?.beneficiaryId ?? '',
      method: rule?.method ?? 'percentage',
      value: rule ? (rule.method === 'fixed' ? groupDigits(koboToInput(rule.value)) : String(rule.value)) : '',
      priority: String(rule?.priority ?? ''),
      active: rule ? rule.status === 'active' : true,
    },
  })
  const [destType, method, rawValue, active, priority] = useWatch({ control, name: ['destinationType', 'method', 'value', 'active', 'priority'] })
  // Suggest the next free priority for new rules once we know the existing ones.
  useEffect(() => {
    if (!rule && !priority && rules.data) setValue('priority', String(nextPriority))
  }, [rule, priority, rules.data, nextPriority, setValue])

  const parsed = parseRuleValue(method, rawValue)
  const preview = 'value' in parsed ? checkAllocation({ salary, otherActiveTotal, method, value: parsed.value, active }) : null

  async function onSubmit(v: Values) {
    const parsedValue = parseRuleValue(v.method, v.value)
    if ('error' in parsedValue) return
    try {
      await save.mutateAsync({
        name: v.name.trim(),
        priority: Number(v.priority),
        destinationType: v.destinationType,
        ...(v.destinationType === 'wallet' ? { walletId: v.destinationId } : { beneficiaryId: v.destinationId }),
        method: v.method,
        value: parsedValue.value,
        status: v.active ? 'active' : 'paused',
      })
      toast.success(rule ? 'Rule updated' : v.active ? 'Split rule activated' : 'Rule saved as paused')
      onDone()
    } catch (err) {
      const code = isApiError(err) ? err.code : ''
      if (code === 'ALLOCATION_EXCEEDS_SALARY' || code === 'INVALID_RULE_VALUE') setError('value', { message: errorMessage(err) })
      else if (code === 'DESTINATION_HAS_RULE' || code === 'DESTINATION_NOT_FOUND') setError('destinationId', { message: errorMessage(err) })
      else setError('root', { message: errorMessage(err) })
    }
  }

  const destOptions = destType === 'wallet'
    ? (wallets.data ?? []).map((w) => ({ id: w.id, label: w.name }))
    : (beneficiaries.data?.data ?? []).map((b) => ({ id: b.id, label: `${cleanName(b.accountName)} · ${b.bankName}` }))
  const destLoading = destType === 'wallet' ? wallets.isPending : beneficiaries.isPending

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit, focusFirstInvalid)} className="space-y-5">
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      <TextField label="Rule name" placeholder="e.g. Mum’s monthly support" required error={errors.name?.message} {...register('name')} />

      <Controller control={control} name="destinationType" render={({ field }) => (
        <ChoiceGroup legend="Where should the money go?" value={field.value}
          onChange={(v) => { field.onChange(v); setValue('destinationId', '') }}
          options={[{ value: 'wallet', label: 'Move to wallet', hint: 'Save into one of your goal wallets' },
                    { value: 'beneficiary', label: 'Send to beneficiary', hint: 'Transfer to someone’s bank account' }]} />
      )} />

      <Controller control={control} name="destinationId" render={({ field }) => (
      <SelectField
        label={destType === 'wallet' ? 'Wallet' : 'Beneficiary'}
        placeholder={destLoading ? 'Loading…' : destOptions.length ? `Choose a ${destType}` : `You have no ${destType === 'wallet' ? 'wallets' : 'beneficiaries'} yet`}
        disabled={destLoading || !destOptions.length}
        required
        hint={!destOptions.length ? undefined : destOptions.every((o) => taken.has(o.id))
          ? `Every ${destType} already has a rule. Add a new ${destType}, or edit an existing rule.`
          : 'Each wallet or beneficiary can have one rule.'}
        error={errors.destinationId?.message}
        name={field.name}
        value={field.value}
        onChange={field.onChange}
        onBlur={field.onBlur}
        ref={field.ref}
      >
        {destOptions.map((o) => (
          <option key={o.id} value={o.id} disabled={taken.has(o.id)}>{o.label}{taken.has(o.id) ? ' — has a rule' : ''}</option>
        ))}
      </SelectField>
      )} />

      <Controller control={control} name="method" render={({ field }) => (
        <ChoiceGroup legend="How much?" value={field.value}
          onChange={(v) => { field.onChange(v as RuleMethod); setValue('value', '') }}
          options={[{ value: 'percentage', label: 'Percentage (%)', hint: 'A share of each salary' },
                    { value: 'fixed', label: 'Fixed amount (₦)', hint: 'The same amount every month' }]} />
      )} />

      <div className="grid gap-5 sm:grid-cols-2">
        {method === 'fixed' ? (
          <Controller control={control} name="value" render={({ field }) => (
            <MoneyField label="Amount" required value={field.value} onChange={field.onChange} onBlur={field.onBlur} error={errors.value?.message} />
          )} />
        ) : (
          <TextField label="Percentage" inputMode="decimal" required placeholder="10" suffix={<span className="pr-3 text-sm text-ink-500">%</span>}
            error={errors.value?.message} {...register('value')} />
        )}
        <TextField label="Priority" inputMode="numeric" required hint="1 runs first. Lower numbers get paid before higher ones."
          error={errors.priority?.message} {...register('priority')} />
      </div>

      {preview && salary != null && (
        <div aria-live="polite" className={cn('rounded-xl p-4 text-sm', preview.error ? 'bg-danger-50' : 'bg-ink-50')}>
          <p className="font-medium text-ink-900">
            This rule takes {preview.amount != null ? formatMoney(preview.amount) : '—'}
            {method === 'fixed' && salary > 0 && preview.amount != null && <> ({((preview.amount / salary) * 100).toFixed(1)}% of salary)</>}
            {method === 'percentage' && <> of your {formatMoney(salary)} salary</>}.
          </p>
          {preview.remaining != null && preview.remaining >= 0 && (
            <p className="mt-0.5 text-ink-600">{formatMoney(preview.remaining)} will stay in your salary account after all active rules.</p>
          )}
        </div>
      )}
      {salary == null && method === 'percentage' && (
        <Alert tone="info">Add your monthly salary in Settings to see exactly how much a percentage rule takes.</Alert>
      )}

      <Controller control={control} name="active" render={({ field }) => (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-ink-200 p-4">
          <div>
            <p id="active-label" className="text-sm font-medium">Active</p>
            <p className="text-xs text-ink-500">Paused rules are skipped when your salary is split.</p>
          </div>
          <Switch checked={field.value} onCheckedChange={field.onChange} label="Rule active" />
        </div>
      )} />

      <div className="sticky -bottom-4 -mx-5 flex flex-col-reverse gap-2 border-t border-ink-200 bg-white px-5 py-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>Cancel</Button>
        <Button type="submit" loading={isSubmitting}>{rule ? 'Save changes' : active ? 'Activate split rule' : 'Save rule'}</Button>
      </div>
    </form>
  )
}

function ChoiceGroup({ legend, value, onChange, options }: {
  legend: string; value: string; onChange: (v: string) => void; options: { value: string; label: string; hint: string }[]
}) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink-700">{legend}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((o) => (
          <label key={o.value} className={cn('flex cursor-pointer flex-col rounded-xl border-2 p-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600',
            value === o.value ? 'border-brand-600 bg-brand-50' : 'border-ink-200 hover:border-ink-300')}>
            <input type="radio" name={name} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
            <span className="text-sm font-semibold">{o.label}</span>
            <span className="text-xs text-ink-500">{o.hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
