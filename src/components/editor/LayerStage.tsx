// 레이어 캔버스: 분해 슬라이더, 선택, 드래그 이동, 회전·크기 조절, 표시/숨김
import { useEffect, useRef } from 'react'
import { hitLayer, preloadHit } from '../../lib/image/hit'
import type { Hotspot, Layer } from '../../lib/store/model'

export type StageBg = 'checker' | 'white' | 'navy' | 'ivory'

export function LayerStage({ baseSrc, layers, aspect, explode = 0, selectedId, onSelect, onChange, editable = false, bg = 'ivory', hotspots, onHotspotClick, children, outline = true, label = '레이어 캔버스' }: {
  layers: Layer[]
  aspect: number // width / height
  explode?: number
  selectedId?: string | null
  onSelect?: (id: string | null) => void
  onChange?: (layers: Layer[]) => void
  editable?: boolean
  bg?: StageBg
  hotspots?: Hotspot[]
  onHotspotClick?: (h: Hotspot) => void
  children?: React.ReactNode
  outline?: boolean
  label?: string
  baseSrc?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null)
  useEffect(() => preloadHit(layers), [layers])

  // 분해할수록 전체를 조금 축소해 부품이 무대 밖으로 나가지 않게 합니다.
  const zoomOut = explodeScale(explode)
  const norm = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    return { x: 0.5 + ((e.clientX - r.left) / r.width - 0.5) / zoomOut, y: 0.5 + ((e.clientY - r.top) / r.height - 0.5) / zoomOut }
  }

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-hotspot]')) return
    const p = norm(e)
    const id = hitLayer(layers, p.x, p.y, explode, aspect)
    onSelect?.(id)
    if (editable && id) {
      const l = layers.find((x) => x.id === id)!
      if (l.isBackground) return
      drag.current = { id, sx: p.x, sy: p.y, ox: l.x, oy: l.y, moved: false }
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || !onChange) return
    const p = norm(e)
    d.moved = true
    onChange(layers.map((l) => (l.id === d.id ? { ...l, x: d.ox + (p.x - d.sx), y: d.oy + (p.y - d.sy) } : l)))
  }
  const onUp = () => {
    drag.current = null
  }

  const bgCls = { checker: 'checker', white: 'bg-white', navy: 'bg-navy', ivory: 'bg-[#F4F1EA]' }[bg]

  return (
    <div ref={ref} role="application" aria-label={label} className={`relative w-full touch-none select-none overflow-hidden rounded-xl border border-navy/10 ${bgCls}`} style={{ aspectRatio: String(aspect) }}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <div className="absolute inset-0" style={{ transform: `scale(${zoomOut})`, transition: drag.current ? 'none' : 'transform .35s ease' }}>
      {baseSrc && <img src={baseSrc} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-fill" />}
      {layers.map((l) => {
        const tx = (l.x + l.explodeDx * explode) * 100
        const ty = (l.y + l.explodeDy * explode) * 100
        const sel = l.id === selectedId
        return (
          <div key={l.id} className="pointer-events-none absolute" style={{
            left: `${tx}%`, top: `${ty}%`, width: `${l.w * 100}%`, height: `${l.h * 100}%`,
            transform: `rotate(${l.rotation}deg)`, opacity: l.visible ? 1 : 0, transition: drag.current ? 'none' : 'left .35s ease, top .35s ease, opacity .2s',
          }}>
            <img src={l.src} alt={l.info.name} draggable={false} className={`h-full w-full object-fill ${sel && outline ? 'drop-shadow-[0_0_6px_rgba(221,183,107,1)]' : ''}`} />
          </div>
        )
      })}
      {hotspots?.map((h) => <HotspotShape key={h.id} h={h} onClick={() => onHotspotClick?.(h)} active={h.id === selectedId} />)}
      </div>
      {children}
    </div>
  )
}

export function HotspotShape({ h, onClick, active }: { h: Hotspot; onClick?: () => void; active?: boolean }) {
  const cls = `absolute cursor-pointer border-2 border-dashed transition ${active ? 'border-gold bg-gold/25' : 'border-teal bg-teal/10 hover:bg-teal/25'}`
  if (h.shape === 'polygon') {
    const pts = []
    for (let i = 0; i < h.points.length; i += 2) pts.push(`${h.points[i] * 100}% ${h.points[i + 1] * 100}%`)
    return (
      <button data-hotspot aria-label={`핫스팟: ${h.info.name}`} onClick={onClick} className={`absolute inset-0 ${active ? 'bg-gold/40' : 'bg-teal/25 hover:bg-teal/40'}`} style={{ clipPath: `polygon(${pts.join(',')})` }} />
    )
  }
  const [x, y, w, hh] = h.points
  return <button data-hotspot aria-label={`핫스팟: ${h.info.name}`} onClick={onClick} className={`${cls} ${h.shape === 'circle' ? 'rounded-full' : 'rounded-md'}`} style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${hh * 100}%` }} />
}

export const explodeScale = (explode: number) => 1 - 0.4 * explode
