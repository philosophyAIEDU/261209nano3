// FINAL PROJECT — 나만의 인터랙티브 교재 제작소 (3열 편집 화면)
import { Circle, Copy, Download, Eye, FileArchive, ImagePlus, Layers, MousePointer2, Pentagon, Plus, Redo2, Save, Square, Trash2, Undo2, ZoomIn, ZoomOut } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Modal, Notice, ProvenanceBadge } from '../../components/common/ui'
import { BeforeAfter } from '../../components/editor/BeforeAfter'
import { LayerPanel } from '../../components/editor/LayerPanel'
import { LayerStage } from '../../components/editor/LayerStage'
import { ZoomViewer } from '../../components/editor/ZoomViewer'
import { EXAMPLE_TEXTBOOKS } from '../../data/examples/textbooks'
import { buildPreviewHtml, buildProjectZip, buildStudentHtml, loadPlayerJs } from '../../lib/export/exporter'
import { downloadBlob, imageSize, opaqueBounds } from '../../lib/image/image'
import { repo } from '../../lib/store/db'
import { newScene, newTextbook, TEXTBOOK_TYPES, uid, type Hotspot, type Layer, type Scene, type SceneKind, type Textbook } from '../../lib/store/model'
import { ObjectInspector, SceneInspector } from './Inspector'
import { LibraryPicker, type Picked } from './LibraryPicker'

/* ── 실행 취소/다시 실행 ── */
function useHistory(initial: Textbook | null) {
  const [state, setState] = useState<{ past: Textbook[]; present: Textbook | null; future: Textbook[] }>({ past: [], present: initial, future: [] })
  const set = useCallback((tb: Textbook, coalesce = false) => setState((s) => ({ past: coalesce || !s.present ? s.past : [...s.past.slice(-49), s.present], present: { ...tb, updatedAt: Date.now() }, future: [] })), [])
  const reset = useCallback((tb: Textbook | null) => setState({ past: [], present: tb, future: [] }), [])
  const undo = useCallback(() => setState((s) => (s.past.length && s.present ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s)), [])
  const redo = useCallback(() => setState((s) => (s.future.length && s.present ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s)), [])
  return { tb: state.present, set, reset, undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0 }
}

async function aspectOf(src: string) {
  try { const d = await imageSize(src); return d.width / d.height } catch { return 4 / 3 }
}

/** 보관함 이미지들을 장면으로 변환 */
async function scenesFromImages(items: { src: string; provenance: Picked['provenance']; title: string }[], asLayers: boolean): Promise<Scene[]> {
  if (asLayers) {
    const s = newScene('assemble', '분해·조립 장면')
    s.aspect = await aspectOf(items[0].src)
    s.layers = items.map((it, i) => ({
      id: uid('layer'), src: it.src, x: 0, y: 0, w: 1, h: 1, rotation: 0, visible: true,
      explodeDx: i === 0 ? 0 : Math.cos((2 * Math.PI * (i - 1)) / Math.max(1, items.length - 1) - Math.PI / 2) * 0.3,
      explodeDy: i === 0 ? 0 : Math.sin((2 * Math.PI * (i - 1)) / Math.max(1, items.length - 1) - Math.PI / 2) * 0.3,
      assemble: i > 0, isBackground: i === 0, provenance: it.provenance, info: { name: it.title.split(' · ').pop() || `레이어 ${i}` },
    }))
    return [s]
  }
  if (items.length === 2) {
    const s = newScene('compare', '비교 장면')
    s.aspect = await aspectOf(items[0].src)
    s.base = { src: items[0].src, provenance: items[0].provenance }
    s.compare = { src: items[1].src, provenance: items[1].provenance, label: items[1].title.split(' · ').pop() }
    return [s]
  }
  return Promise.all(items.map(async (it) => {
    const s = newScene(items.length > 1 ? 'story' : 'explore', it.title.split(' · ').pop() || '장면')
    s.aspect = await aspectOf(it.src)
    s.base = { src: it.src, provenance: it.provenance }
    return s
  }))
}

