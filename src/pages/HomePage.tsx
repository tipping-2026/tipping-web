import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { fetchGroupBuys } from '@/api/endpoints'
import { GroupBuyCard } from '@/components/GroupBuyCard'
import { Chip, EmptyState, ErrorState, SkeletonRows } from '@/components/ui'
import { useUnreadCount } from '@/hooks/useNotifications'
import { useAuth } from '@/auth/AuthContext'
import { errorMessage } from '@/lib/errors'
import { tabOf } from '@/lib/status'
import { serverNowAt } from '@/lib/serverClock'
import { parseWall } from '@/lib/time'
import type { ListTab } from '@/lib/status'

const TABS: Array<{ key: ListTab; label: string; empty: string; emptyDesc: string }> = [
  { key: 'OPEN', label: '모집 중', empty: '지금 모집 중인 공동구매가 없어요', emptyDesc: '모집 예정 탭에서 곧 열리는 공구를 확인해 보세요' },
  { key: 'SCHEDULED', label: '모집 예정', empty: '모집 예정인 공동구매가 없어요', emptyDesc: '새 공구가 등록되면 여기에 나타나요' },
  { key: 'ENDED', label: '마감', empty: '마감된 공동구매가 없어요', emptyDesc: '' },
]

export function HomePage() {
  const [tab, setTab] = useState<ListTab>('OPEN')
  const { token } = useAuth()
  const unread = useUnreadCount()
  const query = useQuery({
    queryKey: ['group-buys', 'all'],
    queryFn: () => fetchGroupBuys(),
    refetchInterval: ({ state }) => {
      const now = Date.now()
      const untilNextOpen = (state.data ?? []).reduce((interval, item) => {
        if (item.status !== 'SCHEDULED' || !item.serverTime) return interval
        const remaining = parseWall(item.openAt) - serverNowAt(item.serverTime, state.dataUpdatedAt, now)
        return Number.isFinite(remaining) ? Math.min(interval, Math.max(1000, remaining)) : interval
      }, 15_000)
      return untilNextOpen
    },
  })

  const items = query.data ?? []
  const counts: Record<ListTab, number> = {
    OPEN: items.filter((i) => tabOf(i.status) === 'OPEN').length,
    SCHEDULED: items.filter((i) => tabOf(i.status) === 'SCHEDULED').length,
    ENDED: items.filter((i) => tabOf(i.status) === 'ENDED').length,
  }
  const current = TABS.find((t) => t.key === tab)!
  const visible = items.filter((i) => tabOf(i.status) === tab)

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-gray-100 bg-white pr-2 pl-4">
        <h1 className="text-xl font-bold text-primary-600">티핑</h1>
        <div className="flex items-center">
          {!token && (
            <Link to="/login" className="mr-2 rounded-lg px-3 py-2 text-sm font-bold text-primary-700 hover:bg-primary-50">
              로그인
            </Link>
          )}
          <Link to="/notifications" aria-label="알림" className="relative flex size-11 items-center justify-center rounded-full hover:bg-gray-100">
            <Bell className="size-6" />
            {unread > 0 && <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-danger-600" aria-hidden />}
          </Link>
        </div>
      </header>
      <div className="flex gap-2 overflow-x-auto px-4 py-3" role="tablist" aria-label="공구 상태">
        {TABS.map((t) => (
          <Chip key={t.key} role="tab" aria-selected={tab === t.key} selected={tab === t.key} onClick={() => setTab(t.key)}>
            {t.label} {query.data ? counts[t.key] : ''}
          </Chip>
        ))}
      </div>
      {query.isPending ? (
        <SkeletonRows />
      ) : query.isError ? (
        <ErrorState
          title="목록을 불러오지 못했어요"
          message={errorMessage(query.error) || '인터넷 연결을 확인하고 다시 시도해 주세요'}
          onRetry={() => query.refetch()}
        />
      ) : visible.length === 0 ? (
        <EmptyState title={current.empty} description={current.emptyDesc} />
      ) : (
        <div>
          {visible.map((g) => (
            <GroupBuyCard key={g.id} item={g} />
          ))}
        </div>
      )}
    </>
  )
}
