import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Check, CreditCard } from 'lucide-react'
import type { InputField, PaymentMethod } from '@/api/types'
import { cn } from '@/lib/cn'
import { fieldLabel } from '@/lib/fields'
import { formatWon } from '@/lib/time'
import { FieldControl } from '@/components/FieldControl'
import { Button } from '@/components/ui'
import { StickyCta } from '@/layouts/UserLayouts'

interface Props {
  title: string
  amount: number
  /** GET /api/payment-methods — 하드코딩하지 않는다(새 수단은 서버 코드만 추가하면 여기에 나온다) */
  methods: PaymentMethod[]
  /** GET /api/item-types 의 inputFields 중 inputBy === 'PARTICIPANT' */
  fields: InputField[]
  /** 결제 장애 등으로 막힌 이유. 있으면 버튼이 비활성화되고 이유를 보여 준다 */
  blockedReason?: string | null
  submitting?: boolean
  onSubmit: (value: { methodCode: string; inputValues: Record<string, string> }) => void
  footer?: ReactNode
}

/** U-09 결제 화면의 입력 영역: 입력 항목·결제 수단·동의를 모두 서버 목록으로 그린다. */
export function PaymentForm({ title, amount, methods, fields, blockedReason, submitting, onSubmit, footer }: Props) {
  const [methodCode, setMethodCode] = useState<string>('')
  const [values, setValues] = useState<Record<string, string>>({})
  const [consent, setConsent] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const selected = methodCode || methods[0]?.code || ''

  function submit(e: FormEvent) {
    e.preventDefault()
    const next: Record<string, string> = {}
    for (const f of fields) {
      if (f.required && !(values[f.name] ?? '').trim()) next[f.name] = `${fieldLabel(f.name, f.label)}을(를) 입력해 주세요`
    }
    setErrors(next)
    if (Object.keys(next).length > 0 || !selected || !consent) return
    const inputValues: Record<string, string> = {}
    for (const f of fields) {
      const v = values[f.name]
      if (v !== undefined && v !== '') inputValues[f.name] = v
    }
    onSubmit({ methodCode: selected, inputValues })
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
      <div className="flex-1 space-y-4 px-4 py-4">
        <section className="rounded-2xl bg-gray-50 p-4" aria-label="주문 정보">
          <h2 className="mb-2 text-base font-bold">주문 정보</h2>
          <div className="flex items-start justify-between gap-3 text-sm">
            <span className="text-gray-700">{title}</span>
            <span className="shrink-0 font-bold">{formatWon(amount)}</span>
          </div>
        </section>

        {fields.length > 0 && (
          <section className="space-y-4 rounded-2xl bg-gray-50 p-4" aria-label="입력 항목">
            {fields.map((f) => (
              <FieldControl
                key={f.name}
                field={f}
                value={values[f.name] ?? ''}
                error={errors[f.name]}
                onChange={(v) => setValues((prev) => ({ ...prev, [f.name]: v }))}
              />
            ))}
            <p className="text-xs text-gray-600">물품 종류마다 입력 항목이 달라요 (관리자가 등록할 때 정해요)</p>
          </section>
        )}

        <section className="rounded-2xl bg-gray-50 p-4" aria-label="결제 수단">
          <h2 className="mb-2 text-base font-bold">결제 수단</h2>
          <div role="radiogroup" aria-label="결제 수단" className="space-y-2">
            {methods.map((m) => {
              const on = m.code === selected
              return (
                <label
                  key={m.code}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-xl border bg-white px-4 py-4',
                    on ? 'border-primary-600 ring-1 ring-primary-600' : 'border-gray-300',
                  )}
                >
                  <input type="radio" name="method" value={m.code} checked={on} onChange={() => setMethodCode(m.code)} className="sr-only" />
                  <span
                    aria-hidden
                    className={cn('flex size-5 items-center justify-center rounded-full border-2', on ? 'border-primary-600' : 'border-gray-300')}
                  >
                    {on && <span className="size-2.5 rounded-full bg-primary-600" />}
                  </span>
                  <span className="flex-1">
                    <span className="block text-base font-medium">{m.name}</span>
                    <span className="block text-xs text-gray-600">보류 후 마감 때 확정, 무산이면 자동 취소</span>
                  </span>
                  <CreditCard className="size-5 text-gray-400" aria-hidden />
                </label>
              )
            })}
          </div>
        </section>

        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <input type="checkbox" className="sr-only" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span
            aria-hidden
            className={cn(
              'mt-0.5 flex size-[22px] shrink-0 items-center justify-center rounded-full border',
              consent ? 'border-primary-600 bg-primary-600 text-white' : 'border-gray-300 bg-white',
            )}
          >
            {consent && <Check className="size-3.5" strokeWidth={3} />}
          </span>
          <span>[필수] 결제대행사에 결제 정보 제공 및 '모이면 확정, 안 모이면 자동 취소'에 동의</span>
        </label>
        {blockedReason && (
          <p className="rounded-xl bg-warning-100 p-4 text-sm text-warning-700" role="alert">
            {blockedReason}
          </p>
        )}
      </div>
      <StickyCta>
        <Button type="submit" loading={submitting} disabled={!!blockedReason || !consent || methods.length === 0}>
          {formatWon(amount)} 결제하기
        </Button>
        {!consent && !blockedReason && <p className="text-center text-xs text-gray-600">필수 항목에 동의하면 결제할 수 있어요</p>}
        {footer}
      </StickyCta>
    </form>
  )
}
