import { cn } from '@/lib/cn'
import { initials } from '@/lib/format'

export function Avatar({ src, first, last, size = 40, color, className }: {
  src?: string | null; first?: string | null; last?: string | null; size?: number; color?: string; className?: string
}) {
  const style = { width: size, height: size, fontSize: size * 0.38, background: color }
  if (src) return <img src={src} alt="" style={style} className={cn('shrink-0 rounded-full object-cover', className)} />
  return (
    <span aria-hidden style={style} className={cn('grid shrink-0 place-items-center rounded-full bg-brand-100 font-semibold text-brand-900', color && 'text-white', className)}>
      {initials(first, last)}
    </span>
  )
}
