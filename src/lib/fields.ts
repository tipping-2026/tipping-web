// 서버가 정의한 라벨을 우선 쓰고, 라벨이 없는 응답이나 저장된 입력값은 키로 표시한다.
const LABELS: Record<string, string> = {
  eventAt: '행사 일시',
  size: '사이즈',
  color: '색상',
  quantity: '수량',
}

export function fieldLabel(name: string, label?: string): string {
  return label ?? LABELS[name] ?? name
}

/** inputValues를 "사이즈 L · 색상 네이비" 로 */
export function summarizeValues(values: Record<string, string> | null | undefined): string {
  if (!values) return ''
  return Object.entries(values)
    .filter(([, v]) => v !== '' && v != null)
    .map(([k, v]) => `${fieldLabel(k)} ${v}`)
    .join(' · ')
}
