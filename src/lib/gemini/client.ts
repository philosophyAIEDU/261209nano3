// Gemini Developer API 호출 모듈
// - 기본: 브라우저 → generativelanguage.googleapis.com 직접 호출 (API Key가 이 사이트의 서버를 거치지 않음)
// - 선택: Netlify Functions 경유 (서버가 키를 일시적으로 수신하지만 저장·기록하지 않음, 60초/20MB 제한)
// API Key는 이 모듈 밖에 저장하지 않으며, URL 쿼리에도 넣지 않고 헤더(x-goog-api-key)로만 보냅니다.
import { GeminiError, redactSecrets, toGeminiError } from './errors'
import type { GeneratedImage, InteractionRequest, InteractionResult, TaskKind } from './types'

export const API_BASE = 'https://generativelanguage.googleapis.com/v1beta'
export const API_REVISION = '2026-05-20' // 공식 REST 예시의 Api-Revision 헤더 값
export const PROXY_PATH = '/api/gemini'

export type Transport = 'direct' | 'netlify'

export interface CallOptions {
  apiKey: string
  transport?: Transport
  signal?: AbortSignal
  timeoutMs?: number
}

function endpoint(path: 'models' | 'interactions', transport: Transport): string {
  return transport === 'netlify' ? `${PROXY_PATH}/${path}` : `${API_BASE}/${path}`
}

async function request(path: 'models' | 'interactions', init: RequestInit, opts: CallOptions): Promise<unknown> {
  if (!opts.apiKey) throw new GeminiError('NO_KEY')
  const transport = opts.transport ?? 'direct'
  const timeoutMs = opts.timeoutMs ?? 600_000 // 레이어 분리 등은 수 분 걸릴 수 있음(문서: 300초 이상 권장)
  const started = Date.now()
  const secs = () => Math.round((Date.now() - started) / 1000)
  const ctrl = new AbortController()
  const onAbort = () => ctrl.abort()
  opts.signal?.addEventListener('abort', onAbort)
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    ctrl.abort()
  }, timeoutMs)
  try {
    const url = path === 'models' ? `${endpoint('models', transport)}?pageSize=1000` : endpoint('interactions', transport)
    const res = await fetch(url, {
      ...init,
      signal: ctrl.signal,
      // 사이트 주소(origin)만 Referer로 보냅니다. 키에 ‘웹사이트 제한’이 있으면 Google이 이 값으로 허용 여부를 판단합니다.
      // (no-referrer로 두면 제한된 키는 항상 403이 됩니다.) 경로·쿼리·키는 포함되지 않습니다.
      referrerPolicy: 'origin',
      credentials: 'omit',
      headers: {
        'x-goog-api-key': opts.apiKey,
        'Content-Type': 'application/json',
        // Google API의 CORS 사전 요청은 Api-Revision 헤더를 허용하지 않습니다(실측: 403).
        // 브라우저 직접 연결에서는 보내지 않고, Netlify 경유일 때만 서버 함수가 붙입니다.
        ...(transport === 'netlify' ? { 'Api-Revision': API_REVISION } : {}),
        ...(init.headers ?? {}),
      },
    })
    const text = await res.text()
    let body: unknown = undefined
    try {
      body = text ? JSON.parse(text) : undefined
    } catch {
      body = { error: { message: text.slice(0, 300) } }
    }
    if (!res.ok) {
      // Netlify 동기 함수 60초 제한에 걸리면 Google 응답 대신 게이트웨이 오류가 옵니다.
      if (transport === 'netlify' && [502, 503, 504].includes(res.status) && (secs() >= 50 || /time(d)? ?out/i.test(text)))
        throw new GeminiError('PROXY_TIMEOUT', `${secs()}초 후 HTTP ${res.status} (경로: Netlify Functions 경유)`, res.status)
      throw toGeminiError(res.status, body, opts.apiKey)
    }
    return body
  } catch (e) {
    if (e instanceof GeminiError) throw e
    if (timedOut) throw new GeminiError('TIMEOUT', `${secs()}초 동안 응답이 없어 중단했습니다 (경로: ${transport === 'netlify' ? 'Netlify Functions 경유' : '직접 연결'})`)
    if ((e as Error)?.name === 'AbortError') throw new GeminiError('ABORTED')
    throw new GeminiError('NETWORK', redactSecrets(String((e as Error)?.message ?? e), opts.apiKey))
  } finally {
    clearTimeout(timer)
    opts.signal?.removeEventListener('abort', onAbort)
  }
}

