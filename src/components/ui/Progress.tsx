import { cn } from '@/lib/cn'

export function Progress({
  value,
  label,
  color,
  className,
  showThumb = false,
}: {
  value: number
  label: string
  color?: string
  className?: string
  showThumb?: boolean
}) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('relative h-2 w-full rounded-full bg-ink-150', !showThumb && 'overflow-hidden', className)}
    >
      <div
        className={cn('h-full rounded-full transition-[width]', !color && 'bg-stripe-blue')}
        style={{ width: `${v}%`, ...(color ? { background: color } : {}) }}
      />
      {showThumb && (
        <span
          aria-hidden
          className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-sm"
          style={{ left: `${v}%`, background: color ?? '#33a7f5' }}
        />
      )}
    </div>
  )
}
