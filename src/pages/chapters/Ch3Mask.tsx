import { useEffect, useRef, useState } from 'react'
import { AiAction } from '../../components/common/AiAction'
import { ImageDrop, Notice, ProvenanceBadge } from '../../components/common/ui'
import { BeforeAfter } from '../../components/editor/BeforeAfter'
import { MaskPainter, type MaskPainterHandle } from '../../components/editor/MaskPainter'
import { ChapterShell, useTrySuccess } from '../../components/learn/ChapterShell'
import { SendToBuilder, SizePicker } from '../../components/learn/helpers'
import { chapterById } from '../../data/chapters'
import { composite, jacketLayersFor, jacketOrder, jacketScene, svgUrl } from '../../data/examples/art'
import { buildMaskEdit, checkMaskBase } from '../../lib/gemini/requests'
import type { ImageSize } from '../../lib/gemini/types'
import { diffImages, imageSize, loadImage, splitDataUrl, svgToPng, toDataUrl } from '../../lib/image/image'
import type { Provenance } from '../../lib/store/model'

/** 재킷 영역만 흰색인 마스크를 예제 그림에서 만듭니다 */
async function jacketMask(): Promise<string> {
  const only = await loadImage(svgUrl(composite(jacketLayersFor('#000', '#000'), jacketOrder)))
  const c = document.createElement('canvas')
  c.width = 800
  c.height = 600
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(only, 0, 0)
  const d = ctx.getImageData(0, 0, 800, 600)
  for (let i = 0; i < d.data.length; i += 4) { const v = d.data[i + 3] > 127 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 }
  ctx.putImageData(d, 0, 0)
  return c.toDataURL('image/png')
}

function ExampleLab() {
  const [ex, setEx] = useState<{ before: string; after: string; mask: string; diff: Awaited<ReturnType<typeof diffImages>> } | null>(null)
  const painter = useRef<MaskPainterHandle>(null)
  const [painted, setPainted] = useState<string | null>(null)
  useEffect(() => {
    (async () => {
      const before = await svgToPng(jacketScene('before'), 800, 600)
      const after = await svgToPng(jacketScene('after'), 800, 600)
      const mask = await jacketMask()
      setEx({ before, after, mask, diff: await diffImages(before, after, mask) })
    })()
  }, [])
  if (!ex) return <p className="text-sm">예제 준비 중…</p>
  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <BeforeAfter before={ex.before} after={ex.after} beforeLabel="수정 전 (네이비 울)" afterLabel="수정 후 (아이보리 리넨)" aspect={4 / 3} />
        <div className="space-y-3">
          <p className="text-sm font-bold text-navy">이 예제에 쓰인 마스크</p>
          <img src={ex.mask} alt="재킷 영역만 흰색인 마스크" className="w-full rounded-lg border" />
          <p className="text-xs">흰색 = 수정할 영역(재킷), 검은색 = 보존할 영역(인물·배경)</p>
          <div className="rounded-lg bg-white p-3 text-xs">
            <p>마스크 안에서 바뀐 픽셀: <b>{(ex.diff.changedInside * 100).toFixed(1)}%</b></p>
            <p>마스크 밖에서 바뀐 픽셀: <b>{(ex.diff.changedOutside * 100).toFixed(1)}%</b></p>
            <p className="mt-1 text-ink/60">이 예제는 직접 그린 그림이라 마스크 밖 변화가 0%입니다. 실제 AI 결과에서는 마스크 밖에도 변화가 생길 수 있어 같은 방식으로 측정해 보여드립니다.</p>
          </div>
        </div>
      </div>
      <div className="card p-5">
        <p className="mb-2 text-sm font-bold text-navy">직접 선택해 보기 — 수정할 부분을 칠해 보세요 (AI 호출 없음)</p>
        <MaskPainter ref={painter} src={ex.before} onChange={() => setPainted(null)} />
        <button className="btn-ghost btn-sm mt-3" onClick={() => setPainted(painter.current?.exportMask() ?? null)}>내가 칠한 마스크 파일 보기</button>
        {painted && <img src={painted} alt="내가 만든 흑백 마스크" className="mt-3 max-h-48 rounded-lg border" />}
      </div>
    </div>
  )
}

interface Out { before: string; after: string; mask: string; diff: Awaited<ReturnType<typeof diffImages>>; prov: Provenance }

