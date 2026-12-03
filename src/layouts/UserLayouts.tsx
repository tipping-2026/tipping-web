import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Bell, ChevronLeft, Home, List, User } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useNotificationStream, useUnreadCount } from '@/hooks/useNotifications'
import { useAuth } from '@/auth/AuthContext'

/** 모바일 폭 한 칸을 가운데에 둔다(데스크톱에서도 같은 열). */
function Column({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col bg-white shadow-sm">{children}</div>
}

/** 하단 탭이 있는 화면(홈·내 참여·알림·마이). */
export function TabLayout() {
  useNotificationStream()
  const unread = useUnreadCount()
  const { token } = useAuth()
  const tabs = [
    { to: '/', label: '홈', Icon: Home, end: true },
    { to: '/my', label: '내 참여', Icon: List, end: false },
    { to: '/notifications', label: '알림', Icon: Bell, end: false, badge: unread },
    { to: token ? '/me' : '/login', label: '마이', Icon: User, end: false },
  ]
  return (
    <Column>
      <main className="flex-1">
        <Outlet />
      </main>
      <nav
        aria-label="하단 탭"
        className="sticky bottom-0 z-30 grid grid-cols-4 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]"
      >
        {tabs.map(({ to, label, Icon, end, badge }) => (
          <NavLink
            key={label}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'relative flex h-[58px] flex-col items-center justify-center gap-0.5 text-xs font-medium',
                isActive ? 'text-gray-900' : 'text-gray-400',
              )
            }
          >
            <span className="relative">
              <Icon className="size-6" aria-hidden />
              {badge ? (
                <span
                  className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-bold text-white"
                  aria-label={`읽지 않은 알림 ${badge}개`}
                >
                  {badge > 99 ? '99+' : badge}
                </span>
              ) : null}
            </span>
            {label}
          </NavLink>
        ))}
      </nav>
    </Column>
  )
}

/** 탭이 없는 흐름 화면(상세·대기·결제·결과·로그인). 아래 고정 버튼(StickyCta)을 쓴다. */
export function StackLayout() {
  useNotificationStream()
  return (
    <Column>
      <Outlet />
    </Column>
  )
}

export function TopBar({ title, backTo, right }: { title?: string; backTo?: string | number; right?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-1 border-b border-gray-200 bg-white px-2">
      {backTo !== undefined && (
        <button
          type="button"
          aria-label="뒤로 가기"
          onClick={() => (typeof backTo === 'number' ? navigate(backTo) : navigate(backTo))}
          className="flex size-11 items-center justify-center rounded-full text-gray-900 hover:bg-gray-100"
        >
          <ChevronLeft className="size-6" />
        </button>
      )}
      <h1 className={cn('flex-1 truncate text-lg font-bold', backTo === undefined && 'pl-2')}>{title}</h1>
      {right}
    </header>
  )
}

/** 화면 아래 고정 버튼 영역(엄지 닿는 곳). */
export function StickyCta({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-30 space-y-2 border-t border-gray-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {children}
    </div>
  )
}
