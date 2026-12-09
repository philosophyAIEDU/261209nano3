import { CheckCircle2, ExternalLink, Eye, EyeOff, KeyRound, Plug, RefreshCw, ShieldCheck, Unplug } from 'lucide-react'
import { useState } from 'react'
import { KNOWN_IMAGE_MODELS } from '../../lib/gemini/client'
import { NANO_BANANA_3 } from '../../lib/gemini/requests'
import { FEATURES, STATUS_TEXT, useApi } from '../../state/ApiContext'
import { useUi } from '../../state/UiContext'
import { PRICING_URL } from '../common/AiAction'
import { Collapse, ErrorBox, Modal, Notice, Segmented, Spinner } from '../common/ui'

const KEY_URL = 'https://aistudio.google.com/apikey'

const STEPS = [
  'Google AI Studio(aistudio.google.com)에 접속합니다.',
  'Google 계정으로 로그인합니다.',
  'API Key 발급 메뉴(Get API key)로 이동합니다.',
  'API 프로젝트를 선택하거나 새로 생성합니다.',
  'API Key를 발급받습니다(Create API key).',
  '필요한 경우 결제(Billing) 및 API 사용 권한을 설정합니다.',
  '발급받은 API Key를 Living Textbook에 입력합니다.',
  '‘연결 확인’을 누릅니다.',
]

