import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Check } from 'lucide-react'
import { errorMessage, isApiError } from '@/api/client'
import { useAccentColors, useCategories, useCreateWallet, useUpdateWallet } from '@/api/hooks'
import type { AccentColor, Wallet } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { SelectField, TextField } from '@/components/ui/Field'
import { MoneyField } from '@/components/ui/MoneyField'
import { Alert } from '@/components/ui/States'
import { groupDigits, koboToInput, parseNairaToKobo } from '@/lib/money'

const schema = z.object({
  name: z.string().trim().min(1, 'Name your wallet').max(60, 'Keep the name under 60 characters'),
  categoryId: z.string().min(1, 'Choose a category'),
  accentColor: z.string().min(1),
  target: z.string().refine((v) => !v.trim() || (parseNairaToKobo(v) ?? 0) >= 100, 'Enter a valid target of at least ₦1, or leave it empty'),
})
type Values = z.infer<typeof schema>

export function WalletFormDialog({ open, onOpenChange, wallet }: { open: boolean; onOpenChange: (o: boolean) => void; wallet?: Wallet }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={wallet ? 'Edit wallet' : 'Create a wallet'}
      description={wallet ? undefined : 'Wallets hold money for a goal. Fill them automatically with a split rule.'}>
      {open && <WalletForm wallet={wallet} onDone={() => onOpenChange(false)} />}
    </Dialog>
  )
}

function WalletForm({ wallet, onDone }: { wallet?: Wallet; onDone: () => void }) {
  const categories = useCategories()
  const colors = useAccentColors()
  const create = useCreateWallet()
  const update = useUpdateWallet(wallet?.id ?? '')
  const navigate = useNavigate()
  const { register, handleSubmit, control, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: wallet?.name ?? '',
      categoryId: wallet?.category.id ?? '',
      accentColor: wallet?.accentColor ?? 'green',
      target: wallet?.targetAmount ? groupDigits(koboToInput(wallet.targetAmount)) : '',
    },
  })

  const submit = (andRule: boolean) => handleSubmit(async (v) => {
    const body = {
      name: v.name.trim(),
      categoryId: v.categoryId,
      accentColor: v.accentColor as AccentColor,
      targetAmount: v.target.trim() ? parseNairaToKobo(v.target) : null,
    }
    try {
      const saved = wallet ? await update.mutateAsync(body) : await create.mutateAsync(body)
      toast.success(wallet ? 'Wallet updated' : `${saved.name} created`)
      onDone()
      if (andRule) navigate(`/rules?new=1&destinationType=wallet&walletId=${saved.id}&name=${encodeURIComponent(saved.name)}`)
    } catch (err) {
      if (isApiError(err) && err.code === 'WALLET_NAME_TAKEN') setError('name', { message: 'You already have a wallet with this name.' })
      else setError('root', { message: errorMessage(err) })
    }
  })

  return (
    <form noValidate onSubmit={submit(false)} className="space-y-5">
      {errors.root && <Alert tone="danger">{errors.root.message}</Alert>}
      <TextField label="Wallet name" placeholder="e.g. Children’s school fees" required error={errors.name?.message} {...register('name')} />
      <SelectField label="Category" placeholder={categories.isPending ? 'Loading…' : 'Choose a category'} required
        disabled={categories.isPending} error={errors.categoryId?.message ?? (categories.isError ? errorMessage(categories.error) : undefined)} {...register('categoryId')}>
        {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </SelectField>
      <Controller control={control} name="target" render={({ field }) => (
        <MoneyField label="Target amount" optional value={field.value} onChange={field.onChange} onBlur={field.onBlur}
          hint="Track progress towards a goal. It never locks your money." error={errors.target?.message} />
      )} />
      <Controller control={control} name="accentColor" render={({ field }) => (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink-700">Colour</legend>
          <div className="flex flex-wrap gap-2">
            {(colors.data ?? []).map((c) => (
              <label key={c.key} className="relative cursor-pointer rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600">
                <input type="radio" name="accentColor" className="sr-only" value={c.key} checked={field.value === c.key} onChange={() => field.onChange(c.key)} />
                <span className="grid size-9 place-items-center rounded-full text-white" style={{ background: c.hex }}>
                  {field.value === c.key && <Check className="size-4" aria-hidden />}
                </span>
                <span className="sr-only">{c.key}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )} />
      <div className="flex flex-col-reverse gap-2 border-t border-ink-200 pt-4 sm:flex-row sm:justify-end">
        {wallet ? (
          <Button type="submit" loading={isSubmitting}>Save changes</Button>
        ) : (
          <>
            <Button type="submit" variant="secondary" loading={isSubmitting}>Save wallet</Button>
            <Button onClick={submit(true)} loading={isSubmitting}>Save & create split rule</Button>
          </>
        )}
      </div>
    </form>
  )
}
