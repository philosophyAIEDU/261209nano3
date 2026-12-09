// 모든 유료 API 요청은 이 컴포넌트를 거칩니다.
// 1) 실행 전 확인(작업·모델·해상도·예상 이미지 수·비용 가능성) 2) 중복 요청 방지 3) 자동 재시도 없음
import { ExternalLink, KeyRound, Play, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { summarizeRequest } from '../../lib/gemini/requests'
import type { InteractionRequest, InteractionResult, TaskKind } from '../../lib/gemini/types'
import { STATUS_TEXT, useApi, type FeatureId } from '../../state/ApiContext'
import { useUi } from '../../state/UiContext'
import { Collapse, ErrorBox, Modal, Notice, Spinner } from './ui'

export const PRICING_URL = 'https://ai.google.dev/gemini-api/docs/pricing'

export interface AiPlan {
  request: InteractionRequest
  task: TaskKind
  action: string
  expectedImages: string
  resolution?: string
  costNotes?: string[]
}

export function AiAction({ feature, label, plan, onResult, disabledReason, className }: {
  feature: FeatureId
  label: string
  plan: () => AiPlan | string // 문자열이면 실행할 수 없는 이유
  onResult: (r: InteractionResult, p: AiPlan) => void | Promise<void>
  disabledReason?: string
  className?: string
}) {
  const api = useApi()
  const ui = useUi()
  const [pending, setPending] = useState<AiPlan | null>(null)
  const [planError, setPlanError] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const abortRef = useRef<AbortController | null>(null)
  const status = api.featureStatus(feature)
  const blocked = status === 'unsupported'

  useEffect(() => {
    if (!running) return
    const t0 = Date.now()
    const id = setInterval(() => setElapsed(Math.round((Date.now() - t0) / 1000)), 500)
    return () => clearInterval(id)
  }, [running])

  const prepare = () => {
    setError(null)
    setPlanError('')
    const p = plan()
    if (typeof p === 'string') return setPlanError(p)
    setPending(p)
  }

  const execute = async () => {
    if (!pending || running) return
    const p = pending
    setPending(null)
    setRunning(true)
    setElapsed(0)
    abortRef.current = new AbortController()
    try {
      const r = await api.call(p.request, p.task, feature, abortRef.current.signal)
      await onResult(r, p)
    } catch (e) {
      setError(e)
    } finally {
      setRunning(false)
    }
  }

  if (!api.hasKey)
    return (
      <div className={className}>
        <button className="btn-ghost" onClick={ui.openSettings}><KeyRound size={16} />API Key 연결 후 {label}</button>
        <p className="mt-1 text-xs text-ink/60">API Key 없이도 위의 예제 체험은 모두 이용할 수 있습니다.</p>
      </div>
    )

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-2">
        {!running ? (
          <button className="btn-gold" onClick={prepare} disabled={!!disabledReason || blocked}><Play size={16} />{label}</button>
        ) : (
          <>
            <button className="btn-gold" disabled><Spinner label={`AI 처리 중… ${elapsed}초`} /></button>
            <button className="btn-ghost btn-sm" onClick={() => abortRef.current?.abort()}><Square size={12} />기다리지 않기</button>
          </>
        )}
        <span className={`chip ${STATUS_TEXT[status].tone}`}>{STATUS_TEXT[status].label}</span>
      </div>
      {disabledReason && <p className="mt-1 text-xs text-ink/70">{disabledReason}</p>}
      {blocked && <p className="mt-1 text-xs text-red-700">이 기능은 이번 세션에서 ‘현재 API에서 미지원’ 응답을 받아 실행 버튼을 비활성화했습니다. 예제 체험과 수동 편집 기능은 계속 이용할 수 있습니다.</p>}
      {running && <p className="mt-1 text-xs text-ink/60">복잡한 작업은 수 분이 걸릴 수 있습니다. ‘기다리지 않기’를 눌러도 이미 처리 중인 요청의 비용은 발생할 수 있습니다.</p>}
      {planError && <p className="mt-2 text-sm text-red-700">{planError}</p>}
      {!!error && <div className="mt-3"><ErrorBox error={error} onClose={() => setError(null)} /></div>}

      <Modal open={!!pending} onClose={() => setPending(null)} title="실행 전에 확인해 주세요">
        {pending && (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-2">
              <dt className="font-semibold text-navy/70">실행할 작업</dt><dd>{pending.action}</dd>
              <dt className="font-semibold text-navy/70">사용할 모델</dt><dd className="font-mono">{pending.request.model}</dd>
              <dt className="font-semibold text-navy/70">이미지 해상도</dt><dd>{pending.resolution ?? pending.request.response_format?.image_size ?? '모델 기본값'}</dd>
              <dt className="font-semibold text-navy/70">예상 이미지 수</dt><dd>{pending.expectedImages}</dd>
              <dt className="font-semibold text-navy/70">비용</dt><dd>본인 API 프로젝트에 <b>비용이 발생할 수 있습니다.</b> 정확한 금액은 Google 공식 가격표와 결제 콘솔에서 확인하세요.</dd>
            </dl>
            {pending.costNotes?.length ? <Notice tone="warn">{pending.costNotes.map((n) => <p key={n}>• {n}</p>)}</Notice> : null}
            {api.connection.nb3Listed === false && pending.request.model === 'gemini-nano-banana-3' && (
              <Notice tone="warn">연결 확인 시 받은 모델 목록에서 gemini-nano-banana-3를 찾지 못했습니다. 요청이 거절될 수 있습니다.</Notice>
            )}
            <Collapse title="보낼 요청 내용 보기 (API Key는 헤더로만 전송, 표시하지 않음)">
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-navy/5 p-3 font-mono text-xs">{summarizeRequest(pending.request)}</pre>
            </Collapse>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <a className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 underline" href={PRICING_URL} target="_blank" rel="noreferrer noopener">공식 가격 안내 <ExternalLink size={12} /></a>
              <div className="flex gap-2">
                <button className="btn-ghost" onClick={() => setPending(null)}>취소</button>
                <button className="btn-primary" onClick={execute} autoFocus>확인하고 실행</button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