type Tool = 'select' | 'rect' | 'circle' | 'polygon'

function Canvas({ scene, setScene, sel, setSel, tool, setTool, zoom }: { scene: Scene; setScene: (s: Scene, coalesce?: boolean) => void; sel: string | null; setSel: (id: string | null) => void; tool: Tool; setTool: (t: Tool) => void; zoom: number }) {
  const [explode, setExplode] = useState(0)
  const [draft, setDraft] = useState<number[] | null>(null)
  const overlay = useRef<HTMLDivElement>(null)
  const aspect = scene.aspect ?? 4 / 3
  const norm = (e: React.PointerEvent | React.MouseEvent) => { const r = overlay.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] }
  const addHotspot = (shape: Hotspot['shape'], points: number[]) => {
    const h: Hotspot = { id: uid('hot'), shape, points, info: { name: `학습 영역 ${scene.hotspots.length + 1}` } }
    setScene({ ...scene, hotspots: [...scene.hotspots, h] })
    setSel(h.id)
    setTool('select')
  }
  if (scene.kind === 'compare' && scene.base && scene.compare) return <BeforeAfter before={scene.base.src} after={scene.compare.src} beforeLabel="기준" afterLabel={scene.compare.label ?? '비교'} aspect={aspect} />
  if (scene.kind === 'zoom' && scene.base)
    return <ZoomViewer src={scene.base.src} aspect={aspect} notes={scene.zoomNotes} onAddNote={(n) => {
      const title = window.prompt('관찰 포인트 제목', '관찰 포인트')
      if (!title) return
      setScene({ ...scene, zoomNotes: [...scene.zoomNotes, { id: uid('note'), ...n, title, text: window.prompt('설명', '') ?? '' }] })
    }} />
  if (!scene.base && !scene.layers.length) return <div className="flex aspect-[4/3] items-center justify-center rounded-xl border-2 border-dashed border-navy/20 bg-white p-6 text-center text-sm text-ink/60">왼쪽에서 ‘기본 이미지’나 ‘레이어’를 추가해 교재를 시작하세요.</div>
  return (
    <div className="space-y-2">
      <div className="overflow-auto rounded-xl">
        <div style={{ width: `${zoom * 100}%` }} className="relative">
          <LayerStage baseSrc={scene.base?.src} layers={scene.layers} aspect={aspect} explode={explode} selectedId={sel} onSelect={(id) => tool === 'select' && setSel(id)} onChange={(layers) => setScene({ ...scene, layers }, true)} editable={tool === 'select'}
            hotspots={scene.hotspots} onHotspotClick={(h) => setSel(h.id)}>
            {tool !== 'select' && (
              <div ref={overlay} className="absolute inset-0 z-10 cursor-crosshair"
                onPointerDown={(e) => { if (tool === 'polygon') return; const [x, y] = norm(e); setDraft([x, y, x, y]); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }}
                onPointerMove={(e) => { if (tool === 'polygon' || !draft) return; const [x, y] = norm(e); setDraft([draft[0], draft[1], x, y]) }}
                onPointerUp={() => { if (tool === 'polygon' || !draft) return; const [x0, y0, x1, y1] = draft; setDraft(null); const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0); if (w > 0.01 && h > 0.01) addHotspot(tool, [Math.min(x0, x1), Math.min(y0, y1), w, h]) }}
                onClick={(e) => { if (tool !== 'polygon') return; const [x, y] = norm(e); setDraft([...(draft ?? []), x, y]) }}
                onDoubleClick={() => { if (tool === 'polygon' && draft && draft.length >= 6) { addHotspot('polygon', draft.slice(0, -2)); setDraft(null) } }}>
                {draft && tool !== 'polygon' && <div className={`absolute border-2 border-gold bg-gold/25 ${tool === 'circle' ? 'rounded-full' : ''}`} style={{ left: `${Math.min(draft[0], draft[2]) * 100}%`, top: `${Math.min(draft[1], draft[3]) * 100}%`, width: `${Math.abs(draft[2] - draft[0]) * 100}%`, height: `${Math.abs(draft[3] - draft[1]) * 100}%` }} />}
                {draft && tool === 'polygon' && <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1 1" preserveAspectRatio="none"><polyline points={draft.join(' ')} fill="rgba(221,183,107,.3)" stroke="#DDB76B" strokeWidth={0.004} /></svg>}
              </div>
            )}
          </LayerStage>
        </div>
      </div>
      {tool === 'polygon' && <p className="text-xs text-ink/70">다각형: 꼭짓점을 차례로 클릭하고, 마지막 점에서 더블클릭하면 완성됩니다.</p>}
      {scene.layers.length > 1 && <label className="block text-xs font-semibold">분해·조립 미리보기 {Math.round(explode * 100)}%<input type="range" min={0} max={100} value={explode * 100} onChange={(e) => setExplode(+e.target.value / 100)} className="w-full accent-[#DDB76B]" /></label>}
    </div>
  )
}