export interface ModelInfo {
  id: string // 예: gemini-nano-banana-3
  displayName?: string
  description?: string
}

/** 연결 확인 + 이용 가능한 모델 목록 (GET v1beta/models) */
export async function listModels(opts: CallOptions): Promise<ModelInfo[]> {
  const body = (await request('models', { method: 'GET' }, { ...opts, timeoutMs: 30_000 })) as {
    models?: { name?: string; displayName?: string; description?: string }[]
  }
  return (body?.models ?? [])
    .filter((m) => typeof m.name === 'string')
    .map((m) => ({ id: m.name!.replace(/^models\//, ''), displayName: m.displayName, description: m.description }))
}

/** 이미지 관련 모델만 추립니다 (문서의 모델 목록 기준) */
export const KNOWN_IMAGE_MODELS: { id: string; label: string; note: string }[] = [
  { id: 'gemini-nano-banana-3', label: 'Nano Banana 3', note: '투명 PNG·레이어 분리·객체 분할·마스크 편집·SVG 레이어링·업스케일·8K (문서 기준, v1beta)' },
  { id: 'gemini-nano-banana-2.1', label: 'Nano Banana 2.1', note: '고효율 이미지 생성·편집' },
  { id: 'gemini-3.1-flash-image', label: 'Nano Banana 2', note: '고효율 대량 생성' },
  { id: 'gemini-3.1-flash-lite-image', label: 'Nano Banana 2 Lite', note: '가장 빠르고 저렴, 다중 참조·연속 편집에 최적화되지 않음' },
  { id: 'gemini-3-pro-image', label: 'Nano Banana Pro', note: '4K, 복잡한 레이아웃·정확한 글자 렌더링' },
  { id: 'gemini-2.5-flash-image', label: 'Nano Banana (레거시)', note: '지원 중단 예정 안내 대상' },
]

interface RawBlock {
  type?: string
  mime_type?: string
  mimeType?: string
  data?: string
  text?: string
}
interface RawStep {
  type?: string
  content?: RawBlock[]
}

/** Interactions 응답에서 이미지·텍스트 블록을 순서대로 꺼냅니다. */
export function parseInteraction(body: unknown): { id?: string; images: GeneratedImage[]; texts: string[]; usage?: unknown } {
  const b = (body ?? {}) as { id?: string; steps?: RawStep[]; outputs?: RawBlock[]; usage?: unknown; usageMetadata?: unknown }
  const images: GeneratedImage[] = []
  const texts: string[] = []
  const take = (blk: RawBlock) => {
    if (blk?.type === 'image' && typeof blk.data === 'string') images.push({ mimeType: blk.mime_type ?? blk.mimeType ?? 'image/png', data: blk.data })
    else if (blk?.type === 'text' && typeof blk.text === 'string') texts.push(blk.text)
  }
  for (const step of b.steps ?? []) {
    if (step?.type !== 'model_output') continue // 사고(thought) 단계 등은 제외
    for (const blk of step.content ?? []) take(blk)
  }
  if (!images.length && Array.isArray(b.outputs)) for (const blk of b.outputs) take(blk)
  return { id: b.id, images, texts, usage: b.usage ?? b.usageMetadata }
}

/** POST v1beta/interactions */
export async function runInteraction(req: InteractionRequest, task: TaskKind, opts: CallOptions): Promise<InteractionResult> {
  const started = performance.now()
  const body = await request('interactions', { method: 'POST', body: JSON.stringify(req) }, opts)
  const parsed = parseInteraction(body)
  const elapsedMs = Math.round(performance.now() - started)
  if (!parsed.images.length) {
    const t = parsed.texts.join(' ').toLowerCase()
    if (t.includes('safety') || t.includes('policy')) throw new GeminiError('SAFETY', parsed.texts.join(' ').slice(0, 300))
    throw new GeminiError(task === 'svg_layering' ? 'SVG_FAILED' : task === 'layer_decomposition' ? 'LAYER_FAILED' : 'NO_IMAGE', parsed.texts.join(' ').slice(0, 300))
  }
  if (task === 'svg_layering' && !parsed.images.some((i) => i.mimeType.includes('svg'))) throw new GeminiError('SVG_FAILED')
  if (task === 'layer_decomposition' && parsed.images.length < 2) throw new GeminiError('LAYER_FAILED')
  return { id: parsed.id, model: req.model, task, images: parsed.images, texts: parsed.texts, elapsedMs, usage: parsed.usage }
}
