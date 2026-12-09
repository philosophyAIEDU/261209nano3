// 마스크 그리기 도구: 브러시·지우개·사각형·원형, 크기·투명도 조절, 초기화
// 내보내기: 원본과 같은 크기의 흑백 이진 PNG (흰색=수정, 검은색=보존) — 공식 문서 형식
import { Brush, Circle, Eraser, RotateCcw, Square } from 'lucide-react'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { loadImage } from '../../lib/image/image'
import { Segmented } from '../common/ui'

export interface MaskPainterHandle {
  /** 원본 해상도의 흑백 마스크 PNG(data URL). 칠한 영역이 없으면 null */
  exportMask: () => string | null
  coverage: () => number
}

type Tool = 'brush' | 'eraser' | 'rect' | 'ellipse'

export const MaskPainter = forwardRef<MaskPainterHandle, { src: string; onChange?: (coverage: number) => void }>(function MaskPainter({ src, onChange }, ref) {
  const maskRef = useRef<HTMLCanvasElement>(null) // 원본 해상도 마스크(알파로 칠한 영역 표시)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const [tool, setTool] = useState<Tool>('brush')
  const [brush, setBrush] = useState(40)
  const [opacity, setOpacity] = useState(55)
  const [shape, setShape] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const drawing = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    let alive = true
    loadImage(src).then((img) => {
      if (!alive) return
      setSize({ w: img.naturalWidth, h: img.naturalHeight })
    })
    return () => { alive = false }
  }, [src])

  useEffect(() => {
    if (!size || !maskRef.current) return
    maskRef.current.width = size.w
    maskRef.current.height = size.h
  }, [size])

  const coverage = useCallback(() => {
    const c = maskRef.current
    if (!c || !c.width) return 0
    const s = Math.min(1, 200 / Math.max(c.width, c.height))
    const t = document.createElement('canvas')
    t.width = Math.max(1, Math.round(c.width * s))
    t.height = Math.max(1, Math.round(c.height * s))
    const ctx = t.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(c, 0, 0, t.width, t.height)
    const d = ctx.getImageData(0, 0, t.width, t.height).data
    let n = 0
    for (let i = 3; i < d.length; i += 4) if (d[i] > 127) n++
    return n / (t.width * t.height)
  }, [])

  useImperativeHandle(ref, () => ({
    coverage,
    exportMask: () => {
      const c = maskRef.current
      if (!c || !size) return null
      const out = document.createElement('canvas')
      out.width = size.w
      out.height = size.h
      const ctx = out.getContext('2d', { willReadFrequently: true })!
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, size.w, size.h)
      const m = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, size.w, size.h).data
      const img = ctx.getImageData(0, 0, size.w, size.h)
      let white = 0
      for (let i = 0; i < m.length; i += 4) {
        const on = m[i + 3] > 127 // 이진화
        const v = on ? 255 : 0
        if (on) white++
        img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255
      }
      if (!white) return null
      ctx.putImageData(img, 0, 0)
      return out.toDataURL('image/png')
    },
  }), [size, coverage])

  const toImg = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * size!.w, y: ((e.clientY - r.top) / r.height) * size!.h, scale: size!.w / r.width }
  }

  const stroke = (a: { x: number; y: number }, b: { x: number; y: number }, scale: number) => {
    const ctx = maskRef.current!.getContext('2d')!
    ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over'
    ctx.strokeStyle = '#DDB76B'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = brush * scale
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }

  const down = (e: React.PointerEvent) => {
    if (!size) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const p = toImg(e)
    if (tool === 'rect' || tool === 'ellipse') return setShape({ x0: p.x, y0: p.y, x1: p.x, y1: p.y })
    drawing.current = p
    stroke(p, { x: p.x + 0.01, y: p.y }, p.scale)
  }
  const move = (e: React.PointerEvent) => {
    if (!size) return
    const p = toImg(e)
    if (shape) return setShape({ ...shape, x1: p.x, y1: p.y })
    if (drawing.current) {
      stroke(drawing.current, p, p.scale)
      drawing.current = p
    }
  }
  const up = () => {
    if (shape) {
      const ctx = maskRef.current!.getContext('2d')!
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = '#DDB76B'
      const x = Math.min(shape.x0, shape.x1), y = Math.min(shape.y0, shape.y1)
      const w = Math.abs(shape.x1 - shape.x0), h = Math.abs(shape.y1 - shape.y0)
      ctx.beginPath()
      if (tool === 'ellipse') ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
      else ctx.rect(x, y, w, h)
      ctx.fill()
      setShape(null)
    }
    drawing.current = null
    onChange?.(coverage())
  }
  const clear = () => {
    const c = maskRef.current
    c?.getContext('2d')!.clearRect(0, 0, c.width, c.height)
    onChange?.(0)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented<Tool> label="선택 도구" value={tool} onChange={setTool} options={[{ value: 'brush', label: '브러시' }, { value: 'eraser', label: '지우개' }, { value: 'rect', label: '사각형' }, { value: 'ellipse', label: '원형' }]} />
        <span className="flex items-center gap-1 text-navy/60">{tool === 'brush' ? <Brush size={14} /> : tool === 'eraser' ? <Eraser size={14} /> : tool === 'rect' ? <Square size={14} /> : <Circle size={14} />}</span>
        <label className="flex items-center gap-2 text-xs">브러시 크기<input type="range" min={5} max={150} value={brush} onChange={(e) => setBrush(+e.target.value)} className="accent-[#DDB76B]" /></label>
        <label className="flex items-center gap-2 text-xs">마스크 투명도<input type="range" min={15} max={90} value={opacity} onChange={(e) => setOpacity(+e.target.value)} className="accent-[#DDB76B]" /></label>
        <button className="btn-ghost btn-sm" onClick={clear}><RotateCcw size={12} />선택 영역 초기화</button>
      </div>
      <div className="relative w-full touch-none overflow-hidden rounded-xl border border-navy/10 bg-white" style={size ? { aspectRatio: `${size.w}/${size.h}` } : undefined}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <img src={src} alt="편집할 원본 이미지" className="pointer-events-none block h-full w-full select-none" draggable={false} />
        <canvas ref={maskRef} className="pointer-events-none absolute inset-0 h-full w-full" style={{ opacity: opacity / 100 }} />
        {shape && size && (
          <div className={`pointer-events-none absolute border-2 border-gold bg-gold/30 ${tool === 'ellipse' ? 'rounded-[50%]' : ''}`} style={{
            left: `${(Math.min(shape.x0, shape.x1) / size.w) * 100}%`, top: `${(Math.min(shape.y0, shape.y1) / size.h) * 100}%`,
            width: `${(Math.abs(shape.x1 - shape.x0) / size.w) * 100}%`, height: `${(Math.abs(shape.y1 - shape.y0) / size.h) * 100}%`,
          }} />
        )}
      </div>
      <p className="text-xs text-ink/60">금색으로 칠한 곳이 ‘수정할 영역’입니다. 전송할 때는 흰색(수정)·검은색(보존)의 흑백 PNG로 바뀝니다. 마우스·터치로 그릴 수 있습니다.</p>
    </div>
  )
})
