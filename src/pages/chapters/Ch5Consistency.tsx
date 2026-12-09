import JSZip from 'jszip'
import { ArrowDown, ArrowUp, Download, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { AiAction } from '../../components/common/AiAction'
import { ImageDrop, Notice, ProvenanceBadge } from '../../components/common/ui'
import { ChapterShell, useTrySuccess } from '../../components/learn/ChapterShell'
import { RatioPicker, SendToBuilder, SizePicker } from '../../components/learn/helpers'
import { chapterById } from '../../data/chapters'
import { nursingScenes, svgUrl } from '../../data/examples/art'
import { buildGenerate, imageBlock } from '../../lib/gemini/requests'
import type { ImageSize } from '../../lib/gemini/types'
import { downloadBlob, extFromMime, splitDataUrl, toDataUrl } from '../../lib/image/image'
import { uid, type Provenance } from '../../lib/store/model'

const TRAITS = ['얼굴', '의상', '색상', '사물의 형태', '전체 스타일']

function ExampleLab() {
  const [ref, setRef] = useState(0)
  const [cmp, setCmp] = useState(2)
  const [checks, setChecks] = useState<Record<string, boolean>>({})
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {nursingScenes.map((s, i) => (
          <figure key={s.title} className={`card cursor-pointer overflow-hidden p-2 ${i === cmp ? 'ring-2 ring-gold' : ''}`} onClick={() => setCmp(i)}>
            <img src={svgUrl(s.svg)} alt={s.title} className="rounded-lg" />
            <figcaption className="mt-2 text-xs"><b className="text-navy">{s.title}</b><br />{s.narrative}</figcaption>
          </figure>
        ))}
      </div>
      <div className="card grid gap-4 p-4 md:grid-cols-[1fr_1fr_14rem]">
        <figure><img src={svgUrl(nursingScenes[ref].svg)} alt="기준 장면" className="rounded-lg border" /><figcaption className="mt-1 text-xs">기준 이미지 — <select className="text-xs" value={ref} onChange={(e) => setRef(+e.target.value)}>{nursingScenes.map((s, i) => <option key={i} value={i}>{s.title}</option>)}</select></figcaption></figure>
        <figure><img src={svgUrl(nursingScenes[cmp].svg)} alt="비교 장면" className="rounded-lg border" /><figcaption className="mt-1 text-xs">비교할 장면 — 위 목록에서 선택</figcaption></figure>
        <div className="text-sm"><p className="mb-2 font-bold text-navy">일관성 점검표</p>
          {TRAITS.map((t) => <label key={t} className="flex items-center gap-2 py-0.5"><input type="checkbox" checked={!!checks[t]} onChange={(e) => setChecks({ ...checks, [t]: e.target.checked })} />{t}이(가) 같다</label>)}
          <p className="mt-2 text-xs text-ink/60">실제 AI 결과에서도 같은 점검표로 장면마다 확인해 보세요.</p></div>
      </div>
    </div>
  )
}

export interface SceneDraft { id: string; prompt: string; caption: string; question: string; src?: string; prov?: Provenance }

const DEFAULT_SCENES: SceneDraft[] = [
  '간호사가 환자와 처음 인사하는 모습', '환자가 자신의 고민을 이야기하는 모습', '간호사가 환자에게 설명하는 모습', '간호사가 환자의 반응을 확인하는 모습',
].map((p, i) => ({ id: `s${i}`, prompt: p, caption: `장면 ${i + 1}. ${p}`, question: '' }))

