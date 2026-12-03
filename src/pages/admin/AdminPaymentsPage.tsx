import { useState } from 'react'
import type { FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchPaymentHistory } from '@/api/endpoints'
import type { PaymentHistory } from '@/api/types'
import { Badge, Button, EmptyState, ErrorState, Spinner, TextField } from '@/components/ui'
import type { Tone } from '@/components/ui'
import { errorMessage } from '@/lib/errors'
import { formatShortSeconds } from '@/lib/time'

const JOB: Record<PaymentHistory['jobType'], string> = { HOLD: '보류', CAPTURE: '확정', RELEASE: '해제' }
const RESULT: Record<PaymentHistory['result'], { label: string; tone: Tone }> = {
  SUCCESS: { label: '성공', tone: 'primary' },
  FAIL: { label: '실패', tone: 'danger' },
  UNKNOWN: { label: '결과 모름', tone: 'warning' },
  SENT: { label: '전송함', tone: 'info' },
  PENDING: { label: '대기', tone: 'neutral' },
}

/** A-06 결제 기록 조회: 이름·이메일(2자 이상)로 찾아 사람 → 시간순으로 본다. */
export function AdminPaymentsPage() {
  const [input, setInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [tooShort, setTooShort] = useState(false)

  const query = useQuery({
    queryKey: ['admin-payments', keyword],
    queryFn: () => fetchPaymentHistory(keyword),
    enabled: keyword.length >= 2,
  })

  function onSearch(e: FormEvent) {
    e.preventDefault()
    const k = input.trim()
    if (k.length < 2) {
      setTooShort(true)
      return
    }
    setTooShort(false)
    setKeyword(k)
  }

  const rows = query.data ?? []
  return (
    <div className="mx-auto max-w-6xl">
      <h2 className="mb-5 text-2xl font-bold">결제 기록</h2>
      <form onSubmit={onSearch} className="mb-5 flex max-w-lg items-start gap-2" role="search">
        <TextField
          className="flex-1"
          label="참여자 이름 또는 이메일"
          placeholder="예: 김재학 또는 user1"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          error={tooShort ? '2자 이상 입력해 주세요' : null}
          hint="환불 문의가 오면 이름이나 이메일로 결제 이력을 찾아요"
        />
        <Button type="submit" size="lg" full={false} className="mt-[26px]" loading={query.isFetching}>
          검색
        </Button>
      </form>
      {keyword.length < 2 ? (
        <EmptyState title="검색어를 입력해 주세요" description="이름 또는 이메일의 일부(2자 이상)로 찾을 수 있어요" />
      ) : query.isPending ? (
        <Spinner />
      ) : query.isError ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title={`'${keyword}'의 결제 기록이 없어요`} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-gray-50 text-left text-xs text-gray-600">
              <tr>
                <th className="px-5 py-3 font-medium">시각</th>
                <th className="px-3 py-3 font-medium">참여자</th>
                <th className="px-3 py-3 font-medium">공구</th>
                <th className="px-3 py-3 font-medium">단계</th>
                <th className="px-3 py-3 font-medium">결과</th>
                <th className="px-3 py-3 font-medium">결제 수단</th>
                <th className="px-3 py-3 font-medium">결제대행사 응답</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const res = RESULT[r.result] ?? { label: r.result, tone: 'neutral' as Tone }
                return (
                  <tr key={`${r.participationId}-${r.jobType}-${r.at}-${i}`} className="border-t border-gray-100">
                    <td className="px-5 py-3 whitespace-nowrap tabular-nums">{formatShortSeconds(r.at)}</td>
                    <td className="px-3 py-3">
                      {r.accountName}
                      <span className="block text-xs text-gray-600">{r.accountEmail}</span>
                    </td>
                    <td className="px-3 py-3">{r.groupBuyName}</td>
                    <td className="px-3 py-3">{JOB[r.jobType] ?? r.jobType}</td>
                    <td className="px-3 py-3">
                      <Badge tone={res.tone}>{res.label}</Badge>
                    </td>
                    <td className="px-3 py-3">{r.methodCode ?? '-'}</td>
                    <td className="px-3 py-3">
                      {r.pgMessage ?? r.failCode ?? '-'}
                      {r.attempts > 1 && <span className="block text-xs text-gray-600">{r.attempts}회 시도</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
