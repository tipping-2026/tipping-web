import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { authStore } from '@/api/authStore'
import { GroupBuyDetailPage } from './GroupBuyDetailPage'
import { WaitPage } from './WaitPage'
import { mockFetch, ok, renderApp } from '@/test/utils'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const summary = {
  id: 3, name: '학생회 굿즈 키링', price: 5000, joinedCount: 0, targetCount: 10, capacity: 100,
  openAt: '2026-12-05T20:00:00', status: 'SCHEDULED', itemTypeCode: 'GENERAL', itemTypeName: '일반 물품', closeAt: '2026-12-20T23:59:00',
}

describe('공구 상세 · 대기 화면', () => {
  it('오픈 전 카운트다운은 브라우저 시계가 아니라 응답의 serverTime 기준이다', async () => {
    // 브라우저 시계가 서버와 4년 어긋나 있어도 오픈까지 2시간 14분 37초로 보여야 한다
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2022-03-01T00:00:00Z'))
    mockFetch({
      'GET /api/group-buys/3': ok({ summary, description: '', itemValues: {}, inputFields: [], remainingSeats: 100, serverTime: '2026-12-05T17:45:23' }),
    })
    renderApp(<GroupBuyDetailPage />, { route: '/group-buys/3', path: '/group-buys/:id' })
    expect(await screen.findByText('02:14:37')).toBeInTheDocument()
    expect(screen.getByText(/서버 시각 기준/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /오픈 전이에요/ })).toBeDisabled()
  })

  it('대기 화면은 순번·앞 사람 수를 보여 주고, 예상 시간이 -1이면 "계산 중"으로 보인다', async () => {
    authStore.setSession('t', 'USER')
    mockFetch({
      'GET /api/me': ok({ id: 2, email: 'u@t.dev', name: '김', role: 'USER' }),
      'GET /api/group-buys/2/participations/me': ok({
        participationId: null, queueNo: 63, aheadCount: 13, status: 'WAITING', estimatedWaitSeconds: -1,
        payDeadline: null, payPaused: false, groupBuyStatus: 'OPEN', remainingSeats: 0, serverTime: '2026-12-04T10:16:42',
      }),
    })
    renderApp(<WaitPage />, { route: '/group-buys/2/wait', path: '/group-buys/:id/wait' })
    expect(await screen.findByText('63번')).toBeInTheDocument()
    expect(screen.getByText(/앞에 13명 · 예상 대기 시간 계산 중/)).toBeInTheDocument()
  })
})
