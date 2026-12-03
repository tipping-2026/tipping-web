import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiUrl } from '@/api/client'
import { authStore } from '@/api/authStore'
import { fetchUnreadCount } from '@/api/endpoints'
import { useAuth } from '@/auth/AuthContext'

/** 종 아이콘의 읽지 않은 수. 폴링(30초)이 기본이고, SSE가 오면 바로 갱신된다. */
export function useUnreadCount() {
  const { token } = useAuth()
  const query = useQuery({
    queryKey: ['unread-count'],
    queryFn: fetchUnreadCount,
    enabled: !!token,
    refetchInterval: 30_000,
  })
  return query.data?.count ?? 0
}

const SSE_ENABLED = (import.meta.env.VITE_SSE_ENABLED as string | undefined) !== 'false'

/**
 * 실시간 개선(SSE, api.md 12절). 이벤트는 "다시 조회하라"는 신호로만 쓴다.
 * 연결이 안 되거나 끊겨도 각 화면의 폴링이 그대로 동작하므로 여기서 오류를 화면에 알리지 않는다.
 * EventSource는 헤더를 못 붙여 토큰을 쿼리(token)로 보낸다(서버가 /api/sse/ 경로만 허용).
 */
export function useNotificationStream() {
  const { token } = useAuth()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!SSE_ENABLED || !token || typeof EventSource === 'undefined') return
    const current = authStore.getToken()
    if (!current) return

    const source = new EventSource(apiUrl(`/api/sse/subscribe?token=${encodeURIComponent(current)}`))

    const refreshParticipation = () => {
      queryClient.invalidateQueries({ queryKey: ['position'] })
      queryClient.invalidateQueries({ queryKey: ['participation'] })
      queryClient.invalidateQueries({ queryKey: ['my-participations'] })
      queryClient.invalidateQueries({ queryKey: ['payment-result'] })
    }
    const parse = (e: MessageEvent) => {
      try {
        return JSON.parse(e.data as string) as Record<string, unknown>
      } catch {
        return null
      }
    }

    source.addEventListener('snapshot', (e) => {
      const data = parse(e as MessageEvent)
      if (data && typeof data.unreadCount === 'number') {
        queryClient.setQueryData(['unread-count'], { count: data.unreadCount })
      }
      refreshParticipation()
    })
    source.addEventListener('notification', () => {
      queryClient.invalidateQueries({ queryKey: ['unread-count'] })
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    })
    source.addEventListener('participation', refreshParticipation)
    source.addEventListener('groupbuy', () => {
      queryClient.invalidateQueries({ queryKey: ['group-buy'] })
      queryClient.invalidateQueries({ queryKey: ['group-buys'] })
    })
    // heartbeat는 연결 유지용이라 무시한다.

    return () => source.close()
  }, [token, queryClient])
}
