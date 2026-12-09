// API Key는 이 React 상태(메모리)에만 존재합니다.
// LocalStorage·SessionStorage·IndexedDB·쿠키·URL 어디에도 저장하지 않으며, 새로고침하면 사라집니다.
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { listModels, runInteraction, type ModelInfo, type Transport } from '../lib/gemini/client'
import { GeminiError } from '../lib/gemini/errors'
import { NANO_BANANA_3 } from '../lib/gemini/requests'
import type { FeatureStatus, InteractionRequest, InteractionResult, TaskKind } from '../lib/gemini/types'

export type FeatureId = 'generate' | 'edit' | 'transparent' | 'layer_decomposition' | 'segmentation' | 'mask_edit' | 'svg_layering' | 'consistency' | 'high_res' | 'upscale'

export const FEATURES: { id: FeatureId; label: string; docNote: string }[] = [
  { id: 'generate', label: '이미지 생성', docNote: '문서상 지원 (Interactions API)' },
  { id: 'edit', label: '이미지 편집', docNote: '문서상 지원 (입력 이미지 + 텍스트)' },
  { id: 'mask_edit', label: '마스크 기반 정밀 편집', docNote: '문서상 지원 (Nano Banana 3, v1beta, base_image/mask)' },
  { id: 'transparent', label: '실제 RGBA 투명 이미지', docNote: '문서상 지원 (Nano Banana 3, background: transparent)' },
  { id: 'layer_decomposition', label: '이미지 레이어 분리', docNote: '문서상 지원 (Nano Banana 3, 프롬프트 기반, 3~6 레이어)' },
  { id: 'segmentation', label: '객체 분할(투명 추출)', docNote: '문서상 지원 (Nano Banana 3)' },
  { id: 'svg_layering', label: '레이어형 SVG 생성', docNote: '문서상 지원 (Nano Banana 3, task: svg_layering)' },
  { id: 'consistency', label: '참조 이미지 일관성', docNote: '문서상 지원 (최대 14장 참조, 대화형 편집)' },
  { id: 'high_res', label: '고해상도 생성 (1K~8K)', docNote: '문서상 지원 (8K는 Nano Banana 3, v1beta)' },
  { id: 'upscale', label: '직접 업스케일링', docNote: '문서상 지원 (Nano Banana 3, task: upscale)' },
]

const TASK_TO_FEATURE: Record<TaskKind, FeatureId> = {
  generate: 'generate',
  edit: 'edit',
  transparent: 'transparent',
  layer_decomposition: 'layer_decomposition',
  segmentation: 'segmentation',
  mask_edit: 'mask_edit',
  svg_layering: 'svg_layering',
  upscale: 'upscale',
  consistency: 'consistency',
}

export interface ConnectionState {
  status: 'disconnected' | 'checking' | 'connected' | 'error'
  models: ModelInfo[]
  nb3Listed: boolean | null
  errorCode?: string
  checkedAt?: number
}

interface ApiCtx {
  hasKey: boolean
  setKey: (k: string) => void
  clearKey: () => void
  transport: Transport
  setTransport: (t: Transport) => void
  connection: ConnectionState
  checkConnection: () => Promise<void>
  featureStatus: (f: FeatureId) => FeatureStatus
  /** 확인 대화 후에만 호출하세요. 같은 작업의 중복 요청은 거부됩니다. */
  call: (req: InteractionRequest, task: TaskKind, featureOverride?: FeatureId, signal?: AbortSignal) => Promise<InteractionResult>
  busy: Set<string>
  /** 키 일부만 보여주기 (예: AIza…1234) */
  maskedKey: string
}

const Ctx = createContext<ApiCtx | null>(null)

