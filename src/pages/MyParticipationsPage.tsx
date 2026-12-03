import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle } from 'lucide-react'
import { useState } from 'react'
import { cancelParticipation, fetchMyParticipations, fetchParticipation } from '@/api/endpoints'
import type { ParticipationDetail } from '@/api/types'
import { useToast } from '@/components/Toast'
import { Badge, BottomSheet, Button, EmptyState, ErrorState, InfoRow, Panel, SkeletonRows, Spinner } from '@/components/ui'
import { StickyCta, TopBar } from '@/layouts/UserLayouts'
import { errorMessage } from '@/lib/errors'
import { summarizeValues, fieldLabel } from '@/lib/fields'
import { participationLabel, participationNote } from '@/lib/status'
import { formatShort, formatWon } from '@/lib/time'

function useCancel(onDone?: () => void) {
  const toast = useToast()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (pid: number) => cancelParticipation(pid),
    onSuccess: () => {
      toast.show('참여를 취소했어요. 결제 보류가 풀려요')
      queryClient.invalidateQueries({ queryKey: ['my-participations'] })
      queryClient.invalidateQueries({ queryKey: ['participation'] })
      onDone?.()
    },
    onError: (e) => {
      toast.show(errorMessage(e))
      queryClient.invalidateQueries({ queryKey: ['my-participations'] })
      queryClient.invalidateQueries({ queryKey: ['participation'] })
      onDone?.()
    },
  })
}

function CancelSheet({ item, onClose, cancel }: { item: ParticipationDetail | null; onClose: () => void; cancel: ReturnType<typeof useCancel> }) {
  return (
    <BottomSheet open={!!item} onClose={onClose} title="참여를 취소할까요?">
      {item && (
        <>
          <ul className="mb-5 space-y-2 rounded-xl bg-gray-50 p-4 text-sm">
            <li className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0 text-gray-600" aria-hidden />
              {item.methodName ?? '결제'} 보류 {formatWon(item.amount)}이 바로 풀려요
            </li>
            <li className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0 text-gray-600" aria-hidden />내 자리는 다음 대기자에게 넘어가요
            </li>
            <li className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0 text-gray-600" aria-hidden />다시 참여하면 새 순번을 받아요
            </li>
          </ul>
          <div className="space-y-2">
            <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate(item.participationId)}>
              참여 취소하기
            </Button>
            <Button variant="outline" onClick={onClose}>
              유지하기
            </Button>
          </div>
        </>
      )}
    </BottomSheet>
  )
}

/** U-12 내 참여 내역 + U-13 참여 취소 */
export function MyParticipationsPage() {
  const navigate = useNavigate()
  const [target, setTarget] = useState<ParticipationDetail | null>(null)
  const cancel = useCancel(() => setTarget(null))
  const query = useQuery({ queryKey: ['my-participations'], queryFn: fetchMyParticipations, refetchInterval: 5000 })

  const items = [...(query.data ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center border-b border-gray-100 bg-white px-4">
        <h1 className="text-xl font-bold">내 참여</h1>
      </header>
      {query.isPending ? (
        <SkeletonRows />
      ) : query.isError ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="아직 참여한 공동구매가 없어요"
          description="모집 중인 공구에서 참여해 보세요"
          action={
            <Button size="md" full={false} onClick={() => navigate('/')}>
              공구 둘러보기
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3 p-4">
          {items.map((p) => {
            const { label, tone } = participationLabel(p)
            const values = summarizeValues(p.inputValues)
            return (
              <li key={p.participationId}>
                <Panel>
                  <Link to={`/my/${p.participationId}`} className="block">
                    <Badge tone={tone}>{label}</Badge>
                    <p className="mt-2 text-base font-medium">{p.groupBuyName}</p>
                    <p className="mt-1 text-sm text-gray-700">
                      {[p.amount ? formatWon(p.amount) : null, p.methodName, values].filter(Boolean).join(' · ') || '결제 전'}
                    </p>
                    <p className="mt-1 text-xs text-gray-600">{participationNote(p)}</p>
                  </Link>
                  <div className="mt-3 flex gap-2">
                    {p.status === 'SEATED' && (
                      <Button size="md" full={false} onClick={() => navigate(`/participations/${p.participationId}/pay`)}>
                        결제하러 가기
                      </Button>
                    )}
                    {p.canCancel && (
                      <Button size="md" full={false} variant="outline" onClick={() => setTarget(p)}>
                        참여 취소
                      </Button>
                    )}
                  </div>
                </Panel>
              </li>
            )
          })}
        </ul>
      )}
      <CancelSheet item={target} onClose={() => setTarget(null)} cancel={cancel} />
    </>
  )
}

/** U-12 한 건 상세 */
export function ParticipationDetailPage() {
  const pid = Number(useParams().id)
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const cancel = useCancel(() => setOpen(false))
  const query = useQuery({
    queryKey: ['participation', pid],
    queryFn: () => fetchParticipation(pid),
    enabled: Number.isFinite(pid),
    retry: false,
    refetchInterval: 5000,
  })

  if (query.isPending) {
    return (
      <>
        <TopBar title="참여 상세" backTo="/my" />
        <Spinner />
      </>
    )
  }
  if (query.isError) {
    return (
      <>
        <TopBar title="참여 상세" backTo="/my" />
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      </>
    )
  }
  const p = query.data
  const { label, tone } = participationLabel(p)

  return (
    <>
      <TopBar title="참여 상세" backTo="/my" />
      <div className="flex-1 space-y-4 px-4 pt-5">
        <div>
          <Badge tone={tone}>{label}</Badge>
          <h2 className="mt-2 text-xl font-bold">{p.groupBuyName}</h2>
          <p className="mt-1 text-sm text-gray-700">{participationNote(p)}</p>
        </div>
        <div className="rounded-xl bg-gray-50 p-4">
          <InfoRow label="결제 금액" value={formatWon(p.amount)} />
          <InfoRow label="결제 수단" value={p.methodName ?? '-'} />
          <InfoRow label="대기 순번" value={`${p.queueNo}번`} />
          {p.confirmedOrder ? <InfoRow label="참여 확정 순서" value={`${p.capacity}명 중 ${p.confirmedOrder}번째`} /> : null}
          {Object.entries(p.inputValues ?? {}).map(([k, v]) => (
            <InfoRow key={k} label={fieldLabel(k)} value={v} />
          ))}
          {p.status === 'SEATED' && p.payDeadline && <InfoRow label="결제 기한" value={formatShort(p.payDeadline)} />}
          {p.closeAt && <InfoRow label="공구 마감" value={formatShort(p.closeAt)} />}
          <InfoRow label="마지막 변경" value={formatShort(p.updatedAt)} />
        </div>
        <Link to={`/group-buys/${p.groupBuyId}`} className="block text-sm font-bold text-primary-700 underline">
          공구 상세 보기
        </Link>
      </div>
      {(p.status === 'SEATED' || p.canCancel) && (
        <StickyCta>
          {p.status === 'SEATED' && <Button onClick={() => navigate(`/participations/${pid}/pay`)}>결제하러 가기</Button>}
          {p.canCancel && (
            <Button variant="outline" onClick={() => setOpen(true)}>
              참여 취소
            </Button>
          )}
        </StickyCta>
      )}
      <CancelSheet item={open ? p : null} onClose={() => setOpen(false)} cancel={cancel} />
    </>
  )
}
