import { forwardRef } from 'react'
import { groupDigits } from '@/lib/money'
import { TextField, type TextFieldProps } from './Field'

/**
 * Naira amount input. Holds the *display string* (e.g. "1,500,000.50");
 * forms convert to kobo with parseNairaToKobo at validation time.
 */
export const MoneyField = forwardRef<HTMLInputElement, Omit<TextFieldProps, 'onChange' | 'value' | 'type'> & {
  value: string
  onChange: (v: string) => void
}>(function MoneyField({ value, onChange, ...props }, ref) {
  return (
    <TextField
      ref={ref}
      inputMode="decimal"
      autoComplete="off"
      prefix="₦"
      placeholder="0.00"
      value={value}
      onChange={(e) => onChange(groupDigits(e.target.value))}
      {...props}
    />
  )
})
