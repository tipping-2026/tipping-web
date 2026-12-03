import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { vi } from 'vitest'
import { AuthProvider } from '@/auth/AuthContext'
import { ToastProvider } from '@/components/Toast'

export function ok(data: unknown, status = 200) {
  return { status, body: { success: true, code: 'S000', message: '성공', data } }
}
export function fail(code: string, message: string, status: number) {
  return { status, body: { success: false, code, message, data: null } }
}

type Handler = (init: RequestInit | undefined) => { status: number; body: unknown }

/** "GET /api/xxx" 형태의 키로 fetch를 흉내 낸다(쿼리스트링은 무시). 호출 기록을 돌려준다. */
export function mockFetch(routes: Record<string, Handler | ReturnType<typeof ok>>) {
  const calls: Array<{ key: string; init?: RequestInit }> = []
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost')
    const key = `${init?.method ?? 'GET'} ${url.pathname}`
    calls.push({ key, init })
    const route = routes[key]
    if (!route) return new Response(JSON.stringify({ success: false, code: 'C999', message: `no mock for ${key}`, data: null }), { status: 500 })
    const res = typeof route === 'function' ? route(init) : route
    return new Response(JSON.stringify(res.body), { status: res.status, headers: { 'Content-Type': 'application/json' } })
  })
  vi.stubGlobal('fetch', fn)
  return { fn, calls }
}

export function renderApp(ui: ReactElement, { route = '/', path = '*' }: { route?: string; path?: string } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path={path} element={ui} />
              <Route path="*" element={<div>other page</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
