import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Bell, CheckCircle2, Clock, CreditCard } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchNotifications, readAllNotifications, readNotification } from '@/api/endpoints'
import type { Notification } from '@/api/types'
import { useToast } from '@/components/Toast'
import { EmptyState, ErrorState, SkeletonRows } from '@/components/ui'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/cn'
import { formatRelative, kstNowWall } from '@/lib/time'

const TYPES: Record<string, { title: string; icon: ReactNode }> = {
  OPEN_SOON: { title: '1분 뒤 오픈해요', icon: <Clock className="size-[22px] text-primary-600" /> },
  OPEN: { title: '공동구매가 열렸어요', icon: <Bell className="size-[22px] text-primary-600" /> },
  SEATED: { title: '자리를 잡았어요', icon: <Clock className="size-[22px] text-primary-600" /> },
  PARTICIPATION_CONFIRMED: { title: '참여가 확정됐어요', icon: <CreditCard className="size-[22px] text-primary-600" /> },
  PARTICIPATION_FAILED: { title: '참여하지 못했어요', icon: <AlertCircle className="size-[22px] text-danger-600" /> },
  CANCELED: { title: '참여를 취소했어요', icon: <AlertCircle className="size-[22px] text-gray-600" /> },
  GROUPBUY_SUCCEEDED: { title: '공구가 성사됐어요', icon: <CheckCircle2 className="size-[22px] text-primary-600" /> },
  GROUPBUY_FAILED: { title: '공구가 무산됐어요', icon: <AlertCircle className="size-[22px] text-danger-600" /> },
  FOLLOW_UP: { title: '확정 후 안내', icon: <CheckCircle2 className="size-[22px] text-primary-600" /> },
}

/** U-14 알림함 */
export function NotificationsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const query = useQuery({ queryKey: ['notifications'], queryFn: () => fetchNotifications(50), refetchInterval: 10_000 })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] })
    queryClient.invalidateQueries({ queryKey: ['unread-count'] })
  }
  const readOne = useMutation({ mutationFn: (id: number) => readNotification(id), onSuccess: refresh, onError: (e) => toast.show(errorMessage(e)) })
  const readAll = useMutation({ mutationFn: readAllNotifications, onSuccess: refresh, onError: (e) => toast.show(errorMessage(e)) })

  const items = query.data ?? []
  const unread = items.filter((n) => !n.read).length
  const now = kstNowWall()

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-gray-100 bg-white px-4">
        <h1 className="text-xl font-bold">알림</h1>
        <button
          type="button"
          disabled={unread === 0 || readAll.isPending}
          onClick={() => readAll.mutate()}
          className="rounded-lg px-2 py-1 text-sm font-bold text-primary-700 disabled:text-gray-400"
        >
          모두 읽음
        </button>
      </header>
      {query.isPending ? (
        <SkeletonRows />
      ) : query.isError ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title="받은 알림이 없어요" description="오픈 알림을 신청하거나 공구에 참여하면 여기에 알려 드려요" />
      ) : (
        <ul>
          {items.map((n: Notification) => {
            const meta = TYPES[n.type] ?? { title: '알림', icon: <Bell className="size-[22px] text-gray-600" /> }
            return (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (!n.read) readOne.mutate(n.id)
                    if (n.groupBuyId != null) navigate(`/group-buys/${n.groupBuyId}`)
                  }}
                  className={cn('flex w-full gap-3 border-b border-gray-100 px-4 py-3.5 text-left', n.read ? 'bg-white' : 'bg-primary-50')}
                >
                  <span className="mt-0.5 shrink-0" aria-hidden>
                    {meta.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className={cn('text-base', n.read ? 'font-normal' : 'font-bold')}>{meta.title}</span>
                      {!n.read && <span className="size-2 rounded-full bg-danger-600" aria-label="읽지 않음" />}
                    </span>
                    <span className="mt-0.5 block text-sm break-words text-gray-700">{n.message}</span>
                    <span className="mt-1 block text-xs text-gray-600">{formatRelative(n.createdAt, now)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