function StartScreen({ onCreate }: { onCreate: (kind: SceneKind) => void }) {
  const [list, setList] = useState<Textbook[]>([])
  useEffect(() => { repo.listTextbooks().then(setList).catch(() => {}) }, [])
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <p className="text-sm font-bold tracking-widest text-gold-600">FINAL PROJECT</p>
      <h1 className="mt-1 text-3xl font-extrabold">그림 한 장을 교육용 앱으로 만들어 보세요.</h1>
      <p className="mt-2 text-lg text-ink/80">나만의 인터랙티브 교재 제작소</p>
      <Notice tone="gold"><p>이미지 생성·편집·레이어 분리는 Nano Banana 3가, 클릭·드래그·분해 애니메이션·조립·퀴즈·저장·공유는 이 웹사이트가 담당합니다. 이미지 모델이 교육용 앱 전체를 자동으로 만들어 주지는 않습니다 — 교육적 설계는 교수님의 몫입니다.</p></Notice>
      <h2 className="mb-3 mt-8 text-xl font-bold">어떤 교재를 만들까요?</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TEXTBOOK_TYPES.map((t) => (
          <button key={t.kind} onClick={() => onCreate(t.kind)} className="card p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lift">
            <span className="text-sm font-bold text-gold-600">{t.letter}</span><p className="mt-1 text-lg font-bold text-navy">{t.title}</p><p className="mt-1 text-sm">{t.desc}</p>
          </button>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-2"><Link to="/examples" className="btn-ghost">예제 교재를 열어 수정하기</Link><Link to="/library" className="btn-ghost">보관함에서 이미지 고르기</Link></div>
      {list.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-xl font-bold">최근 교재</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.slice(0, 6).map((t) => <Link key={t.id} to={`/builder?id=${t.id}`} className="card p-4 hover:shadow-lift"><p className="font-bold text-navy">{t.title}</p><p className="text-xs text-ink/60">{t.major || '전공 미지정'} · {new Date(t.updatedAt).toLocaleString('ko-KR')}</p></Link>)}</div>
        </>
      )}
    </div>
  )
}

