import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { fetchAdminGroupBuys } from '@/api/endpoints'
import type { AdminGroupBuy, GroupBuyStatus } from '@/api/types'
import { Badge, Button, Chip, EmptyState, ErrorState, Spinner } from '@/components/ui'
import { errorMessage } from '@/lib/errors'
import { groupBuyStatusLabel } from '@/lib/status'
import { formatShort } from '@/lib/time'

const FILTERS: Array<{ key: GroupBuyStatus | 'ALL'; label: string }> = [
  { key: 'ALL', label: '전체' },
  { key: 'SCHEDULED', label: '모집 예정' },
  { key: 'OPEN', label: '모집 중' },
  { key: 'CLOSING', label: '마감 처리 중' },
  { key: 'SUCCEEDED', label: '성사' },
  { key: 'FAILED', label: '무산' },
]

function resultText(g: AdminGroupBuy): string {
  if (g.result === 'SUCCEEDED') return '성사 (목표 달성)'
  if (g.result === 'FAILED') return '무산 (목표 미달)'
  if (g.status === 'CLOSING') return '마감 처리 중'
  return g.joinedCount >= g.targetCount ? '목표 달성' : `목표까지 ${g.targetCount - g.joinedCount}명`
}

/** A-01 공구 관리 목록 */
export function AdminListPage() {
  const [filter, setFilter] = useState<GroupBuyStatus | 'ALL'>('ALL')
  const query = useQuery({
    queryKey: ['admin-group-buys'],
    queryFn: () => fetchAdminGroupBuys(),
    refetchInterval: 10_000,
  })
  const all = query.data ?? []
  const rows = filter === 'ALL' ? all : all.filter((g) => g.status === filter)

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-2xl font-bold">공구 관리</h2>
        <Link to="/admin/new">
          <Button size="md" full={false}>
            <Plus className="size-4" aria-hidden />새 공구 등록
          </Button>
        </Link>
      </div>
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="상태 필터">
        {FILTERS.map((f) => (
          <Chip key={f.key} role="tab" aria-selected={filter === f.key} selected={filter === f.key} onClick={() => setFilter(f.key)}>
            {f.label} {f.key === 'ALL' ? all.length : all.filter((g) => g.status === f.key).length}
          </Chip>
        ))}
      </div>
      {query.isPending ? (
        <Spinner />
      ) : query.isError ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title="해당 상태의 공구가 없어요" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-gray-50 text-left text-xs text-gray-600">
              <tr>
                <th className="px-5 py-3 font-medium">공구</th>
                <th className="px-3 py-3 font-medium">상태</th>
                <th className="px-3 py-3 font-medium">참여 / 목표 / 정원</th>
                <th className="px-3 py-3 font-medium">마감</th>
                <th className="px-3 py-3 font-medium">결과</th>
                <th className="px-3 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((g) => {
                const { label, tone } = groupBuyStatusLabel(g.status)
                return (
                  <tr key={g.id} className="border-t border-gray-100">
                    <td className="px-5 py-3.5">
                      <span className="font-medium">{g.name}</span>
                      <span className="block text-xs text-gray-600">{g.itemTypeName}</span>
                    </td>
                    <td className="px-3 py-3.5">
                      <Badge tone={tone}>{label}</Badge>
                    </td>
                    <td className="px-3 py-3.5 tabular-nums">
                      {g.joinedCount} / {g.targetCount} / {g.capacity}
                    </td>
                    <td className="px-3 py-3.5 tabular-nums">{formatShort(g.closeAt)}</td>
                    <td className="px-3 py-3.5">{resultText(g)}</td>
                    <td className="px-3 py-3.5 text-right">
                      <Link to={`/admin/group-buys/${g.id}`}>
                        <Button variant="outline" size="md" full={false} className="h-9">
                          현황
                        </Button>
                      </Link>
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
