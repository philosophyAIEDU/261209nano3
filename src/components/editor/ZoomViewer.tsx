// 확대·이동 뷰어 + 특정 영역에 학습 설명 등록
import { MapPin, Minus, Plus, RotateCcw } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ZoomNote } from '../../lib/store/model'

export function ZoomViewer({ src, aspect, notes = [], onAddNote, alt = '확대해서 볼 이미지', pixelated }: { src: string; aspect: number; notes?: ZoomNote[]; onAddNote?: (n: { x: number; y: number; scale: number }) => void; alt?: string; pixelated?: boolean }) {
  const [scale, setScale] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [active, setActive] = useState<string | null>(null)
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null)
  const box = useRef<HTMLDivElement>(null)

  const clamp = (p: { x: number; y: number }, s: number) => {
    const lim = (s - 1) / 2
    return { x: Math.max(-lim, Math.min(lim, p.x)), y: Math.max(-lim, Math.min(lim, p.y)) }
  }
  const zoom = (d: number) => {
    const s = Math.max(1, Math.min(12, scale * d))
    setScale(s)
    setPos((p) => clamp(p, s))
  }
  const goto = (n: ZoomNote) => {
    setActive(n.id)
    setScale(n.scale)
    setPos(clamp({ x: (0.5 - n.x) * n.scale, y: (0.5 - n.y) * n.scale }, n.scale))
  }

  return (
    <div className="space-y-2">
      <div ref={box} className="relative w-full touch-none overflow-hidden rounded-xl border border-navy/10 bg-white" style={{ aspectRatio: String(aspect) }}
        onWheel={(e) => zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15)}
        onPointerDown={(e) => { drag.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }}
        onPointerMove={(e) => {
          if (!drag.current || !box.current) return
          const r = box.current.getBoundingClientRect()
          setPos(clamp({ x: drag.current.ox + (e.clientX - drag.current.sx) / r.width, y: drag.current.oy + (e.clientY - drag.current.sy) / r.height }, scale))
        }}
        onPointerUp={() => (drag.current = null)}
        onDoubleClick={(e) => {
          if (!onAddNote || !box.current) return
          const r = box.current.getBoundingClientRect()
          const vx = (e.clientX - r.left) / r.width - 0.5
          const vy = (e.clientY - r.top) / r.height - 0.5
          onAddNote({ x: 0.5 + (vx - pos.x) / scale, y: 0.5 + (vy - pos.y) / scale, scale: Math.max(2, scale) })
        }}>
        <div className="absolute inset-0 origin-center" style={{ transform: `translate(${pos.x * 100}%, ${pos.y * 100}%) scale(${scale})`, transition: drag.current ? 'none' : 'transform .3s ease' }}>
          <img src={src} alt={alt} draggable={false} className="h-full w-full select-none object-contain" style={pixelated ? { imageRendering: 'pixelated' } : undefined} />
          {notes.map((n) => (
            <button key={n.id} onClick={(e) => { e.stopPropagation(); goto(n) }} onPointerDown={(e) => e.stopPropagation()} aria-label={`설명: ${n.title}`}
              className={`absolute -translate-x-1/2 -translate-y-full ${active === n.id ? 'text-gold' : 'text-red-600'}`} style={{ left: `${n.x * 100}%`, top: `${n.y * 100}%`, transform: `translate(-50%,-100%) scale(${1 / scale})`, transformOrigin: 'bottom center' }}>
              <MapPin size={28} fill="white" />
            </button>
          ))}
        </div>
        <div className="absolute bottom-2 right-2 flex gap-1">
          <button className="btn-ghost btn-sm" onClick={() => zoom(1.4)} aria-label="확대"><Plus size={14} /></button>
          <button className="btn-ghost btn-sm" onClick={() => zoom(1 / 1.4)} aria-label="축소"><Minus size={14} /></button>
          <button className="btn-ghost btn-sm" onClick={() => { setScale(1); setPos({ x: 0, y: 0 }); setActive(null) }} aria-label="원래 크기"><RotateCcw size={14} /></button>
        </div>
        <span className="absolute left-2 top-2 chip bg-navy/80 text-white">{Math.round(scale * 100)}%</span>
      </div>
      {active && notes.find((n) => n.id === active) && (
        <div className="rounded-xl border border-gold/50 bg-gold-100/50 p-3 text-sm"><b className="text-navy">{notes.find((n) => n.id === active)!.title}</b><p className="mt-1">{notes.find((n) => n.id === active)!.text}</p></div>
      )}
      <p className="text-xs text-ink/60">휠·버튼으로 확대, 끌어서 이동{onAddNote ? ', 더블클릭하면 그 위치에 학습 설명을 등록합니다' : ''}.</p>
    </div>
  )
}
