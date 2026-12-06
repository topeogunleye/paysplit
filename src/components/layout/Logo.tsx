import { cn } from '@/lib/cn'

export function Logo({
  className = '',
  darkText = false,
  markOnly = false,
  markTone = 'blue',
  size = 28,
}: {
  className?: string
  darkText?: boolean
  markOnly?: boolean
  markTone?: 'blue' | 'black'
  size?: number
}) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-semibold', darkText ? 'text-white' : 'text-ink-900', className)}>
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden className="shrink-0">
        <circle cx="14" cy="14" r="14" fill={markTone === 'black' ? '#0b0f14' : '#33a7f5'} />
        <path d="M8.5 19.5L19.5 8.5" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      {!markOnly && <span className="text-lg tracking-tight">Paysplit</span>}
    </span>
  )
}
