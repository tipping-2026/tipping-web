import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import { answerChallenge, fetchChallenge } from '@/api/endpoints'
import { CaptchaWidget } from '@/components/CaptchaWidget'
import { useToast } from '@/components/Toast'
import { Button, ErrorState, Spinner } from '@/components/ui'
import { StickyCta, TopBar } from '@/layouts/UserLayouts'
import { errorCode, errorMessage } from '@/lib/errors'

/** U-15 확인 문제: 의심 계정만 오픈 전에 푼다. 정상 계정은 이 화면이 필요 없다(R002). */
export function ChallengePage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [token, setToken] = useState<string | null>(null)
  const [resetKey, setResetKey] = useState(0)

  const challenge = useQuery({ queryKey: ['challenge', id], queryFn: () => fetchChallenge(id), retry: false, staleTime: Infinity })

  const submit = useMutation({
    mutationFn: () => answerChallenge(id, challenge.data!.challengeId, token!),
    onSuccess: () => {
      toast.show('확인됐어요. 오픈 순간 바로 참여할 수 있어요')
      queryClient.invalidateQueries({ queryKey: ['risk-status', id] })
      navigate(`/group-buys/${id}`, { replace: true })
    },
    onError: (e) => {
      toast.show(errorMessage(e))
      if (errorCode(e) === 'R001') {
        setToken(null)
        setResetKey((k) => k + 1)
      }
    },
  })

  return (
    <>
      <TopBar title="확인 문제" backTo={`/group-buys/${id}`} />
      <div className="flex-1 space-y-4 px-4 pt-8">
        <ShieldCheck className="size-10 text-primary-600" aria-hidden />
        <h2 className="text-xl font-bold">사람인지 한 번만 확인할게요</h2>
        <p className="text-sm text-gray-700">
          공정한 선착순을 위해 일부 계정에만 묻고 있어요. 오픈 전에 풀어 두면 오픈 순간 바로 참여할 수 있어요.
        </p>
        {challenge.isPending ? (
          <Spinner />
        ) : challenge.isError ? (
          <ErrorState
            title="지금은 확인 문제가 필요 없어요"
            message={errorMessage(challenge.error)}
            onRetry={errorCode(challenge.error) === 'R002' ? undefined : () => challenge.refetch()}
          />
        ) : (
          <CaptchaWidget siteKey={challenge.data.siteKey} onToken={setToken} resetKey={resetKey} />
        )}
      </div>
      <StickyCta>
        <Button disabled={!token || !challenge.data} loading={submit.isPending} onClick={() => submit.mutate()}>
          확인하기
        </Button>
      </StickyCta>
    </>
  )
}
