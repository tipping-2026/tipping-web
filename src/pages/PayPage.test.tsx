import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { authStore } from '@/api/authStore'
import { PayPage } from './PayPage'
import { fail, mockFetch, ok, renderApp } from '@/test/utils'

afterEach(() => vi.unstubAllGlobals())

const summary = {
  id: 7, name: '과잠 공동구매', price: 39000, joinedCount: 10, targetCount: 30, capacity: 50,
  openAt: '2026-12-01T09:00:00', status: 'OPEN', itemTypeCode: 'APPAREL', itemTypeName: '의류', closeAt: '2026-12-20T23:59:00',
}
function baseRoutes() {
  return {
    'GET /api/participations/17': ok({
      participationId: 17, groupBuyId: 7, groupBuyName: '과잠 공동구매', groupBuyStatus: 'OPEN', status: 'SEATED', refunded: false,
      queueNo: 3, confirmedOrder: null, capacity: 50, amount: null, methodCode: null, methodName: null, inputValues: null,
      payDeadline: '2026-12-04T10:25:00', canCancel: false, updatedAt: '2026-12-04T10:15:00',
    }),
    'GET /api/group-buys/7/participations/me': ok({
      participationId: 17, queueNo: 3, aheadCount: 0, status: 'SEATED', estimatedWaitSeconds: 0,
      payDeadline: '2026-12-04T10:25:00', payPaused: false, groupBuyStatus: 'OPEN', remainingSeats: 40, serverTime: '2026-12-04T10:16:42',
    }),
    'GET /api/group-buys/7': ok({ summary, description: '', itemValues: {}, inputFields: [], remainingSeats: 40, serverTime: '2026-12-04T10:16:42' }),
    // 서버가 새 결제 수단과 새 물품 종류를 알려 주는 상황: 화면 코드는 이 값만 보고 그린다
    'GET /api/payment-methods': ok([
      { code: 'CARD', name: '카드' },
      { code: 'EASY', name: '간편결제' },
      { code: 'POINT', name: '포인트 결제' },
    ]),
    'GET /api/item-types': ok([
      { code: 'GENERAL', name: '일반 물품', inputFields: [] },
      {
        code: 'APPAREL', name: '의류',
        inputFields: [
          { name: 'size', inputBy: 'PARTICIPANT', format: 'SELECT', options: ['S', 'M', 'L'], required: true },
          { name: 'embroidery', inputBy: 'PARTICIPANT', format: 'TEXT', options: null, required: false },
          { name: 'shipNote', inputBy: 'ADMIN', format: 'TEXT', options: null, required: false },
        ],
      },
    ]),
  }
}

describe('PayPage — 결제 수단·입력 항목을 API에서 받아 그린다', () => {
  it('GET /api/payment-methods · /api/item-types 의 내용이 그대로 화면에 나온다', async () => {
    authStore.setSession('t', 'USER')
    mockFetch({ ...baseRoutes(), 'GET /api/me': ok({ id: 2, email: 'u@t.dev', name: '김', role: 'USER' }) })
    renderApp(<PayPage />, { route: '/participations/17/pay', path: '/participations/:id/pay' })

    expect(await screen.findByText('포인트 결제')).toBeInTheDocument() // 서버가 새로 준 수단
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(screen.getByRole('group', { name: '사이즈 (필수)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'L' })).toBeInTheDocument()
    expect(screen.getByLabelText('embroidery')).toBeInTheDocument() // 처음 보는 입력 항목도 그려진다
    expect(screen.queryByLabelText(/shipNote/)).not.toBeInTheDocument() // 관리자 입력 항목은 결제 화면에 없다
    expect(screen.getByRole('timer', { name: '결제 남은 시간' })).toHaveTextContent('8:18') // 서버 시각 10:16:42 기준 마감 10:25:00
  })

  it('결제하기 → 선택한 수단·입력값으로 요청하고 응답의 결제창 주소로 이동한다', async () => {
    const user = userEvent.setup()
    authStore.setSession('t', 'USER')
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    const { calls } = mockFetch({
      ...baseRoutes(),
      'GET /api/me': ok({ id: 2, email: 'u@t.dev', name: '김', role: 'USER' }),
      'POST /api/participations/17/payment': ok({ orderId: 'P17-HOLD-1', paymentWindowUrl: 'http://localhost:8090/pay?sig=abc', payDeadline: '2026-12-04T10:25:00' }),
    })
    renderApp(<PayPage />, { route: '/participations/17/pay', path: '/participations/:id/pay' })

    await user.click(await screen.findByRole('button', { name: 'M' }))
    await user.click(screen.getByLabelText(/포인트 결제/))
    await user.click(screen.getByLabelText(/\[필수\] 결제대행사/))
    await user.click(screen.getByRole('button', { name: /결제하기/ }))

    await waitFor(() => expect(assign).toHaveBeenCalledWith('http://localhost:8090/pay?sig=abc'))
    const post = calls.find((c) => c.key === 'POST /api/participations/17/payment')!
    expect(JSON.parse(String(post.init?.body))).toEqual({ methodCode: 'POINT', inputValues: { size: 'M' } })
  })

  it('PG 장애(payPaused)면 안내를 보여 주고 결제하기를 막는다', async () => {
    authStore.setSession('t', 'USER')
    const routes = baseRoutes()
    routes['GET /api/group-buys/7/participations/me'] = ok({
      participationId: 17, queueNo: 3, aheadCount: 0, status: 'SEATED', estimatedWaitSeconds: 0,
      payDeadline: '2026-12-04T10:25:00', payPaused: true, groupBuyStatus: 'OPEN', remainingSeats: 40, serverTime: '2026-12-04T10:16:42',
    })
    mockFetch({ ...routes, 'GET /api/me': ok({ id: 2, email: 'u@t.dev', name: '김', role: 'USER' }) })
    renderApp(<PayPage />, { route: '/participations/17/pay', path: '/participations/:id/pay' })
    expect(await screen.findByText(/결제가 잠시 중단돼 제한 시간이 멈췄어요/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /결제하기/ })).toBeDisabled()
  })

  it('오류 응답 Y001(PG 장애)이면 한국어 안내를 띄운다', async () => {
    const user = userEvent.setup()
    authStore.setSession('t', 'USER')
    mockFetch({
      ...baseRoutes(),
      'GET /api/me': ok({ id: 2, email: 'u@t.dev', name: '김', role: 'USER' }),
      'POST /api/participations/17/payment': fail('Y001', 'PG 장애', 503),
    })
    renderApp(<PayPage />, { route: '/participations/17/pay', path: '/participations/:id/pay' })
    await user.click(await screen.findByRole('button', { name: 'S' }))
    await user.click(screen.getByLabelText(/\[필수\] 결제대행사/))
    await user.click(screen.getByRole('button', { name: /결제하기/ }))
    expect(await screen.findByText(/결제가 잠시 중단됐어요. 결제 제한 시간도 멈춰 있으니/)).toBeInTheDocument()
  })
})
