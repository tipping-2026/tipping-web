import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Package } from 'lucide-react'
import {
  fetchGroupBuy,
  fetchOpenAlert,
  fetchPosition,
  fetchRiskStatus,
  joinGroupBuy,
  postVisit,
  subscribeOpenAlert,
  unsubscribeOpenAlert,
} from '@/api/endpoints'
import { ApiError } from '@/api/client'
import type { GroupBuyDetail, InputField } from '@/api/types'
import { useAuth } from '@/auth/AuthContext'
import { useToast } from '@/components/Toast'
import { Badge, BottomSheet, Button, ErrorState, InfoRow, ProgressBar, Spinner } from '@/components/ui'
import { StickyCta, TopBar } from '@/layouts/UserLayouts'
import { getDeviceId } from '@/lib/device'
import { errorCode, errorMessage } from '@/lib/errors'
import { serverNowAt, useServerNow } from '@/lib/serverClock'
import { groupBuyStatusLabel } from '@/lib/status'
import { formatCountdown, formatDateTime, formatWon, parseWall } from '@/lib/time'

/** 종류별 정보(관리자가 입력한 값)를 "항목: 값"으로 보여 준다. 형식이 DATETIME이면 읽기 좋게 바꾼다. */
function itemValueRows(detail: GroupBuyDetail): Array<{ key: string; value: string }> {
  const values = detail.itemValues ?? {}
  const fields = new Map<string, InputField>(detail.inputFields.map((f) => [f.name, f]))
  return Object.entries(values)
    .filter(([, v]) => v !== '' && v !== null && v !== undefined)
    .map(([key, v]) => ({ key, value: fields.get(key)?.format === 'DATETIME' ? formatDateTime(v) : v }))
}

