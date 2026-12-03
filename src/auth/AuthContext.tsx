import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { authStore } from '@/api/authStore'
import type { Role } from '@/api/authStore'
import { fetchMe, login as loginApi } from '@/api/endpoints'
import type { Me } from '@/api/types'

interface AuthState {
  token: string | null
  me: Me | undefined
  /** /api/me 응답 전에는 로그인 때 받은 role을 쓴다. */
  role: Role | null
  isAdmin: boolean
  login: (email: string, password: string) => Promise<Role>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const token = useSyncExternalStore(authStore.subscribe, authStore.getToken)
  const meQuery = useQuery({ queryKey: ['me'], queryFn: fetchMe, enabled: !!token, staleTime: 5 * 60_000 })

  // 토큰이 있다가 사라지면(로그아웃·401) 내 정보와 캐시를 모두 비운다.
  // (처음부터 비로그인인 방문자의 첫 조회를 지우지 않도록, 있던 토큰이 사라진 순간에만 비운다)
  const hadToken = useRef(!!token)
  useEffect(() => {
    if (!token && hadToken.current) queryClient.clear()
    hadToken.current = !!token
  }, [token, queryClient])

  const login = useCallback(async (email: string, password: string) => {
    const res = await loginApi({ email, password })
    authStore.setSession(res.accessToken, res.role)
    return res.role
  }, [])
  const logout = useCallback(() => authStore.clear(), [])

  const value = useMemo<AuthState>(() => {
    const role = meQuery.data?.role ?? (token ? authStore.getRole() : null)
    return { token, me: meQuery.data, role, isAdmin: role === 'ADMIN', login, logout }
  }, [token, meQuery.data, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('AuthProvider 안에서만 쓸 수 있어요')
  return ctx
}
