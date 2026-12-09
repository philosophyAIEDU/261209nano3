import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AiAction } from '../../components/common/AiAction'
import { ImageDrop, Notice, ProvenanceBadge, Segmented } from '../../components/common/ui'
import { ChapterShell, useTrySuccess } from '../../components/learn/ChapterShell'
import { RatioPicker, SendToBuilder, SizePicker } from '../../components/learn/helpers'
import { chapterById } from '../../data/chapters'
import { mitoAlone, svgUrl } from '../../data/examples/art'
import { buildSegmentation, buildTransparent, imageBlock } from '../../lib/gemini/requests'
import type { ImageSize } from '../../lib/gemini/types'
import { dataUrlBytes, downloadDataUrl, flattenOnColor, formatBytes, inspectAlpha, loadImage, splitDataUrl, toDataUrl, type AlphaReport } from '../../lib/image/image'
import type { Provenance } from '../../lib/store/model'

/** 예제 3종을 브라우저에서 실제 PNG로 만듭니다: 흰 배경 / 체크무늬를 그린 가짜 / 실제 투명 */
async function makeExamples() {
  const img = await loadImage(svgUrl(mitoAlone))
  const make = (bg: 'none' | 'white' | 'checker') => {
    const c = document.createElement('canvas')
    c.width = 400
    c.height = 400
    const ctx = c.getContext('2d')!
    if (bg === 'white') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 400, 400) }
    if (bg === 'checker') for (let y = 0; y < 400; y += 16) for (let x = 0; x < 400; x += 16) { ctx.fillStyle = (x + y) / 16 % 2 ? '#e5e7eb' : '#ffffff'; ctx.fillRect(x, y, 16, 16) }
    ctx.drawImage(img, 0, 0, 400, 400)
    return c.toDataURL('image/png')
  }
  return { white: make('white'), checker: make('checker'), real: make('none') }
}

const BG_OPTIONS = [{ value: '#ffffff', label: '흰색' }, { value: '#111827', label: '검은색' }, { value: '#3D7CC9', label: '파란색' }, { value: 'custom', label: '사용자 지정' }]

export function AlphaCard({ src, title, report }: { src: string; title: string; report?: AlphaReport | null }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-bold text-navy">{title}</p>
      <div className="checker overflow-hidden rounded-lg border border-navy/10"><img src={src} alt={title} className="mx-auto max-h-48 object-contain" /></div>
      {report ? (
        <div className={`rounded-lg p-2 text-xs ${report.hasTransparency ? 'bg-teal-50 text-teal-700' : 'bg-orange-50 text-orange-900'}`}>
          <p className="font-bold">{report.hasTransparency ? '✓ 실제 투명 이미지 (알파 채널에 투명 픽셀 있음)' : '✗ 투명하지 않음 (모든 픽셀이 불투명)'}</p>
          <p>투명 {(report.transparentRatio * 100).toFixed(1)}% · 반투명 {(report.semiTransparentRatio * 100).toFixed(1)}% · 불투명 {(report.opaqueRatio * 100).toFixed(1)}%</p>
          <p>{report.width}×{report.height}px · {formatBytes(dataUrlBytes(src))}</p>
          {report.looksLikePaintedChecker && <p className="mt-1 font-semibold">체크무늬가 픽셀로 그려져 있습니다 — 투명처럼 보이지만 실제로는 불투명합니다.</p>}
        </div>
      ) : <p className="text-xs text-ink/60">검사 중…</p>}
    </div>
  )
}

