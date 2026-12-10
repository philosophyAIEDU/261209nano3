// 오류를 친절한 한국어로 변환하고, 어떤 경우에도 API Key가 메시지에 남지 않도록 합니다.

export type GeminiErrorCode =
  | 'NO_KEY'
  | 'AUTH'
  | 'BILLING'
  | 'PERMISSION'
  | 'REFERRER_BLOCKED'
  | 'API_RESTRICTED'
  | 'SERVICE_DISABLED'
  | 'MODEL_NOT_FOUND'
  | 'UNSUPPORTED'
  | 'RATE_LIMIT'
  | 'TOO_LARGE'
  | 'TIMEOUT'
  | 'PROXY_TIMEOUT'
  | 'NETWORK'
  | 'BAD_REQUEST'
  | 'NO_IMAGE'
  | 'LAYER_FAILED'
  | 'SVG_FAILED'
  | 'NO_ALPHA'
  | 'SAFETY'
  | 'SERVER'
  | 'ABORTED'

export const ERROR_TEXT: Record<GeminiErrorCode, { title: string; help: string }> = {
  NO_KEY: { title: 'API Key가 입력되지 않았습니다.', help: '오른쪽 위 ‘Gemini API 설정’에서 본인의 API Key를 연결해 주세요. 예제 체험은 API Key 없이도 할 수 있습니다.' },
  AUTH: { title: 'API Key 인증에 실패했습니다.', help: '키를 복사할 때 앞뒤 공백이나 일부 글자가 빠지지 않았는지 확인하고, Google AI Studio에서 키가 유효한지 확인해 주세요.' },
  BILLING: { title: '결제 설정이 필요합니다.', help: '이 모델이나 기능은 무료 등급에서 사용할 수 없을 수 있습니다. Google AI Studio의 프로젝트 결제(Billing) 설정을 확인해 주세요.' },
  PERMISSION: { title: '이 API Key로는 해당 작업에 접근할 권한이 없습니다.', help: 'API Key가 속한 Google Cloud 프로젝트에서 Generative Language API가 허용되어 있는지, 키 사용 제한(API 제한·웹사이트 제한)이 설정되어 있지 않은지 확인해 주세요. 아래 ‘Google 응답’에 원인이 적혀 있습니다. 가장 간단한 해결은 Google AI Studio(aistudio.google.com/apikey)에서 제한 없는 새 키를 만드는 것입니다.' },
  REFERRER_BLOCKED: { title: 'API Key의 ‘웹사이트 제한’ 때문에 요청이 거절되었습니다.', help: 'Google Cloud 콘솔 → API 및 서비스 → 사용자 인증 정보 → 이 키 → ‘애플리케이션 제한사항’에서 웹사이트 목록에 이 사이트 주소를 추가하세요(예: https://내사이트.netlify.app/*). 또는 제한을 ‘없음’으로 바꾸세요. 반영까지 몇 분 걸릴 수 있습니다.' },
  API_RESTRICTED: { title: 'API Key의 ‘API 제한’에 Generative Language API가 빠져 있습니다.', help: 'Google Cloud 콘솔 → API 및 서비스 → 사용자 인증 정보 → 이 키 → ‘API 제한사항’에서 Generative Language API를 허용 목록에 추가하거나 ‘키 제한 안함’으로 바꾸세요. 가장 간단한 방법은 Google AI Studio(aistudio.google.com/apikey)에서 새 키를 만드는 것입니다.' },
  SERVICE_DISABLED: { title: '이 키의 Google Cloud 프로젝트에서 Generative Language API가 꺼져 있습니다.', help: 'Google Cloud 콘솔 → API 및 서비스 → 라이브러리에서 ‘Generative Language API’를 찾아 ‘사용’을 누르세요. 또는 Google AI Studio(aistudio.google.com/apikey)에서 새 키를 만들면 자동으로 켜집니다. 켠 뒤 몇 분 후 다시 시도해 주세요.' },
  MODEL_NOT_FOUND: { title: '요청한 모델에 접근할 수 없습니다.', help: '이 API Key의 프로젝트에서 해당 모델이 제공되지 않거나 아직 열리지 않았을 수 있습니다. ‘Gemini API 설정’에서 이용 가능한 모델을 확인해 주세요.' },
  UNSUPPORTED: { title: '현재 API에서 지원하지 않는 기능 또는 옵션입니다.', help: '선택한 모델·옵션 조합이 지원되지 않습니다. docs/API-SUPPORT.md 또는 챕터의 ‘조금 더 깊이 공부하기’를 참고해 주세요.' },
  RATE_LIMIT: { title: 'API 요청 한도를 초과했습니다.', help: '잠시 후 다시 시도해 주세요. 자동으로 다시 요청하지 않습니다. 계속 발생하면 프로젝트의 사용량 한도를 확인해 주세요.' },
  TOO_LARGE: { title: '파일 크기가 너무 큽니다.', help: '이미지는 약 14MB(요청 본문 약 20MB) 이하로 준비해 주세요. 큰 이미지는 크기를 줄여 업로드해 주세요.' },
  TIMEOUT: { title: '요청 시간이 초과되었습니다.', help: '레이어 분리, 4K·8K, SVG 작업은 수 분이 걸릴 수 있습니다. 네트워크 상태를 확인한 뒤 직접 다시 실행해 주세요. (비용이 발생했을 수 있습니다.)' },
  PROXY_TIMEOUT: { title: 'Netlify 경유 요청이 60초 제한에 걸려 끊어졌습니다.', help: 'Netlify Functions는 요청 하나를 최대 60초까지만 기다립니다. Nano Banana 3의 이미지 생성·편집은 이보다 오래 걸릴 수 있습니다. ‘Gemini API 설정 → 요청 경로’를 ‘브라우저 → Google 직접 (권장)’으로 바꾼 뒤 직접 다시 실행해 주세요. (Google 쪽에서는 처리가 끝나 비용이 발생했을 수 있습니다.)' },
  NETWORK: { title: '네트워크 오류가 발생했습니다.', help: '인터넷 연결을 확인해 주세요. 브라우저 확장 프로그램, 회사·학교 방화벽, 또는 브라우저의 교차 출처(CORS) 정책이 Google API 직접 연결을 막고 있을 수 있습니다. 계속되면 ‘Gemini API 설정 → 요청 경로’를 ‘Netlify Functions 경유’로 바꿔 다시 시도해 보세요(배포된 사이트에서만 동작, 60초·20MB 제한).' },
  BAD_REQUEST: { title: '요청 형식이 올바르지 않습니다.', help: '이미지 형식·크기나 옵션 조합을 확인해 주세요.' },
  NO_IMAGE: { title: '이미지 생성에 실패했습니다.', help: 'AI가 이미지를 반환하지 않았습니다. 프롬프트를 조금 바꿔 다시 시도해 보세요.' },
  LAYER_FAILED: { title: '레이어 분리에 실패했습니다.', help: '레이어가 2개 미만으로 반환되었습니다. 원본 이미지를 단순하게 하거나, 분리할 객체 이름을 프롬프트에 명확히 적어 보세요.' },
  SVG_FAILED: { title: 'SVG 생성에 실패했습니다.', help: '응답에 SVG 파일(image/svg+xml)이 포함되지 않았습니다. 프롬프트를 바꾸어 다시 시도해 보세요.' },
  NO_ALPHA: { title: '알파 채널(투명도)이 없는 이미지입니다.', help: '이 파일은 모든 픽셀이 불투명합니다. 체크무늬가 보이더라도 실제 투명 이미지가 아닐 수 있습니다.' },
  SAFETY: { title: '안전 정책에 따라 결과가 차단되었습니다.', help: '프롬프트나 입력 이미지를 교육 목적에 맞게 조정해 다시 시도해 주세요.' },
  SERVER: { title: 'Google 서버에서 일시적인 오류가 발생했습니다.', help: '잠시 후 직접 다시 시도해 주세요.' },
  ABORTED: { title: '요청을 취소했습니다.', help: '이미 서버에서 처리 중이던 요청은 비용이 발생했을 수 있습니다.' },
}