function TryLab({ scenes, setScenes, refs, setRefs }: { scenes: SceneDraft[]; setScenes: (s: SceneDraft[]) => void; refs: string[]; setRefs: (r: string[]) => void }) {
  const success = useTrySuccess()
  const [traits, setTraits] = useState<string[]>(['얼굴', '의상', '색상', '전체 스타일'])
  const [ratio, setRatio] = useState('16:9')
  const [size, setSize] = useState<ImageSize>('1K')
  const keep = traits.length ? `첨부한 기준 이미지의 인물(또는 사물)과 ${traits.join(', ')}을(를) 그대로 유지해 줘.` : ''
  const upd = (id: string, patch: Partial<SceneDraft>) => setScenes(scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  return (
    <div className="card space-y-4 p-5">
      <div>
        <p className="label">1. 기준 이미지 (최대 14장, 문서 기준)</p>
        <div className="flex flex-wrap gap-2">
          {refs.map((r, i) => <div key={i} className="relative"><img src={r} alt={`기준 ${i + 1}`} className="h-24 rounded-lg border" /><button className="absolute right-1 top-1 rounded bg-white/90 p-0.5" aria-label="기준 이미지 삭제" onClick={() => setRefs(refs.filter((_, j) => j !== i))}><Trash2 size={12} /></button></div>)}
          {refs.length < 14 && <div className="w-56"><ImageDrop compact onImage={(d) => setRefs([...refs, d])} label="기준 이미지 추가" /></div>}
        </div>
        <Notice tone="warn">실존 인물(학생·환자)의 사진은 기준 이미지로 사용하지 마세요. 캐릭터 일러스트를 권장합니다.</Notice>
      </div>
      <div><p className="label">2. 유지하고 싶은 특징</p><div className="flex flex-wrap gap-3 text-sm">{TRAITS.map((t) => <label key={t} className="flex items-center gap-1"><input type="checkbox" checked={traits.includes(t)} onChange={(e) => setTraits(e.target.checked ? [...traits, t] : traits.filter((x) => x !== t))} />{t}</label>)}</div></div>
      <div className="flex flex-wrap items-center gap-3"><span className="label mb-0">비율</span><RatioPicker value={ratio} onChange={setRatio} /><span className="label mb-0">해상도</span><SizePicker value={size} onChange={setSize} /></div>
      <div className="space-y-3">
        <p className="label">3. 장면별 프롬프트 (장면마다 따로 실행 — 사용자 확인 없이 여러 장을 자동 호출하지 않습니다)</p>
        {scenes.map((s, i) => (
          <div key={s.id} className="rounded-xl border border-navy/10 bg-ivory p-3">
            <div className="flex items-center gap-2"><b className="text-sm text-navy">장면 {i + 1}</b>
              <button aria-label="위로" disabled={i === 0} onClick={() => { const a = [...scenes]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; setScenes(a) }}><ArrowUp size={14} /></button>
              <button aria-label="아래로" disabled={i === scenes.length - 1} onClick={() => { const a = [...scenes]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; setScenes(a) }}><ArrowDown size={14} /></button>
              <button aria-label="장면 삭제" className="ml-auto" onClick={() => setScenes(scenes.filter((x) => x.id !== s.id))}><Trash2 size={14} /></button></div>
            <div className="mt-2 grid gap-3 md:grid-cols-[1fr_12rem]">
              <div className="space-y-2">
                <input className="input" value={s.prompt} onChange={(e) => upd(s.id, { prompt: e.target.value })} aria-label={`장면 ${i + 1} 프롬프트`} />
                <AiAction feature="consistency" label={s.src ? '이 장면 다시 생성' : '이 장면 생성'} disabledReason={refs.length ? undefined : '기준 이미지를 먼저 올려 주세요.'}
                  plan={() => {
                    if (!refs.length) return '기준 이미지를 먼저 올려 주세요.'
                    const prompt = `${keep} 장면: ${s.prompt}. 교육용 스토리보드 일러스트.`
                    return { request: buildGenerate({ prompt, references: refs.map((r) => { const { mime, data } = splitDataUrl(r); return imageBlock(mime, data) }), aspectRatio: ratio, imageSize: size }), task: 'consistency', action: `Image Consistency — 장면 ${i + 1} 생성 (기준 이미지 ${refs.length}장 참조)`, expectedImages: '1장' }
                  }}
                  onResult={(res, p) => {
                    success()
                    upd(s.id, { src: toDataUrl(res.images[0].mimeType, res.images[0].data), prov: { kind: 'ai', model: res.model, task: 'consistency', prompt: typeof p.request.input === 'string' ? p.request.input : s.prompt, createdAt: Date.now(), elapsedMs: res.elapsedMs } })
                  }} />
              </div>
              {s.src ? <img src={s.src} alt={`장면 ${i + 1}`} className="rounded-lg border" /> : <div className="flex aspect-video items-center justify-center rounded-lg border border-dashed text-xs text-ink/50">아직 없음</div>}
            </div>
          </div>
        ))}
        <button className="btn-ghost btn-sm" onClick={() => setScenes([...scenes, { id: uid('s'), prompt: '새 장면 설명', caption: '새 장면', question: '' }])}><Plus size={14} />장면 추가</button>
      </div>
    </div>
  )
}

function Results({ scenes, setScenes, refs }: { scenes: SceneDraft[]; setScenes: (s: SceneDraft[]) => void; refs: string[] }) {
  const done = scenes.filter((s) => s.src)
  const zip = async () => {
    const z = new JSZip()
    done.forEach((s, i) => { const { mime, data } = splitDataUrl(s.src!); z.file(`scene_${i + 1}.${extFromMime(mime)}`, data, { base64: true }) })
    z.file('storyboard.json', JSON.stringify(done.map((s, i) => ({ order: i + 1, file: `scene_${i + 1}`, caption: s.caption, question: s.question, provenance: s.prov })), null, 2))
    downloadBlob(await z.generateAsync({ type: 'blob' }), 'storyboard.zip')
  }
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {done.map((s) => (
          <div key={s.id} className="card space-y-2 p-3">
            {s.prov && <ProvenanceBadge p={s.prov} />}
            <div className="grid grid-cols-2 gap-2">{refs[0] && <figure><img src={refs[0]} alt="기준" className="rounded border" /><figcaption className="text-[10px]">기준 이미지</figcaption></figure>}<figure><img src={s.src} alt={s.caption} className="rounded border" /><figcaption className="text-[10px]">생성 장면</figcaption></figure></div>
            <input className="input" value={s.caption} onChange={(e) => setScenes(scenes.map((x) => (x.id === s.id ? { ...x, caption: e.target.value } : x)))} aria-label="장면 설명" />
            <input className="input" placeholder="장면별 탐구 질문 (예: 간호사가 사용한 의사소통 기법은?)" value={s.question} onChange={(e) => setScenes(scenes.map((x) => (x.id === s.id ? { ...x, question: e.target.value } : x)))} aria-label="탐구 질문" />
          </div>
        ))}
      </div>
      <Notice tone="warn">캐릭터 일관성은 완벽하게 보장되지 않습니다. 기준 이미지와 나란히 비교하며 얼굴·의상·색상이 유지되었는지 확인하세요.</Notice>
      <button className="btn-ghost" onClick={zip}><Download size={16} />스토리보드 다운로드 (ZIP)</button>
    </div>
  )
}

export default function Ch5Consistency() {
  const [scenes, setScenes] = useState<SceneDraft[]>(DEFAULT_SCENES)
  const [refs, setRefs] = useState<string[]>([])
  const done = scenes.filter((s) => s.src)
  return (
    <ChapterShell ch={chapterById('ch5')} example={<ExampleLab />} tryIt={<TryLab scenes={scenes} setScenes={setScenes} refs={refs} setRefs={setRefs} />}
      results={done.length ? <Results scenes={scenes} setScenes={setScenes} refs={refs} /> : <p className="text-sm text-ink/60">장면을 생성하면 기준 이미지와 나란히 비교하고 장면별 설명·탐구 질문을 붙일 수 있습니다.</p>}
      toBuilder={<SendToBuilder items={done.map((s) => ({ src: s.src!, title: s.caption }))} provenance={done[0]?.prov ?? { kind: 'manual', note: '' }} title="스토리보드" />} />
  )
}
