import type { InputField } from '@/api/types'
import { fieldLabel } from '@/lib/fields'
import { Chip, TextField } from '@/components/ui'

/** 서버가 준 입력 항목 정의(InputField) 하나를 형식(TEXT·NUMBER·DATETIME·SELECT)대로 그린다. 결제 화면·공구 등록이 같이 쓴다. */
export function FieldControl({
  field,
  value,
  error,
  onChange,
}: {
  field: InputField
  value: string
  error?: string | null
  onChange: (v: string) => void
}) {
  const label = `${fieldLabel(field.name, field.label)}${field.required ? ' (필수)' : ''}`
  if (field.format === 'SELECT') {
    return (
      <div role="group" aria-label={label}>
        <p className="mb-2 text-sm font-medium text-gray-700">{label}</p>
        <div className="flex flex-wrap gap-2">
          {(field.options ?? []).map((o) => (
            <Chip key={o} selected={value === o} onClick={() => onChange(o)} className="h-11 min-w-16">
              {o}
            </Chip>
          ))}
        </div>
        {error && (
          <p className="mt-1.5 text-xs text-danger-600" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  }
  const type = field.format === 'NUMBER' ? 'number' : field.format === 'DATETIME' ? 'datetime-local' : 'text'
  return (
    <TextField
      label={label}
      type={type}
      inputMode={field.format === 'NUMBER' ? 'numeric' : undefined}
      value={field.format === 'DATETIME' ? value.slice(0, 16) : value}
      onChange={(e) => onChange(field.format === 'DATETIME' && e.target.value.length === 16 ? `${e.target.value}:00` : e.target.value)}
      error={error}
    />
  )
}
