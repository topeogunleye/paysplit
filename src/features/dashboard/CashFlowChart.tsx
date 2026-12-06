import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { CashFlow } from '@/api/types'
import { formatMoney } from '@/lib/money'
import { formatPeriod } from '@/lib/format'

const SERIES = [
  { key: 'toWallets', name: 'Wallets', color: '#33a7f5' },
  { key: 'toBeneficiaries', name: 'Beneficiaries', color: '#101828' },
] as const

/** Diverging cash-flow bar chart matching Figma (`Wallets` upward in blue, `Beneficiaries` downward in dark charcoal). */
export default function CashFlowChart({ data }: { data: CashFlow }) {
  const rows = data.buckets.map((b) => ({
    period: b.period,
    label: data.granularity === 'month' ? formatPeriod(b.period) : b.period.slice(5),
    toWallets: b.toWallets,
    toBeneficiariesNeg: -Math.abs(b.toBeneficiaries),
    toBeneficiaries: b.toBeneficiaries,
    inflow: b.inflow,
  }))

  return (
    <figure>
      <div className="h-64 w-full" aria-hidden>
        <ResponsiveContainer>
          <BarChart accessibilityLayer={false} data={rows} margin={{ top: 10, right: 8, left: 0, bottom: 0 }} stackOffset="sign">
            <defs>
              <linearGradient id="walletBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#33a7f5" stopOpacity={0.95} />
                <stop offset="100%" stopColor="#d6edfd" stopOpacity={0.55} />
              </linearGradient>
              <linearGradient id="benBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e4e7ec" stopOpacity={0.55} />
                <stop offset="100%" stopColor="#101828" stopOpacity={0.95} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ebebeb" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#7c7c7c', fontSize: 12 }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={60}
              tick={{ fill: '#7c7c7c', fontSize: 11 }}
              tickFormatter={(v: number) => `${v < 0 ? '-' : ''}${formatMoney(Math.abs(v), 'NGN', { compact: true })}`}
            />
            <ReferenceLine y={0} stroke="#d7d7d7" strokeDasharray="4 4" />
            <Tooltip
              cursor={{ fill: '#f5faff' }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null
                const row = payload[0]?.payload as (typeof rows)[number] | undefined
                if (!row) return null
                return (
                  <div className="rounded-xl border border-ink-150 bg-white px-3.5 py-2.5 text-xs shadow-lg">
                    <p className="mb-1.5 font-semibold text-ink-900">{label}</p>
                    <p className="flex items-center gap-2 text-ink-700">
                      <span className="size-2 rounded-full bg-[#33a7f5]" />
                      Wallets: <strong className="tabular text-[#1b77b5]">+{formatMoney(row.toWallets)}</strong>
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-ink-700">
                      <span className="size-2 rounded-full bg-ink-900" />
                      Beneficiaries: <strong className="tabular text-ink-900">-{formatMoney(row.toBeneficiaries)}</strong>
                    </p>
                  </div>
                )
              }}
            />
            <Bar dataKey="toWallets" stackId="cashflow" name="Wallets" fill="url(#walletBarGrad)" radius={[8, 8, 0, 0]} maxBarSize={36} />
            <Bar dataKey="toBeneficiariesNeg" stackId="cashflow" name="Beneficiaries" fill="url(#benBarGrad)" radius={[8, 8, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* Accessible equivalent of the chart. */}
      <figcaption className="sr-only">
        <table>
          <caption>Salary allocation to wallets and beneficiaries by period</caption>
          <thead>
            <tr>
              <th>Period</th>
              {SERIES.map((s) => <th key={s.key}>{s.name}</th>)}
              <th>Inflow</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.period}>
                <th>{r.label}</th>
                <td>{formatMoney(r.toWallets)}</td>
                <td>{formatMoney(r.toBeneficiaries)}</td>
                <td>{formatMoney(r.inflow)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  )
}
