import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, api } from './client'
import { authStore } from './authStore'
import { fail, mockFetch, ok } from '@/test/utils'

afterEach(() => vi.unstubAllGlobals())

describe('api 클라이언트', () => {
  it('성공 응답은 봉투를 풀어 data만 돌려준다', async () => {
    mockFetch({ 'GET /api/item-types': ok([{ code: 'GENERAL', name: '일반 물품', inputFields: [] }]) })
    const data = await api<Array<{ code: string }>>('/api/item-types', { auth: false })
    expect(data).toEqual([{ code: 'GENERAL', name: '일반 물품', inputFields: [] }])
  })

  it('토큰이 있으면 Authorization: Bearer 헤더를 붙인다', async () => {
    authStore.setSession('tok-123', 'USER')
    const { calls } = mockFetch({ 'GET /api/me': ok({ id: 1, email: 'a@b.c', name: '김', role: 'USER' }) })
    await api('/api/me')
    expect((calls[0].init?.headers as Record<string, string>).Authorization).toBe('Bearer tok-123')
  })

  it('auth:false면 토큰이 있어도 헤더를 붙이지 않는다', async () => {
    authStore.setSession('tok-123', 'USER')
    const { calls } = mockFetch({ 'POST /api/auth/login': ok({ accessToken: 'x', role: 'USER' }) })
    await api('/api/auth/login', { method: 'POST', body: { email: 'a', password: 'b' }, auth: false })
    expect((calls[0].init?.headers as Record<string, string>).Authorization).toBeUndefined()
  })

  it('실패 응답은 code·message·status를 담은 ApiError로 던진다', async () => {
    mockFetch({ 'POST /api/group-buys/1/participations': fail('P001', '모집 중인 공동구매가 아닙니다', 409) })
    const err = await api('/api/group-buys/1/participations', { method: 'POST' }).catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ code: 'P001', status: 409, message: '모집 중인 공동구매가 아닙니다' })
  })

  it('토큰이 있는 요청이 401이면 토큰을 버린다(화면이 로그인으로 보낸다)', async () => {
    authStore.setSession('expired', 'USER')
    mockFetch({ 'GET /api/me': fail('C002', '로그인이 필요합니다', 401) })
    await expect(api('/api/me')).rejects.toMatchObject({ code: 'C002' })
    expect(authStore.getToken()).toBeNull()
    expect(authStore.getRole()).toBeNull()
  })

  it('로그인 실패(401 A002)는 토큰을 건드리지 않는다', async () => {
    authStore.setSession('keep', 'USER')
    mockFetch({ 'POST /api/auth/login': fail('A002', '이메일 또는 비밀번호가 다릅니다', 401) })
    await expect(api('/api/auth/login', { method: 'POST', body: {}, auth: false })).rejects.toMatchObject({ code: 'A002' })
    expect(authStore.getToken()).toBe('keep')
  })

  it('봉투가 아닌 응답(프록시 오류 HTML 등)은 HTTP_상태 코드로 던진다', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>Bad Gateway</html>', { status: 502 })))
    await expect(api('/api/group-buys', { auth: false })).rejects.toMatchObject({ code: 'HTTP_502', status: 502 })
  })

  it('네트워크 오류는 NETWORK 코드로 던진다', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))
    await expect(api('/api/group-buys', { auth: false })).rejects.toMatchObject({ code: 'NETWORK', status: 0 })
  })
})
