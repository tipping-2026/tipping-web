import { forwardRef, useEffect, useId } from 'react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { AlertCircle, Inbox, Loader2, X } from 'lucide-react'
import { cn } from '@/lib/cn'

/* ---------- Button (primary / secondary / outline / danger, lg·md) ---------- */
type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger'
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'lg' | 'md'
  loading?: boolean
  full?: boolean
}
const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary-600 text-white enabled:hover:bg-primary-700 disabled:bg-gray-200 disabled:text-gray-600',
  secondary: 'bg-primary-100 text-primary-700 enabled:hover:bg-primary-100/70 disabled:bg-gray-100 disabled:text-gray-600',
  outline: 'border border-gray-300 bg-white text-gray-900 enabled:hover:bg-gray-50 disabled:text-gray-600 disabled:bg-gray-100',
  danger: 'bg-danger-600 text-white enabled:hover:brightness-95 disabled:bg-gray-200 disabled:text-gray-600',
}
export function Button({ variant = 'primary', size = 'lg', loading, full = true, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-colors',
        size === 'lg' ? 'h-[52px] px-5 text-base' : 'h-10 px-4 text-sm rounded-lg',
        full && size === 'lg' && 'w-full',
        VARIANTS[variant],
        className,
      )}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

/* ---------- TextField: 라벨 위 고정, 오류는 아래에 이유와 고치는 법 ---------- */
interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string | null
  hint?: string
}
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, error, hint, className, id, ...rest },
  ref,
) {
  const auto = useId()
  const inputId = id ?? auto
  const describedBy = error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined
  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...rest}
        className={cn(
          'h-[52px] w-full rounded-xl border bg-white px-4 text-base text-gray-900 placeholder:text-gray-400 disabled:bg-gray-100 disabled:text-gray-600',
          error ? 'border-danger-600' : 'border-gray-300 focus:border-primary-600',
        )}
      />
      {error ? (
        <p id={`${inputId}-err`} className="mt-1.5 text-xs text-danger-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="mt-1.5 text-xs text-gray-600">
          {hint}
        </p>
      ) : null}
    </div>
  )
})

export function TextArea({ label, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <textarea
        id={id}
        rows={3}
        {...rest}
        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-base text-gray-900 placeholder:text-gray-400 focus:border-primary-600"
      />
    </div>
  )
}

export function Select({
  label,
  className,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <select
        id={id}
        {...rest}
        className="h-[52px] w-full rounded-xl border border-gray-300 bg-white px-3 text-base text-gray-900 focus:border-primary-600"
      >
        {children}
      </select>
    </div>
  )
}

/* ---------- Chip (탭·선택지) ---------- */
export function Chip({
  selected,
  children,
  onClick,
  className,
  ...rest
}: {
  selected?: boolean
  children: ReactNode
  onClick?: () => void
  className?: string
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'children'>) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      {...rest}
      className={cn(
        'h-9 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors',
        selected ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50',
        className,
      )}
    >
      {children}
    </button>
  )
}

/* ---------- Badge (상태 5톤) ---------- */
export type Tone = 'neutral' | 'primary' | 'warning' | 'danger' | 'info'
const TONES: Record<Tone, string> = {
  neutral: 'bg-gray-100 text-gray-700',
  primary: 'bg-primary-100 text-primary-700',
  warning: 'bg-warning-100 text-warning-700',
  danger: 'bg-danger-100 text-danger-600',
  info: 'bg-info-100 text-info-600',
}
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn('inline-flex h-5 items-center rounded px-2 text-xs font-bold', TONES[tone])}>{children}</span>
  )
}

/* ---------- ProgressBar ---------- */
export function ProgressBar({ value, max, label }: { value: number; max: number; label?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      aria-label={label}
      className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200"
    >
      <div className="h-full rounded-full bg-primary-600 transition-[width]" style={{ width: `${pct}%` }} />
    </div>
  )
}

/* ---------- 카드·섹션 ---------- */
export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('rounded-2xl bg-white p-4 shadow-[0_0_0_1px_var(--color-gray-200)]', className)}>{children}</div>
}

export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1 text-sm">
      <span className="shrink-0 text-gray-600">{label}</span>
      <span className="text-right font-medium text-gray-900">{value}</span>
    </div>
  )
}

/* ---------- 진입 상태: 로딩(스켈레톤) · 빈 · 오류 ---------- */
export function SkeletonRows({ count = 3 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="불러오는 중">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex gap-4 border-b border-gray-200 bg-white px-4 py-4">
          <div className="size-[72px] shrink-0 animate-pulse rounded-xl bg-gray-100" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-3 w-[80%] animate-pulse rounded bg-gray-100" />
            <div className="h-3 w-[55%] animate-pulse rounded bg-gray-100" />
            <div className="h-3 w-[35%] animate-pulse rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
        <Inbox className="size-7" aria-hidden />
      </div>
      <p className="text-base font-bold text-gray-900">{title}</p>
      {description && <p className="mt-1 text-sm text-gray-600">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({
  title = '불러오지 못했어요',
  message,
  onRetry,
}: {
  title?: string
  message?: string
  onRetry?: () => void
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center" role="alert">
      <AlertCircle className="mb-3 size-8 text-gray-400" aria-hidden />
      <p className="text-base font-bold text-gray-900">{title}</p>
      {message && <p className="mt-1 text-sm text-gray-600">{message}</p>}
      {onRetry && (
        <div className="mt-5 w-40">
          <Button variant="outline" size="md" onClick={onRetry}>
            다시 시도
          </Button>
        </div>
      )}
    </div>
  )
}

export function Spinner({ label = '불러오는 중' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-600" role="status">
      <Loader2 className="size-5 animate-spin" aria-hidden />
      {label}
    </div>
  )
}

/* ---------- 오버레이: 바텀시트 / 다이얼로그 (배경 탭·Esc로 닫힘) ---------- */
function useEscape(onClose: () => void) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])
}

export function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEscape(onClose)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="닫기" className="animate-fade absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="animate-sheet-up relative w-full max-w-xl rounded-t-3xl bg-white px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-gray-300" />
        <h2 className="mb-3 text-xl font-bold">{title}</h2>
        {children}
      </div>
    </div>
  )
}

export function Dialog({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEscape(onClose)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="닫기" className="animate-fade absolute inset-0 bg-black/50" onClick={onClose} />
      <div className={cn('animate-fade relative w-full rounded-2xl bg-white p-6', wide ? 'max-w-lg' : 'max-w-sm')}>
        <button type="button" aria-label="닫기" onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700">
          <X className="size-5" />
        </button>
        <h2 className="mb-2 text-xl font-bold">{title}</h2>
        {children}
      </div>
    </div>
  )
}
