import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AiAction } from '../../components/common/AiAction'
import { ImageDrop, Notice, ProvenanceBadge, Segmented } from '../../components/common/ui'
import { ZoomViewer } from '../../components/editor/ZoomViewer'
import { ChapterShell, useTrySuccess } from '../../components/learn/ChapterShell'
import { RatioPicker, SendToBuilder, SizePicker } from '../../components/learn/helpers'
import { chapterById } from '../../data/chapters'
import { microStructureSvg } from '../../data/examples/art'
import { buildGenerate, buildUpscale, checkUpscaleInput, imageBlock } from '../../lib/gemini/requests'
import type { ImageSize } from '../../lib/gemini/types'
import { dataUrlBytes, downloadDataUrl, extFromMime, formatBytes, imageSize, splitDataUrl, svgToPng, toDataUrl } from '../../lib/image/image'
import { uid, type Provenance, type ZoomNote } from '../../lib/store/model'

interface Img { src: string; w: number; h: number; bytes: number }
const measure = async (src: string): Promise<Img> => { const d = await imageSize(src); return { src, w: d.width, h: d.height, bytes: dataUrlBytes(src) } }

function PixelGrid() {
  return (
    <div className="card grid gap-4 p-5 md:grid-cols-2">
      {[4, 16].map((n) => (
        <div key={n}>
          <div className="grid aspect-square w-full max-w-[220px] overflow-hidden rounded-lg border" style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>
            {Array.from({ length: n * n }, (_, i) => { const x = (i % n) / n - 0.5 + 0.5 / n, y = Math.floor(i / n) / n - 0.5 + 0.5 / n; const inside = x * x + y * y < 0.16; return <div key={i} style={{ background: inside ? '#F4A261' : '#FDF7EE' }} /> })}
          </div>
          <p className="mt-2 text-sm"><b>{n}×{n} 픽셀</b> — {n === 4 ? '타일이 적어 원이 계단처럼 보입니다.' : '타일이 많아질수록 원에 가까워집니다.'}</p>
        </div>
      ))}
    </div>
  )
}

function ExampleLab() {
  const [imgs, setImgs] = useState<Img[]>([])
  const [a, setA] = useState(0)
  useEffect(() => { Promise.all([200, 800, 2400].map(async (w) => measure(await svgToPng(microStructureSvg, w, Math.round(w * 0.75))))).then(setImgs) }, [])
  return (
    <div className="space-y-4">
      <PixelGrid />
      {imgs.length > 0 && (
        <>
          <Segmented label="비교할 해상도" value={String(a)} onChange={(v) => setA(+v)} options={imgs.map((im, i) => ({ value: String(i), label: `${im.w}×${im.h}` }))} />
          <div className="grid gap-4 md:grid-cols-2">
            <div><p className="mb-1 text-sm font-bold text-navy">선택한 해상도: {imgs[a].w}×{imgs[a].h}px · {formatBytes(imgs[a].bytes)}</p><ZoomViewer src={imgs[a].src} aspect={4 / 3} pixelated /></div>
            <div><p className="mb-1 text-sm font-bold text-navy">가장 높은 해상도: {imgs[2].w}×{imgs[2].h}px · {formatBytes(imgs[2].bytes)}</p><ZoomViewer src={imgs[2].src} aspect={4 / 3} /></div>
          </div>
          <Notice tone="gold">두 이미지를 크게 확대해 아래쪽 작은 글씨와 크리스타(주름) 구조를 비교해 보세요. 위의 크기·용량은 브라우저가 실제 파일을 측정한 값입니다. 이 예제는 같은 SVG를 해상도만 다르게 렌더링한 것으로, AI 생성 결과가 아닙니다.</Notice>
        </>
      )}
    </div>
  )
}

interface Out { original?: Img; result: Img; prov: Provenance }

