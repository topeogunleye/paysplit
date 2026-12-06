import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from './admin'
import { ApiError } from './client'
import { endAdminSession, getAdminToken, startAdminSession } from '@/auth/adminSession'
import { endSession, getToken, startSession } from '@/auth/session'

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const fakeJwt = () => {
  const exp = Math.floor(Date.now() / 1000) + 3600
  return `h.${btoa(JSON.stringify({ exp }))}.s`
}

beforeEach(() => {
  endAdminSession('signed_out')
  endSession('signed_out')
})

afterEach(() => vi.restoreAllMocks())

describe('adminApi', () => {
  it('normalizes overview metrics and fallback rates', async () => {
    startAdminSession(fakeJwt(), { persist: false })
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json(200, {
        stats: {
          totalUsers: 20,
          verifiedUsers: 15,
          totalSalaryPaid: 45000000,
          paidUsersCount: 12,
        },
      }),
    )

    const overview = await adminApi.overview()
    expect(overview).toEqual({
      totalUsers: 20,
      verifiedUsers: 15,
      unverifiedUsers: 5,
      pendingVerification: 5,
      verificationRate: 75,
      totalSalaryPaid: 45000000,
      paidUsersCount: 12,
    })
  })

  it('normalizes paginated users and salary payments', async () => {
    startAdminSession(fakeJwt(), { persist: false })
    const spy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        json(200, {
          items: [
            {
              id: 'u-1',
              firstName: 'Ada',
              lastName: 'Okafor',
              email: 'ada@paysplit.app',
              countryCode: 'Nigeria',
              createdAt: '2026-01-10T00:00:00Z',
              kyc: { status: 'approved' },
              salaryAccount: { bankName: 'GTBank', maskedAccountNumber: '******7890', currency: 'NGN' },
              income: { monthlyAmount: 50000000, paydayLabel: '25th' },
              totalSalaryPaid: 150000000,
              paidThisCycle: true,
            },
          ],
          pagination: { total: 1, page: 1, limit: 10, pages: 1 },
        }),
      )
      .mockResolvedValueOnce(
        json(200, {
          data: [
            {
              id: 'p-1',
              reference: 'PAY-1001',
              employee: { id: 'u-1', firstName: 'Ada', lastName: 'Okafor', email: 'ada@paysplit.app' },
              status: 'completed',
              amount: 50000000,
              currency: 'NGN',
              employerName: 'PaySplit Payroll',
              createdAt: '2026-01-25T10:00:00Z',
            },
          ],
        }),
      )

    const users = await adminApi.users({ page: 1 })
    expect(users.data[0]).toMatchObject({
      id: 'u-1',
      country: 'Nigeria',
      kycStatus: 'approved',
      bankName: 'GTBank',
      maskedAccountNumber: '******7890',
      salaryAmount: 50000000,
      paydayLabel: '25th',
      paidThisCycle: true,
    })

    const payments = await adminApi.salaryPayments({ page: 1 })
    expect(payments.data[0]).toMatchObject({
      reference: 'PAY-1001',
      employeeName: 'Ada Okafor',
      senderName: 'PaySplit Payroll',
      amount: 50000000,
    })
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('builds verification checklist fallback rows from identity and liveness objects', async () => {
    startAdminSession(fakeJwt(), { persist: false })
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json(200, {
        salaryAccount: { accountNumber: '1234567890', accountName: 'Ada Okafor', bankName: 'Providus Bank' },
        details: { monthlySalary: 50000000, phoneNumber: '+2348012345678', maskedIdNumber: '****1234', method: 'bvn' },
        liveness: { status: 'approved', updatedAt: '2026-01-12T00:00:00Z' },
        identity: { method: 'bvn', status: 'approved', reviewer: 'Compliance Bot' },
      }),
    )

    const ver = await adminApi.userVerification('u-1')
    expect(ver.accountNumber).toBe('1234567890')
    expect(ver.salaryAmount).toBe(50000000)
    expect(ver.checklist).toHaveLength(2)
    expect(ver.checklist[0].reviewer).toBe('Automated Liveness AI')
    expect(ver.checklist[1].label).toBe('BVN')
  })

  it('ends only the admin session on 401 without clearing an active user session', async () => {
    const userToken = fakeJwt()
    const adminToken = fakeJwt()
    startSession(userToken, { persist: false })
    startAdminSession(adminToken, { persist: false })

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(401, { message: 'Unauthorized' }))
    const err = await adminApi.overview().catch((e: unknown) => e)

    expect(err).toBeInstanceOf(ApiError)
    expect((err as ApiError).status).toBe(401)
    expect(getAdminToken()).toBeNull()
    expect(getToken()).toBe(userToken)
  })
})