export function GroupBuyDetailPage() {
  const id = Number(useParams().id)
  const { token } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [sheetOpen, setSheetOpen] = useState(false)

  const detail = useQuery({
    queryKey: ['group-buy', id],
    queryFn: () => fetchGroupBuy(id),
    enabled: Number.isFinite(id),
    // 오픈이 가까우면 1초마다 다시 받아 서버가 OPEN으로 바꾼 순간을 바로 따라간다.
    refetchInterval: (query) => {
      const data = query.state.data
      if (!data) return 5000
      if (data.summary.status !== 'SCHEDULED') return 5000
      const left = parseWall(data.summary.openAt) - serverNowAt(data.serverTime, query.state.dataUpdatedAt, Date.now())
      return left < 15_000 ? 1000 : 5000
    },
  })
  const data = detail.data
  const status = data?.summary.status
  const serverNow = useServerNow(data?.serverTime, detail.dataUpdatedAt)

  // 상세가 열렸다는 신호(U-15). 이 신호가 없으면 API를 바로 부르는 계정으로 의심받는다.
  useEffect(() => {
    if (token && Number.isFinite(id)) postVisit(id, getDeviceId()).catch(() => {})
  }, [token, id])

  const risk = useQuery({
    queryKey: ['risk-status', id],
    queryFn: () => fetchRiskStatus(id),
    enabled: !!token && (status === 'SCHEDULED' || status === 'OPEN'),
    refetchInterval: status === 'SCHEDULED' ? 10_000 : false,
  })
  const suspect = risk.data?.status === 'SUSPECT'

  const alert = useQuery({
    queryKey: ['open-alert', id],
    queryFn: () => fetchOpenAlert(id),
    enabled: !!token && status === 'SCHEDULED',
  })
  const subscribed = alert.data?.subscribed ?? false

  const mine = useQuery({
    queryKey: ['position', id],
    queryFn: () => fetchPosition(id),
    enabled: !!token && !!status && status !== 'SCHEDULED',
    retry: false,
  })
  const myStatus = mine.data?.status
  const hasMine = mine.isSuccess

  const toggleAlert = useMutation({
    mutationFn: () => (subscribed ? unsubscribeOpenAlert(id) : subscribeOpenAlert(id)),
    onSuccess: () => {
      toast.show(subscribed ? '오픈 알림을 취소했어요' : '오픈 알림을 신청했어요')
      setSheetOpen(false)
      queryClient.invalidateQueries({ queryKey: ['open-alert', id] })
    },
    onError: (e) => {
      toast.show(errorMessage(e))
      setSheetOpen(false)
      queryClient.invalidateQueries({ queryKey: ['group-buy', id] })
    },
  })

  const join = useMutation({
    mutationFn: () => joinGroupBuy(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['position', id] })
      navigate(`/group-buys/${id}/wait`)
    },
    onError: (e) => {
      const code = errorCode(e)
      if (code === 'P003') {
        toast.show('먼저 확인 문제를 풀어 주세요')
        navigate(`/group-buys/${id}/challenge`)
        return
      }
      toast.show(errorMessage(e))
      queryClient.invalidateQueries({ queryKey: ['group-buy', id] })
    },
  })

  function requireLogin(): boolean {
    if (token) return true
    navigate('/login', { state: { from: location.pathname } })
    return false
  }

  if (!Number.isFinite(id)) return <ErrorState title="잘못된 주소예요" />
  if (detail.isPending) {
    return (
      <>
        <TopBar title="공구 상세" backTo="/" />
        <Spinner />
      </>
    )
  }
  if (detail.isError || !data) {
    const notFound = detail.error instanceof ApiError && detail.error.code === 'G001'
    return (
      <>
        <TopBar title="공구 상세" backTo="/" />
        <ErrorState
          title={notFound ? '공동구매를 찾을 수 없어요' : '불러오지 못했어요'}
          message={errorMessage(detail.error)}
          onRetry={notFound ? undefined : () => detail.refetch()}
        />
      </>
    )
  }

  const s = data.summary
  const { label, tone } = groupBuyStatusLabel(s.status)
  const msToOpen = serverNow === null ? null : parseWall(s.openAt) - serverNow
  const reached = s.joinedCount >= s.targetCount
  const extra = itemValueRows(data)

  return (
    <>
      <TopBar title="공구 상세" backTo="/" />
      <div className="flex h-48 items-center justify-center bg-primary-50 text-primary-600">
        <Package className="size-16" aria-hidden />
      </div>
      <div className="flex-1 space-y-4 px-4 pt-5 pb-6">
        <div>
          <Badge tone={tone}>{label}</Badge>
          <h2 className="mt-2 text-xl font-bold">{s.name}</h2>
          <p className="mt-1 text-xl font-bold">{formatWon(s.price)}</p>
        </div>

        <div className="rounded-xl bg-gray-50 p-4">
          <InfoRow label="물품 종류" value={s.itemTypeName} />
          <InfoRow label="목표 / 정원" value={`${s.targetCount}명 / ${s.capacity}명`} />
          <InfoRow label="오픈" value={formatDateTime(s.openAt)} />
          <InfoRow label="마감" value={formatDateTime(s.closeAt)} />
          {extra.map((row) => (
            <InfoRow key={row.key} label={row.key} value={row.value} />
          ))}
        </div>

        {data.description && <p className="text-sm whitespace-pre-line text-gray-700">{data.description}</p>}

        {s.status === 'SCHEDULED' ? (
          <div className="rounded-xl bg-primary-50 px-4 py-5 text-center" role="timer" aria-label="오픈까지 남은 시간">
            <p className="text-sm text-gray-700">오픈까지</p>
            <p className="mt-1 text-[32px] leading-10 font-bold text-primary-700 tabular-nums">
              {msToOpen === null ? '--:--:--' : msToOpen <= 0 ? '곧 열려요' : formatCountdown(msToOpen)}
            </p>
            <p className="mt-2 text-xs text-gray-600">서버 시각 기준이라 내 폰 시계와 달라도 정확해요</p>
          </div>
        ) : (
          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-gray-900">
                {s.joinedCount}명 참여 · {reached ? `목표 ${s.targetCount}명 달성` : `목표 ${s.targetCount}명`}
              </span>
              <span className="text-gray-600">남은 자리 {data.remainingSeats}</span>
            </div>
            <ProgressBar value={s.joinedCount} max={s.capacity} label="참여 인원" />
            {s.status === 'OPEN' && data.remainingSeats === 0 && (
              <p className="mt-2 text-xs text-warning-700">정원 마감 — 그래도 참여하면 대기 순번을 받아요. 자리가 나면 맨 앞부터 들어가요</p>
            )}
          </div>
        )}

        {s.status === 'OPEN' && hasMine && myStatus && (
          <div className="flex items-center gap-2 rounded-xl bg-primary-50 px-4 py-3 text-sm text-primary-700">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            이미 이 공구에 참여했어요
          </div>
        )}
      </div>

      <StickyCta>
        {s.status === 'SCHEDULED' && (
          <>
            {suspect ? (
              <Button onClick={() => navigate(`/group-buys/${id}/challenge`)}>확인 문제 풀기 (오픈 전에 풀어 두세요)</Button>
            ) : (
              <Button disabled>오픈 전이에요 · {formatDateTime(s.openAt)} 오픈</Button>
            )}
            {subscribed ? (
              <Button variant="outline" loading={toggleAlert.isPending} onClick={() => toggleAlert.mutate()}>
                오픈 알림 신청함 · 취소하기
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => requireLogin() && setSheetOpen(true)}>
                오픈 알림 받기
              </Button>
            )}
          </>
        )}

        {s.status === 'OPEN' &&
          (hasMine && myStatus === 'WAITING' ? (
            <Button onClick={() => navigate(`/group-buys/${id}/wait`)}>내 대기 순번 보기</Button>
          ) : hasMine && myStatus === 'SEATED' && mine.data?.participationId ? (
            <Button onClick={() => navigate(`/participations/${mine.data!.participationId}/pay`)}>자리 잡았어요 · 결제 이어서 하기</Button>
          ) : hasMine ? (
            <Button variant="secondary" onClick={() => navigate('/my')}>
              내 참여 내역 보기
            </Button>
          ) : suspect ? (
            <Button onClick={() => navigate(`/group-buys/${id}/challenge`)}>확인 필요 · 확인 문제 풀기</Button>
          ) : (
            <Button loading={join.isPending} onClick={() => requireLogin() && join.mutate()}>
              {data.remainingSeats === 0 ? '대기 순번 받기' : '참여하기'}
            </Button>
          ))}

        {(s.status === 'CLOSING' || s.status === 'SUCCEEDED' || s.status === 'FAILED') && (
          <>
            <Button disabled>
              {s.status === 'CLOSING' ? '마감 처리 중이에요' : s.status === 'SUCCEEDED' ? '마감됐어요 · 성사' : '마감됐어요 · 무산'}
            </Button>
            {hasMine && (
              <Button variant="outline" onClick={() => navigate('/my')}>
                내 참여 내역 보기
              </Button>
            )}
          </>
        )}
      </StickyCta>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="오픈 알림을 받을까요?">
        <p className="mb-4 text-sm text-gray-700">
          {formatDateTime(s.openAt)} 오픈 1분 전과 오픈 순간에 티핑 알림함으로 알려 드려요.
        </p>
        <ul className="mb-5 space-y-2 rounded-xl bg-gray-50 p-4 text-sm">
          <li className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-primary-600" aria-hidden />앱 안 알림함으로만 보내요 (문자·푸시 없음)
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-primary-600" aria-hidden />언제든 이 화면에서 취소할 수 있어요
          </li>
        </ul>
        <div className="space-y-2">
          <Button loading={toggleAlert.isPending} onClick={() => toggleAlert.mutate()}>
            알림 받기
          </Button>
          <Button variant="outline" onClick={() => setSheetOpen(false)}>
            다음에
          </Button>
        </div>
      </BottomSheet>
    </>
  )
}
