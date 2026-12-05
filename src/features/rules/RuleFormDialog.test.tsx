import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { qk } from '@/api/hooks'
import type { Paginated, RuleSummary, SplitRule, Wallet } from '@/api/types'
import { RuleFormDialog } from './RuleFormDialog'

const wallet = (id: string, name: string): Wallet => ({
  id, name, category: { id: 'c', name: 'Savings', slug: 'savings' }, accentColor: 'green', accentHex: '#22A447',
  targetAmount: null, balance: 0, progressPercent: null, currency: 'NGN', createdAt: '', updatedAt: '',
})
const summary: RuleSummary = {
  baselineSalary: 60_000_000, totalAllocated: 16_000_000, allocatedPercent: 26.7, remainder: 44_000_000, remainderPercent: 73.3,
  overAllocated: false, activeRules: 2, toWallets: 6_000_000, toBeneficiaries: 10_000_000, segments: [],
}
const page = <T,>(data: T[]): Paginated<T> => ({ data, pagination: { total: data.length, page: 1, limit: 100, pages: 1 } })

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
  // Seed the cache so the form renders with server state and no network.
  qc.setQueryData(qk.rulesSummary, summary)
  qc.setQueryData(qk.rules({ limit: 100 }), page<SplitRule>([]))
  qc.setQueryData(qk.wallets, [wallet('w1', 'Emergency fund')])
  qc.setQueryData(qk.beneficiaries({ limit: 100 }), page([]))
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter><RuleFormDialog open onOpenChange={() => {}} /></MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

describe('RuleFormDialog', () => {
  beforeEach(() => { vi.restoreAllMocks() })

  it('blocks a rule that would over-allocate the salary, without calling the API', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const user = setup()
    await user.type(screen.getByLabelText('Rule name'), 'School fees')
    await user.selectOptions(screen.getByLabelText('Wallet', { selector: 'select' }), 'w1')
    await user.click(screen.getByText('Fixed amount (₦)'))
    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '500000')
    await user.click(screen.getByRole('button', { name: 'Activate split rule' }))

    expect(await screen.findByText(/would allocate ₦60,000\.00 more than your salary/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Amount' })).toHaveAttribute('aria-invalid', 'true')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('shows a live preview of what stays in the salary account', async () => {
    const user = setup()
    await user.type(screen.getByRole('textbox', { name: 'Percentage' }), '12.5')
    await waitFor(() => expect(screen.getByText(/This rule takes ₦75,000\.00/)).toBeInTheDocument())
    expect(screen.getByText(/₦365,000\.00 will stay in your salary account/)).toBeInTheDocument()
  })

  it('submits the API contract shape (kobo for fixed amounts)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ rule: {}, onboarding: {} }), { status: 201 }))
    const user = setup()
    await user.type(screen.getByLabelText('Rule name'), 'Mum')
    await user.selectOptions(screen.getByLabelText('Wallet', { selector: 'select' }), 'w1')
    await user.click(screen.getByText('Fixed amount (₦)'))
    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '100,000.50')
    await user.click(screen.getByRole('button', { name: 'Activate split rule' }))
    await waitFor(() => expect(fetchSpy).toHaveBeenCalled())
    const body = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)
    expect(body).toEqual({ name: 'Mum', priority: 1, destinationType: 'wallet', walletId: 'w1', method: 'fixed', value: 10_000_050, status: 'active' })
  })
})
