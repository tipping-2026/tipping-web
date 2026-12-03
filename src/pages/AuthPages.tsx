import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Check } from 'lucide-react'
import { signup } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { useAuth } from '@/auth/AuthContext'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/cn'
import { Button, TextField } from '@/components/ui'
import { TopBar } from '@/layouts/UserLayouts'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function useAfterLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  return (role: string) => {
    const from = (location.state as { from?: string } | null)?.from
    navigate(role === 'ADMIN' ? '/admin' : (from ?? '/'), { replace: true })
  }
}

export function LoginPage() {
  const { login, token } = useAuth()
  const afterLogin = useAfterLogin()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState({ email: false, password: false })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  if (token) return <Navigate to="/" replace />

  const emailError = touched.email && !EMAIL.test(email) ? '이메일 형식으로 입력해 주세요 (예: user1@tipping.dev)' : null
  const passwordError = touched.password && !password ? '비밀번호를 입력해 주세요' : null

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched({ email: true, password: true })
    if (!EMAIL.test(email) || !password) return
    setSubmitting(true)
    setFormError(null)
    try {
      afterLogin(await login(email, password))
    } catch (err) {
      setFormError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col px-4 pt-16">
      <h1 className="text-[32px] leading-10 font-bold text-primary-600">티핑</h1>
      <p className="mt-3 mb-8 max-w-[240px] text-base text-gray-700">모이면 결제, 안 모이면 자동 환불. 학교 공동구매를 안심하고.</p>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <TextField
          label="이메일"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="user1@tipping.dev"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, email: true }))}
          error={emailError}
        />
        <TextField
          label="비밀번호"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, password: true }))}
          error={passwordError}
        />
        {formError && (
          <p className="text-sm text-danger-600" role="alert">
            {formError}
          </p>
        )}
        <div className="pt-2">
          <Button type="submit" loading={submitting}>
            로그인
          </Button>
        </div>
      </form>
      <p className="mt-6 text-center text-sm text-gray-600">
        아직 계정이 없나요?{' '}
        <Link to="/signup" className="font-bold text-primary-700">
          회원가입
        </Link>
      </p>
      <p className="mt-3 text-center text-sm">
        <Link to="/" className="text-gray-600 underline">
          로그인 없이 둘러보기
        </Link>
      </p>
    </div>
  )
}

function Agree({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1.5 text-sm">
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden
        className={cn(
          'flex size-[22px] shrink-0 items-center justify-center rounded-full border',
          checked ? 'border-primary-600 bg-primary-600 text-white' : 'border-gray-300 bg-white',
        )}
      >
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className="text-gray-900">{children}</span>
    </label>
  )
}

export function SignupPage() {
  const { login, token } = useAuth()
  const afterLogin = useAfterLogin()
  const [form, setForm] = useState({ email: '', name: '', password: '' })
  const [touched, setTouched] = useState({ email: false, name: false, password: false })
  const [agree, setAgree] = useState({ terms: false, privacy: false, news: false })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  if (token) return <Navigate to="/" replace />

  const errors = {
    email: touched.email && !EMAIL.test(form.email) ? '이메일 형식으로 입력해 주세요 (예: name@mju.ac.kr)' : null,
    name: touched.name && !form.name.trim() ? '이름을 입력해 주세요' : null,
    password:
      touched.password && form.password.length < 8
        ? `비밀번호는 8자 이상이어야 해요 (지금 ${form.password.length}자)`
        : null,
  }
  const allAgree = agree.terms && agree.privacy && agree.news
  const canSubmit = agree.terms && agree.privacy

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched({ email: true, name: true, password: true })
    if (!EMAIL.test(form.email) || !form.name.trim() || form.password.length < 8 || !canSubmit) return
    setSubmitting(true)
    setFormError(null)
    try {
      await signup({ email: form.email, password: form.password, name: form.name.trim() })
      afterLogin(await login(form.email, form.password))
    } catch (err) {
      if (err instanceof ApiError && err.code === 'A001') {
        setTouched((t) => ({ ...t, email: true }))
        setFormError('이미 가입된 이메일이에요. 로그인해 보세요')
      } else {
        setFormError(errorMessage(err))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <TopBar title="회원가입" backTo="/login" />
      <form onSubmit={onSubmit} className="flex-1 space-y-4 px-4 pt-6 pb-8" noValidate>
        <TextField
          label="이메일"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          onBlur={() => setTouched((t) => ({ ...t, email: true }))}
          error={errors.email}
        />
        <TextField
          label="이름"
          autoComplete="name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          onBlur={() => setTouched((t) => ({ ...t, name: true }))}
          error={errors.name}
        />
        <TextField
          label="비밀번호"
          type="password"
          autoComplete="new-password"
          hint="8자 이상"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          onBlur={() => setTouched((t) => ({ ...t, password: true }))}
          error={errors.password}
        />
        <fieldset className="rounded-xl bg-gray-50 p-4">
          <legend className="sr-only">약관 동의</legend>
          <Agree checked={allAgree} onChange={(v) => setAgree({ terms: v, privacy: v, news: v })}>
            전체 동의
          </Agree>
          <hr className="my-1.5 border-gray-200" />
          <Agree checked={agree.terms} onChange={(v) => setAgree({ ...agree, terms: v })}>
            [필수] 서비스 이용약관
          </Agree>
          <Agree checked={agree.privacy} onChange={(v) => setAgree({ ...agree, privacy: v })}>
            [필수] 개인정보 수집·이용 (이메일, 이름)
          </Agree>
          <Agree checked={agree.news} onChange={(v) => setAgree({ ...agree, news: v })}>
            [선택] 공구 소식 알림 받기
          </Agree>
        </fieldset>
        {formError && (
          <p className="text-sm text-danger-600" role="alert">
            {formError}
          </p>
        )}
        <Button type="submit" loading={submitting} disabled={!canSubmit}>
          가입하기
        </Button>
        {!canSubmit && <p className="text-center text-xs text-gray-600">필수 항목에 동의하면 가입할 수 있어요</p>}
      </form>
    </>
  )
}
