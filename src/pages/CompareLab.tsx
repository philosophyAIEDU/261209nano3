// 모델 비교 실험실 — 측정한 값만 표시, 사용자가 모델마다 직접 실행
import { useState } from 'react'
import { AiAction } from '../components/common/AiAction'
import { Notice, ProvenanceBadge } from '../components/common/ui'
import { RatioPicker } from '../components/learn/helpers'
import { KNOWN_IMAGE_MODELS } from '../lib/gemini/client'
import { buildGenerate, NANO_BANANA_3 } from '../lib/gemini/requests'
import { dataUrlBytes, formatBytes, inspectAlpha, toDataUrl } from '../lib/image/image'
import { useApi } from '../state/ApiContext'
import { useUi } from '../state/UiContext'

interface Run { model: string; src: string; w: number; h: number; bytes: number; elapsedMs: number; alpha: boolean; mime: string; usage?: unknown; at: number }

const DOC_FEATURES = [
  { label: '실제 투명 배경 (background: transparent)', nb3: '문서상 지원', other: '문서상 Nano Banana 3 전용 → 미지원' },
  { label: '레이어 분리', nb3: '문서상 지원', other: '문서상 Nano Banana 3 기능 → 미지원' },
  { label: 'SVG 출력 (svg_layering)', nb3: '문서상 지원', other: '문서상 Nano Banana 3 기능 → 미지원' },
  { label: '마스크 편집 (base_image/mask)', nb3: '문서상 지원', other: '문서상 Nano Banana 3 전용 → 미지원' },
  { label: '8K 해상도', nb3: '문서상 지원', other: '문서상 Nano Banana 3 전용 → 미지원' },
]

export default function CompareLab() {
  const api = useApi()
  const ui = useUi()
  const [prompt, setPrompt] = useState('대학교 생명과학 수업용 미토콘드리아 단면 교과서 일러스트, 외막·내막·크리스타·기질을 구분해서, 글자 없이')
  const [ratio, setRatio] = useState('1:1')
  const [runs, setRuns] = useState<Run[]>([])
  const available = api.connection.models.map((m) => m.id)
  const models = KNOWN_IMAGE_MODELS.filter((m) => available.includes(m.id) || (m.id === NANO_BANANA_3 && api.hasKey))

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">모델 비교 실험실</h1>
      <p className="mt-2 text-lg text-ink/80">같은 프롬프트·같은 조건으로 이전 Nano Banana 모델과 Nano Banana 3를 직접 비교해 보세요.</p>
      <div className="mt-4 space-y-2">
        <Notice tone="gold">이 실험실은 실제로 측정한 값(생성 시간, 해상도, 파일 크기, 알파 채널)만 보여 줍니다. 성능 점수를 임의로 매기지 않으며, 사용자의 확인 없이 여러 모델을 자동으로 호출하지 않습니다. 모델마다 ‘실행’을 눌러야 하며, 각 실행마다 비용이 발생할 수 있습니다.</Notice>
        {!api.hasKey && <Notice tone="info">API Key를 연결하고 ‘연결 확인’을 하면 이 키로 이용 가능한 모델이 표시됩니다. <button className="underline" onClick={ui.openSettings}>Gemini API 설정 열기</button></Notice>}
        {api.hasKey && api.connection.status !== 'connected' && <Notice tone="warn">‘Gemini API 설정’에서 연결 확인을 먼저 해 주세요. 모델 목록이 확인된 모델만 비교 대상으로 표시됩니다.</Notice>}
      </div>

      <div className="card mt-6 space-y-3 p-5">
        <label className="label" htmlFor="lab-p">공통 프롬프트</label>
        <textarea id="lab-p" className="input min-h-20" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        <div className="flex items-center gap-3"><span className="label mb-0">비율 (공통)</span><RatioPicker value={ratio} onChange={setRatio} /><span className="text-xs text-ink/60">해상도는 모델 기본값으로 두어 조건을 같게 합니다.</span></div>
        <div className="grid gap-3 md:grid-cols-2">
          {models.map((m) => (
            <div key={m.id} className="rounded-xl border border-navy/10 bg-ivory p-3">
              <p className="font-bold text-navy">{m.label} <span className="font-mono text-xs font-normal">{m.id}</span></p>
              <p className="mb-2 text-xs text-ink/60">{m.note}</p>
              <AiAction feature="generate" label="이 모델로 실행"
                plan={() => ({ request: buildGenerate({ model: m.id, prompt, aspectRatio: ratio }), task: 'generate', action: `모델 비교: ${m.label}`, expectedImages: '1장' })}
                onResult={async (res) => {
                  const im = res.images[0]
                  const src = toDataUrl(im.mimeType, im.data)
                  const a = await inspectAlpha(src)
                  setRuns((r) => [{ model: res.model, src, w: a.width, h: a.height, bytes: dataUrlBytes(src), elapsedMs: res.elapsedMs, alpha: a.hasTransparency, mime: im.mimeType, usage: res.usage, at: Date.now() }, ...r])
                }} />
            </div>
          ))}
        </div>
      </div>

      <h2 className="mb-3 mt-8 text-xl font-bold">측정 결과</h2>
      {runs.length === 0 ? <p className="text-sm text-ink/60">아직 실행한 결과가 없습니다. 측정하지 않은 값은 표시하지 않습니다.</p> : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {runs.map((r) => (
            <div key={r.at} className="card space-y-2 p-3 text-xs">
              <ProvenanceBadge p={{ kind: 'ai', model: r.model, task: 'generate', createdAt: r.at }} />
              <img src={r.src} alt={r.model} className="rounded-lg border" />
              <table className="w-full"><tbody>
                <tr><td className="text-ink/60">실제 생성 시간</td><td className="font-semibold">{(r.elapsedMs / 1000).toFixed(1)}초 (네트워크 포함)</td></tr>
                <tr><td className="text-ink/60">실제 해상도</td><td className="font-semibold">{r.w}×{r.h}px</td></tr>
                <tr><td className="text-ink/60">파일</td><td className="font-semibold">{r.mime} · {formatBytes(r.bytes)}</td></tr>
                <tr><td className="text-ink/60">투명 픽셀</td><td className="font-semibold">{r.alpha ? '있음' : '없음'}</td></tr>
                <tr><td className="text-ink/60">공식 사용량 정보</td><td className="font-mono">{r.usage ? JSON.stringify(r.usage).slice(0, 200) : '응답에 포함되지 않음'}</td></tr>
              </tbody></table>
            </div>
          ))}
        </div>
      )}

      <h2 className="mb-3 mt-10 text-xl font-bold">기능 지원 비교 (공식 문서 기준)</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] rounded-xl border border-navy/10 bg-white text-sm">
          <thead className="bg-navy/5 text-left"><tr><th className="p-3">기능</th><th className="p-3">Nano Banana 3</th><th className="p-3">이전 Nano Banana 모델</th></tr></thead>
          <tbody>{DOC_FEATURES.map((f) => <tr key={f.label} className="border-t border-navy/10"><td className="p-3 font-semibold">{f.label}</td><td className="p-3">{f.nb3}</td><td className="p-3">{f.other}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink/60">‘문서상 지원’은 실제 호출로 확인한 것이 아닙니다. 실제 지원 여부는 ‘Gemini API 설정’의 기능별 지원 상태(이번 세션 실제 호출 결과)를 확인하세요. 부분 편집 결과·선택 영역 밖 변경·참조 일관성 비교는 CHAPTER 03·05에서 같은 측정 도구로 확인할 수 있습니다.</p>
    </div>
  )
}