function TryLab({ onDone }: { onDone: (o: Out) => void }) {
  const success = useTrySuccess()
  const [mode, setMode] = useState<'generate' | 'upscale'>('generate')
  const [prompt, setPrompt] = useState(chapterById('ch6').prompt)
  const [ratio, setRatio] = useState('1:1')
  const [size, setSize] = useState<ImageSize>('4K')
  const [up, setUp] = useState<'2K' | '4K' | '8K'>('4K')
  const [src, setSrc] = useState<Img | null>(null)
  const upErr = src ? checkUpscaleInput(src.w, src.h, up) : null
  return (
    <div className="card space-y-4 p-5">
      <Segmented label="작업" value={mode} onChange={setMode} options={[{ value: 'generate', label: '고해상도 이미지 생성' }, { value: 'upscale', label: '기존 이미지 업스케일' }]} />
      {mode === 'generate' ? (
        <div className="space-y-3">
          <div><label className="label" htmlFor="ch6-p">프롬프트</label><textarea id="ch6-p" className="input min-h-24" value={prompt} onChange={(e) => setPrompt(e.target.value)} /></div>
          <div className="flex flex-wrap items-center gap-3"><span className="label mb-0">비율</span><RatioPicker value={ratio} onChange={setRatio} /><span className="label mb-0">해상도</span><SizePicker value={size} onChange={setSize} /></div>
          <p className="text-xs text-ink/60">요청 방식: response_format.image_size로 해상도를 지정하는 일반 생성 요청입니다.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {src ? <div className="flex items-center gap-3"><img src={src.src} alt="원본" className="h-28 rounded-lg border" /><div className="text-sm">원본 {src.w}×{src.h}px · {formatBytes(src.bytes)}<br /><button className="text-xs underline" onClick={() => setSrc(null)}>다른 이미지</button></div></div>
            : <ImageDrop onImage={async (d) => setSrc(await measure(d))} label="업스케일할 이미지 올리기" />}
          <div className="flex items-center gap-3"><span className="label mb-0">목표 해상도</span><Segmented label="목표 해상도" value={up} onChange={setUp} options={[{ value: '2K', label: '2K' }, { value: '4K', label: '4K' }, { value: '8K', label: '8K' }]} /></div>
          {upErr && <Notice tone="stop">{upErr}</Notice>}
          <p className="text-xs text-ink/60">요청 방식: generation_config.image_config.task = "upscale". 입력은 이미지만 보내며 텍스트·화면 비율(aspect_ratio)·도구는 보내지 않습니다.</p>
        </div>
      )}
      <AiAction feature={mode === 'generate' ? 'high_res' : 'upscale'} label={mode === 'generate' ? `${size} 이미지 생성` : `${up}로 업스케일`} disabledReason={mode === 'upscale' ? (!src ? '이미지를 올려 주세요.' : upErr ?? undefined) : undefined}
        plan={() => {
          if (mode === 'generate') return { request: buildGenerate({ prompt, aspectRatio: ratio, imageSize: size }), task: 'generate', action: `고해상도 이미지 생성 (${size})`, expectedImages: '1장', resolution: size, costNotes: size === '4K' || size === '8K' ? ['고해상도일수록 처리 시간과 비용이 커질 수 있습니다.'] : undefined }
          if (!src) return '이미지를 올려 주세요.'
          if (upErr) return upErr
          const { mime, data } = splitDataUrl(src.src)
          return { request: buildUpscale({ images: [imageBlock(mime, data)], imageSize: up }), task: 'upscale', action: `UPSCALE — ${src.w}×${src.h} → ${up}`, expectedImages: '1장 (입력 1장당 1장)', resolution: up, costNotes: ['문서 기준 업스케일: 입력 1장당 1,120 토큰, 출력 2K 1,680 / 4K 3,780 / 8K 11,340 토큰'] }
        }}
        onResult={async (res, p) => {
          const r = await measure(toDataUrl(res.images[0].mimeType, res.images[0].data))
          success()
          onDone({ original: mode === 'upscale' ? src! : undefined, result: r, prov: { kind: 'ai', model: res.model, task: p.task, prompt: mode === 'generate' ? prompt : undefined, createdAt: Date.now(), elapsedMs: res.elapsedMs } })
        }} />
    </div>
  )
}

function Results({ o }: { o: Out }) {
  const [notes, setNotes] = useState<ZoomNote[]>([])
  const aspect = o.result.w / o.result.h
  const addNote = (n: { x: number; y: number; scale: number }) => {
    const title = window.prompt('이 위치의 학습 설명 제목을 입력하세요', '관찰 포인트')
    if (!title) return
    const text = window.prompt('설명을 입력하세요', '') ?? ''
    setNotes([...notes, { id: uid('note'), ...n, title, text }])
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-xs"><ProvenanceBadge p={o.prov} /><span className="chip bg-navy/10 text-navy">결과 {o.result.w}×{o.result.h}px · {formatBytes(o.result.bytes)}</span>{o.original && <span className="chip bg-navy/10 text-navy">원본 {o.original.w}×{o.original.h}px · {formatBytes(o.original.bytes)}</span>}{o.prov.kind === 'ai' && <span className="chip bg-navy/10 text-navy">처리 {(o.prov.elapsedMs! / 1000).toFixed(1)}초</span>}</div>
      <div className={`grid gap-4 ${o.original ? 'md:grid-cols-2' : ''}`}>
        {o.original && <div><p className="mb-1 text-sm font-bold">원본</p><ZoomViewer src={o.original.src} aspect={o.original.w / o.original.h} /></div>}
        <div><p className="mb-1 text-sm font-bold">결과 (더블클릭으로 설명 등록)</p><ZoomViewer src={o.result.src} aspect={aspect} notes={notes} onAddNote={addNote} /></div>
      </div>
      <Notice tone="warn">고해상도 결과가 반드시 더 선명하거나 과학적으로 정확한 것은 아닙니다. 업스케일 과정에서 AI가 없던 세부를 만들어 넣었는지 원본과 비교해 확인하세요.</Notice>
      <button className="btn-ghost" onClick={() => downloadDataUrl(o.result.src, `high-res.${extFromMime(splitDataUrl(o.result.src).mime)}`)}><Download size={16} />결과 다운로드</button>
    </div>
  )
}

export default function Ch6Resolution() {
  const [o, setO] = useState<Out | null>(null)
  return (
    <ChapterShell ch={chapterById('ch6')} example={<ExampleLab />} tryIt={<TryLab onDone={setO} />}
      results={o ? <Results o={o} /> : <p className="text-sm text-ink/60">결과 이미지의 실제 픽셀 크기·파일 용량·처리 시간을 측정해 보여드립니다.</p>}
      toBuilder={<SendToBuilder items={o ? [{ src: o.result.src, title: '고해상도 이미지' }] : []} provenance={o?.prov ?? { kind: 'manual', note: '' }} title="고해상도 이미지" />} />
  )
}
