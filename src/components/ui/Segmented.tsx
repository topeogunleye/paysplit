import { useId, useRef, type KeyboardEvent } from 'react'
import { cn } from '@/lib/cn'

/**
 * Filter control (All / Active / Paused…). Implemented as a radio group so the
 * current filter is announced, with arrow-key navigation and roving tabindex.
 */
export function Segmented<T extends string>({ value, onChange, options, label, className }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string; className?: string
}) {
  const name = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const idx = options.findIndex((o) => o.value === value)
  function onKey(e: KeyboardEvent) {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!delta) return
    e.preventDefault()
    const next = (idx + delta + options.length) % options.length
    onChange(options[next].value)
    refs.current[next]?.focus()
  }
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKey} className={cn('inline-flex rounded-xl border border-ink-150 bg-ink-100 p-1', className)}>
      {options.map((o, i) => (
        <button
          key={o.value}
          ref={(el) => { refs.current[i] = el }}
          type="button"
          role="radio"
          name={name}
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-8 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors sm:text-sm',
            o.value === value ? 'bg-white text-ink-900 shadow-xs' : 'text-ink-600 hover:text-ink-900',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
