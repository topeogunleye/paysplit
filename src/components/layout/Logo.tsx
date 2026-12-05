export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold text-ink-900 ${className}`}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
        <rect width="28" height="28" rx="8" fill="var(--color-brand-600)" />
        <path d="M8 19V9h6.5a3.5 3.5 0 0 1 0 7H8" stroke="white" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15 19h5" stroke="#a6f4c5" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span className="text-lg tracking-tight">PaySplit</span>
    </span>
  )
}
