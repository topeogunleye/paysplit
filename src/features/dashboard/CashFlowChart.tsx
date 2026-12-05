import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { CashFlow } from '@/api/types'
import { formatMoney } from '@/lib/money'
import { formatPeriod } from '@/lib/format'

const SERIES = [
  { key: 'inflow', name: 'Salary in', color: '#157f3d' },
  { key: 'toWallets', name: 'To wallets', color: '#4ba3f2' },
  { key: 'toBeneficiaries', name: 'To beneficiaries', color: '#f5b82a' },
] as const

/** Lazy-loaded: recharts is only fetched when the dashboard renders the chart. */
export default function CashFlowChart({ data }: { data: CashFlow }) {
  const rows = data.buckets.map((b) => ({ ...b, label: data.granularity === 'month' ? formatPeriod(b.period) : b.period.slice(5) }))
  return (
    <figure>
      <div className="h-64 w-full" aria-hidden>
        <ResponsiveContainer>
          <BarChart accessibilityLayer={false} data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2}>
            <CartesianGrid vertical={false} stroke="#e4e7ec" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#5b6474', fontSize: 12 }} />
            <YAxis tickLine={false} axisLine={false} width={56} tick={{ fill: '#5b6474', fontSize: 12 }}
              tickFormatter={(v: number) => formatMoney(v, 'NGN', { compact: true })} />
            <Tooltip cursor={{ fill: '#f2f4f7' }} formatter={(v) => formatMoney(Number(v))}
              contentStyle={{ borderRadius: 12, border: '1px solid #e4e7ec', fontSize: 13 }} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            {SERIES.map((s) => <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={18} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* Accessible equivalent of the chart. */}
      <figcaption className="sr-only">
        <table>
          <caption>Salary in and split amounts by period</caption>
          <thead><tr><th>Period</th>{SERIES.map((s) => <th key={s.key}>{s.name}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.period}><th>{r.label}</th>{SERIES.map((s) => <td key={s.key}>{formatMoney(r[s.key])}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  )
}
