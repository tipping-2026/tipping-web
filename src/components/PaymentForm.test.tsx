import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { InputField, PaymentMethod } from '@/api/types'
import { PaymentForm } from './PaymentForm'

const wrap = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('PaymentForm — 서버 목록으로 동적으로 그린다 (QA-1)', () => {
  it('결제 수단은 받은 목록 그대로 나온다(새 수단 코드가 와도 코드 수정 없이 보인다)', () => {
    const methods: PaymentMethod[] = [
      { code: 'CARD', name: '카드' },
      { code: 'EASY', name: '간편결제' },
      { code: 'CRYPTO_X', name: '새로 추가된 수단' },
    ]
    wrap(<PaymentForm title="공구" amount={39000} methods={methods} fields={[]} onSubmit={() => {}} />)
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(screen.getByText('새로 추가된 수단')).toBeInTheDocument()
    expect(screen.getByText('간편결제')).toBeInTheDocument()
  })

  it('입력 항목은 형식(SELECT·TEXT·NUMBER)대로 그리고, 항목이 없으면 영역 자체를 그리지 않는다', () => {
    const fields: InputField[] = [
      { name: 'size', inputBy: 'PARTICIPANT', format: 'SELECT', options: ['S', 'M', 'L', 'XL'], required: true },
      { name: 'memo', inputBy: 'PARTICIPANT', format: 'TEXT', options: null, required: false },
      { name: 'newField', inputBy: 'PARTICIPANT', format: 'NUMBER', options: null, required: true },
    ]
    const { unmount } = wrap(<PaymentForm title="공구" amount={1000} methods={[{ code: 'CARD', name: '카드' }]} fields={fields} onSubmit={() => {}} />)
    expect(screen.getByRole('group', { name: '사이즈 (필수)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'XL' })).toBeInTheDocument()
    expect(screen.getByLabelText('memo')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('newField (필수)')).toHaveAttribute('type', 'number') // 알 수 없는 새 항목도 키 그대로 나온다
    unmount()

    wrap(<PaymentForm title="공구" amount={1000} methods={[{ code: 'CARD', name: '카드' }]} fields={[]} onSubmit={() => {}} />)
    expect(screen.queryByLabelText('입력 항목')).not.toBeInTheDocument()
  })

  it('필수 입력·동의를 채우면 고른 수단과 입력값으로 제출된다', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const fields: InputField[] = [{ name: 'size', inputBy: 'PARTICIPANT', format: 'SELECT', options: ['M', 'L'], required: true }]
    wrap(
      <PaymentForm
        title="공구"
        amount={39000}
        methods={[
          { code: 'CARD', name: '카드' },
          { code: 'EASY', name: '간편결제' },
        ]}
        fields={fields}
        onSubmit={onSubmit}
      />,
    )
    await user.click(screen.getByLabelText(/\[필수\] 결제대행사/))
    await user.click(screen.getByRole('button', { name: /결제하기/ }))
    expect(screen.getByText('사이즈을(를) 입력해 주세요')).toBeInTheDocument() // 필수 항목 누락
    expect(onSubmit).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'L' }))
    await user.click(screen.getByLabelText(/간편결제/))
    await user.click(screen.getByRole('button', { name: /결제하기/ }))
    expect(onSubmit).toHaveBeenCalledWith({ methodCode: 'EASY', inputValues: { size: 'L' } })
  })

  it('결제 장애로 막히면 이유를 보여 주고 버튼이 비활성화된다', () => {
    wrap(<PaymentForm title="공구" amount={1000} methods={[{ code: 'CARD', name: '카드' }]} fields={[]} blockedReason="결제가 잠시 중단됐어요" onSubmit={() => {}} />)
    expect(screen.getByRole('alert')).toHaveTextContent('결제가 잠시 중단됐어요')
    expect(screen.getByRole('button', { name: /결제하기/ })).toBeDisabled()
  })
})
