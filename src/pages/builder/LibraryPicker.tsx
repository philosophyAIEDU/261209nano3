import { useEffect, useState } from 'react'
import { ImageDrop, Modal, ProvenanceBadge } from '../../components/common/ui'
import { repo } from '../../lib/store/db'
import type { LibraryImage, Provenance } from '../../lib/store/model'

export interface Picked { src: string; provenance: Provenance; title: string }

export function LibraryPicker({ open, onClose, onPick, title = '이미지 선택', hint }: { open: boolean; onClose: () => void; onPick: (p: Picked[]) => void; title?: string; hint?: string }) {
  const [items, setItems] = useState<LibraryImage[]>([])
  const [sel, setSel] = useState<string[]>([])
  useEffect(() => { if (open) { repo.listImages().then(setItems).catch(() => setItems([])); setSel([]) } }, [open])
  const pick = () => { onPick(items.filter((i) => sel.includes(i.id)).map((i) => ({ src: i.src, provenance: i.provenance, title: i.title }))); onClose() }
  return (
    <Modal open={open} onClose={onClose} title={title} wide>
      {hint && <p className="mb-3 text-sm text-ink/70">{hint}</p>}
      <ImageDrop onImage={(d, f) => { onPick([{ src: d, provenance: { kind: 'upload', filename: f.name }, title: f.name }]); onClose() }} label="새 이미지 업로드 (API Key 불필요)" />
      <p className="mb-2 mt-4 text-sm font-bold text-navy">내 보관함 ({items.length})</p>
      {items.length === 0 && <p className="text-sm text-ink/60">보관함이 비어 있습니다. 이미지 생성 스튜디오나 학습 챕터에서 결과를 저장할 수 있습니다.</p>}
      <div className="grid max-h-[50vh] grid-cols-2 gap-2 overflow-auto sm:grid-cols-4">
        {items.map((i) => (
          <button key={i.id} onClick={() => setSel(sel.includes(i.id) ? sel.filter((x) => x !== i.id) : [...sel, i.id])} className={`rounded-xl border-2 p-1.5 text-left text-xs ${sel.includes(i.id) ? 'border-gold bg-gold-100/50' : 'border-transparent bg-white'}`}>
            <span className="checker block aspect-square overflow-hidden rounded-lg"><img src={i.src} alt="" className="h-full w-full object-contain" /></span>
            <span className="mt-1 block truncate font-semibold">{i.title}</span>
            <ProvenanceBadge p={i.provenance} />
          </button>
        ))}
      </div>
      <div className="mt-4 flex justify-end gap-2"><button className="btn-ghost" onClick={onClose}>취소</button><button className="btn-primary" disabled={!sel.length} onClick={pick}>{sel.length}개 선택</button></div>
    </Modal>
  )
}
