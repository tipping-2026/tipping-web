import { authStore } from './authStore'

/** 전역 응답 봉투 { success, code, message, data } (api.md 1.2) */
export interface ApiEnvelope<T> {
  success: boolean
  code: string
  message: string
  data: T
}

export class ApiError extends Error {
  readonly code: string
  readonly status: number

  constructor(code: string, message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? ''

export function apiUrl(path: string): string {
  return `${BASE}${path}`
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE' | 'PUT'
  body?: unknown
  /** false면 Authorization 헤더를 붙이지 않고 401이어도 로그아웃 처리하지 않는다(로그인·가입). */
  auth?: boolean
  signal?: AbortSignal
}

function isEnvelope(value: unknown): value is ApiEnvelope<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    'code' in value &&
    typeof (value as { code: unknown }).code === 'string'
  )
}

/**
 * 모든 API 호출의 입구.
 * - 성공이면 봉투를 풀어 data만 돌려준다.
 * - 실패면 code·message를 담은 ApiError를 던진다(화면은 code로 분기).
 * - 토큰이 있는 요청이 401이면 토큰을 버린다 → 화면(RequireAuth)이 로그인으로 보낸다.
 */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, signal } = options
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = auth ? authStore.getToken() : null
  if (token) headers.Authorization = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(apiUrl(path), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new ApiError('NETWORK', '서버에 연결할 수 없어요. 인터넷 연결을 확인해 주세요', 0)
  }

  const text = await res.text()
  let json: unknown = null
  if (text) {
    try {
      json = JSON.parse(text)
    } catch {
      json = null
    }
  }

  if (!isEnvelope(json)) {
    if (res.status === 401 && token) authStore.clear()
    throw new ApiError(`HTTP_${res.status}`, `서버 응답을 읽을 수 없어요 (${res.status})`, res.status)
  }

  if (!json.success || !res.ok) {
    if (res.status === 401 && token && auth) authStore.clear()
    throw new ApiError(json.code, json.message, res.status)
  }
  return json.data as T
}

export const get = <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
  api<T>(path, { ...options, method: 'GET' })
export const post = <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
  api<T>(path, { ...options, method: 'POST', body })
export const del = <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
  api<T>(path, { ...options, method: 'DELETE' })
