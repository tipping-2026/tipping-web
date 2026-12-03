import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock } from 'lucide-react'
import {
  fetchGroupBuy,
  fetchItemTypes,
  fetchParticipation,
  fetchPaymentMethods,
  fetchPosition,
  giveUpPayment,
  requestPayment,
} from '@/api/endpoints'
import type { InputField } from '@/api/types'
import { PaymentForm } from '@/components/PaymentForm'
import { useToast } from '@/components/Toast'
import { Button, Dialog, EmptyState, ErrorState, Spinner } from '@/components/ui'
import { TopBar } from '@/layouts/UserLayouts'
import { errorCode, errorMessage } from '@/lib/errors'
import { useServerNow } from '@/lib/serverClock'
import { formatMinutes, parseWall } from '@/lib/time'

/** U-09 결제 화면 + U-10 결제 포기 */
export function PayPage() {
  const pid = Number(useParams().id)
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [giveUpOpen, setGiveUpOpen] = useState(false)
  const [blocked, setBlocked] = useState<string | null>(null)

  const participation = useQuery({ queryKey: ['participation', pid], queryFn: () => fetchParticipation(pid), retry: false })
  const groupBuyId = participation.data?.groupBuyId

  // 결제 기한·PG 장애 여부·서버 시각: 2초마다 서버 값으로 갱신(10분 제한은 PG 장애 때 멈춘다)
  const position = useQuery({
    queryKey: ['position', groupBuyId],
    queryFn: () => fetchPosition(groupBuyId!),
    enabled: !!groupBuyId,
    refetchInterval: 2000,
    retry: false,
  })
  const detail = useQuery({
    queryKey: ['group-buy', groupBuyId],
    queryFn: () => fetchGroupBuy(groupBuyId!),
    enabled: !!groupBuyId,
  })
  const methods = useQuery({ queryKey: ['payment-methods'], queryFn: fetchPaymentMethods, staleTime: 60_000 })
  const itemTypes = useQuery({ queryKey: ['item-types'], queryFn: fetchItemTypes, staleTime: 60_000 })

  const status = participation.data?.status
  const pos = position.data
  const serverNow = useServerNow(pos?.serverTime, position.dataUpdatedAt)
  const msLeft = pos?.payDeadline && serverNow !== null ? parseWall(pos.payDeadline) - serverNow : null

  // 이미 결제가 보류됐거나 끝났으면 결과 화면으로
  useEffect(() => {
    if (status === 'PAYMENT_PENDING' || status === 'CONFIRMED') {
      navigate(`/payments/return?participationId=${pid}`, { replace: true })
    }
  }, [status, pid, navigate])

  const pay = useMutation({
    mutationFn: (v: { methodCode: string; inputValues: Record<string, string> }) => requestPayment(pid, v),
    // 결제창(PG)으로 브라우저 전체를 이동한다. 결과는 PG가 서버로 알리고, 돌아오면 결과 화면이 조회한다.
    onSuccess: (res) => window.location.assign(res.paymentWindowUrl),
    onError: (e) => {
      const code = errorCode(e)
      if (code === 'Y001') {
        setBlocked('결제가 잠시 중단됐어요. 결제 제한 시간도 멈춰 있으니 조금 뒤에 다시 시도해 주세요')
        queryClient.invalidateQueries({ queryKey: ['position', groupBuyId] })
      } else if (code === 'Y004') {
        toast.show(errorMessage(e))
        navigate(`/payments/return?participationId=${pid}`, { replace: true })
      } else if (code === 'Y002' || code === 'Y003') {
        toast.show(errorMessage(e))
        queryClient.invalidateQueries({ queryKey: ['participation', pid] })
      } else {
        toast.show(errorMessage(e))
      }
    },
  })

  const giveUp = useMutation({
    mutationFn: () => giveUpPayment(pid),
    onSuccess: () => {
      toast.show('자리를 돌려줬어요. 돈은 빠져나가지 않았어요')
      queryClient.invalidateQueries({ queryKey: ['my-participations'] })
      navigate(groupBuyId ? `/group-buys/${groupBuyId}` : '/', { replace: true })
    },
    onError: (e) => {
      setGiveUpOpen(false)
      toast.show(errorMessage(e))
      queryClient.invalidateQueries({ queryKey: ['participation', pid] })
    },
  })

  if (!Number.isFinite(pid)) return <ErrorState title="잘못된 주소예요" />
  if (participation.isPending || (groupBuyId && (detail.isPending || position.isPending))) {
    return (
      <>
        <TopBar title="결제" backTo="/my" />
        <Spinner />
      </>
    )
  }
  if (participation.isError) {
    return (
      <>
        <TopBar title="결제" backTo="/my" />
        <ErrorState message={errorMessage(participation.error)} onRetry={() => participation.refetch()} />
      </>
    )
  }
  const p = participation.data
  if (p.status !== 'SEATED') {
    return (
      <>
        <TopBar title="결제" backTo="/my" />
        <EmptyState
          title={p.status === 'FAILED' ? '결제 시간이 지나 자리가 넘어갔어요' : '결제할 수 있는 상태가 아니에요'}
          description="내 참여 내역에서 상태를 확인해 주세요. 돈은 빠져나가지 않았어요"
          action={
            <Button size="md" full={false} onClick={() => navigate('/my')}>
              내 참여 내역
            </Button>
          }
        />
      </>
    )
  }
  if (detail.isError || methods.isError || itemTypes.isError) {
    return (
      <>
        <TopBar title="결제" backTo="/my" />
        <ErrorState
          message={errorMessage(detail.error ?? methods.error ?? itemTypes.error)}
          onRetry={() => {
            detail.refetch()
            methods.refetch()
            itemTypes.refetch()
          }}
        />
      </>
    )
  }
  if (!detail.data || !methods.data || !itemTypes.data) {
    return (
      <>
        <TopBar title="결제" backTo="/my" />
        <Spinner />
      </>
    )
  }

  const summary = detail.data.summary
  // 입력 항목: 물품 종류(/api/item-types) 기준의 "참여자가 입력하는" 항목. 목록에 없으면 공구 상세의 것을 쓴다.
  const typeFields: InputField[] = itemTypes.data.find((t) => t.code === summary.itemTypeCode)?.inputFields ?? detail.data.inputFields
  const fields = typeFields.filter((f) => f.inputBy === 'PARTICIPANT')

  const paused = !!pos?.payPaused
  const expired = msLeft !== null && msLeft <= 0
  const blockedReason = paused
    ? '결제가 잠시 중단됐어요. 결제 제한 시간도 멈춰 있어요. 다시 열리면 이 화면에서 바로 결제할 수 있어요'
    : expired
      ? '결제 시간이 지났어요. 곧 자리가 다음 대기자에게 넘어가요'
      : blocked

  return (
    <>
      <TopBar title="결제" backTo="/my" />
      <div
        className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium ${paused ? 'bg-warning-100 text-warning-700' : 'bg-primary-50 text-primary-700'}`}
        role="timer"
        aria-label="결제 남은 시간"
      >
        <Clock className="size-[18px] shrink-0" aria-hidden />
        {paused ? (
          '결제가 잠시 중단돼 제한 시간이 멈췄어요'
        ) : msLeft === null ? (
          '자리를 잡았어요! 결제 시간을 확인하는 중이에요'
        ) : (
          <span>
            자리를 잡았어요! <b className="tabular-nums">{formatMinutes(msLeft)}</b> 안에 결제해 주세요
            <span className="ml-1 text-xs font-normal text-gray-600">(서버 시각 기준)</span>
          </span>
        )}
      </div>
      <PaymentForm
        title={summary.name}
        amount={summary.price}
        methods={methods.data}
        fields={fields}
        blockedReason={blockedReason}
        submitting={pay.isPending}
        onSubmit={(v) => {
          setBlocked(null)
          pay.mutate(v)
        }}
        footer={
          <button
            type="button"
            onClick={() => setGiveUpOpen(true)}
            className="block w-full py-2 text-center text-sm text-gray-600 underline"
          >
            결제하지 않고 자리 돌려주기
          </button>
        }
      />
      <Dialog open={giveUpOpen} onClose={() => setGiveUpOpen(false)} title="자리를 돌려줄까요?">
        <p className="mb-5 text-sm text-gray-700">자리가 바로 다음 대기자에게 넘어가요. 돈은 빠져나가지 않아요. 다시 참여하면 새 순번을 받아요.</p>
        <div className="flex gap-2">
          <Button variant="outline" size="md" onClick={() => setGiveUpOpen(false)}>
            계속 결제하기
          </Button>
          <Button variant="danger" size="md" loading={giveUp.isPending} onClick={() => giveUp.mutate()}>
            자리 돌려주기
          </Button>
        </div>
      </Dialog>
    </>
  )
}
