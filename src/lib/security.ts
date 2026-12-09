// API Key 유출 방지 검사 도구 (저장·내보내기 전에 사용)

const KEY_RE = /AIza[0-9A-Za-z_-]{20,}/
const FIELD_RE = /"(apiKey|api_key|x-goog-api-key|geminiApiKey)"\s*:/i

/** base64 이미지 데이터는 무작위 문자열이라 오탐이 생기므로 제외하고 검사합니다. */
export function stripBase64(s: string): string {
  return s.replace(/base64,[A-Za-z0-9+/=]+/g, 'base64,')
}

export function containsSecret(value: unknown, knownKey?: string): boolean {
  const s = stripBase64(typeof value === 'string' ? value : JSON.stringify(value) ?? '')
  if (knownKey && knownKey.length >= 8 && s.includes(knownKey)) return true
  return KEY_RE.test(s) || FIELD_RE.test(s)
}