export default function Builder() {
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const h = useHistory(null)
  const tb = h.tb
  const [sceneIdx, setSceneIdx] = useState(0)
  const [sel, setSel] = useState<string | null>(null)
  const [tool, setTool] = useState<Tool>('select')
  const [zoom, setZoom] = useState(1)
  const [picker, setPicker] = useState<null | 'base' | 'compare' | 'layer'>(null)
  const [preview, setPreview] = useState(false)
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty' | 'error'>('saved')
  const [msg, setMsg] = useState('')
  const loaded = useRef('')

  // URL 매개변수로 교재 불러오기
  useEffect(() => {
    const key = params.toString()
    if (loaded.current === key) return
    loaded.current = key
    ;(async () => {
      const id = params.get('id'), image = params.get('image'), group = params.get('group'), example = params.get('example')
      if (id) { const t = await repo.getTextbook(id); if (t) h.reset(t); return }
      if (example) {
        const ex = EXAMPLE_TEXTBOOKS.find((e) => e.id === example)
        if (ex) { const copy: Textbook = { ...structuredClone(ex), id: uid('tb'), isExample: false, title: `${ex.title} (내 사본)`, createdAt: Date.now(), updatedAt: Date.now() }; await repo.putTextbook(copy); setParams({ id: copy.id }, { replace: true }) }
        return
      }
      if (image || group) {
        const all = await repo.listImages()
        const items = image ? all.filter((i) => i.id === image) : all.filter((i) => i.group === group).sort((a, b) => Number(a.tags?.[0]?.split(':')[1] ?? 0) - Number(b.tags?.[0]?.split(':')[1] ?? 0))
        if (!items.length) return
        const scenes = await scenesFromImages(items, params.get('layers') === '1')
        const t = newTextbook({ title: '새 교재', scenes })
        await repo.putTextbook(t)
        setParams({ id: t.id }, { replace: true })
        return
      }
      h.reset(null)
    })()
  }, [params, h, setParams])

  // 자동 저장 (1초 지연)
  useEffect(() => {
    if (!tb) return
    setSaveState('dirty')
    const t = setTimeout(() => { setSaveState('saving'); repo.putTextbook(tb).then(() => setSaveState('saved')).catch((e) => { setSaveState('error'); setMsg(String(e.message ?? e)) }) }, 1000)
    return () => clearTimeout(t)
  }, [tb])

  // 단축키
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) h.redo(); else h.undo() }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); h.redo() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [h])

  if (!tb) return <StartScreen onCreate={async (kind) => { const t = newTextbook({ scenes: [newScene(kind, TEXTBOOK_TYPES.find((x) => x.kind === kind)!.title)] }); await repo.putTextbook(t); nav(`/builder?id=${t.id}`) }} />

  const scene = tb.scenes[Math.min(sceneIdx, tb.scenes.length - 1)]
  const setScene = (s: Scene, coalesce = false) => h.set({ ...tb, scenes: tb.scenes.map((x) => (x.id === s.id ? s : x)) }, coalesce)
  const selLayer = scene.layers.find((l) => l.id === sel)
  const selHot = scene.hotspots.find((x) => x.id === sel)

  const onPicked = async (items: Picked[]) => {
    if (!items.length) return
    if (picker === 'base') setScene({ ...scene, base: { src: items[0].src, provenance: items[0].provenance }, aspect: await aspectOf(items[0].src) })
    if (picker === 'compare') setScene({ ...scene, compare: { src: items[0].src, provenance: items[0].provenance, label: items[0].title } })
    if (picker === 'layer') {
      const aspect = scene.aspect ?? (await aspectOf(items[0].src))
      const add: Layer[] = []
      for (const it of items) {
        // 전체 캔버스 정렬 레이어인지 확인: 비율이 같으면 그대로, 다르면 가운데 배치
        const a = await aspectOf(it.src)
        const full = Math.abs(a - aspect) < 0.02
        const w = full ? 1 : 0.35, hh = full ? 1 : (0.35 * aspect) / a
        const b = full ? await opaqueBounds(it.src).catch(() => null) : null
        const home = { x: full ? 0 : 0.5 - w / 2, y: full ? 0 : 0.5 - hh / 2, w, h: hh }
        add.push({ id: uid('layer'), src: it.src, ...home, home, rotation: 0, visible: true, explodeDx: b ? (b.x + b.w / 2 - 0.5) * 0.6 : 0.2, explodeDy: b ? (b.y + b.h / 2 - 0.5) * 0.6 : -0.2, assemble: true, provenance: it.provenance, info: { name: it.title.replace(/\.[a-z]+$/i, '') } })
      }
      setScene({ ...scene, aspect, layers: [...scene.layers, ...add] })
    }
  }

  const exportFile = async (kind: 'html' | 'zip') => {
    setMsg('')
    try {
      const js = await loadPlayerJs()
      const safeName = tb.title.replace(/[^\p{L}\p{N}_-]+/gu, '_') || 'textbook'
      if (kind === 'html') downloadBlob(new Blob([buildStudentHtml(tb, js)], { type: 'text/html;charset=utf-8' }), `${safeName}_학생용.html`)
      else downloadBlob(await buildProjectZip(tb, js), `${safeName}_프로젝트.zip`)
    } catch (e) { setMsg((e as Error).message) }
  }

  const hasNonAiLayers = scene.layers.some((l) => l.provenance.kind !== 'ai')

  return (
    <div className="mx-auto max-w-[1500px] px-3 py-4">
      {/* 상단 도구 막대 */}
      <div className="card mb-3 flex flex-wrap items-center gap-2 p-2">
        <input className="input max-w-xs font-bold" value={tb.title} onChange={(e) => h.set({ ...tb, title: e.target.value }, true)} aria-label="교재 제목" />
        <input className="input max-w-[10rem]" value={tb.major} placeholder="전공" onChange={(e) => h.set({ ...tb, major: e.target.value }, true)} aria-label="전공" />
        <input className="input max-w-[10rem]" value={tb.course ?? ''} placeholder="과목명" onChange={(e) => h.set({ ...tb, course: e.target.value }, true)} aria-label="과목명" />
        <span className="mx-1 h-6 w-px bg-navy/10" />
        <button className="btn-ghost btn-sm" onClick={h.undo} disabled={!h.canUndo} title="실행 취소 (Ctrl+Z)"><Undo2 size={14} />실행 취소</button>
        <button className="btn-ghost btn-sm" onClick={h.redo} disabled={!h.canRedo} title="다시 실행 (Ctrl+Y)"><Redo2 size={14} />다시 실행</button>
        <button className="btn-ghost btn-sm" onClick={() => { setSaveState('saving'); repo.putTextbook(tb).then(() => setSaveState('saved')).catch((e) => { setSaveState('error'); setMsg(e.message) }) }}><Save size={14} />저장</button>
        <span className="text-xs text-ink/60" aria-live="polite">{{ saved: '자동 저장됨', saving: '저장 중…', dirty: '변경됨', error: '저장 실패' }[saveState]}</span>
        <span className="ml-auto" />
        <button className="btn-teal btn-sm" onClick={() => setPreview(true)}><Eye size={14} />학생 모드 미리보기</button>
        <button className="btn-gold btn-sm" onClick={() => exportFile('html')}><Download size={14} />학생용 HTML</button>
        <button className="btn-ghost btn-sm" onClick={() => exportFile('zip')}><FileArchive size={14} />프로젝트 ZIP</button>
      </div>
      {msg && <div className="mb-3"><Notice tone="stop">{msg}</Notice></div>}

      <div className="grid gap-3 lg:grid-cols-[260px_minmax(0,1fr)_320px]">
        {/* 왼쪽 */}
        <aside className="card space-y-4 p-3" aria-label="장면과 객체">
          <div>
            <p className="mb-1 flex items-center justify-between text-sm font-bold text-navy">장면 <button className="btn-ghost btn-sm" onClick={() => { const s = newScene(scene.kind); h.set({ ...tb, scenes: [...tb.scenes, s] }); setSceneIdx(tb.scenes.length); setSel(null) }}><Plus size={12} />추가</button></p>
            <ul className="space-y-1">
              {tb.scenes.map((s, i) => (
                <li key={s.id} className={`flex items-center gap-1 rounded-lg border p-1.5 text-sm ${i === sceneIdx ? 'border-gold bg-gold-100/60' : 'border-navy/10'}`}>
                  <button className="min-w-0 flex-1 truncate text-left" onClick={() => { setSceneIdx(i); setSel(null) }}>{i + 1}. {s.title}</button>
                  <button aria-label="장면 복제" onClick={() => h.set({ ...tb, scenes: [...tb.scenes.slice(0, i + 1), { ...structuredClone(s), id: uid('scene'), title: `${s.title} 사본` }, ...tb.scenes.slice(i + 1)] })}><Copy size={12} /></button>
                  {tb.scenes.length > 1 && <button aria-label="장면 삭제" onClick={() => { if (confirm('이 장면을 삭제할까요?')) { h.set({ ...tb, scenes: tb.scenes.filter((x) => x.id !== s.id) }); setSceneIdx(0) } }}><Trash2 size={12} /></button>}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-bold text-navy">이미지</p>
            <button className="btn-ghost btn-sm w-full" onClick={() => setPicker('base')}><ImagePlus size={12} />{scene.base ? '기본 이미지 바꾸기' : '기본 이미지 추가'}</button>
            {scene.base && <div className="flex items-center gap-2"><img src={scene.base.src} alt="" className="h-10 w-14 rounded border object-cover" /><ProvenanceBadge p={scene.base.provenance} /></div>}
            {scene.kind === 'compare' && <button className="btn-ghost btn-sm w-full" onClick={() => setPicker('compare')}><ImagePlus size={12} />{scene.compare ? '비교 이미지 바꾸기' : '비교 이미지 추가'}</button>}
            <button className="btn-ghost btn-sm w-full" onClick={() => setPicker('layer')}><Layers size={12} />레이어(투명 PNG) 추가</button>
          </div>
          {scene.layers.length > 0 && (
            <div><p className="mb-1 text-sm font-bold text-navy">레이어 목록</p><LayerPanel layers={scene.layers} onChange={(layers) => setScene({ ...scene, layers })} selectedId={sel} onSelect={setSel} zipName={tb.title} /></div>
          )}
          <div>
            <p className="mb-1 text-sm font-bold text-navy">학습 객체 (핫스팟)</p>
            <ul className="space-y-1 text-sm">{scene.hotspots.map((x) => <li key={x.id}><button className={`w-full truncate rounded-lg border px-2 py-1 text-left ${x.id === sel ? 'border-gold bg-gold-100/60' : 'border-navy/10'}`} onClick={() => setSel(x.id)}>{x.info.name} <span className="text-xs text-ink/50">({x.shape === 'rect' ? '사각형' : x.shape === 'circle' ? '원형' : '다각형'})</span></button></li>)}</ul>
            {scene.hotspots.length === 0 && <p className="text-xs text-ink/60">가운데 도구로 클릭 영역을 그려 추가합니다.</p>}
          </div>
        </aside>

        {/* 가운데 */}
        <section className="card space-y-3 p-3" aria-label="교재 편집 캔버스">
          <div className="flex flex-wrap items-center gap-1">
            {([['select', '선택·이동', MousePointer2], ['rect', '사각형 영역', Square], ['circle', '원형 영역', Circle], ['polygon', '다각형 영역', Pentagon]] as const).map(([t, label, Icon]) => (
              <button key={t} className={`btn-sm btn ${tool === t ? 'bg-navy text-white' : 'border border-navy/15 bg-white text-navy'}`} onClick={() => setTool(t)} aria-pressed={tool === t}><Icon size={12} />{label}</button>
            ))}
            <span className="ml-auto flex items-center gap-1"><button className="btn-ghost btn-sm" onClick={() => setZoom(Math.max(0.5, zoom - 0.25))} aria-label="축소"><ZoomOut size={12} /></button><span className="w-10 text-center text-xs">{Math.round(zoom * 100)}%</span><button className="btn-ghost btn-sm" onClick={() => setZoom(Math.min(3, zoom + 0.25))} aria-label="확대"><ZoomIn size={12} /></button></span>
          </div>
          <Canvas scene={scene} setScene={setScene} sel={sel} setSel={setSel} tool={tool} setTool={setTool} zoom={zoom} />
          {scene.kind === 'assemble' && scene.layers.length < 2 && <Notice tone="warn">분해·조립형 교재에는 실제로 분리된 이미지 레이어가 2개 이상 필요합니다. CHAPTER 01의 AI 레이어 분리 결과나 투명 PNG를 레이어로 추가하세요. 일반 이미지는 핫스팟을 사용한 클릭형 교재로 만들 수 있습니다.</Notice>}
          {hasNonAiLayers && scene.layers.length > 0 && <p className="text-xs text-ink/60">레이어 출처 표시: AI 생성 레이어와 직접 업로드·예제 레이어는 학생 화면에서도 구분되어 표시됩니다.</p>}
          {scene.kind === 'zoom' && <p className="text-xs text-ink/60">확대 탐구형: 이미지를 더블클릭하면 그 위치에 관찰 포인트를 등록합니다.</p>}
        </section>

        {/* 오른쪽 */}
        <aside className="card max-h-[calc(100vh-8rem)] overflow-auto p-3" aria-label="속성">
          {selLayer ? (
            <ObjectInspector info={selLayer.info} provenance={selLayer.provenance} assemble={selLayer.assemble} onAssemble={(v) => setScene({ ...scene, layers: scene.layers.map((l) => (l.id === sel ? { ...l, assemble: v } : l)) })}
              onChange={(info) => setScene({ ...scene, layers: scene.layers.map((l) => (l.id === sel ? { ...l, info } : l)) }, true)} onDelete={() => { setScene({ ...scene, layers: scene.layers.filter((l) => l.id !== sel) }); setSel(null) }} />
          ) : selHot ? (
            <ObjectInspector info={selHot.info} isHotspot onChange={(info) => setScene({ ...scene, hotspots: scene.hotspots.map((x) => (x.id === sel ? { ...x, info } : x)) }, true)} onDelete={() => { setScene({ ...scene, hotspots: scene.hotspots.filter((x) => x.id !== sel) }); setSel(null) }} />
          ) : (
            <SceneInspector scene={scene} onChange={(s) => setScene(s, true)} />
          )}
          {(selLayer || selHot) && <button className="mt-4 text-xs underline" onClick={() => setSel(null)}>← 장면 설정으로</button>}
          <div className="mt-6 border-t border-navy/10 pt-3"><label className="label" htmlFor="review">검토 안내 (학생 화면 상단에 표시)</label><textarea id="review" className="input min-h-14" value={tb.reviewNote ?? ''} onChange={(e) => h.set({ ...tb, reviewNote: e.target.value }, true)} /></div>
        </aside>
      </div>

      <LibraryPicker open={!!picker} onClose={() => setPicker(null)} onPick={onPicked} title={picker === 'layer' ? '레이어로 추가할 이미지 (여러 개 선택 가능)' : '이미지 선택'}
        hint={picker === 'layer' ? '투명 PNG(알파 채널)가 가장 잘 어울립니다. 원본과 같은 비율의 이미지는 전체 캔버스 레이어로, 다른 비율은 가운데에 작게 배치됩니다.' : undefined} />
      <Modal open={preview} onClose={() => setPreview(false)} title="학생 모드 미리보기 (내보내기 결과와 동일한 플레이어)" wide>
        {preview && <iframe title="학생 모드 미리보기" className="h-[75vh] w-full rounded-xl border" srcDoc={buildPreviewHtml(tb)} sandbox="allow-scripts allow-downloads" />}
      </Modal>
    </div>
  )
}
