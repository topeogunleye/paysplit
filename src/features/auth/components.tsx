import { forwardRef, useRef } from 'react'
import { Check, X } from 'lucide-react'
import { PASSWORD_RULES } from '@/lib/validation'
import { FieldShell, type TextFieldProps } from '@/components/ui/Field'
import { cn } from '@/lib/cn'

/** Live requirement checklist so users never guess the rules (FR-01). */
export function PasswordChecklist({ value, id }: { value: string; id?: string }) {
  return (
    <ul id={id} className="mt-1.5 grid gap-1 text-xs sm:grid-cols-2" aria-label="Password requirements">
      {PASSWORD_RULES.map((r) => {
        const ok = r.test(value)
        return (
          <li key={r.id} className={cn('flex items-center gap-1.5', ok ? 'text-[#1b77b5]' : 'text-ink-500')}>
            {ok ? <Check className="size-3.5 text-[#33a7f5]" aria-hidden /> : <X className="size-3.5" aria-hidden />}
            {r.label}
            <span className="sr-only">{ok ? '(met)' : '(not met)'}</span>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * 6-box visual OTP input matching Figma, backed by one accessible input so
 * SMS/email autofill, paste, keyboard navigation, and React Hook Form work seamlessly.
 */
export const OtpField = forwardRef<
  HTMLInputElement,
  Omit<TextFieldProps, 'label' | 'prefix' | 'suffix' | 'hideLabel'> & { label?: string }
>(function OtpField(
  { label = '6-digit code', value, onChange, error, hint, id: idProp, className, ...props },
  ref,
) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const digits = String(value ?? '').replace(/\D/g, '').slice(0, 6)

  return (
    <FieldShell id={idProp ?? 'otp-field'} label={label} hideLabel error={error} hint={hint}>
      <div
        className="relative"
        onClick={() => inputRef.current?.focus()}
      >
        <input
          ref={(el) => {
            inputRef.current = el
            if (typeof ref === 'function') ref(el)
            else if (ref) ref.current = el
          }}
          id={idProp ?? 'otp-field'}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          pattern="\d{6}"
          aria-label={label}
          aria-invalid={!!error || undefined}
          value={digits}
          onChange={(e) => {
            const clean = e.target.value.replace(/\D/g, '').slice(0, 6)
            e.target.value = clean
            onChange?.(e)
          }}
          className={cn('peer absolute inset-0 h-full w-full cursor-text opacity-0', className)}
          {...props}
        />
        <div className="grid grid-cols-6 gap-2 sm:gap-2.5" aria-hidden>
          {Array.from({ length: 6 }, (_, i) => {
            const char = digits[i] ?? ''
            const active = i === Math.min(digits.length, 5)
            return (
              <div
                key={i}
                className={cn(
                  'grid h-12 place-items-center rounded-xl border bg-white text-lg font-semibold text-ink-900 transition-colors sm:h-14',
                  error ? 'border-danger-600' : active ? 'border-[#33a7f5] peer-focus-visible:ring-2 peer-focus-visible:ring-[#33a7f5]/30' : 'border-ink-200',
                )}
              >
                {char || <span className="text-ink-300">–</span>}
              </div>
            )
          })}
        </div>
      </div>
    </FieldShell>
  )
})
