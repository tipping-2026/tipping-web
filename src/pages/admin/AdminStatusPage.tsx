import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft } from 'lucide-react'
import { fetchAdminStatus, fetchGroupBuy, fetchParticipants } from '@/api/endpoints'
import type { AdminStatus, Participant } from '@/api/types'
import { Badge, EmptyState, ErrorState, ProgressBar, Spinner } from '@/components/ui'
import { errorMessage } from '@/lib/errors'
import { fieldLabel } from '@/lib/fields'
import { serverNowAt, useNow } from '@/lib/serverClock'
import { groupBuyStatusLabel, participationLabel } from '@/lib/status'
import { formatAgo, parseWall } from '@/lib/time'

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <p className="text-sm text-gray-600">{label}</p>
      <p className="mt-1 text-[28px] leading-8 font-bold tabular-nums">{value}</p>
      {sub && <p className="mt-1 text-xs text-gray-600">{sub}</p>}
    </div>
  )
}

/** 입력 항목별 집계(사이즈별 수량 등): 명단의 inputValues로 센다. */
function tally(participants: Participant[]): Array<{ key: string; counts: Array<[string, number]> }> {
  const byKey = new Map<string, Map<string, number>>()
  for (const p of participants) {
    for (const [k, v] of Object.entries(p.inputValues ?? {})) {
      if (!v) continue
      const m = byKey.get(k) ?? new Map<string, number>()
      m.set(v, (m.get(v) ?? 0) + 1)
      byKey.set(k, m)
    }
  }
  return [...byKey.entries()].map(([key, m]) => ({ key, counts: [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])) }))
}

function BatchProgress({ s, receivedAt }: { s: AdminStatus; receivedAt: number }) {
  const now = useNow(1000)
  const total = s.closingDone + s.closingLeft + s.closingRetrying
  const verb = s.result === 'FAILED' ? '환불(보류 해제)' : s.result === 'SUCCEEDED' ? '결제 확정' : '마감 처리'
  const updatedAgo = s.closingUpdatedAt
    ? Math.max(0, (serverNowAt(s.serverTime, receivedAt, now) - parseWall(s.closingUpdatedAt)) / 1000)
    : null
  const { label, tone } = groupBuyStatusLabel(s.groupBuyStatus)
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5" aria-label="마감 후 일괄 처리">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-base font-bold">마감 후 일괄 처리 · {verb}</h3>
        <Badge tone={tone}>{s.result === 'SUCCEEDED' ? '성사' : s.result === 'FAILED' ? '무산' : label}</Badge>
      </div>
      <ProgressBar value={s.closingDone} max={Math.max(total, 1)} label="일괄 처리 진행" />
      <p className="mt-3 text-sm text-gray-700">
        완료 {s.closingDone} · 남음 {s.closingLeft} · 재시도 중 {s.closingRetrying}
        {s.closingRetrying > 0 && ' — 결제대행사 응답이 늦어 자동으로 다시 시도하고 있어요'}
        {updatedAgo !== null && ` (마지막 갱신 ${formatAgo(updatedAgo)})`}
      </p>
      {total === 0 && <p className="mt-1 text-xs text-gray-600">아직 처리할 결제 작업이 없어요</p>}
    </section>
  )
}

