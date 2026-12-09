import { useEffect, useMemo, useState } from 'react'
import { AiAction } from '../../components/common/AiAction'
import { ImageDrop, Notice, ProvenanceBadge, Segmented } from '../../components/common/ui'
import { LayerPanel } from '../../components/editor/LayerPanel'
import { LayerStage, type StageBg } from '../../components/editor/LayerStage'
import { ChapterShell, useTrySuccess } from '../../components/learn/ChapterShell'
import { closestRatio, RatioPicker, SendToBuilder, SizePicker } from '../../components/learn/helpers'
import { chapterById } from '../../data/chapters'
import { cellComposite, cellLayers, cellOrder, svgUrl } from '../../data/examples/art'
import { buildLayerDecomposition, imageBlock } from '../../lib/gemini/requests'
import type { ImageSize, InteractionResult } from '../../lib/gemini/types'
import { dataUrlBytes, formatBytes, imageSize, inspectAlpha, splitDataUrl, svgToPng, toDataUrl, type AlphaReport } from '../../lib/image/image'
import type { Layer, Provenance } from '../../lib/store/model'

const EX: Provenance = { kind: 'example', note: '직접 제작한 설명용 SVG' }

function exampleLayers(): Layer[] {
  return cellOrder.map((o, i) => ({
    id: o.key, src: svgUrl(cellLayers[o.key]), x: 0, y: 0, w: 1, h: 1, rotation: 0, visible: true,
    explodeDx: o.dx, explodeDy: o.dy, assemble: i > 0, isBackground: i === 0, provenance: EX, info: { name: o.name, englishName: o.en },
  }))
}

/** AI 결과의 분해 방향: 레이어 순서에 따라 원형으로 펼침 */
function spread(i: number, n: number) {
  if (i === 0) return { dx: 0, dy: 0 }
  const a = (2 * Math.PI * (i - 1)) / Math.max(1, n - 1) - Math.PI / 2
  return { dx: Math.cos(a) * 0.3, dy: Math.sin(a) * 0.3 }
}

function ExampleLab() {
  const [layers, setLayers] = useState<Layer[]>(exampleLayers)
  const [explode, setExplode] = useState(0)
  const [sel, setSel] = useState<string | null>('mitochondria')
  const [bg, setBg] = useState<StageBg>('ivory')
  const selected = layers.find((l) => l.id === sel)
  return (
    <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-3">
        <LayerStage layers={layers} aspect={800 / 600} explode={explode} selectedId={sel} onSelect={setSel} onChange={setLayers} editable bg={bg} label="동물세포 레이어 캔버스" />
        <label className="block text-sm font-semibold text-navy">분해 정도 {Math.round(explode * 100)}% <span className="font-normal text-ink/60">(0% 재조합 ↔ 100% 분해)</span>
          <input type="range" min={0} max={100} value={explode * 100} onChange={(e) => setExplode(+e.target.value / 100)} className="mt-1 w-full accent-[#DDB76B]" />
        </label>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold">투명도 확인 배경:</span>
          <Segmented<StageBg> label="배경" value={bg} onChange={setBg} options={[{ value: 'ivory', label: '아이보리' }, { value: 'checker', label: '체크무늬(투명 표시)' }, { value: 'white', label: '흰색' }, { value: 'navy', label: '네이비' }]} />
          <button className="btn-ghost btn-sm" onClick={() => { let t = 0; const id = setInterval(() => { t += 0.05; setExplode(Math.min(1, t)); if (t >= 1) clearInterval(id) }, 30) }}>분해 애니메이션 ▶</button>
        </div>
        {selected && (
          <div className="rounded-xl border border-gold/40 bg-white p-4 text-sm">
            <p className="font-bold text-navy">{selected.info.name} <span className="font-normal text-ink/60">{selected.info.englishName}</span></p>
            <p className="mt-1 text-ink/80">이 레이어는 원본과 같은 크기(800×600)의 투명 이미지입니다. 그림이 없는 부분은 완전히 투명해서, 다른 레이어 위에 겹쳐도 가리지 않습니다.</p>
          </div>
        )}
      </div>
      <div>
        <p className="mb-2 text-sm font-bold text-navy">분리된 레이어 목록</p>
        <LayerPanel layers={layers} onChange={setLayers} selectedId={sel} onSelect={setSel} zipName="animal-cell-layers" />
      </div>
    </div>
  )
}

