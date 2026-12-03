import { Link } from 'react-router-dom'
import { Package } from 'lucide-react'
import type { GroupBuySummary } from '@/api/types'
import { formatShort, formatWon } from '@/lib/time'
import { groupBuyStatusLabel } from '@/lib/status'
import { Badge, ProgressBar } from './ui'

/** 목록 카드. 순서는 모든 화면에서 같다: 참여 / 목표 / 정원. */
export function GroupBuyCard({ item }: { item: GroupBuySummary }) {
  const { label, tone } = groupBuyStatusLabel(item.status)
  const reached = item.joinedCount >= item.targetCount
  const timeText = item.status === 'SCHEDULED' ? `${formatShort(item.openAt)} 오픈` : `${formatShort(item.closeAt)} 마감`
  return (
    <Link
      to={`/group-buys/${item.id}`}
      className="flex gap-4 border-b border-gray-200 bg-white px-4 py-4 hover:bg-gray-50"
    >
      <div className="flex size-[72px] shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
        <Package className="size-9" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <Badge tone={tone}>{label}</Badge>
        <p className="mt-1 truncate text-base text-gray-900">{item.name}</p>
        <p className="truncate text-xs text-gray-600">
          {item.itemTypeName} · {timeText}
        </p>
        <p className="mt-0.5 text-base font-bold">{formatWon(item.price)}</p>
        <div className="mt-1 flex items-center gap-2">
          <div className="flex-1">
            <ProgressBar value={item.joinedCount} max={item.capacity} label="참여 인원" />
          </div>
          <span className="shrink-0 text-xs text-gray-600">
            {item.joinedCount}/{item.capacity}명{reached ? ' · 목표 달성' : ` · 목표 ${item.targetCount}명`}
          </span>
        </div>
      </div>
    </Link>
  )
}
