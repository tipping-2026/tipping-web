const KEY = 'tipping.deviceId'

/** 확인 문제(U-15) 판정용: 이 브라우저를 구분하는 임의 UUID. localStorage에 한 번만 만든다. */
export function getDeviceId(): string {
  let id = localStorage.getItem(KEY)
  if (!id) {
    id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
    localStorage.setItem(KEY, id)
  }
  return id
}
