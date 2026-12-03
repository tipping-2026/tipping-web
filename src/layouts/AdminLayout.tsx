import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { CreditCard, List, LogOut, Plus } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { cn } from '@/lib/cn'

const NAV = [
  { to: '/admin', label: '공구 관리', Icon: List, end: true },
  { to: '/admin/new', label: '공구 등록', Icon: Plus, end: false },
  { to: '/admin/payments', label: '결제 기록', Icon: CreditCard, end: false },
]

/** 관리자(데스크톱 우선): 왼쪽 사이드바, 좁은 화면에서는 위쪽 가로 메뉴. */
export function AdminLayout() {
  const { me, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="min-h-dvh bg-gray-50 md:flex">
      <aside className="border-b border-gray-200 bg-white md:sticky md:top-0 md:h-dvh md:w-[220px] md:shrink-0 md:border-r md:border-b-0">
        <div className="flex items-center justify-between px-3 py-4 md:block">
          <h1 className="px-2 text-lg font-bold text-primary-600">티핑 관리자</h1>
          <p className="hidden truncate px-2 pt-1 text-xs text-gray-600 md:block">{me?.name}</p>
        </div>
        <nav aria-label="관리자 메뉴" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
          {NAV.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex h-10 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm font-medium whitespace-nowrap',
                  isActive ? 'bg-primary-100 text-primary-700' : 'text-gray-700 hover:bg-gray-100',
                )
              }
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden space-y-1 px-3 pt-4 md:block">
          <Link to="/" className="flex h-10 items-center rounded-lg px-3 text-sm text-gray-600 hover:bg-gray-100">
            사용자 화면 보기
          </Link>
          <button
            type="button"
            onClick={() => {
              logout()
              navigate('/login', { replace: true })
            }}
            className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-sm text-gray-600 hover:bg-gray-100"
          >
            <LogOut className="size-4" aria-hidden />
            로그아웃
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <Outlet />
      </main>
    </div>
  )
}
