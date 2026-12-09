// 레이어형 SVG 편집기 — AI를 다시 호출하지 않고 글자·색·크기·레이어를 수정합니다.
import { ArrowDown, ArrowUp, Download, Eye, EyeOff, Image as ImageIcon, Shapes, Type } from 'lucide-react'
import { useMemo } from 'react'
import { downloadDataUrl, svgToDataUrl, svgToPng } from '../../lib/image/image'
import { elementAt, inspectSvg, parseSvg, sanitizeSvg, serializeSvg, svgViewSize } from '../../lib/svg/sanitize'

export function SvgEditor({ svg, onChange, filename = 'living-textbook' }: { svg: string; onChange: (svg: string) => void; filename?: string }) {
  const safe = useMemo(() => sanitizeSvg(svg), [svg])
  const info = useMemo(() => {
    try {
      return inspectSvg(safe)
    } catch {
      return null
    }
  }, [safe])

  const mutate = (fn: (root: Element) => void) => {
    const { doc, root } = parseSvg(safe)
    fn(root)
    onChange(sanitizeSvg(serializeSvg(doc)))
  }

  if (!info) return <p className="text-sm text-red-700">SVG를 해석할 수 없습니다.</p>

  const kindIcon = { text: <Type size={14} />, raster: <ImageIcon size={14} />, vector: <Shapes size={14} />, group: <Shapes size={14} /> }
  const kindLabel = { text: '편집 가능한 글자', raster: '래스터 이미지 (픽셀)', vector: '벡터 도형', group: '혼합 그룹' }

  const moveLayer = (path: number[], dx: number, dy: number) =>
    mutate((root) => {
      const el = elementAt(root, path)
      if (!el) return
      const ox = parseFloat(el.getAttribute('data-lt-dx') ?? '0') + dx
      const oy = parseFloat(el.getAttribute('data-lt-dy') ?? '0') + dy
      const base = (el.getAttribute('transform') ?? '').replace(/^translate\([^)]*\)\s*/, '')
      el.setAttribute('data-lt-dx', String(ox))
      el.setAttribute('data-lt-dy', String(oy))
      el.setAttribute('transform', `translate(${ox} ${oy}) ${base}`.trim())
    })

  const reorder = (path: number[], dir: -1 | 1) =>
    mutate((root) => {
      const el = elementAt(root, path)
      if (!el) return
      if (dir === 1 && el.nextElementSibling) el.parentNode!.insertBefore(el.nextElementSibling, el)
      if (dir === -1 && el.previousElementSibling) el.parentNode!.insertBefore(el, el.previousElementSibling)
    })

  const download = async (kind: 'svg' | 'png') => {
    if (kind === 'svg') return downloadDataUrl(svgToDataUrl(safe), `${filename}.svg`)
    const { width, height } = svgViewSize(safe)
    const s = Math.max(1, 1600 / Math.max(width, height))
    downloadDataUrl(await svgToPng(safe, Math.round(width * s), Math.round(height * s)), `${filename}.png`)
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <div>
        {/* sanitizeSvg를 통과한 SVG만 삽입합니다 (스크립트·이벤트·외부 리소스 제거) */}
        <div className="overflow-hidden rounded-xl border border-navy/10 bg-white [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: safe }} />
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="chip bg-teal-50 text-teal-700"><Type size={12} />글자 {info.textCount}개</span>
          <span className="chip bg-lavender text-navy"><Shapes size={12} />벡터 도형 {info.vectorCount}개</span>
          <span className="chip bg-gold-100 text-navy"><ImageIcon size={12} />래스터 이미지 {info.rasterCount}개</span>
          <button className="btn-ghost btn-sm" onClick={() => download('svg')}><Download size={12} />SVG 다운로드</button>
          <button className="btn-ghost btn-sm" onClick={() => download('png')}><Download size={12} />PNG 다운로드</button>
        </div>
      </div>
      <div className="space-y-4">
        <div>
          <p className="mb-2 text-sm font-bold text-navy">글자 수정 (AI 호출 없음)</p>
          {info.texts.length === 0 && <p className="text-xs text-ink/60">이 SVG에는 편집 가능한 &lt;text&gt; 요소가 없습니다. 그림 속 글자는 픽셀이라 수정할 수 없습니다.</p>}
          <div className="max-h-80 space-y-2 overflow-auto pr-1">
            {info.texts.map((t) => (
              <div key={t.path.join('.')} className="rounded-lg border border-navy/10 bg-white p-2">
                <input className="input" value={t.text} aria-label="글자 내용" onChange={(e) => mutate((root) => { const el = elementAt(root, t.path); if (el) el.textContent = e.target.value })} />
                <div className="mt-1.5 flex items-center gap-3 text-xs">
                  <label className="flex items-center gap-1">크기<input type="number" min={6} max={200} className="input w-16 py-1" value={parseFloat(t.fontSize ?? '16')} onChange={(e) => mutate((root) => elementAt(root, t.path)?.setAttribute('font-size', e.target.value))} /></label>
                  <label className="flex items-center gap-1">색상<input type="color" value={/^#[0-9a-f]{6}$/i.test(t.fill ?? '') ? t.fill : '#172b4d'} onChange={(e) => mutate((root) => elementAt(root, t.path)?.setAttribute('fill', e.target.value))} /></label>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-bold text-navy">레이어 (아래가 앞쪽)</p>
          <ul className="max-h-72 space-y-1 overflow-auto pr-1">
            {info.layers.map((l, i) => (
              <li key={l.path.join('.')} className="flex items-center gap-1.5 rounded-lg border border-navy/10 bg-white p-1.5 text-xs">
                <span className="text-navy/60" title={kindLabel[l.kind]}>{kindIcon[l.kind]}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{l.label}<span className="ml-1 font-normal text-ink/50">{kindLabel[l.kind]}</span></span>
                <button aria-label="숨기기/보이기" onClick={() => mutate((root) => { const el = elementAt(root, l.path); if (!el) return; if (l.hidden) el.removeAttribute('display'); else el.setAttribute('display', 'none') })}>{l.hidden ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                <button aria-label="왼쪽으로" onClick={() => moveLayer(l.path, -10, 0)}>←</button>
                <button aria-label="오른쪽으로" onClick={() => moveLayer(l.path, 10, 0)}>→</button>
                <button aria-label="위로" onClick={() => moveLayer(l.path, 0, -10)}>↑</button>
                <button aria-label="아래로" onClick={() => moveLayer(l.path, 0, 10)}>↓</button>
                <button aria-label="뒤로 보내기" disabled={i === 0} onClick={() => reorder(l.path, -1)}><ArrowUp size={12} /></button>
                <button aria-label="앞으로 가져오기" disabled={i === info.layers.length - 1} onClick={() => reorder(l.path, 1)}><ArrowDown size={12} /></button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
