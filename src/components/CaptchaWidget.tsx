import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

const PROVIDER = (import.meta.env.VITE_CAPTCHA_PROVIDER as string | undefined) ?? 'dev'
/** 개발용 검증기(CAPTCHA_PROVIDER=dev)는 답이 "pass"면 통과시킨다. */
const DEV_ANSWER = 'pass'

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: { sitekey: string; callback: (token: string) => void; 'expired-callback'?: () => void }) => string
      reset: (id?: string) => void
    }
  }
}

function TurnstileWidget({ siteKey, onToken }: { siteKey: string; onToken: (token: string | null) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const render = () => window.turnstile?.render(el, { sitekey: siteKey, callback: (t) => onToken(t), 'expired-callback': () => onToken(null) })
    if (window.turnstile) {
      render()
      return
    }
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.onload = render
    document.head.appendChild(script)
  }, [siteKey, onToken])
  return <div ref={ref} />
}

/**
 * 확인 문제 위젯 자리(U-15).
 * - 기본(dev): "로봇이 아닙니다" 체크 → 개발용 검증기가 받는 답("pass")을 올려 준다.
 * - VITE_CAPTCHA_PROVIDER=turnstile: 서버가 준 siteKey로 Cloudflare Turnstile 위젯을 그린다.
 */
export function CaptchaWidget({ siteKey, onToken, resetKey }: { siteKey: string; onToken: (token: string | null) => void; resetKey: number }) {
  if (PROVIDER === 'turnstile') {
    return <TurnstileWidget key={resetKey} siteKey={siteKey} onToken={onToken} />
  }
  // 틀려서 다시 풀 때(resetKey가 바뀔 때) 체크를 새로 그린다.
  return <DevWidget key={resetKey} onToken={onToken} />
}

function DevWidget({ onToken }: { onToken: (token: string | null) => void }) {
  const [checked, setChecked] = useState(false)
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-300 bg-gray-50 px-4 py-[17px]">
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={(e) => {
          setChecked(e.target.checked)
          onToken(e.target.checked ? DEV_ANSWER : null)
        }}
      />
      <span
        aria-hidden
        className={cn('flex size-6 items-center justify-center rounded border-2', checked ? 'border-primary-600 bg-primary-600 text-white' : 'border-gray-400 bg-white')}
      >
        {checked && <Check className="size-4" strokeWidth={3} />}
      </span>
      <span className="flex-1 text-base">로봇이 아닙니다</span>
      <span className="text-xs text-gray-400">CAPTCHA</span>
    </label>
  )
}
