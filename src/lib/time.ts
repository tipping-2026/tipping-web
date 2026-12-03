// 서버 시각은 'yyyy-MM-ddTHH:mm:ss' (KST, 시간대 표기 없음)로 온다.
// 브라우저 시간대에 흔들리지 않게 "벽시계 값"을 UTC로 읽은 밀리초로 바꿔서 계산·표시한다.
// (서버 시각끼리만 비교하므로 어떤 시간대의 브라우저에서도 같은 결과가 나온다)

const WALL = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/

export function parseWall(value: string): number {
  const m = WALL.exec(value)
  if (!m) return Number.NaN
  const [, y, mo, d, h, mi, s] = m
  return Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s ?? 0))
}

const pad = (n: number) => String(n).padStart(2, '0')
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

/** 입력용(datetime-local)으로 'yyyy-MM-ddTHH:mm' → 서버 형식 'yyyy-MM-ddTHH:mm:ss' */
export function toServerDateTime(local: string): string {
  if (!local) return ''
  return local.length === 16 ? `${local}:00` : local
}

/** "12월 5일 (금) 20:00" */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-'
  const ms = parseWall(value)
  if (Number.isNaN(ms)) return value
  const d = new Date(ms)
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEKDAYS[d.getUTCDay()]}) ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

/** "12/10 23:59" */
export function formatShort(value: string | null | undefined): string {
  if (!value) return '-'
  const ms = parseWall(value)
  if (Number.isNaN(ms)) return value
  const d = new Date(ms)
  return `${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

/** "12/03 20:00:02" */
export function formatShortSeconds(value: string | null | undefined): string {
  if (!value) return '-'
  const ms = parseWall(value)
  if (Number.isNaN(ms)) return value
  const d = new Date(ms)
  return `${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`
}

/** "12월 10일" */
export function formatDay(value: string | null | undefined): string {
  if (!value) return '-'
  const ms = parseWall(value)
  if (Number.isNaN(ms)) return value
  const d = new Date(ms)
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`
}

/** 남은 시간(ms)을 "HH:MM:SS" 로. 하루 이상이면 "N일 HH:MM:SS". 음수는 0으로 본다. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const days = Math.floor(total / 86400)
  const h = Math.floor((total % 86400) / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const clock = `${pad(h)}:${pad(m)}:${pad(s)}`
  return days > 0 ? `${days}일 ${clock}` : clock
}

/** 결제 기한용 "M:SS" */
export function formatMinutes(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(total / 60)}:${pad(total % 60)}`
}

/** "방금 / 12초 전 / 3분 전" — 마지막 갱신 표시용. */
export function formatAgo(seconds: number): string {
  if (seconds < 3) return '방금'
  if (seconds < 60) return `${Math.floor(seconds)}초 전`
  return `${Math.floor(seconds / 60)}분 전`
}

/** 알림 목록용 상대 시각. 기준 시각(서버 시각이 아니라 알림 시각끼리 비교하려면 now를 서버 시각으로 준다). */
export function formatRelative(createdAt: string, nowWall: number): string {
  const diff = (nowWall - parseWall(createdAt)) / 1000
  if (Number.isNaN(diff)) return ''
  if (diff < 60) return '방금'
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}일 전`
  return formatShort(createdAt)
}

export function formatWon(n: number | null | undefined): string {
  if (n === null || n === undefined) return '-'
  return `${n.toLocaleString('ko-KR')}원`
}

/** 지금의 KST 벽시계 값(ms). 알림처럼 "몇 분 전" 정도의 어림 표시에만 쓴다(오픈·결제 기한 판단에는 쓰지 않는다). */
export function kstNowWall(nowMs: number = Date.now()): number {
  return nowMs + 9 * 3600 * 1000
}