function ExampleLab() {
  const [ex, setEx] = useState<Awaited<ReturnType<typeof makeExamples>> | null>(null)
  const [reports, setReports] = useState<Record<string, AlphaReport>>({})
  const [bg, setBg] = useState('#3D7CC9')
  const [custom, setCustom] = useState('#DDB76B')
  const [mine, setMine] = useState<{ src: string; report?: AlphaReport } | null>(null)
  useEffect(() => {
    makeExamples().then(async (e) => {
      setEx(e)
      setReports({ white: await inspectAlpha(e.white), checker: await inspectAlpha(e.checker), real: await inspectAlpha(e.real) })
    })
  }, [])
  const color = bg === 'custom' ? custom : bg
  if (!ex) return <p className="text-sm">예제 준비 중…</p>
  return (
    <div className="space-y-5">
      <div className="card p-5">
        <p className="mb-3 text-sm font-bold text-navy">RGBA — 한 픽셀에 담긴 네 가지 숫자</p>
        <div className="grid grid-cols-2 gap-2 text-center text-sm sm:grid-cols-4">
          {[['R', '빨간색', '#E25555'], ['G', '초록색', '#3FA35B'], ['B', '파란색', '#3D7CC9'], ['A', '투명도', 'linear-gradient(90deg,transparent,#172B4D)']].map(([k, v, c]) => (
            <div key={k} className="rounded-lg border border-navy/10 p-3"><div className="checker mx-auto mb-2 h-8 w-full rounded" style={{ background: c.startsWith('linear') ? undefined : c }}>{c.startsWith('linear') && <div className="h-full w-full rounded" style={{ background: c }} />}</div><b className="text-lg text-navy">{k}</b><p>{v}</p><p className="text-xs text-ink/60">0 ~ 255</p></div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">배경색 바꾸기:</span>
        <Segmented label="배경색" value={bg} onChange={setBg} options={BG_OPTIONS} />
        {bg === 'custom' && <input type="color" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="사용자 지정 배경색" />}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {(['white', 'checker', 'real'] as const).map((k) => (
          <div key={k} className="space-y-2">
            <div className="overflow-hidden rounded-lg border border-navy/10" style={{ background: color }}><img src={ex[k]} alt="" className="mx-auto max-h-40" /></div>
            <AlphaCard src={ex[k]} title={{ white: '① 배경이 포함된 이미지', checker: '② 체크무늬를 그려 넣은 이미지', real: '③ 실제 투명도가 있는 PNG' }[k]} report={reports[k]} />
          </div>
        ))}
      </div>
      <Notice tone="gold" title="직접 확인해 보세요">
        배경색을 바꾸면 ①과 ②는 사각형 그대로 남고, ③만 배경이 비쳐 보입니다. 아래에 가지고 계신 PNG를 올려 실제 알파 채널이 있는지 검사할 수도 있습니다(API Key 불필요, 브라우저 안에서만 처리).
      </Notice>
      <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
        <ImageDrop label="내 이미지의 투명도 검사" onImage={async (d) => { setMine({ src: d }); setMine({ src: d, report: await inspectAlpha(d) }) }} />
        {mine && <AlphaCard src={mine.src} title="올린 이미지 검사 결과" report={mine.report} />}
      </div>
    </div>
  )
}

interface Out { src: string; report: AlphaReport; prov: Provenance; elapsed: number }

function TryLab({ onDone }: { onDone: (o: Out[]) => void }) {
  const success = useTrySuccess()
  const [mode, setMode] = useState<'create' | 'extract'>('create')
  const [prompt, setPrompt] = useState(chapterById('ch2').prompt)
  const [extractSrc, setExtractSrc] = useState<string | null>(null)
  const [target, setTarget] = useState('미토콘드리아')
  const [ratio, setRatio] = useState('1:1')
  const [size, setSize] = useState<ImageSize>('2K')
  const extractPrompt = `Segment and extract only the ${target} onto a transparent background. 다른 사물과 배경은 모두 제외하고 ${target}만 원래 모양 그대로 투명 배경 이미지로 추출해 줘.`
  const badWords = /체크무늬|checker|흰\s*배경|white background/i.test(prompt)
  return (
    <div className="card space-y-4 p-5">
      <Segmented label="작업 선택" value={mode} onChange={setMode} options={[{ value: 'create', label: '투명 PNG 새로 만들기' }, { value: 'extract', label: '사진에서 특정 객체 추출' }]} />
      {mode === 'create' ? (
        <div className="space-y-3">
          <div><label className="label" htmlFor="ch2-p">프롬프트</label><textarea id="ch2-p" className="input min-h-24" value={prompt} onChange={(e) => setPrompt(e.target.value)} /></div>
          {badWords && <Notice tone="warn">공식 문서는 투명 배경 요청 시 “체크무늬”, “흰 배경” 같은 표현을 쓰지 말라고 안내합니다. 체크무늬가 그림으로 그려질 수 있습니다.</Notice>}
          <div className="flex flex-wrap items-center gap-3"><span className="label mb-0">비율</span><RatioPicker value={ratio} onChange={setRatio} /><span className="label mb-0">해상도</span><SizePicker value={size} onChange={setSize} /></div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {extractSrc ? <img src={extractSrc} alt="원본 사진" className="max-h-56 w-full rounded-lg border object-contain" /> : <ImageDrop onImage={(d) => setExtractSrc(d)} label="객체를 추출할 사진 올리기" />}
          <div className="space-y-2"><label className="label" htmlFor="ch2-t">추출할 객체</label><input id="ch2-t" className="input" value={target} onChange={(e) => setTarget(e.target.value)} />
            <p className="text-xs text-ink/60">요청 프롬프트: {extractPrompt}</p>{extractSrc && <button className="btn-ghost btn-sm" onClick={() => setExtractSrc(null)}>다른 사진</button>}</div>
        </div>
      )}
      <AiAction feature={mode === 'create' ? 'transparent' : 'segmentation'} label={mode === 'create' ? '투명 PNG 생성' : '객체 추출 실행'}
        plan={() => {
          if (mode === 'create') return { request: buildTransparent({ prompt, aspectRatio: ratio, imageSize: size }), task: 'transparent', action: 'Native RGBA — 투명 배경 PNG 생성 (background: transparent)', expectedImages: '1장' }
          if (!extractSrc) return '사진을 먼저 올려 주세요.'
          const { mime, data } = splitDataUrl(extractSrc)
          return { request: buildSegmentation({ source: imageBlock(mime, data), prompt: extractPrompt, imageSize: size }), task: 'segmentation', action: `Object Segmentation — “${target}” 투명 추출`, expectedImages: '1장 이상 (객체마다 1장)' }
        }}
        onResult={async (res, p) => {
          const prov: Provenance = { kind: 'ai', model: res.model, task: p.task, prompt: mode === 'create' ? prompt : extractPrompt, createdAt: Date.now(), elapsedMs: res.elapsedMs }
          const outs = await Promise.all(res.images.map(async (im) => { const src = toDataUrl(im.mimeType, im.data); return { src, report: await inspectAlpha(src), prov, elapsed: res.elapsedMs } }))
          success()
          onDone(outs)
        }} />
    </div>
  )
}

function Results({ outs }: { outs: Out[] }) {
  const [bg, setBg] = useState('#ffffff')
  const [custom, setCustom] = useState('#EDE9F7')
  const color = bg === 'custom' ? custom : bg
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm"><span className="font-semibold">배경색:</span><Segmented label="배경색" value={bg} onChange={setBg} options={BG_OPTIONS} />{bg === 'custom' && <input type="color" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="사용자 지정 배경색" />}</div>
      <div className="grid gap-4 md:grid-cols-2">
        {outs.map((o, i) => (
          <div key={i} className="card space-y-3 p-4">
            <ProvenanceBadge p={o.prov} />
            <div className="overflow-hidden rounded-lg border" style={{ background: color }}><img src={o.src} alt={`결과 ${i + 1}`} className="mx-auto max-h-64" /></div>
            <AlphaCard src={o.src} title={`결과 ${i + 1} — 알파 채널 검사 (생성 ${(o.elapsed / 1000).toFixed(1)}초)`} report={o.report} />
            {!o.report.hasTransparency && <Notice tone="warn">반환된 이미지에 투명 픽셀이 없습니다. 이 결과는 ‘실제 투명 PNG’로 표시하지 않습니다.</Notice>}
            <div className="flex flex-wrap gap-2">
              <button className="btn-ghost btn-sm" onClick={() => downloadDataUrl(o.src, `transparent-${i + 1}.png`)}><Download size={12} />투명 PNG 다운로드</button>
              <button className="btn-ghost btn-sm" onClick={async () => downloadDataUrl(await flattenOnColor(o.src, color), `on-color-${i + 1}.png`)}><Download size={12} />현재 배경색으로 받기</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Ch2Transparent() {
  const [outs, setOuts] = useState<Out[]>([])
  return (
    <ChapterShell ch={chapterById('ch2')} example={<ExampleLab />} tryIt={<TryLab onDone={setOuts} />}
      results={outs.length ? <Results outs={outs} /> : <p className="text-sm text-ink/60">생성 결과의 알파 채널을 픽셀 단위로 검사해 이곳에 표시합니다.</p>}
      toBuilder={<SendToBuilder items={outs.filter((o) => o.report.hasTransparency).map((o, i) => ({ src: o.src, title: `투명 객체 ${i + 1}` }))} provenance={outs[0]?.prov ?? { kind: 'manual', note: '' }} title="투명 PNG" asLayers={outs.length > 1} />} />
  )
}
