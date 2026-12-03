import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react'
import { fetchParticipation, fetchPaymentResult } from '@/api/endpoints'
import type { PaymentResult } from '@/api/types'
import { Button, ErrorState, Spinner } from '@/components/ui'
import { StickyCta } from '@/layouts/UserLayouts'
import { errorMessage } from '@/lib/errors'

function isSettled(r: PaymentResult | undefined): boolean {
  return r?.phase === 'HELD' || r?.phase === 'FAILED' || r?.phase === 'EXPIRED'
}

/**
 * U-11 결제 결과. 결제창(PG)이 돌려보내는 주소(/payments/return?participationId=…&result=…)이기도 하다.
 * 쿼리의 result는 안내용이라 믿지 않는다 — 서버의 payment-result를 폴링해서 보여 준다(pg-contract 5.2).
 */
export function PaymentResultPage() {
  const params = useParams()
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const pid = Number(params.id ?? search.get('participationId'))

  const result = useQuery({
    queryKey: ['payment-result', pid],
    queryFn: () => fetchPaymentResult(pid),
    enabled: Number.isFinite(pid),
    retry: false,
    // 결과가 정해질 때까지 1초마다. 확인 지연(DELAYED)은 복구되면 저절로 바뀌므로 조금 느리게 계속 본다.
    refetchInterval: (q) => (isSettled(q.state.data) ? false : q.state.data?.phase === 'DELAYED' ? 3000 : 1000),
  })
  const participation = useQuery({ queryKey: ['participation', pid], queryFn: () => fetchParticipation(pid), enabled: Number.isFinite(pid) })
  const groupBuyId = participation.data?.groupBuyId

  if (!Number.isFinite(pid)) return <ErrorState title="잘못된 주소예요" />
  if (result.isPending) return <Spinner label="결제 결과를 확인하는 중" />
  if (result.isError) return <ErrorState title="결제 결과를 불러오지 못했어요" message={errorMessage(result.error)} onRetry={() => result.refetch()} />

  const r = result.data
  let icon = <Clock className="size-16 text-primary-600" aria-hidden />
  let title = '결제를 확인하고 있어요'
  let body = '잠시만 기다려 주세요. 결과가 나오면 이 화면이 바뀌어요. 다시 결제하지 마세요.'
  let tone: 'wait' | 'ok' | 'fail' = 'wait'

  switch (r.phase) {
    case 'AWAITING_WINDOW':
    case 'CONFIRMING':
      body = r.message || '결제대행사 응답을 기다리고 있어요. 10초 안에 결과를 알려 드릴게요. 다시 결제하지 마세요. 돈이 두 번 빠져나가는 일은 없어요.'
      break
    case 'DELAYED':
      title = '확인이 늦어지고 있어요'
      body = r.message || '결제대행사 확인이 지연되고 있어요. 다시 결제하지 마세요. 자리는 그대로 잡혀 있고, 확인되면 저절로 정리돼요.'
      break
    case 'HELD':
      tone = 'ok'
      icon = <CheckCircle2 className="size-16 text-primary-600" aria-hidden />
      title = '참여가 확정됐어요'
      body =
        r.message ||
        (r.confirmedOrder ? `${r.capacity}명 중 ${r.confirmedOrder}번째 참여예요. ` : '') +
          '마감 때 목표 인원을 넘으면 결제가 확정되고, 못 넘으면 자동으로 취소돼요.'
      break
    case 'FAILED':
    case 'EXPIRED':
      tone = 'fail'
      icon = <AlertCircle className="size-16 text-danger-600" aria-hidden />
      title = r.phase === 'EXPIRED' ? '결제 시간이 지났어요' : '결제가 되지 않았어요'
      body = `${r.message ? `${r.message} ` : ''}잡았던 자리는 다음 대기자에게 넘어갔어요. 돈은 빠져나가지 않았어요.`
      break
  }

  return (
    <>
      <div className="flex flex-1 flex-col items-center px-6 pt-32 text-center" aria-live="polite">
        {icon}
        <h1 className="mt-6 text-2xl font-bold">{title}</h1>
        <p className="mt-3 max-w-sm text-base text-gray-700">{body}</p>
        {tone === 'wait' && <p className="mt-4 text-xs text-gray-600">자동으로 새로고침돼요</p>}
        {tone === 'fail' && <p className="mt-2 text-xs text-gray-600">다시 하려면 공구 상세에서 새로 참여해 주세요</p>}
      </div>
      <StickyCta>
        {tone === 'ok' && (
          <>
            <Button onClick={() => navigate('/my')}>내 참여 내역 보기</Button>
            <Button variant="outline" onClick={() => navigate('/')}>
              홈으로
            </Button>
          </>
        )}
        {tone === 'fail' && (
          <>
            {groupBuyId && <Button onClick={() => navigate(`/group-buys/${groupBuyId}`)}>공구 다시 보기</Button>}
            <Button variant="outline" onClick={() => navigate('/')}>
              홈으로
            </Button>
          </>
        )}
        {tone === 'wait' && (
          <Button variant="outline" onClick={() => navigate('/my')}>
            내 참여 내역으로
          </Button>
        )}
      </StickyCta>
    </>
  )
}
