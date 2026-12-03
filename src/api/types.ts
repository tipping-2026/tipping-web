// api.md · 실제 DTO(record) 기준 타입. 시각은 'yyyy-MM-ddTHH:mm:ss' 문자열(KST).

export type GroupBuyStatus = 'SCHEDULED' | 'OPEN' | 'CLOSING' | 'SUCCEEDED' | 'FAILED'
export type ParticipationStatus =
  | 'WAITING'
  | 'SEATED'
  | 'PAYMENT_PENDING'
  | 'CONFIRMED'
  | 'FAILED'
  | 'CANCELED'
  | 'LEFT'
export type RiskStatus = 'NORMAL' | 'SUSPECT' | 'VERIFIED'
export type PaymentPhase = 'AWAITING_WINDOW' | 'CONFIRMING' | 'DELAYED' | 'HELD' | 'FAILED' | 'EXPIRED'
export type Role = 'USER' | 'ADMIN'

export interface TokenResponse {
  accessToken: string
  role: Role
}
export interface Me {
  id: number
  email: string
  name: string
  role: Role
}

export interface InputField {
  name: string
  label?: string
  inputBy: 'ADMIN' | 'PARTICIPANT'
  format: 'TEXT' | 'NUMBER' | 'DATETIME' | 'SELECT'
  options: string[] | null
  required: boolean
}
export interface ItemType {
  code: string
  name: string
  inputFields: InputField[]
}
export interface PaymentMethod {
  code: string
  name: string
}

export interface GroupBuySummary {
  id: number
  name: string
  price: number
  joinedCount: number
  targetCount: number
  capacity: number
  openAt: string
  status: GroupBuyStatus
  itemTypeCode: string
  itemTypeName: string
  closeAt: string
  serverTime?: string
}
export interface GroupBuyDetail {
  summary: GroupBuySummary
  description: string | null
  itemValues: Record<string, string> | null
  inputFields: InputField[]
  remainingSeats: number
  serverTime: string
}
export interface GroupBuyCreateRequest {
  name: string
  description: string
  price: number
  itemTypeCode: string
  targetCount: number
  capacity: number
  openAt: string
  closeAt: string
  itemValues: Record<string, string>
}

export interface JoinResponse {
  queueNo: number
  status: ParticipationStatus
  estimatedWaitSeconds: number
}
export interface Position {
  participationId: number | null
  queueNo: number
  aheadCount: number
  status: ParticipationStatus
  estimatedWaitSeconds: number
  payDeadline: string | null
  payPaused: boolean
  groupBuyStatus: GroupBuyStatus
  remainingSeats: number
  serverTime: string
}
export interface ParticipationDetail {
  participationId: number
  groupBuyId: number
  groupBuyName: string
  groupBuyStatus: GroupBuyStatus
  closeAt?: string
  status: ParticipationStatus
  refunded: boolean
  queueNo: number
  confirmedOrder: number | null
  capacity: number
  amount: number | null
  methodCode: string | null
  methodName: string | null
  inputValues: Record<string, string> | null
  payDeadline: string | null
  canCancel: boolean
  updatedAt: string
}

export interface PaymentHoldRequest {
  methodCode: string
  inputValues: Record<string, string>
}
export interface PaymentHoldResponse {
  orderId: string
  paymentWindowUrl: string
  payDeadline: string
}
export interface PaymentResult {
  participationId: number
  status: ParticipationStatus
  phase: PaymentPhase
  confirmedOrder: number | null
  capacity: number
  message: string | null
  retryable: boolean
  serverTime: string
}

export interface Notification {
  id: number
  type: string
  message: string
  read: boolean
  groupBuyId?: number | null
  createdAt: string
}

export interface Challenge {
  challengeId: string
  siteKey: string
}

export interface AdminGroupBuy extends GroupBuySummary {
  result: GroupBuyStatus | null
}
export interface AdminStatus {
  groupBuyId: number
  groupBuyStatus: GroupBuyStatus
  targetCount: number
  capacity: number
  joined: number
  remaining: number
  waiting: number
  result: GroupBuyStatus | null
  closingDone: number
  closingLeft: number
  closingRetrying: number
  closingUpdatedAt: string | null
  serverTime: string
}
export interface Participant {
  participationId: number
  name: string
  status: ParticipationStatus
  queueNo: number
  inputValues: Record<string, string> | null
}
export interface PaymentHistory {
  at: string
  updatedAt: string | null
  participationId: number
  groupBuyName: string
  accountName: string
  accountEmail: string
  jobType: 'HOLD' | 'CAPTURE' | 'RELEASE'
  methodCode: string | null
  result: 'PENDING' | 'SENT' | 'SUCCESS' | 'FAIL' | 'UNKNOWN'
  attempts: number
  failCode: string | null
  pgMessage: string | null
}