export function ApiSettingsModal() {
  const ui = useUi()
  const api = useApi()
  const [draft, setDraft] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState<unknown>(null)

  const connect = async () => {
    setErr(null)
    if (draft.trim()) {
      api.setKey(draft)
      setDraft('')
    }
    // setKey 직후 상태 반영을 위해 다음 틱에 확인
    setTimeout(async () => {
      try {
        await api.checkConnection()
      } catch (e) {
        setErr(e)
      }
    }, 0)
  }

  const c = api.connection
  const imageModels = c.models.filter((m) => /image|nano-banana/i.test(m.id))

  return (
    <Modal open={ui.settingsOpen} onClose={ui.closeSettings} title="나만의 Gemini API 연결하기" wide>
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-4">
          <p className="text-sm leading-relaxed">Google AI Studio에서 발급받은 API Key를 연결하면 지원되는 Nano Banana 이미지 생성 기능을 직접 사용할 수 있습니다.</p>
          <Notice tone="gold" title="API가 무엇인가요?">
            API는 우리가 만든 웹사이트와 Google의 AI 서비스를 연결하는 <b>통로</b>입니다. API Key는 그 통로를 사용할 수 있도록 해 주는 <b>개인 인증 열쇠</b>입니다.
          </Notice>

          <div>
            <label className="label" htmlFor="api-key-input">Gemini API Key</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input id="api-key-input" className="input pr-10 font-mono" type={show ? 'text' : 'password'} autoComplete="off" spellCheck={false} data-lpignore="true" data-1p-ignore
                  placeholder={api.hasKey ? `연결된 키: ${api.maskedKey} (변경하려면 새 키 입력)` : 'AIza로 시작하는 키를 붙여 넣으세요'} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && connect()} />
                <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 text-navy/60" onClick={() => setShow(!show)} aria-label={show ? '키 숨기기' : '키 표시'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn-primary" onClick={connect} disabled={(!draft.trim() && !api.hasKey) || c.status === 'checking'}>
                {c.status === 'checking' ? <Spinner label="확인 중" /> : <><Plug size={16} />{draft.trim() && api.hasKey ? 'API Key 변경 후 연결 확인' : '연결 확인'}</>}
              </button>
              {api.hasKey && <button className="btn-ghost" onClick={() => { api.clearKey(); setErr(null) }}><Unplug size={16} />연결 해제</button>}
              <a className="btn-ghost" href={KEY_URL} target="_blank" rel="noreferrer noopener"><KeyRound size={16} />API Key 발급 페이지 <ExternalLink size={12} /></a>
            </div>
            <p className="mt-2 text-xs text-ink/60">연결 확인은 모델 목록 조회(GET /v1beta/models)만 수행하며 이미지 생성 비용이 발생하지 않습니다.</p>
          </div>

          {!!err && <ErrorBox error={err} />}
          {c.status === 'connected' && (
            <Notice tone="info" title="연결되었습니다">
              <p className="flex items-center gap-1"><CheckCircle2 size={14} />이 키로 {c.models.length}개 모델을 조회했습니다.</p>
              <p className="mt-1">{c.nb3Listed ? <>목표 모델 <code className="font-mono">{NANO_BANANA_3}</code>가 목록에 있습니다.</> : <>목표 모델 <code className="font-mono">{NANO_BANANA_3}</code>가 모델 목록에서 확인되지 않았습니다. 기능 실행이 거절될 수 있습니다.</>}</p>
            </Notice>
          )}

          <div>
            <p className="label">요청 경로</p>
            <Segmented label="요청 경로" value={api.transport} onChange={api.setTransport} options={[{ value: 'direct', label: '브라우저 → Google 직접 (권장)' }, { value: 'netlify', label: 'Netlify Functions 경유' }]} />
            <p className="mt-2 text-xs leading-relaxed text-ink/70">
              {api.transport === 'direct'
                ? '사용자의 브라우저가 Google API(generativelanguage.googleapis.com)로 직접 요청합니다. API Key는 이 사이트의 서버를 거치지 않습니다.'
                : 'Netlify 서버 함수가 요청을 Google로 전달합니다. 이때 서버가 사용자의 키를 일시적으로 수신하지만 저장·기록하지 않습니다. Netlify 문서 기준 실행 60초·응답 20MB 제한이 있어 레이어 분리·4K/8K·SVG 같은 긴 작업은 실패할 수 있습니다. 브라우저 직접 연결이 차단된 환경에서만 사용하세요.'}
            </p>
          </div>

          <Collapse title="API Key 보안 — 이렇게 다룹니다" icon={<ShieldCheck size={16} />}>
            <ul className="list-disc space-y-1 pl-5">
              <li>입력한 키는 <b>현재 페이지의 메모리</b>에만 있습니다. 새로고침하거나 창을 닫으면 다시 입력해야 합니다.</li>
              <li>LocalStorage, SessionStorage, IndexedDB, 쿠키, URL에 저장하지 않습니다.</li>
              <li>콘솔·서버 로그에 기록하지 않고, 오류 메시지에서도 가립니다.</li>
              <li>교재 내보내기 파일과 보관함에는 키가 포함되지 않습니다(저장 전 자동 검사).</li>
              <li>Google API 외의 서버로는 키를 보내지 않습니다(사이트 보안 정책 connect-src로 제한).</li>
              <li>연결 해제를 누르면 메모리에서 키를 지웁니다.</li>
            </ul>
          </Collapse>
        </div>

        <div className="space-y-4">
          <div className="card p-4">
            <p className="mb-2 text-sm font-bold text-navy">기능별 지원 상태</p>
            <ul className="space-y-1.5">
              {FEATURES.map((f) => {
                const s = api.featureStatus(f.id)
                return (
                  <li key={f.id} className="flex items-center justify-between gap-2 text-xs">
                    <span><b className="text-navy">{f.label}</b><span className="block text-ink/60">{f.docNote}</span></span>
                    <span className={`chip shrink-0 ${STATUS_TEXT[s].tone}`}>{STATUS_TEXT[s].label}</span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-ink/60">모델이 목록에 있다고 모든 세부 기능을 쓸 수 있는 것은 아닙니다. ‘기능 지원 확인 완료’는 이번 세션에서 해당 기능을 실제로 호출해 성공했을 때만 표시됩니다.</p>
          </div>

          {c.status === 'connected' && (
            <div className="card p-4">
              <p className="mb-2 flex items-center justify-between text-sm font-bold text-navy">이용 가능한 이미지 모델 <button className="text-navy/60" onClick={connect} aria-label="다시 확인"><RefreshCw size={14} /></button></p>
              {imageModels.length ? (
                <ul className="space-y-1 text-xs">
                  {imageModels.map((m) => <li key={m.id} className="font-mono">{m.id}{KNOWN_IMAGE_MODELS.find((k) => k.id === m.id) ? <span className="ml-1 font-sans text-ink/60">({KNOWN_IMAGE_MODELS.find((k) => k.id === m.id)!.label})</span> : null}</li>)}
                </ul>
              ) : <p className="text-xs text-ink/60">이름에 image가 포함된 모델이 목록에 없습니다.</p>}
            </div>
          )}

          <Collapse title="처음이신가요? API Key 발급 안내 (8단계)">
            <ol className="list-decimal space-y-1 pl-5">{STEPS.map((s) => <li key={s}>{s}</li>)}</ol>
            <Notice tone="warn"><p>API Key를 발급받았다고 모든 모델을 무료로 이용할 수 있는 것은 아닙니다. 이미지 모델은 결제 설정이 필요할 수 있으며, 비용은 키를 발급한 본인의 프로젝트에 청구됩니다.</p></Notice>
          </Collapse>
          <a className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 underline" href={PRICING_URL} target="_blank" rel="noreferrer noopener">Gemini API 공식 가격 안내 <ExternalLink size={14} /></a>
        </div>
      </div>
    </Modal>
  )
}
