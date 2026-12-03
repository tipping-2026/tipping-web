import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, ShieldCheck, User } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { Panel } from '@/components/ui'

/** 내 정보(/api/me) · 로그아웃 */
export function MePage() {
  const { me, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center border-b border-gray-100 bg-white px-4">
        <h1 className="text-xl font-bold">마이</h1>
      </header>
      <div className="space-y-4 p-4">
        <Panel className="flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-full bg-gray-100 text-gray-600">
            <User className="size-6" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold">{me?.name ?? '불러오는 중'}</p>
            <p className="truncate text-sm text-gray-600">{me?.email ?? ''}</p>
          </div>
        </Panel>
        <Panel className="divide-y divide-gray-100 p-0">
          {isAdmin && (
            <Link to="/admin" className="flex h-14 items-center justify-between px-4">
              <span className="flex items-center gap-2 text-base">
                <ShieldCheck className="size-5 text-primary-600" aria-hidden />
                관리자 페이지
              </span>
              <ChevronRight className="size-5 text-gray-400" aria-hidden />
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              logout()
              navigate('/login', { replace: true })
            }}
            className="flex h-14 w-full items-center justify-between px-4 text-left"
          >
            <span className="text-base">로그아웃</span>
            <ChevronRight className="size-5 text-gray-400" aria-hidden />
          </button>
        </Panel>
      </div>
    </>
  )
}
