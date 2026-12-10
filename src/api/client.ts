import { endSession, getToken } from '@/auth/session'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? 'https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1'
).replace(/\/$/, '')

const TIMEOUT_MS = 20_000

/** Normalised error for every failure mode: HTTP, validation, network, timeout. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: string[]
  readonly body: Record<string, unknown>

  constructor(status: number, code: string, message: string, details: string[] = [], body: Record<string, unknown> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
    this.body = body
  }

  get isNetwork() {
    return this.status === 0
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError

type Query = Record<string, string | number | boolean | null | undefined>

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Query
  body?: unknown
  form?: FormData
  /** Use a specific bearer token (signup setup token) instead of the session. */
  token?: string
  /** false for public endpoints; a 401 there is a normal answer, not an expired session. */
  auth?: boolean
  signal?: AbortSignal
  responseType?: 'json' | 'blob'
}

export function buildUrl(path: string, query?: Query) {
  const url = new URL(API_BASE_URL + path)
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
  }
  return url.toString()
}

const FRIENDLY: Record<number, string> = {
  0: "We couldn't reach PaySplit. Check your connection and try again.",
  403: "You don't have access to this.",
  404: "We couldn't find what you were looking for.",
  408: 'The request took too long. Please try again.',
  429: 'Too many attempts. Please wait a minute and try again.',
  500: 'Something went wrong on our side. Please try again shortly.',
  502: 'PaySplit is temporarily unavailable. Please try again shortly.',
  503: 'PaySplit is temporarily unavailable. Please try again shortly.',
}

async function toApiError(res: Response): Promise<ApiError> {
  let body: Record<string, unknown> = {}
  try {
    body = await res.json()
  } catch {
    /* non-JSON error body */
  }
  const raw = body.message
  const details = Array.isArray(raw) ? raw.map(String) : []
  const message =
    (typeof raw === 'string' && raw) ||
    (details.length ? 'Some of the details you entered are not valid.' : '') ||
    FRIENDLY[res.status] ||
    FRIENDLY[500]
  const code = typeof body.code === 'string' ? body.code : `HTTP_${res.status}`
  return new ApiError(res.status, code, message, details, body)
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body, form, auth = true, signal, responseType = 'json' } = opts
  const headers: Record<string, string> = { Accept: responseType === 'blob' ? '*/*' : 'application/json' }
  const token = opts.token ?? (auth ? getToken() : null)
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout

  let res: Response
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
      signal: combined,
    })
  } catch (err) {
    if (signal?.aborted) throw err // caller cancelled (e.g. React Query) — let it propagate as-is
    const timedOut = timeout.aborted
    throw new ApiError(timedOut ? 408 : 0, timedOut ? 'TIMEOUT' : 'NETWORK_ERROR', FRIENDLY[timedOut ? 408 : 0])
  }

  if (!res.ok) {
    const error = await toApiError(res)
    // A rejected session token means the session is over everywhere in the app.
    if (res.status === 401 && auth && !opts.token && token) endSession('expired')
    throw error
  }

  if (responseType === 'blob') return (await res.blob()) as T
  if (res.status === 204) return undefined as T
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

/** Best message to show for any thrown value. */
export function errorMessage(err: unknown, fallback = 'Something went wrong. Please try again.') {
  if (isApiError(err)) return err.message
  return fallback
}
