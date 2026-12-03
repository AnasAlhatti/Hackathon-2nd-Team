/**
 * The single request helper. Every API call in the app goes through `request`.
 *
 * - adds `Authorization: Bearer <token>`
 * - parses successful responses with the shared Zod schema passed in
 * - turns the error shape `{ error: { code, message, details } }` into ApiError
 * - in mock mode, answers from the in-browser mock server instead of fetch
 */
import { apiErrorSchema, type ErrorCode } from '@volunteer-hours/shared'
import { env } from '../config/env.ts'
import { clearToken, getToken, SIGNED_OUT_EVENT } from './token.ts'

/** Codes produced by the client itself (not part of the API contract). */
export type ClientErrorCode = ErrorCode | 'NETWORK_ERROR' | 'BAD_RESPONSE'

export class ApiError extends Error {
  readonly status: number
  readonly code: ClientErrorCode
  readonly details: unknown

  constructor(status: number, code: ClientErrorCode, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function isApiError(error: unknown, code?: ClientErrorCode): error is ApiError {
  return error instanceof ApiError && (code === undefined || error.code === code)
}

type Parser<T> = { parse: (data: unknown) => T }
type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

export type RequestOptions<T> = {
  method?: Method
  body?: unknown
  /** Sent as multipart/form-data, field name `file`. */
  file?: File
  query?: Record<string, string | undefined>
  schema?: Parser<T>
}

export type RawResponse = { status: number; body: unknown }

function buildPath(path: string, query?: Record<string, string | undefined>) {
  if (!query) return path
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, value)
  }
  const qs = params.toString()
  return qs ? `${path}?${qs}` : path
}

async function send(method: Method, path: string, body: unknown, file: File | undefined): Promise<RawResponse> {
  const token = getToken()

  if (env.useMocks) {
    const { handleMockRequest } = await import('../mocks/server.ts')
    return handleMockRequest({ method, path, body, file, token })
  }

  const headers = new Headers()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  let payload: BodyInit | undefined
  if (file) {
    const form = new FormData()
    form.append('file', file)
    payload = form
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
    payload = JSON.stringify(body)
  }

  let response: Response
  try {
    response = await fetch(`${env.apiBase}${path}`, { method, headers, body: payload })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection.')
  }
  const text = response.status === 204 ? '' : await response.text()
  let json: unknown
  try {
    json = text ? JSON.parse(text) : undefined
  } catch {
    json = undefined
  }
  return { status: response.status, body: json }
}

export async function request<T = void>(path: string, options: RequestOptions<T> = {}): Promise<T> {
  const { method = 'GET', body, file, query, schema } = options
  const { status, body: payload } = await send(method, buildPath(path, query), body, file)

  if (status >= 400) {
    const parsed = apiErrorSchema.safeParse(payload)
    const error = parsed.success
      ? new ApiError(status, parsed.data.error.code, parsed.data.error.message, parsed.data.error.details)
      : new ApiError(status, 'INTERNAL_ERROR', 'Something went wrong on the server.')
    if (error.code === 'UNAUTHENTICATED' && getToken()) {
      clearToken()
      window.dispatchEvent(new Event(SIGNED_OUT_EVENT))
    }
    throw error
  }

  if (!schema) return undefined as T
  try {
    return schema.parse(payload)
  } catch (cause) {
    console.error('Response did not match the shared schema', path, cause)
    throw new ApiError(status, 'BAD_RESPONSE', 'The server sent an unexpected response.', cause)
  }
}
