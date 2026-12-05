import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, request } from './client'
import { startSession, getToken } from '@/auth/session'

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

afterEach(() => vi.restoreAllMocks())

describe('request', () => {
  it('surfaces the API error code and message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(422, { statusCode: 422, code: 'ALLOCATION_EXCEEDS_SALARY', message: 'Too much' }))
    const err = await request<never>('/split-rules', { method: 'POST', body: {} }).catch((e: ApiError) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.code).toBe('ALLOCATION_EXCEEDS_SALARY')
    expect(err.message).toBe('Too much')
  })

  it('summarises class-validator arrays into a friendly message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(400, { message: ['email must be an email'], statusCode: 400 }))
    const err = await request<never>('/auth/signup', { method: 'POST', body: {}, auth: false }).catch((e: ApiError) => e)
    expect(err.details).toEqual(['email must be an email'])
    expect(err.message).toMatch(/not valid/)
  })

  it('turns network failures into a friendly offline error', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    const err = await request<never>('/dashboard/summary').catch((e: ApiError) => e)
    expect(err.isNetwork).toBe(true)
    expect(err.message).toMatch(/couldn't reach PaySplit/)
  })

  it('ends the session when an authenticated call gets 401', async () => {
    const exp = Math.floor(Date.now() / 1000) + 3600
    startSession(`x.${btoa(JSON.stringify({ exp }))}.y`, { persist: false })
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(401, { message: 'Unauthorized' }))
    await request('/auth/me').catch(() => {})
    expect(getToken()).toBeNull()
  })

  it('sends the bearer token and JSON body', async () => {
    const exp = Math.floor(Date.now() / 1000) + 3600
    const token = `x.${btoa(JSON.stringify({ exp }))}.y`
    startSession(token, { persist: false })
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(200, { ok: true }))
    await request('/wallets', { method: 'POST', body: { name: 'A' }, query: { page: 2, search: '' } })
    const [url, init] = spy.mock.calls[0] as [string, RequestInit]
    expect(url).toMatch(/\/wallets\?page=2$/) // empty params dropped
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${token}`)
    expect(init.body).toBe('{"name":"A"}')
  })
})
