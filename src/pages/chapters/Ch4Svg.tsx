import { useState } from 'react'
import { AiAction } from '../../components/common/AiAction'
import { ImageDrop, Notice, ProvenanceBadge, Segmented } from '../../components/common/ui'
import { SvgEditor } from '../../components/editor/SvgEditor'
import { ChapterShell, useTrySuccess } from '../../components/learn/ChapterShell'
import { RatioPicker, SendToBuilder, SizePicker } from '../../components/learn/helpers'
import { chapterById } from '../../data/chapters'
import { infographicSvg } from '../../data/examples/art'
import { buildSvgLayering, imageBlock } from '../../lib/gemini/requests'
import type { ImageSize } from '../../lib/gemini/types'
import { dataUrlBytes, formatBytes, splitDataUrl, svgToDataUrl, toDataUrl } from '../../lib/image/image'
import type { Provenance } from '../../lib/store/model'
import { inspectSvg, sanitizeSvg } from '../../lib/svg/sanitize'

function ExampleLab() {
  const [svg, setSvg] = useState(infographicSvg)
  const [edits, setEdits] = useState(0)
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs"><span className="chip bg-teal-50 text-teal-700">수정 횟수 {edits}회</span><span className="chip bg-navy text-white">AI 호출 0회 · 비용 0원</span>
        <button className="btn-ghost btn-sm" onClick={() => { setSvg(infographicSvg); setEdits(0) }}>처음 상태로</button></div>
      <SvgEditor svg={svg} onChange={(s) => { setSvg(s); setEdits((n) => n + 1) }} filename="cell-respiration-infographic" />
      <Notice tone="gold">제목이나 설명을 고쳐 보세요. 글자는 SVG 안의 &lt;text&gt; 요소이므로 AI를 다시 부르지 않고 바로 바뀝니다. 레이어를 숨기면 ‘설명을 가린 퀴즈 자료’도 만들 수 있습니다.</Notice>
    </div>
  )
}

interface Out { svg: string; preview?: string; prov: Provenance; sizes: { svg: number; png?: number } }

function TryLab({ onDone }: { onDone: (o: Out) => void }) {
  const success = useTrySuccess()
  const [mode, setMode] = useState<'text' | 'image'>('text')
  const [prompt, setPrompt] = useState(chapterById('ch4').prompt)
  const [src, setSrc] = useState<string | null>(null)
  const [ratio, setRatio] = useState('3:4')
  const [size, setSize] = useState<ImageSize>('2K')
  const imagePrompt = '이 교육용 인포그래픽을 수정 가능한 레이어형 SVG로 변환해 줘. 제목과 설명은 편집 가능한 텍스트 요소로 표현하고 주요 이미지 요소는 개별 레이어로 관리할 수 있도록 만들어 줘.'
  return (
    <div className="card space-y-4 p-5">
      <Segmented label="SVG 생성 방식" value={mode} onChange={(m) => { setMode(m); setPrompt(m === 'text' ? chapterById('ch4').prompt : imagePrompt) }} options={[{ value: 'text', label: 'Text-to-SVG (글로 만들기)' }, { value: 'image', label: 'Image-to-SVG (이미지 변환)' }]} />
      {mode === 'image' && (src ? <div><img src={src} alt="변환할 이미지" className="max-h-48 rounded-lg border" /><button className="btn-ghost btn-sm mt-2" onClick={() => setSrc(null)}>다른 이미지</button></div> : <ImageDrop onImage={(d) => setSrc(d)} label="SVG로 바꿀 인포그래픽 이미지" />)}
      <div><label className="label" htmlFor="ch4-p">프롬프트</label><textarea id="ch4-p" className="input min-h-24" value={prompt} onChange={(e) => setPrompt(e.target.value)} /></div>
      <div className="flex flex-wrap items-center gap-3"><span className="label mb-0">비율</span><RatioPicker value={ratio} onChange={setRatio} /><span className="label mb-0">해상도</span><SizePicker value={size} onChange={setSize} allowed={['1K', '2K', '4K']} /></div>
      <p className="text-xs text-ink/60">SVG 레이어링은 단일 요청만 지원하므로 이전 대화 이어서 편집(previous_interaction_id)이나 도구(tools)를 함께 보내지 않습니다. 지원 해상도 범위는 문서에 명시된 값만 선택 가능하게 했으며, 8K는 SVG 작업에 대해 확인되지 않아 제외했습니다.</p>
      <AiAction feature="svg_layering" label="레이어형 SVG 생성" disabledReason={mode === 'image' && !src ? '변환할 이미지를 올려 주세요.' : undefined}
        plan={() => {
          if (mode === 'image' && !src) return '변환할 이미지를 올려 주세요.'
          const source = mode === 'image' && src ? (() => { const { mime, data } = splitDataUrl(src); return imageBlock(mime, data) })() : undefined
          return { request: buildSvgLayering({ prompt, source, aspectRatio: ratio, imageSize: size }), task: 'svg_layering', action: `SVG_LAYERING — ${mode === 'text' ? 'Text-to-SVG' : 'Image-to-SVG'}`, expectedImages: 'SVG 1개 + PNG 미리보기 1장', costNotes: ['SVG에 새로 생성되어 삽입되는 이미지 레이어에도 비용이 발생할 수 있습니다.'] }
        }}
        onResult={(res) => {
          const svgBlock = res.images.find((i) => i.mimeType.includes('svg'))!
          const raw = decodeURIComponent(escape(atob(svgBlock.data)))
          const pngBlock = res.images.find((i) => !i.mimeType.includes('svg'))
          success()
          onDone({ svg: sanitizeSvg(raw), preview: pngBlock ? toDataUrl(pngBlock.mimeType, pngBlock.data) : undefined, prov: { kind: 'ai', model: res.model, task: 'svg_layering', prompt, createdAt: Date.now(), elapsedMs: res.elapsedMs }, sizes: { svg: raw.length, png: pngBlock ? dataUrlBytes(toDataUrl(pngBlock.mimeType, pngBlock.data)) : undefined } })
        }} />
    </div>
  )
}

