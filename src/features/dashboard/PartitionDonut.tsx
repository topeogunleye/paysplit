import { Money } from '@/components/ui/Money'

/** Donut partition chart matching Figma Dashboard & Analytics ("Salary Remaining" center readout). */
export function PartitionDonut({
  baseline,
  toWallets,
  toBeneficiaries,
  remaining,
  remainingPercent,
}: {
  baseline: number
  toWallets: number
  toBeneficiaries: number
  remaining: number
  remainingPercent: number
}) {
  const total = Math.max(baseline, toWallets + toBeneficiaries + Math.max(0, remaining), 1)
  const r = 64
  const c = 2 * Math.PI * r

  const wLen = (Math.max(0, toWallets) / total) * c
  const bLen = (Math.max(0, toBeneficiaries) / total) * c
  const remLen = Math.max(0, c - wLen - bLen)

  const gap = (wLen > 0 ? 4 : 0) + (bLen > 0 ? 4 : 0) + (remLen > 0 ? 4 : 0) > 4 ? 3 : 0

  return (
    <div className="relative mx-auto grid size-44 place-items-center">
      <svg viewBox="0 0 160 160" className="size-full -rotate-90" aria-hidden>
        <circle cx="80" cy="80" r={r} fill="none" stroke="#ebebeb" strokeWidth="14" />
        {wLen > 0 && (
          <circle
            cx="80"
            cy="80"
            r={r}
            fill="none"
            stroke="#33a7f5"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={`${Math.max(0, wLen - gap)} ${c}`}
            strokeDashoffset={0}
          />
        )}
        {bLen > 0 && (
          <circle
            cx="80"
            cy="80"
            r={r}
            fill="none"
            stroke="#101828"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={`${Math.max(0, bLen - gap)} ${c}`}
            strokeDashoffset={-wLen}
          />
        )}
      </svg>
      <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full border border-dashed border-ink-200 bg-white text-center">
        <span className="text-[11px] font-medium text-ink-500">Salary Remaining</span>
        <span className="mt-0.5 text-lg font-bold tracking-tight text-ink-900 tabular">
          <Money kobo={remaining} />
        </span>
        <span className="text-[11px] font-medium text-success-700">{Math.round(remainingPercent)}% Left</span>
      </div>
    </div>
  )
}
