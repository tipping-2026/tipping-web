import type { GroupBuyStatus, ParticipationDetail, ParticipationStatus } from '@/api/types'
import type { Tone } from '@/components/ui'

export function groupBuyStatusLabel(status: GroupBuyStatus): { label: string; tone: Tone } {
  switch (status) {
    case 'SCHEDULED':
      return { label: '모집 예정', tone: 'info' }
    case 'OPEN':
      return { label: '모집 중', tone: 'primary' }
    case 'CLOSING':
      return { label: '마감 처리 중', tone: 'warning' }
    case 'SUCCEEDED':
      return { label: '성사', tone: 'primary' }
    case 'FAILED':
      return { label: '무산', tone: 'danger' }
  }
}

/** 사용자가 보는 참여 상태 문구 (U-12). FAILED와 CANCELED(환불)는 다르게 보인다. */
export function participationLabel(p: Pick<ParticipationDetail, 'status' | 'refunded'>): { label: string; tone: Tone } {
  const s: ParticipationStatus = p.status
  switch (s) {
    case 'WAITING':
      return { label: '대기 중', tone: 'info' }
    case 'SEATED':
      return { label: '결제 대기', tone: 'warning' }
    case 'PAYMENT_PENDING':
      return { label: '결제 보류 중', tone: 'primary' }
    case 'CONFIRMED':
      return { label: '결제 확정', tone: 'primary' }
    case 'CANCELED':
      return p.refunded ? { label: '환불 완료', tone: 'neutral' } : { label: '취소 완료', tone: 'neutral' }
    case 'FAILED':
      return { label: '참여 실패', tone: 'danger' }
    case 'LEFT':
      return { label: '대기 나감', tone: 'neutral' }
  }
}

export function participationNote(p: ParticipationDetail): string {
  switch (p.status) {
    case 'SEATED':
      return '자리를 잡았어요. 결제 시간 안에 결제를 끝내 주세요'
    case 'PAYMENT_PENDING':
      return '마감 때 목표 인원을 넘으면 결제가 확정되고, 못 넘으면 자동으로 취소돼요'
    case 'CONFIRMED':
      return p.confirmedOrder ? `${p.capacity}명 중 ${p.confirmedOrder}번째로 결제가 확정됐어요` : '결제가 확정됐어요'
    case 'CANCELED':
      return p.refunded
        ? '결제 보류가 풀리고 환불이 끝났어요. 돈은 빠져나가지 않았어요'
        : '참여가 취소됐어요'
    case 'FAILED':
      return '결제가 되지 않았거나 결제 시간이 지나 자리가 넘어갔어요. 돈은 빠져나가지 않았어요'
    default:
      return ''
  }
}

/** 탭: 모집 중 / 모집 예정 / 마감(CLOSING + SUCCEEDED + FAILED) */
export type ListTab = 'OPEN' | 'SCHEDULED' | 'ENDED'
export function tabOf(status: GroupBuyStatus): ListTab {
  if (status === 'OPEN') return 'OPEN'
  if (status === 'SCHEDULED') return 'SCHEDULED'
  return 'ENDED'
}