interface AiLayerResult {
  layers: Layer[]
  reports: (AlphaReport & { bytes: number; mime: string })[]
  res: InteractionResult
  sourceSrc: string
}

function TryLab({ onDone }: { onDone: (r: AiLayerResult) => void }) {
  const success = useTrySuccess()
  const [src, setSrc] = useState<string | null>(null)
  const [dims, setDims] = useState<{ width: number; height: number } | null>(null)
  const [ratio, setRatio] = useState('5:4')
  const [size, setSize] = useState<ImageSize>('2K')
  const [prompt, setPrompt] = useState(chapterById('ch1').prompt)
  const [names, setNames] = useState('세포막과 세포질, 소포체, 핵, 미토콘드리아, 골지체, 리소좀')

  useEffect(() => {
    if (!src) return
    imageSize(src).then((d) => { setDims(d); setRatio(closestRatio(d.width, d.height)) })
  }, [src])

  const useExample = async () => setSrc(await svgToPng(cellComposite(), 1000, 750))

  const fullPrompt = names.trim() ? `${prompt}\n분리할 주요 객체(뒤에서 앞 순서): ${names}. 각 객체는 원본과 정확히 같은 좌표에 위치해야 합니다.` : prompt

  return (
    <div className="card space-y-4 p-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <p className="label">1. 원본 이미지</p>
          {src ? <img src={src} alt="분리할 원본" className="max-h-64 w-full rounded-lg border border-navy/10 object-contain" /> : <ImageDrop onImage={(d) => setSrc(d)} />}
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost btn-sm" onClick={useExample}>예제 세포 그림을 원본으로 사용</button>
            {src && <button className="btn-ghost btn-sm" onClick={() => { setSrc(null); setDims(null) }}>다른 이미지</button>}
          </div>
          {dims && <p className="text-xs text-ink/60">원본 {dims.width}×{dims.height}px → 문서에서 확인된 비율 중 가장 가까운 {ratio}로 요청</p>}
        </div>
        <div className="space-y-3">
          <div><label className="label" htmlFor="ch1-prompt">2. 프롬프트 (수정 가능)</label><textarea id="ch1-prompt" className="input min-h-28" value={prompt} onChange={(e) => setPrompt(e.target.value)} /></div>
          <div><label className="label" htmlFor="ch1-names">분리할 객체 이름 (선택, 정확도에 도움)</label><input id="ch1-names" className="input" value={names} onChange={(e) => setNames(e.target.value)} /></div>
          <div className="flex flex-wrap items-center gap-3"><span className="label mb-0">비율</span><RatioPicker value={ratio} onChange={setRatio} /><span className="label mb-0">해상도</span><SizePicker value={size} onChange={setSize} /></div>
        </div>
      </div>
      <Notice tone="gold">배경을 포함한 장면 전체를 분해하므로 background 옵션을 보내지 않습니다(AUTO). 첫 번째 결과는 객체가 제거된 배경, 이후는 원본 캔버스에 정렬된 투명 전경 레이어입니다.</Notice>
      <AiAction feature="layer_decomposition" label="레이어 분리 실행" disabledReason={src ? undefined : '원본 이미지를 먼저 선택해 주세요.'}
        plan={() => {
          if (!src) return '원본 이미지를 먼저 선택해 주세요.'
          const { data } = splitDataUrl(src)
          return {
            request: buildLayerDecomposition({ source: imageBlock('image/png', data), prompt: fullPrompt, aspectRatio: ratio, imageSize: size, thinking: 'high' }),
            task: 'layer_decomposition', action: 'Layer Decomposition — 장면 전체 레이어 분리', expectedImages: '3~6장 (배경 1장 + 전경 객체 레이어)', resolution: size,
            costNotes: ['레이어마다 별도의 이미지 출력 비용이 발생할 수 있습니다.', '문서 권장 대기 시간은 300초 이상입니다.'],
          }
        }}
        onResult={async (res) => {
          const prov: Provenance = { kind: 'ai', model: res.model, task: 'layer_decomposition', prompt: fullPrompt, createdAt: Date.now(), elapsedMs: res.elapsedMs }
          const imgs = res.images.filter((i) => !i.mimeType.includes('svg'))
          const layers: Layer[] = imgs.map((im, i) => ({
            id: `ai_${i}`, src: toDataUrl(im.mimeType, im.data), x: 0, y: 0, w: 1, h: 1, rotation: 0, visible: true,
            explodeDx: spread(i, imgs.length).dx, explodeDy: spread(i, imgs.length).dy, assemble: i > 0, isBackground: i === 0,
            provenance: prov, info: { name: i === 0 ? '배경 (Layer 0)' : `레이어 ${i}` },
          }))
          const nameList = names.split(',').map((s) => s.trim()).filter(Boolean)
          layers.forEach((l, i) => { if (i > 0 && nameList[i - 1]) l.info.name = `레이어 ${i} (${nameList[i - 1]}?)` })
          const reports = await Promise.all(layers.map(async (l) => ({ ...(await inspectAlpha(l.src)), bytes: dataUrlBytes(l.src), mime: splitDataUrl(l.src).mime })))
          success()
          onDone({ layers, reports, res, sourceSrc: src! })
        }} />
    </div>
  )
}