export class GeminiError extends Error {
  code: GeminiErrorCode
  status?: number
  detail?: string
  constructor(code: GeminiErrorCode, detail?: string, status?: number) {
    super(ERROR_TEXT[code].title)
    this.name = 'GeminiError'
    this.code = code
    this.status = status
    this.detail = detail ? redactSecrets(detail) : undefined
  }
}

const KEY_PATTERN = /AIza[0-9A-Za-z_-]{20,}/g

/** 문자열에서 Google API Key 형태의 값과 전달된 키를 모두 가립니다. */
export function redactSecrets(text: string, key?: string): string {
  let out = text.replace(KEY_PATTERN, '[REDACTED]')
  if (key && key.length >= 8) out = out.split(key).join('[REDACTED]')
  out = out.replace(/([?&]key=)[^&\s"]+/gi, '$1[REDACTED]')
  return out
}

interface GoogleErrorBody {
  error?: {
    code?: number
    message?: string
    status?: string
    details?: { reason?: string }[]
  }
}

function detailOf(message: string, reasons: string[]): string {
  return reasons.length ? `${message} [${reasons.join(', ')}]` : message
}

/** HTTP 상태와 Google 오류 본문을 GeminiError로 변환합니다. */
export function toGeminiError(status: number, body: unknown, key?: string): GeminiError {
  const err = (body as GoogleErrorBody | undefined)?.error
  const message = redactSecrets(String(err?.message ?? ''), key)
  const statusText = String(err?.status ?? '')
  const reasons = (err?.details ?? []).map((d) => d?.reason).filter(Boolean) as string[]
  const lower = message.toLowerCase()

  if (reasons.includes('API_KEY_INVALID') || lower.includes('api key not valid') || reasons.includes('API_KEY_EXPIRED'))
    return new GeminiError('AUTH', message, status)
  if (lower.includes('billing') || reasons.includes('BILLING_DISABLED') || lower.includes('free tier'))
    return new GeminiError('BILLING', message, status)
  if (status === 429 || statusText === 'RESOURCE_EXHAUSTED') return new GeminiError('RATE_LIMIT', message, status)
  if (status === 413 || lower.includes('payload') || lower.includes('too large')) return new GeminiError('TOO_LARGE', message, status)
  if (status === 404 || statusText === 'NOT_FOUND') return new GeminiError('MODEL_NOT_FOUND', message, status)
  if (reasons.includes('API_KEY_HTTP_REFERRER_BLOCKED') || lower.includes('referer')) return new GeminiError('REFERRER_BLOCKED', detailOf(message, reasons), status)
  if (reasons.includes('API_KEY_SERVICE_BLOCKED')) return new GeminiError('API_RESTRICTED', detailOf(message, reasons), status)
  if (reasons.includes('SERVICE_DISABLED') || lower.includes('has not been used in project') || lower.includes('is disabled'))
    return new GeminiError('SERVICE_DISABLED', detailOf(message, reasons), status)
  if (status === 403 || statusText === 'PERMISSION_DENIED') return new GeminiError('PERMISSION', detailOf(message || statusText || 'HTTP 403', reasons), status)
  if (status === 401 || statusText === 'UNAUTHENTICATED') return new GeminiError('AUTH', message, status)
  if (status === 504 || statusText === 'DEADLINE_EXCEEDED') return new GeminiError('TIMEOUT', message, status)
  if (status === 400 || statusText === 'INVALID_ARGUMENT' || statusText === 'FAILED_PRECONDITION') {
    if (lower.includes('not supported') || lower.includes('unsupported')) return new GeminiError('UNSUPPORTED', message, status)
    return new GeminiError('BAD_REQUEST', message, status)
  }
  if (status >= 500) return new GeminiError('SERVER', message, status)
  return new GeminiError('SERVER', message || `HTTP ${status}`, status)
}

export function describeError(e: unknown): { title: string; help: string; detail?: string; code: GeminiErrorCode } {
  if (e instanceof GeminiError) return { ...ERROR_TEXT[e.code], detail: e.detail, code: e.code }
  const msg = e instanceof Error ? redactSecrets(e.message) : redactSecrets(String(e))
  return { ...ERROR_TEXT.SERVER, detail: msg, code: 'SERVER' }
}
