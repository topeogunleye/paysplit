import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** ARIA tabs with roving focus. Panels are rendered by the caller via `children(active)`. */
export function Tabs<T extends string>({ tabs, value, onChange, label, children }: {
  tabs: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; children: ReactNode
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const idx = tabs.findIndex((t) => t.value === value)
  function onKey(e: KeyboardEvent) {
    const map: Record<string, number> = { ArrowRight: idx + 1, ArrowLeft: idx - 1, Home: 0, End: tabs.length - 1 }
    if (!(e.key in map)) return
    e.preventDefault()
    const next = (map[e.key] + tabs.length) % tabs.length
    onChange(tabs[next].value)
    refs.current[next]?.focus()
  }
  return (
    <div>
      <div role="tablist" aria-label={label} onKeyDown={onKey} className="flex gap-1 overflow-x-auto border-b border-ink-200">
        {tabs.map((t, i) => (
          <button key={t.value} ref={(el) => { refs.current[i] = el }} role="tab" type="button"
            id={`tab-${t.value}`} aria-controls={`panel-${t.value}`} aria-selected={t.value === value} tabIndex={t.value === value ? 0 : -1}
            onClick={() => onChange(t.value)}
            className={cn('-mb-px h-11 border-b-2 px-4 text-sm font-medium whitespace-nowrap',
              t.value === value ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-600 hover:text-ink-900')}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${value}`} aria-labelledby={`tab-${value}`} tabIndex={0} className="pt-6 focus-visible:outline-none">
        {children}
      </div>
    </div>
  )
}