function TryLab({ onDone }: { onDone: (o: Out) => void }) {
  const success = useTrySuccess()
  const painter = useRef<MaskPainterHandle>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [sizeErr, setSizeErr] = useState<string | null>(null)
  const [cov, setCov] = useState(0)
  const [prompt, setPrompt] = useState(chapterById('ch3').prompt)
  const [size, setSize] = useState<ImageSize>('2K')
  useEffect(() => { if (src) imageSize(src).then((d) => setSizeErr(checkMaskBase(d.width, d.height))) }, [src])
  return (
    <div className="card space-y-4 p-5">
      {!src ? (
        <div className="space-y-2"><ImageDrop onImage={(d) => setSrc(d)} label="수정할 원본 이미지 올리기 (최소 512×512px)" />
          <button className="btn-ghost btn-sm" onClick={async () => setSrc(await svgToPng(jacketScene('before'), 1024, 768))}>예제 재킷 그림을 원본으로 사용</button></div>
      ) : (
        <>
          {sizeErr && <Notice tone="stop">{sizeErr}</Notice>}
          <MaskPainter ref={painter} src={src} onChange={setCov} />
          <p className="text-xs">선택 영역: 이미지의 {(cov * 100).toFixed(1)}% <button className="ml-2 underline" onClick={() => setSrc(null)}>다른 이미지</button></p>
          <div><label className="label" htmlFor="ch3-p">수정 요청 프롬프트</label><textarea id="ch3-p" className="input min-h-20" value={prompt} onChange={(e) => setPrompt(e.target.value)} /></div>
          <div className="flex items-center gap-3"><span className="label mb-0">해상도</span><SizePicker value={size} onChange={setSize} allowed={['1K', '2K']} /><span className="text-xs text-ink/60">마스크 편집의 원본은 문서상 2K 패치 범위까지 지원</span></div>
        </>
      )}
      <AiAction feature="mask_edit" label="선택 영역만 수정" disabledReason={!src ? '원본 이미지를 먼저 올려 주세요.' : sizeErr ?? (cov === 0 ? '수정할 영역을 칠해 주세요.' : undefined)}
        plan={() => {
          if (!src) return '원본 이미지를 먼저 올려 주세요.'
          if (sizeErr) return sizeErr
          const mask = painter.current?.exportMask()
          if (!mask) return '수정할 영역을 칠해 주세요. (흰 픽셀이 최소 1개 필요)'
          const base = splitDataUrl(src)
          return {
            request: buildMaskEdit({ base: { mime: base.mime, data: base.data }, maskPngBase64: splitDataUrl(mask).data, prompt, imageSize: size }),
            task: 'mask_edit', action: 'Mask Editing — 흰색 영역만 수정 (base_image + mask)', expectedImages: '1장',
          }
        }}
        onResult={async (res, p) => {
          const after = toDataUrl(res.images[0].mimeType, res.images[0].data)
          const masked = p.request.input as { data?: string }[]
          const mask = toDataUrl('image/png', masked[1].data!)
          success()
          onDone({ before: src!, after, mask, diff: await diffImages(src!, after, mask), prov: { kind: 'ai', model: res.model, task: 'mask_edit', prompt, createdAt: Date.now(), elapsedMs: res.elapsedMs } })
        }} />
    </div>
  )
}

function Results({ o }: { o: Out }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2"><ProvenanceBadge p={o.prov} />{o.prov.kind === 'ai' && <span className="chip bg-navy/10 text-navy">처리 {(o.prov.elapsedMs! / 1000).toFixed(1)}초</span>}</div>
      <BeforeAfter before={o.before} after={o.after} />
      <div className="grid gap-4 md:grid-cols-3">
        <figure><img src={o.before} alt="원본" className="rounded-lg border" /><figcaption className="mt-1 text-xs">원본 이미지</figcaption></figure>
        <figure><img src={o.mask} alt="마스크" className="rounded-lg border" /><figcaption className="mt-1 text-xs">전송한 마스크 (흰색=수정)</figcaption></figure>
        <figure><img src={o.diff.heatmap} alt="변경 지도" className="rounded-lg border" /><figcaption className="mt-1 text-xs">변경 지도 (빨간색 = 바뀐 픽셀)</figcaption></figure>
      </div>
      <Notice tone={o.diff.changedOutside > 0.02 ? 'warn' : 'info'} title="선택 영역 밖의 변경 여부">
        마스크 안 변경 {(o.diff.changedInside * 100).toFixed(1)}% · 마스크 밖 변경 {(o.diff.changedOutside * 100).toFixed(1)}% (색 차이 임계값 24 기준, 결과 해상도가 다르면 크기를 맞춰 비교). 선택 영역 밖이 완벽히 유지된다고 보장되지 않으므로 직접 확인하세요.
      </Notice>
    </div>
  )
}

export default function Ch3Mask() {
  const [o, setO] = useState<Out | null>(null)
  return (
    <ChapterShell ch={chapterById('ch3')} example={<ExampleLab />} tryIt={<TryLab onDone={setO} />}
      results={o ? <Results o={o} /> : <p className="text-sm text-ink/60">결과가 나오면 원본·마스크·수정본과 마스크 밖 변경 비율을 비교합니다.</p>}
      toBuilder={<SendToBuilder items={o ? [{ src: o.before, title: '수정 전' }, { src: o.after, title: '수정 후' }] : []} provenance={o?.prov ?? { kind: 'manual', note: '' }} title="마스크 편집 비교" />} />
  )
}
