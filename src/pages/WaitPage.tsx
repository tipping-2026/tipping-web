import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { fetchPosition, leaveQueue } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { useToast } from '@/components/Toast'
import { Button, Dialog, EmptyState, ErrorState, ProgressBar, Spinner } from '@/components/ui'
import { StickyCta, TopBar } from '@/layouts/UserLayouts'
import { errorMessage } from '@/lib/errors'
import { useNow } from '@/lib/serverClock'
import { formatAgo } from '@/lib/time'

function waitText(seconds: number): string {
  if (seconds < 0) return '예상 대기 시간 계산 중'
  if (seconds < 60) return '예상 대기 1분 이내'
  return `예상 대기 약 ${Math.ceil(seconds / 60)}분`
}

/** U-07 대기 화면: 1.5초 폴링. 새로고침해도 서버 상태로 순번을 복원한다. 자리를 받으면 결제 화면으로 넘어간다. */
export function WaitPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [maxAhead, setMaxAhead] = useState(0)

  const position = useQuery({
    queryKey: ['position', id],
    queryFn: () => fetchPosition(id),
    refetchInterval: 1500,
    retry: false,
  })
  const pos = position.data
  const now = useNow(1000)

  // 자리를 받으면(SEATED) 결제 화면으로
  useEffect(() => {
    if (!pos?.participationId) return
    if (pos.status === 'SEATED') navigate(`/participations/${pos.participationId}/pay`, { replace: true })
    else if (pos.status === 'PAYMENT_PENDING' || pos.status === 'CONFIRMED') {
      navigate(`/payments/return?participationId=${pos.participationId}`, { replace: true })
    }
  }, [pos?.participationId, pos?.status, navigate])

  const leave = useMutation({
    mutationFn: () => leaveQueue(id),
    onSuccess: () => {
      toast.show('대기에서 나갔어요')
      queryClient.removeQueries({ queryKey: ['position', id] })
      navigate(`/group-buys/${id}`, { replace: true })
    },
    onError: (e) => {
      setConfirmOpen(false)
      toast.show(errorMessage(e))
      // 이미 자리를 받았다면(P002) 다음 폴링에서 결제 화면으로 넘어간다.
      queryClient.invalidateQueries({ queryKey: ['position', id] })
    },
  })

  if (pos && pos.aheadCount > maxAhead) setMaxAhead(pos.aheadCount)

  if (position.isPending) {
    return (
      <>
        <TopBar title="대기 중" backTo={`/group-buys/${id}`} />
        <Spinner />
      </>
    )
  }
  if (position.isError) {
    const notInQueue = position.error instanceof ApiError && position.error.code === 'P005'
    return (
      <>
        <TopBar title="대기 중" backTo={`/group-buys/${id}`} />
        {notInQueue ? (
          <EmptyState
            title="대기열에 없어요"
            description="이미 나갔거나 참여한 적이 없어요"
            action={<Button size="md" full={false} onClick={() => navigate(`/group-buys/${id}`)}>공구 상세로</Button>}
          />
        ) : (
          <ErrorState message={errorMessage(position.error)} onRetry={() => position.refetch()} />
        )}
      </>
    )
  }

  const data = position.data
  const ended = data.status !== 'WAITING' && data.status !== 'SEATED'
  const closed = data.groupBuyStatus !== 'OPEN'
  const ago = Math.max(0, (now - position.dataUpdatedAt) / 1000)
  const progressMax = Math.max(maxAhead, 1)

  return (
    <>
      <TopBar title="대기 중" backTo={`/group-buys/${id}`} />
      <div className="flex-1 space-y-4 px-4 pt-8">
        {ended ? (
          <EmptyState
            title="참여가 끝났어요"
            description="이 공구에서 더 진행할 수 있는 단계가 없어요. 내 참여 내역에서 확인해 보세요"
            action={<Button size="md" full={false} onClick={() => navigate('/my')}>내 참여 내역</Button>}
          />
        ) : (
          <>
            <div className="rounded-2xl bg-primary-50 px-4 py-7 text-center" aria-live="polite">
              <p className="text-sm text-gray-700">내 대기 순번</p>
              <p className="mt-1 text-5xl font-bold text-primary-700 tabular-nums">{data.queueNo}번</p>
              <p className="mt-3 text-base text-gray-900">
                앞에 {data.aheadCount}명 · {waitText(data.estimatedWaitSeconds)}
              </p>
              <div className="mx-auto mt-4 max-w-[280px]">
                <ProgressBar value={progressMax - data.aheadCount} max={progressMax} label="내 차례까지 진행" />
              </div>
              <p className="mt-3 inline-flex items-center gap-1 text-xs text-gray-600">
                <RefreshCw className="size-3.5" aria-hidden />
                {formatAgo(ago)} 갱신됨 · 자동으로 바뀌어요
              </p>
            </div>
            {closed ? (
              <div className="rounded-xl bg-warning-100 p-4 text-sm text-warning-700">
                모집이 끝났어요. 남은 자리가 없으면 참여가 이어지지 않을 수 있어요.
              </div>
            ) : data.remainingSeats === 0 ? (
              <div className="rounded-xl bg-warning-100 p-4 text-sm text-warning-700">
                정원 마감 상태예요. 앞사람이 자리를 돌려주면 순서대로 자리가 잡혀요.
              </div>
            ) : null}
            <div className="space-y-2 rounded-xl bg-gray-50 p-4 text-sm">
              <p className="font-medium">차례가 오면 자리가 잡히고 결제 화면으로 넘어가요</p>
              <p className="text-gray-600">
                앞사람이 결제를 포기하면 순번이 앞당겨져요. 새로고침하거나 앱을 다시 열어도 순번은 그대로예요.
              </p>
            </div>
          </>
        )}
      </div>
      {!ended && (
        <StickyCta>
          <Button variant="outline" onClick={() => setConfirmOpen(true)}>
            대기 나가기
          </Button>
        </StickyCta>
      )}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} title="대기를 그만둘까요?">
        <p className="mb-5 text-sm text-gray-700">지금 나가면 {data.queueNo}번 순번이 사라지고 다시 참여하면 맨 뒤로 가요.</p>
        <div className="flex gap-2">
          <Button variant="outline" size="md" onClick={() => setConfirmOpen(false)}>
            계속 기다리기
          </Button>
          <Button variant="danger" size="md" loading={leave.isPending} onClick={() => leave.mutate()}>
            나가기
          </Button>
        </div>
      </Dialog>
    </>
  )
}