/** A-04 공구 현황(모집 중) + A-05 마감 후 진행. 자동 새로고침. */
export function AdminStatusPage() {
  const id = Number(useParams().id)
  const status = useQuery({
    queryKey: ['admin-status', id],
    queryFn: () => fetchAdminStatus(id),
    enabled: Number.isFinite(id),
    // 마감 처리 중에는 3초, 그 밖에는 5초
    refetchInterval: (q) => (q.state.data?.groupBuyStatus === 'CLOSING' ? 3000 : 5000),
  })
  const participants = useQuery({
    queryKey: ['admin-participants', id],
    queryFn: () => fetchParticipants(id),
    enabled: Number.isFinite(id),
    refetchInterval: 5000,
  })
  const detail = useQuery({ queryKey: ['group-buy', id], queryFn: () => fetchGroupBuy(id), enabled: Number.isFinite(id) })

  const back = (
    <Link to="/admin" className="mb-3 inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
      <ChevronLeft className="size-4" aria-hidden />
      공구 관리
    </Link>
  )

  if (status.isPending) return <Spinner />
  if (status.isError) {
    return (
      <div>
        {back}
        <ErrorState message={errorMessage(status.error)} onRetry={() => status.refetch()} />
      </div>
    )
  }
  const s = status.data
  const list = participants.data ?? []
  const { label, tone } = groupBuyStatusLabel(s.groupBuyStatus)
  const held = list.filter((p) => p.status === 'PAYMENT_PENDING' || p.status === 'CONFIRMED').length
  const seated = list.filter((p) => p.status === 'SEATED').length
  const reached = s.joined >= s.targetCount
  const closing = s.groupBuyStatus === 'CLOSING' || s.groupBuyStatus === 'SUCCEEDED' || s.groupBuyStatus === 'FAILED'
  const keys = [...new Set(list.flatMap((p) => Object.keys(p.inputValues ?? {})))]
  const counts = tally(list)

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        {back}
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-bold">{detail.data?.summary.name ?? `공구 #${id}`}</h2>
          <Badge tone={tone}>{label}</Badge>
        </div>
        <p className="mt-1 text-xs text-gray-600">자동으로 새로고침돼요 (서버 시각 기준)</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="참여" value={`${s.joined}명`} sub={reached ? `목표 ${s.targetCount}명 달성` : `목표 ${s.targetCount}명까지 ${s.targetCount - s.joined}명`} />
        <Stat label="남은 자리" value={String(s.remaining)} sub={`정원 ${s.capacity}`} />
        <Stat label="대기" value={`${s.waiting}명`} />
        <Stat label="결제 보류" value={`${held}건`} sub={seated > 0 ? `결제 진행 대기 ${seated}명` : undefined} />
      </div>

      {closing && <BatchProgress s={s} receivedAt={status.dataUpdatedAt} />}

      {counts.length > 0 && (
        <section className="rounded-2xl border border-gray-200 bg-white p-5" aria-label="입력 항목별 집계">
          <h3 className="mb-2 text-base font-bold">입력 항목별 수량</h3>
          {counts.map((c) => (
            <p key={c.key} className="text-sm text-gray-700">
              <span className="font-medium">{fieldLabel(c.key)}</span> · {c.counts.map(([v, n]) => `${v} ${n}`).join(' · ')}
            </p>
          ))}
        </section>
      )}

      <section aria-label="참여자 명단">
        <h3 className="mb-2 text-base font-bold">참여자 명단 {participants.data ? `(${list.length})` : ''}</h3>
        {participants.isPending ? (
          <Spinner />
        ) : participants.isError ? (
          <ErrorState message={errorMessage(participants.error)} onRetry={() => participants.refetch()} />
        ) : list.length === 0 ? (
          <EmptyState title="아직 자리를 잡은 참여자가 없어요" />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-gray-50 text-left text-xs text-gray-600">
                <tr>
                  <th className="px-5 py-3 font-medium">이름</th>
                  <th className="px-3 py-3 font-medium">상태</th>
                  {keys.map((k) => (
                    <th key={k} className="px-3 py-3 font-medium">
                      {fieldLabel(k)}
                    </th>
                  ))}
                  <th className="px-3 py-3 font-medium">순번</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => {
                  const st = participationLabel({ status: p.status, refunded: false })
                  return (
                    <tr key={p.participationId} className="border-t border-gray-100">
                      <td className="px-5 py-3">{p.name}</td>
                      <td className="px-3 py-3">
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </td>
                      {keys.map((k) => (
                        <td key={k} className="px-3 py-3">
                          {p.inputValues?.[k] ?? '-'}
                        </td>
                      ))}
                      <td className="px-3 py-3 tabular-nums">{p.queueNo}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
