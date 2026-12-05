import { forwardRef } from 'react'
import { Check, X } from 'lucide-react'
import { PASSWORD_RULES } from '@/lib/validation'
import { TextField, type TextFieldProps } from '@/components/ui/Field'
import { cn } from '@/lib/cn'

/** Live requirement checklist so users never guess the rules (FR-01). */
export function PasswordChecklist({ value, id }: { value: string; id?: string }) {
  return (
    <ul id={id} className="mt-1 grid gap-1 text-xs sm:grid-cols-2" aria-label="Password requirements">
      {PASSWORD_RULES.map((r) => {
        const ok = r.test(value)
        return (
          <li key={r.id} className={cn('flex items-center gap-1.5', ok ? 'text-brand-700' : 'text-ink-500')}>
            {ok ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
            {r.label}
            <span className="sr-only">{ok ? '(met)' : '(not met)'}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** Single-field OTP input: works with SMS/email autofill, paste and screen readers. */
export const OtpField = forwardRef<HTMLInputElement, Omit<TextFieldProps, 'label'> & { label?: string }>(function OtpField(
  { label = '6-digit code', ...props },
  ref,
) {
  return (
    <TextField
      ref={ref}
      label={label}
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      pattern="\d{6}"
      placeholder="••••••"
      className="text-center font-mono text-xl tracking-[0.5em]"
      {...props}
    />
  )
})