export function ApiProvider({ children }: { children: ReactNode }) {
  // 키는 ref에 보관해 렌더링·개발도구 상태 노출을 최소화합니다.
  const keyRef = useRef<string>('')
  const [hasKey, setHasKey] = useState(false)
  const [maskedKey, setMaskedKey] = useState('')
  const [transport, setTransport] = useState<Transport>('direct')
  const [connection, setConnection] = useState<ConnectionState>({ status: 'disconnected', models: [], nb3Listed: null })
  const [verified, setVerified] = useState<Record<string, FeatureStatus>>({})
  const [busy, setBusy] = useState<Set<string>>(new Set())
  const inflight = useRef<Set<string>>(new Set())

  const setKey = useCallback((k: string) => {
    const v = k.trim()
    keyRef.current = v
    setHasKey(!!v)
    setMaskedKey(v ? `${v.slice(0, 4)}…${v.slice(-4)}` : '')
    setConnection({ status: 'disconnected', models: [], nb3Listed: null })
    setVerified({})
  }, [])

  const clearKey = useCallback(() => {
    keyRef.current = ''
    setHasKey(false)
    setMaskedKey('')
    setConnection({ status: 'disconnected', models: [], nb3Listed: null })
    setVerified({})
  }, [])

  const checkConnection = useCallback(async () => {
    if (!keyRef.current) {
      setConnection({ status: 'error', models: [], nb3Listed: null, errorCode: 'NO_KEY' })
      return
    }
    setConnection((c) => ({ ...c, status: 'checking' }))
    try {
      const models = await listModels({ apiKey: keyRef.current, transport })
      setConnection({ status: 'connected', models, nb3Listed: models.some((m) => m.id === NANO_BANANA_3), checkedAt: Date.now() })
    } catch (e) {
      setConnection({ status: 'error', models: [], nb3Listed: null, errorCode: e instanceof GeminiError ? e.code : 'SERVER', checkedAt: Date.now() })
      throw e
    }
  }, [transport])

  const featureStatus = useCallback(
    (f: FeatureId): FeatureStatus => {
      if (!hasKey || connection.status === 'disconnected' || connection.status === 'checking') return 'disconnected'
      if (verified[f]) return verified[f]
      if (connection.status === 'error') return connection.errorCode === 'BILLING' || connection.errorCode === 'PERMISSION' ? 'billing_required' : 'disconnected'
      if (connection.nb3Listed) return 'model_available'
      return 'unverified'
    },
    [hasKey, connection, verified],
  )

  const call = useCallback<ApiCtx['call']>(
    async (req, task, featureOverride, signal) => {
      const feature = featureOverride ?? TASK_TO_FEATURE[task]
      const lockKey = `${feature}:${req.model}`
      if (inflight.current.has(lockKey)) throw new Error('같은 작업이 이미 진행 중입니다. 결과를 기다려 주세요. (중복 요청 방지)')
      inflight.current.add(lockKey)
      setBusy(new Set(inflight.current))
      try {
        const res = await runInteraction(req, task, { apiKey: keyRef.current, transport, signal })
        // 실제 호출 성공 → ‘기능 지원 확인 완료’ (Nano Banana 3 호출일 때만)
        if (req.model === NANO_BANANA_3) setVerified((v) => ({ ...v, [feature]: 'verified' }))
        return res
      } catch (e) {
        if (e instanceof GeminiError && req.model === NANO_BANANA_3) {
          if (e.code === 'UNSUPPORTED') setVerified((v) => ({ ...v, [feature]: 'unsupported' }))
          if (e.code === 'BILLING' || e.code === 'PERMISSION') setVerified((v) => ({ ...v, [feature]: 'billing_required' }))
        }
        throw e
      } finally {
        inflight.current.delete(lockKey)
        setBusy(new Set(inflight.current))
      }
    },
    [transport],
  )

  const value = useMemo<ApiCtx>(
    () => ({ hasKey, setKey, clearKey, transport, setTransport, connection, checkConnection, featureStatus, call, busy, maskedKey }),
    [hasKey, setKey, clearKey, transport, connection, checkConnection, featureStatus, call, busy, maskedKey],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApi() {
  const c = useContext(Ctx)
  if (!c) throw new Error('ApiProvider가 필요합니다.')
  return c
}

export const STATUS_TEXT: Record<FeatureStatus, { label: string; tone: string }> = {
  disconnected: { label: '연결되지 않음', tone: 'bg-navy/10 text-navy/70' },
  model_available: { label: '모델 접근 가능', tone: 'bg-teal-50 text-teal-700' },
  verified: { label: '기능 지원 확인 완료', tone: 'bg-teal text-white' },
  unverified: { label: '기능 지원 미확인', tone: 'bg-gold-100 text-navy' },
  unsupported: { label: '현재 API에서 미지원', tone: 'bg-red-100 text-red-700' },
  billing_required: { label: '결제 또는 권한 설정 필요', tone: 'bg-orange-100 text-orange-800' },
}
