import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'outlineBrand' | 'darkOutline' | 'ghost' | 'danger' | 'link'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary: 'bg-[#1b77b5] text-white hover:bg-[#1f6493] disabled:bg-[#ebf6fe] disabled:text-[#1f6493]',
  secondary: 'bg-white text-ink-900 border border-ink-200 hover:bg-ink-50 disabled:text-ink-400',
  outlineBrand: 'bg-white text-[#1b77b5] border border-[#33a7f5] hover:bg-[#ebf6fe] hover:text-[#1f6493] disabled:opacity-50',
  darkOutline: 'bg-white/10 text-white border border-white/25 hover:bg-white/20 disabled:opacity-50',
  ghost: 'text-ink-700 hover:bg-ink-100 disabled:text-ink-400',
  danger: 'bg-danger-600 text-white hover:bg-danger-700 disabled:bg-danger-600/50',
  link: 'text-[#1b77b5] hover:text-[#1f6493] underline-offset-4 hover:underline p-0 h-auto',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm gap-1.5',
  md: 'h-11 px-4 text-sm gap-2',
  lg: 'h-12 px-5 text-base gap-2',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  block?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, block, className, children, disabled, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-semibold transition-colors disabled:cursor-not-allowed',
        variant !== 'link' && sizes[size],
        variants[variant],
        block && 'w-full',
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
})
