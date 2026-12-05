import { formatMoney, formatSignedMoney } from '@/lib/money'
import { cn } from '@/lib/cn'

export function Money({ kobo, currency, signed, className, compact }: {
  kobo: number | null | undefined; currency?: string; signed?: boolean; className?: string; compact?: boolean
}) {
  const text = signed && kobo != null ? formatSignedMoney(kobo, currency) : formatMoney(kobo, currency, { compact })
  return (
    <span className={cn('tabular whitespace-nowrap', signed && kobo != null && kobo > 0 && 'text-brand-700', className)}>
      {text}
    </span>
  )
}
