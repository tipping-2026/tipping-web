import { del, get, post } from './client'
import type {
  AdminGroupBuy,
  AdminStatus,
  Challenge,
  GroupBuyCreateRequest,
  GroupBuyDetail,
  GroupBuyStatus,
  GroupBuySummary,
  ItemType,
  JoinResponse,
  Me,
  Notification,
  Participant,
  ParticipationDetail,
  PaymentHistory,
  PaymentHoldRequest,
  PaymentHoldResponse,
  PaymentMethod,
  PaymentResult,
  Position,
  RiskStatus,
  TokenResponse,
} from './types'

// 계정 (U-01, U-02)
export const signup = (body: { email: string; password: string; name: string }) =>
  post<null>('/api/auth/signup', body, { auth: false })
export const login = (body: { email: string; password: string }) =>
  post<TokenResponse>('/api/auth/login', body, { auth: false })
export const fetchMe = () => get<Me>('/api/me')

// 카탈로그 (QA-1: 화면이 하드코딩하지 않는다)
export const fetchItemTypes = () => get<ItemType[]>('/api/item-types', { auth: false })
export const fetchPaymentMethods = () => get<PaymentMethod[]>('/api/payment-methods', { auth: false })

// 공구 (U-03, U-04)
export const fetchGroupBuys = (status?: GroupBuyStatus) =>
  get<GroupBuySummary[]>(`/api/group-buys${status ? `?status=${status}` : ''}`, { auth: false })
export const fetchGroupBuy = (id: number) => get<GroupBuyDetail>(`/api/group-buys/${id}`, { auth: false })

// 오픈 알림 (U-05)
export const fetchOpenAlert = (id: number) => get<{ subscribed: boolean }>(`/api/group-buys/${id}/open-alerts/me`)
export const subscribeOpenAlert = (id: number) => post<null>(`/api/group-buys/${id}/open-alerts`)
export const unsubscribeOpenAlert = (id: number) => del<null>(`/api/group-buys/${id}/open-alerts`)

// 참여 (U-06~U-08, U-12, U-13)
export const joinGroupBuy = (id: number) => post<JoinResponse>(`/api/group-buys/${id}/participations`)
export const fetchPosition = (id: number) => get<Position>(`/api/group-buys/${id}/participations/me`)
export const leaveQueue = (id: number) => del<null>(`/api/group-buys/${id}/participations/me`)
export const fetchMyParticipations = () => get<ParticipationDetail[]>('/api/me/participations')
export const fetchParticipation = (pid: number) => get<ParticipationDetail>(`/api/participations/${pid}`)
export const cancelParticipation = (pid: number) => post<null>(`/api/participations/${pid}/cancel`)

// 확인 문제 (U-15)
export const postVisit = (id: number, deviceId: string) =>
  post<null>(`/api/group-buys/${id}/risk/visits`, { deviceId })
export const fetchRiskStatus = (id: number) => get<{ status: RiskStatus }>(`/api/group-buys/${id}/risk/status`)
export const fetchChallenge = (id: number) => get<Challenge>(`/api/group-buys/${id}/risk/challenge`)
export const answerChallenge = (id: number, challengeId: string, answer: string) =>
  post<{ status: RiskStatus }>(`/api/group-buys/${id}/risk/challenge`, { challengeId, answer })

// 결제 (U-09~U-11)
export const requestPayment = (pid: number, body: PaymentHoldRequest) =>
  post<PaymentHoldResponse>(`/api/participations/${pid}/payment`, body)
export const giveUpPayment = (pid: number) => post<null>(`/api/participations/${pid}/give-up`)
export const fetchPaymentResult = (pid: number) => get<PaymentResult>(`/api/participations/${pid}/payment-result`)

// 알림함 (U-14)
export const fetchNotifications = (limit = 30) => get<Notification[]>(`/api/me/notifications?limit=${limit}`)
export const fetchUnreadCount = () => get<{ count: number }>('/api/me/notifications/unread-count')
export const readNotification = (id: number) => post<null>(`/api/me/notifications/${id}/read`)
export const readAllNotifications = () => post<null>('/api/me/notifications/read-all')

// 관리자 (A-01~A-06)
export const fetchAdminGroupBuys = (status?: GroupBuyStatus) =>
  get<AdminGroupBuy[]>(`/api/admin/group-buys${status ? `?status=${status}` : ''}`)
export const createGroupBuy = (body: GroupBuyCreateRequest) => post<number>('/api/admin/group-buys', body)
export const fetchAdminStatus = (id: number) => get<AdminStatus>(`/api/admin/group-buys/${id}/status`)
export const fetchParticipants = (id: number) => get<Participant[]>(`/api/admin/group-buys/${id}/participants`)
export const fetchPaymentHistory = (keyword: string) =>
  get<PaymentHistory[]>(`/api/admin/payments?keyword=${encodeURIComponent(keyword)}`)
