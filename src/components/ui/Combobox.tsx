import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'
import { controlClass, FieldShell } from './Field'

export interface ComboOption { value: string; label: string }

/**
 * Searchable single-select following the ARIA 1.2 combobox pattern
 * (input + listbox, aria-activedescendant, arrows/Enter/Escape).
 */
export function Combobox({ label, options, value, onChange, error, hint, placeholder, disabled, required }: {
  label: string; options: ComboOption[]; value: string; onChange: (v: string) => void
  error?: string; hint?: string; placeholder?: string; disabled?: boolean; required?: boolean
}) {
  const id = useId()
  const listId = `${id}-list`
  const selected = options.find((o) => o.value === value)
  const [query, setQuery] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)

  const filtered = useMemo(() => {
    const q = (query ?? '').trim().toLowerCase()
    const list = q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options
    return list.slice(0, 50)
  }, [options, query])

  function choose(o: ComboOption) {
    onChange(o.value)
    setQuery(null)
    setOpen(false)
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, filtered.length - 1)); scroll(active + 1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); scroll(active - 1) }
    else if (e.key === 'Enter' && open && filtered[active]) { e.preventDefault(); choose(filtered[active]) }
    else if (e.key === 'Escape') { setOpen(false); setQuery(null) }
  }
  function scroll(i: number) {
    listRef.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' })
  }

  return (
    <FieldShell id={id} label={label} error={error} hint={hint}>
      <div className="relative">
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && filtered[active] ? `${id}-opt-${active}` : undefined}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          aria-required={required || undefined}
          autoComplete="off"
          disabled={disabled}
          placeholder={placeholder}
          value={query ?? selected?.label ?? ''}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0) }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => { setOpen(false); setQuery(null) }, 120)}
          onKeyDown={onKey}
          className={cn(controlClass(!!error), 'pr-9')}
        />
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-500" aria-hidden />
        {open && (
          <ul ref={listRef} id={listId} role="listbox" aria-label={label}
            className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-ink-200 bg-white py-1 shadow-lg">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-ink-500" role="presentation">No matches</li>
            ) : filtered.map((o, i) => (
              <li key={o.value} id={`${id}-opt-${i}`} data-i={i} role="option" aria-selected={o.value === value}
                onMouseDown={(e) => { e.preventDefault(); choose(o) }}
                onMouseEnter={() => setActive(i)}
                className={cn('cursor-pointer px-3 py-2 text-sm', i === active && 'bg-ink-100', o.value === value && 'font-semibold text-brand-700')}>
                {o.label}
              </li>
            ))}
          </ul>
        )}
      </div>
    </FieldShell>
  )
}