function ResultView({ r, setLayers }: { r: AiLayerResult; setLayers: (l: Layer[]) => void }) {
  const [explode, setExplode] = useState(0)
  const [sel, setSel] = useState<string | null>(null)
  const [aspect, setAspect] = useState(1)
  useEffect(() => { imageSize(r.layers[0].src).then((d) => setAspect(d.width / d.height)) }, [r.layers])
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2"><ProvenanceBadge p={r.layers[0].provenance} /><span className="chip bg-navy/10 text-navy">반환 레이어 {r.layers.length}개</span><span className="chip bg-navy/10 text-navy">실제 처리 시간 {(r.res.elapsedMs / 1000).toFixed(1)}초</span></div>
      <Notice tone="warn">가려져 있던 부분(특히 배경 레이어)은 AI가 재구성했을 수 있습니다. 레이어 이름은 순서를 기준으로 붙인 추정이므로 직접 확인해 이름을 고쳐 주세요.</Notice>
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-2">
          <LayerStage layers={r.layers} aspect={aspect} explode={explode} selectedId={sel} onSelect={setSel} onChange={setLayers} editable bg="checker" />
          <input type="range" min={0} max={100} value={explode * 100} onChange={(e) => setExplode(+e.target.value / 100)} className="w-full accent-[#DDB76B]" aria-label="분해 정도" />
        </div>
        <LayerPanel layers={r.layers} onChange={setLayers} selectedId={sel} onSelect={setSel} zipName="ai-layers" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] rounded-xl border border-navy/10 bg-white text-xs">
          <thead className="bg-navy/5 text-left"><tr><th className="p-2">레이어</th><th className="p-2">형식</th><th className="p-2">해상도</th><th className="p-2">용량</th><th className="p-2">알파 채널</th><th className="p-2">투명 픽셀</th><th className="p-2">반투명</th></tr></thead>
          <tbody>{r.layers.map((l, i) => { const a = r.reports[i]; return (
            <tr key={l.id} className="border-t border-navy/10"><td className="p-2 font-semibold">{l.info.name}</td><td className="p-2">{a.mime}</td><td className="p-2">{a.width}×{a.height}</td><td className="p-2">{formatBytes(a.bytes)}</td>
              <td className="p-2">{a.hasTransparency ? '있음 (실제 투명)' : '없음 (불투명)'}</td><td className="p-2">{(a.transparentRatio * 100).toFixed(1)}%</td><td className="p-2">{(a.semiTransparentRatio * 100).toFixed(1)}%</td></tr>) })}</tbody>
        </table>
      </div>
      {r.res.texts.length > 0 && <p className="text-xs text-ink/70">모델 텍스트 응답: {r.res.texts.join(' ').slice(0, 400)}</p>}
    </div>
  )
}

export default function Ch1Layers() {
  const ch = chapterById('ch1')
  const [result, setResult] = useState<AiLayerResult | null>(null)
  const items = useMemo(() => result?.layers.map((l) => ({ src: l.src, title: l.info.name })) ?? [], [result])
  return (
    <ChapterShell ch={ch}
      example={<ExampleLab />}
      tryIt={<TryLab onDone={setResult} />}
      results={result ? <ResultView r={result} setLayers={(layers) => setResult({ ...result, layers })} /> : <p className="text-sm text-ink/60">AI 레이어 분리를 실행하면 반환된 레이어의 형식·해상도·알파 채널·처리 시간을 이곳에서 확인할 수 있습니다.</p>}
      toBuilder={<SendToBuilder items={items} provenance={result?.layers[0].provenance ?? EX} title="AI 레이어 분리" asLayers />}
    />
  )
}
