import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { serverNowAt, useServerNow } from './serverClock'
import { formatCountdown, formatDateTime, formatMinutes, parseWall } from './time'

describe('서버 시각 기준 카운트다운', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('벽시계 문자열은 브라우저 시간대와 상관없이 같은 값으로 읽힌다', () => {
    expect(parseWall('2026-12-05T20:00:00') - parseWall('2026-12-05T17:45:23')).toBe((2 * 3600 + 14 * 60 + 37) * 1000)
    expect(formatDateTime('2026-12-05T20:00:00')).toBe('12월 5일 (토) 20:00')
  })

  it('formatCountdown: 시:분:초, 하루 이상이면 일 표시, 음수는 0', () => {
    expect(formatCountdown((2 * 3600 + 14 * 60 + 37) * 1000)).toBe('02:14:37')
    expect(formatCountdown(26 * 3600 * 1000 + 5000)).toBe('1일 02:00:05')
    expect(formatCountdown(-5000)).toBe('00:00:00')
    expect(formatMinutes(9 * 60_000 + 41_000)).toBe('9:41')
  })

  it('지금 = 응답의 serverTime + 응답 이후 경과 시간', () => {
    expect(serverNowAt('2026-12-05T17:45:23', 1_000_000, 1_004_000)).toBe(parseWall('2026-12-05T17:45:27'))
  })

  it('브라우저 시계가 틀려 있어도 카운트다운은 서버 시각 기준으로 흐른다', () => {
    // 브라우저 시계는 2020년(서버와 수년 차이)이라고 가정
    vi.setSystemTime(new Date('2020-01-01T00:00:00Z'))
    const receivedAt = Date.now()
    const openAt = parseWall('2026-12-05T20:00:00')
    const { result } = renderHook(() => useServerNow('2026-12-05T19:59:50', receivedAt))

    expect(openAt - result.current!).toBe(10_000) // 서버 기준 오픈까지 10초

    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(openAt - result.current!).toBe(6_000) // 4초 흐른 뒤 6초

    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(openAt - result.current!).toBeLessThanOrEqual(0) // 오픈 시각 지남
  })

  it('serverTime이 아직 없으면 null', () => {
    const { result } = renderHook(() => useServerNow(undefined, undefined))
    expect(result.current).toBeNull()
  })
})
