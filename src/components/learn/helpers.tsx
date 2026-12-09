import { useNavigate } from 'react-router-dom'
import { ASPECT_RATIOS } from '../../lib/gemini/requests'
import type { ImageSize } from '../../lib/gemini/types'
import { saveGroup, saveImage } from '../../lib/store/actions'
import type { Provenance } from '../../lib/store/model'
import { Segmented } from '../common/ui'
import { ArrowRight, Save } from 'lucide-react'
import { useState } from 'react'

export function ratioValue(r: string) {
  const [a, b] = r.split(':').map(Number)
  return a / b
}

/** 원본 비율과 가장 가까운 ‘문서에서 확인된’ 비율 */
export function closestRatio(w: number, h: number): string {
  const target = w / h
  return [...ASPECT_RATIOS].sort((a, b) => Math.abs(Math.log(ratioValue(a) / target)) - Math.abs(Math.log(ratioValue(b) / target)))[0]
}

export function SizePicker({ value, onChange, allowed = ['1K', '2K', '4K', '8K'] }: { value: ImageSize; onChange: (s: ImageSize) => void; allowed?: ImageSize[] }) {
  const all: ImageSize[] = ['1K', '2K', '4K', '8K']
  return <Segmented<ImageSize> label="해상도" value={value} onChange={onChange} options={all.map((s) => ({ value: s, label: s, disabled: !allowed.includes(s) }))} />
}

export function RatioPicker({ value, onChange }: { value: string; onChange: (r: string) => void }) {
  return (
    <select className="input w-auto" value={value} onChange={(e) => onChange(e.target.value)} aria-label="화면 비율">
      {ASPECT_RATIOS.map((r) => <option key={r} value={r}>{r}</option>)}
    </select>
  )
}

/** 결과를 보관함에 저장하고 교재 제작소로 보내기 */
export function SendToBuilder({ items, provenance, title, asLayers }: { items: { src: string; title: string }[]; provenance: Provenance; title: string; asLayers?: boolean }) {
  const nav = useNavigate()
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  if (!items.length) return <span className="text-sm text-ink/60">먼저 결과물을 만들어 주세요. (예제는 ‘예제 교재’ 메뉴에서 바로 교재로 열 수 있습니다)</span>
  const save = async (go: boolean) => {
    setBusy(true)
    try {
      if (items.length > 1 || asLayers) {
        const g = await saveGroup(items, provenance, title)
        setSaved(true)
        if (go) nav(`/builder?group=${g}${asLayers ? '&layers=1' : ''}`)
      } else {
        const id = await saveImage(items[0].src, title, provenance)
        setSaved(true)
        if (go) nav(`/builder?image=${id}`)
      }
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button className="btn-ghost" disabled={busy || saved} onClick={() => save(false)}><Save size={16} />{saved ? '보관함에 저장됨' : '보관함에 저장'}</button>
      <button className="btn-primary" disabled={busy} onClick={() => save(true)}>교재 제작소로 보내기 <ArrowRight size={16} /></button>
    </div>
  )
}
