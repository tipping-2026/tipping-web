import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

interface ToastItem {
  id: number
  text: string
}
interface ToastApi {
  show: (text: string) => void
}
const ToastContext = createContext<ToastApi>({ show: () => {} })

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const seq = useRef(0)
  const show = useCallback((text: string) => {
    const id = ++seq.current
    setItems((prev) => [...prev, { id, text }])
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 3500)
  }, [])
  const api = useMemo(() => ({ show }), [show])
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className="animate-fade max-w-md rounded-xl bg-gray-900 px-4 py-3 text-sm text-white shadow-lg">
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
