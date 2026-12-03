import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createGroupBuy, fetchItemTypes } from '@/api/endpoints'
import type { GroupBuyCreateRequest, InputField } from '@/api/types'
import { FieldControl } from '@/components/FieldControl'
import { useToast } from '@/components/Toast'
import { Button, Chip, Dialog, ErrorState, InfoRow, Spinner, TextArea, TextField } from '@/components/ui'
import { errorMessage } from '@/lib/errors'
import { fieldLabel } from '@/lib/fields'
import { formatDateTime, formatWon, parseWall, toServerDateTime } from '@/lib/time'

interface FormState {
  name: string
  description: string
  itemTypeCode: string
  price: string
  targetCount: string
  capacity: string
  openAt: string
  closeAt: string
  itemValues: Record<string, string>
}
const EMPTY: FormState = {
  name: '',
  description: '',
  itemTypeCode: '',
  price: '',
  targetCount: '',
  capacity: '',
  openAt: '',
  closeAt: '',
  itemValues: {},
}

type Errors = Partial<Record<'name' | 'itemTypeCode' | 'price' | 'targetCount' | 'capacity' | 'openAt' | 'closeAt', string>> & {
  fields?: Record<string, string>
}

function validate(f: FormState, fields: InputField[]): Errors {
  const e: Errors = {}
  if (!f.name.trim()) e.name = '공구 이름을 입력해 주세요'
  if (!f.itemTypeCode) e.itemTypeCode = '물품 종류를 골라 주세요'
  const price = Number(f.price)
  if (!f.price || !(price > 0)) e.price = '가격은 0원보다 커야 해요'
  const target = Number(f.targetCount)
  const cap = Number(f.capacity)
  if (!f.targetCount || !(target > 0)) e.targetCount = '목표 인원을 입력해 주세요'
  if (!f.capacity || !(cap > 0)) e.capacity = '정원을 입력해 주세요'
  else if (target > cap) e.targetCount = '목표 인원은 정원보다 클 수 없어요'
  if (!f.openAt) e.openAt = '오픈 시각을 입력해 주세요'
  if (!f.closeAt) e.closeAt = '마감 시각을 입력해 주세요'
  else if (f.openAt && parseWall(toServerDateTime(f.openAt)) >= parseWall(toServerDateTime(f.closeAt))) {
    e.closeAt = '마감 시각은 오픈 시각보다 늦어야 해요'
  }
  const fieldErrors: Record<string, string> = {}
  for (const field of fields) {
    if (field.required && !(f.itemValues[field.name] ?? '').trim()) fieldErrors[field.name] = `${fieldLabel(field.name, field.label)}을(를) 입력해 주세요`
  }
  if (Object.keys(fieldErrors).length) e.fields = fieldErrors
  return e
}

