// JWT는 localStorage에 둔다(api.md 1.1). 로그아웃은 토큰을 버리는 것이다(서버 상태 없음).
const TOKEN_KEY = 'tipping.accessToken'
const ROLE_KEY = 'tipping.role'

type Listener = () => void
const listeners = new Set<Listener>()
const emit = () => listeners.forEach((l) => l())

export type Role = 'USER' | 'ADMIN'

export const authStore = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY)
  },
  getRole(): Role | null {
    return (localStorage.getItem(ROLE_KEY) as Role | null) ?? null
  },
  setSession(token: string, role: Role) {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(ROLE_KEY, role)
    emit()
  },
  clear() {
    if (localStorage.getItem(TOKEN_KEY) === null && localStorage.getItem(ROLE_KEY) === null) return
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(ROLE_KEY)
    emit()
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
