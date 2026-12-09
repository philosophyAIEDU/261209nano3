import { useState } from 'react'

export function BeforeAfter({ before, after, beforeLabel = '원본', afterLabel = '결과', aspect }: { before: string; after: string; beforeLabel?: string; afterLabel?: string; aspect?: number }) {
  const [pos, setPos] = useState(50)
  return (
    <div className="space-y-2">
      <div className="relative w-full overflow-hidden rounded-xl border border-navy/10 bg-white" style={aspect ? { aspectRatio: String(aspect) } : undefined}>
        <img src={after} alt={afterLabel} className="block h-full w-full object-contain" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <img src={before} alt={beforeLabel} className="block h-full w-full bg-white object-contain" />
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-gold" style={{ left: `${pos}%` }}>
          <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold px-2 py-1 text-xs font-bold text-navy shadow">⇆</span>
        </div>
        <span className="absolute left-2 top-2 chip bg-navy/80 text-white">{beforeLabel}</span>
        <span className="absolute right-2 top-2 chip bg-teal text-white">{afterLabel}</span>
      </div>
      <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(+e.target.value)} className="w-full accent-[#DDB76B]" aria-label="원본과 결과 비교 위치" />
    </div>
  )
}