/** A-02 공구 등록 + A-03 등록 전 확인(미리보기). 물품 종류·종류별 입력 항목은 /api/item-types 에서 받는다. */
export function AdminCreatePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [form, setForm] = useState<FormState>(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const itemTypes = useQuery({ queryKey: ['item-types'], queryFn: fetchItemTypes, staleTime: 60_000 })
  const selectedType = itemTypes.data?.find((t) => t.code === form.itemTypeCode)
  const adminFields = (selectedType?.inputFields ?? []).filter((f) => f.inputBy === 'ADMIN')
  const participantFields = (selectedType?.inputFields ?? []).filter((f) => f.inputBy === 'PARTICIPANT')

  const create = useMutation({
    mutationFn: (body: GroupBuyCreateRequest) => createGroupBuy(body),
    onSuccess: (id) => {
      toast.show('공구를 등록했어요')
      queryClient.invalidateQueries({ queryKey: ['admin-group-buys'] })
      queryClient.invalidateQueries({ queryKey: ['group-buys'] })
      navigate(`/admin/group-buys/${id}`, { replace: true })
    },
    onError: (e) => {
      setConfirmOpen(false)
      setFormError(errorMessage(e))
    },
  })

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }))

  function onPreview(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    const next = validate(form, adminFields)
    setErrors(next)
    if (Object.keys(next).length === 0) setConfirmOpen(true)
  }

  function onRegister() {
    const itemValues: Record<string, string> = {}
    for (const f of adminFields) {
      const v = form.itemValues[f.name]
      if (v) itemValues[f.name] = v
    }
    create.mutate({
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      itemTypeCode: form.itemTypeCode,
      targetCount: Number(form.targetCount),
      capacity: Number(form.capacity),
      openAt: toServerDateTime(form.openAt),
      closeAt: toServerDateTime(form.closeAt),
      itemValues,
    })
  }

  if (itemTypes.isPending) return <Spinner />
  if (itemTypes.isError) return <ErrorState message={errorMessage(itemTypes.error)} onRetry={() => itemTypes.refetch()} />

  const openText = form.openAt ? formatDateTime(toServerDateTime(form.openAt)) : '-'
  const closeText = form.closeAt ? formatDateTime(toServerDateTime(form.closeAt)) : '-'

  return (
    <div className="mx-auto max-w-2xl">
      <h2 className="mb-5 text-2xl font-bold">공구 등록</h2>
      <form onSubmit={onPreview} noValidate className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6">
        <TextField label="공구 이름" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
        <TextArea label="설명" value={form.description} onChange={(e) => set('description', e.target.value)} />

        <div role="group" aria-label="물품 종류">
          <p className="mb-2 text-sm font-medium text-gray-700">물품 종류</p>
          <div className="flex flex-wrap gap-2">
            {itemTypes.data.map((t) => (
              <Chip
                key={t.code}
                selected={form.itemTypeCode === t.code}
                onClick={() => setForm((prev) => ({ ...prev, itemTypeCode: t.code, itemValues: {} }))}
              >
                {t.name}
              </Chip>
            ))}
          </div>
          {errors.itemTypeCode ? (
            <p className="mt-1.5 text-xs text-danger-600" role="alert">
              {errors.itemTypeCode}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-gray-600">종류를 고르면 종류별 입력 항목이 아래에 나타나요 (서버 목록 기준)</p>
          )}
        </div>

        {adminFields.map((f) => (
          <FieldControl
            key={f.name}
            field={f}
            value={form.itemValues[f.name] ?? ''}
            error={errors.fields?.[f.name]}
            onChange={(v) => setForm((prev) => ({ ...prev, itemValues: { ...prev.itemValues, [f.name]: v } }))}
          />
        ))}
        {participantFields.length > 0 && (
          <p className="rounded-xl bg-gray-50 p-3 text-xs text-gray-600">
            참여자가 결제할 때 입력하는 항목: {participantFields.map((f) => fieldLabel(f.name, f.label)).join(', ')}
          </p>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="가격 (원)" type="number" inputMode="numeric" min={1} value={form.price} onChange={(e) => set('price', e.target.value)} error={errors.price} />
          <TextField label="목표 인원" type="number" inputMode="numeric" min={1} value={form.targetCount} onChange={(e) => set('targetCount', e.target.value)} error={errors.targetCount} />
          <TextField label="정원" type="number" inputMode="numeric" min={1} value={form.capacity} onChange={(e) => set('capacity', e.target.value)} error={errors.capacity} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="오픈 시각" type="datetime-local" value={form.openAt} onChange={(e) => set('openAt', e.target.value)} error={errors.openAt} />
          <TextField label="마감 시각" type="datetime-local" value={form.closeAt} onChange={(e) => set('closeAt', e.target.value)} error={errors.closeAt} />
        </div>
        {formError && (
          <p className="text-sm text-danger-600" role="alert">
            {formError}
          </p>
        )}
        <div className="flex gap-2">
          <Button type="submit" size="md" full={false}>
            등록 전 확인
          </Button>
          <Button type="button" variant="outline" size="md" full={false} onClick={() => navigate('/admin')}>
            취소
          </Button>
        </div>
      </form>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} title="이대로 등록할까요?" wide>
        <p className="mb-4 text-sm text-gray-700">등록 후에는 수정·취소할 수 없어요. 참여자에게 이렇게 보여요.</p>
        <div className="mb-4 rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-600">{selectedType?.name}</p>
          <p className="mt-1 text-lg font-bold">{form.name}</p>
          {form.description && <p className="mt-1 text-sm whitespace-pre-line text-gray-700">{form.description}</p>}
        </div>
        <div className="mb-5 rounded-xl bg-gray-50 p-4">
          <InfoRow label="가격" value={formatWon(Number(form.price))} />
          <InfoRow label="목표 / 정원" value={`${form.targetCount}명 / ${form.capacity}명`} />
          <InfoRow label="오픈" value={openText} />
          <InfoRow label="마감" value={closeText} />
          {adminFields.map((f) => (
            <InfoRow
              key={f.name}
              label={fieldLabel(f.name, f.label)}
              value={f.format === 'DATETIME' && form.itemValues[f.name] ? formatDateTime(form.itemValues[f.name]) : (form.itemValues[f.name] ?? '-')}
            />
          ))}
          {participantFields.length > 0 && (
            <InfoRow
              label="참여자 입력"
              value={participantFields
                .map((f) => `${fieldLabel(f.name, f.label)}${f.options?.length ? ` (${f.options.join('·')})` : ''}`)
                .join(', ')}
            />
          )}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="md" full={false} onClick={() => setConfirmOpen(false)}>
            다시 고치기
          </Button>
          <Button size="md" full={false} loading={create.isPending} onClick={onRegister}>
            등록하기
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
