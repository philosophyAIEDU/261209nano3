import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Download, Eye, EyeOff, GripVertical, RotateCcw } from 'lucide-react'
import JSZip from 'jszip'
import { downloadBlob, downloadDataUrl, extFromMime, splitDataUrl } from '../../lib/image/image'
import { homeOf, type Layer } from '../../lib/store/model'
import { ProvenanceBadge } from '../common/ui'

function Row({ l, selected, onSelect, onToggle }: { l: Layer; selected: boolean; onSelect: () => void; onToggle: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: l.id })
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`flex items-center gap-2 rounded-lg border p-1.5 text-sm ${selected ? 'border-gold bg-gold-100/60' : 'border-navy/10 bg-white'} ${isDragging ? 'z-10 shadow-lift' : ''}`}>
      <button {...attributes} {...listeners} className="cursor-grab text-navy/40 active:cursor-grabbing" aria-label={`${l.info.name} 순서 변경 (스페이스 후 방향키)`}><GripVertical size={16} /></button>
      <span className="checker h-9 w-9 shrink-0 overflow-hidden rounded border border-navy/10"><img src={l.src} alt="" className="h-full w-full object-contain" /></span>
      <button className="min-w-0 flex-1 truncate text-left font-semibold text-navy" onClick={onSelect}>{l.info.name}{l.isBackground && <span className="ml-1 text-xs font-normal text-ink/50">(배경)</span>}</button>
      <button onClick={onToggle} aria-label={l.visible ? `${l.info.name} 숨기기` : `${l.info.name} 보이기`} className="p-1 text-navy/70">{l.visible ? <Eye size={16} /> : <EyeOff size={16} />}</button>
    </li>
  )
}

/** layers 배열은 아래(0) → 위(n) 순서. 목록에는 위쪽 레이어가 먼저 보입니다. */
export function LayerPanel({ layers, onChange, selectedId, onSelect, zipName = 'layers' }: { layers: Layer[]; onChange: (l: Layer[]) => void; selectedId?: string | null; onSelect: (id: string) => void; zipName?: string }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const display = [...layers].reverse()
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return
    const from = display.findIndex((l) => l.id === e.active.id)
    const to = display.findIndex((l) => l.id === e.over!.id)
    onChange(arrayMove(display, from, to).reverse())
  }
  const sel = layers.find((l) => l.id === selectedId)
  const update = (patch: Partial<Layer>) => sel && onChange(layers.map((l) => (l.id === sel.id ? { ...l, ...patch } : l)))
  const scale = sel ? sel.w : 1

  const zipAll = async () => {
    const zip = new JSZip()
    const manifest = layers.map((l, i) => {
      const { mime, data } = splitDataUrl(l.src)
      const file = `${String(i).padStart(2, '0')}_${l.info.name.replace(/[^\p{L}\p{N}_-]+/gu, '_')}.${extFromMime(mime)}`
      zip.file(file, data, { base64: true })
      return { order: i, file, name: l.info.name, englishName: l.info.englishName, provenance: l.provenance, position: { x: l.x, y: l.y, w: l.w, h: l.h, rotation: l.rotation } }
    })
    zip.file('layers.json', JSON.stringify({ note: 'order 0이 가장 아래(배경) 레이어입니다.', layers: manifest }, null, 2))
    downloadBlob(await zip.generateAsync({ type: 'blob' }), `${zipName}.zip`)
  }

  return (
    <div className="space-y-3">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={display.map((l) => l.id)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-1.5" aria-label="레이어 목록 (위쪽이 앞)">
            {display.map((l) => <Row key={l.id} l={l} selected={l.id === selectedId} onSelect={() => onSelect(l.id)} onToggle={() => onChange(layers.map((x) => (x.id === l.id ? { ...x, visible: !x.visible } : x)))} />)}
          </ul>
        </SortableContext>
      </DndContext>

      {sel && (
        <div className="space-y-2 rounded-xl border border-navy/10 bg-white p-3 text-xs">
          <p className="text-sm font-bold text-navy">{sel.info.name}</p>
          <ProvenanceBadge p={sel.provenance} />
          <label className="block">회전 {Math.round(sel.rotation)}°
            <input type="range" min={-180} max={180} value={sel.rotation} onChange={(e) => update({ rotation: +e.target.value })} className="w-full accent-[#DDB76B]" />
          </label>
          <label className="block">크기 {Math.round(scale * 100)}%
            <input type="range" min={20} max={200} value={Math.round(scale * 100)} onChange={(e) => {
              const s = +e.target.value / 100
              const cx = sel.x + sel.w / 2, cy = sel.y + sel.h / 2
              const ratio = sel.h / sel.w
              update({ w: s, h: s * ratio, x: cx - s / 2, y: cy - (s * ratio) / 2 })
            }} className="w-full accent-[#DDB76B]" />
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button className="btn-ghost btn-sm" onClick={() => update({ ...homeOf(sel), rotation: 0 })}><RotateCcw size={12} />원래 위치</button>
            <button className="btn-ghost btn-sm" onClick={() => downloadDataUrl(sel.src, `${sel.info.name}.${extFromMime(splitDataUrl(sel.src).mime)}`)}><Download size={12} />이 레이어 받기</button>
          </div>
          <p className="text-ink/60">캔버스에서 레이어를 끌어 이동할 수 있습니다. 투명한 부분이 아닌 실제 그림 부분을 눌러야 선택됩니다.</p>
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        <button className="btn-ghost btn-sm" onClick={() => onChange(layers.map((l) => ({ ...l, ...homeOf(l), rotation: 0, visible: true })))}><RotateCcw size={12} />전체 재조합</button>
        <button className="btn-ghost btn-sm" onClick={zipAll}><Download size={12} />전체 레이어 ZIP</button>
      </div>
    </div>
  )
}
