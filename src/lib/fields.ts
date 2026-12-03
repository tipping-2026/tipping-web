// 입력 항목은 서버(/api/item-types)가 키(name)만 준다. 화면 라벨은 알려진 키만 한글로 바꾸고,
// 새로 추가된 항목은 키 그대로 보여 준다(코드 수정 없이 화면에 나온다 — QA-1).
const LABELS: Record<string, string> = {
  eventAt: '행사 일시',
  size: '사이즈',
  color: '색상',
  quantity: '수량',
}

export function fieldLabel(name: string): string {
  return LABELS[name] ?? name
}

/** inputValues를 "사이즈 L · 색상 네이비" 로 */
export function summarizeValues(values: Record<string, string> | null | undefined): string {
  if (!values) return ''
  return Object.entries(values)
    .filter(([, v]) => v !== '' && v != null)
    .map(([k, v]) => `${fieldLabel(k)} ${v}`)
    .join(' · ')
}
