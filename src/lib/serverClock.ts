import { useEffect, useState } from 'react'
import { parseWall } from './time'

/**
 * 서버 시각 기준 "지금".
 *
 * 응답의 serverTime(벽시계 값)과 그 응답을 받은 시점(receivedAt, Date.now())만 저장해 두고,
 * 지금 = serverTime + (현재 - receivedAt) 으로 계산한다.
 * 브라우저 시계가 몇 분 틀려 있어도 "경과 시간"만 쓰므로 영향이 없다(오픈·결제 기한 판단은 서버 시각 기준).
 */
export function serverNowAt(serverTime: string, receivedAt: number, nowMs: number): number {
  return parseWall(serverTime) + Math.max(0, nowMs - receivedAt)
}

/** 매 interval마다 갱신되는 Date.now() */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

/** 서버 시각 기준으로 흐르는 현재 시각(벽시계 ms). serverTime이 아직 없으면 null. */
export function useServerNow(
  serverTime: string | undefined,
  receivedAt: number | undefined,
  intervalMs = 1000,
): number | null {
  const now = useNow(intervalMs)
  if (!serverTime || !receivedAt) return null
  return serverNowAt(serverTime, receivedAt, now)
}