function Results({ o, setSvg }: { o: Out; setSvg: (s: string) => void }) {
  const info = (() => { try { return inspectSvg(o.svg) } catch { return null } })()
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-xs"><ProvenanceBadge p={o.prov} /><span className="chip bg-navy/10 text-navy">SVG {formatBytes(o.sizes.svg)}</span>{o.sizes.png && <span className="chip bg-navy/10 text-navy">PNG 미리보기 {formatBytes(o.sizes.png)}</span>}
        {info && <span className="chip bg-navy/10 text-navy">편집 가능한 글자 {info.textCount} · 래스터 이미지 {info.rasterCount} · 벡터 도형 {info.vectorCount}</span>}</div>
      {info && info.rasterCount > 0 && <Notice tone="warn">이 SVG에는 래스터(픽셀) 이미지 레이어가 {info.rasterCount}개 포함되어 있습니다. 그 안의 글자는 수정할 수 없고 이동·숨기기만 가능합니다.</Notice>}
      <SvgEditor svg={o.svg} onChange={setSvg} filename="ai-layered" />
      {o.preview && <details className="text-sm"><summary className="cursor-pointer font-semibold">모델이 함께 반환한 PNG 미리보기 보기</summary><img src={o.preview} alt="PNG 미리보기" className="mt-2 max-h-96 rounded-lg border" /></details>}
    </div>
  )
}

export default function Ch4Svg() {
  const [o, setO] = useState<Out | null>(null)
  return (
    <ChapterShell ch={chapterById('ch4')} example={<ExampleLab />} tryIt={<TryLab onDone={setO} />}
      results={o ? <Results o={o} setSvg={(svg) => setO({ ...o, svg })} /> : <p className="text-sm text-ink/60">반환된 SVG를 안전하게 정리한 뒤, 편집 가능한 글자와 래스터 이미지를 구분해 보여드립니다.</p>}
      toBuilder={<SendToBuilder items={o ? [{ src: svgToDataUrl(o.svg), title: '레이어형 SVG' }] : []} provenance={o?.prov ?? { kind: 'manual', note: '' }} title="레이어형 SVG" />} />
  )
}
