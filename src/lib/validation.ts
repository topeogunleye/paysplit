import { z } from 'zod'

export const PASSWORD_RULES = [
  { id: 'len', label: 'At least 8 characters', test: (v: string) => v.length >= 8 },
  { id: 'upper', label: 'One uppercase letter', test: (v: string) => /[A-Z]/.test(v) },
  { id: 'lower', label: 'One lowercase letter', test: (v: string) => /[a-z]/.test(v) },
  { id: 'digit', label: 'One number', test: (v: string) => /\d/.test(v) },
  { id: 'special', label: 'One special character', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
] as const

export const emailSchema = z.string().trim().min(1, 'Enter your email address').pipe(z.email('Enter a valid email address, like name@example.com'))

export const passwordSchema = z
  .string()
  .min(1, 'Create a password')
  .refine((v) => PASSWORD_RULES.every((r) => r.test(v)), 'Your password must meet every requirement below')

export const nameSchema = (label: string) =>
  z.string().trim().min(1, `Enter your ${label}`).max(100, `${label[0].toUpperCase()}${label.slice(1)} is too long`)
    .regex(/^[\p{L}\p{M}' .-]+$/u, `Use letters only in your ${label}`)

export const otpSchema = z.string().regex(/^\d{6}$/, 'Enter the 6-digit code from your email')

/** Confirm-password refinement for any schema with password + confirmPassword. */
export const matchPasswords = <T extends { confirmPassword: string }>(key: keyof T) =>
  (v: T, ctx: z.RefinementCtx) => {
    if (v[key] !== v.confirmPassword) ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: "Passwords don't match" })
  }
