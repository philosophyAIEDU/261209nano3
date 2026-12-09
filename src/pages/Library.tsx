import { Copy, Download, FileUp, Pencil, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Notice, ProvenanceBadge, Segmented } from '../components/common/ui'
import { buildProjectZip, importProjectFile, loadPlayerJs } from '../lib/export/exporter'
import { downloadBlob, downloadDataUrl, extFromMime, formatBytes } from '../lib/image/image'
import { onRepoChange, repo } from '../lib/store/db'
import { uid, type LibraryImage, type Textbook } from '../lib/store/model'

export default function Library() {
  const nav = useNavigate()
  const [tab, setTab] = useState<'textbooks' | 'images'>('textbooks')
  const [tbs, setTbs] = useState<Textbook[]>([])
  const [imgs, setImgs] = useState<LibraryImage[]>([])
  const [q, setQ] = useState('')
  const [major, setMajor] = useState('')
  const [msg, setMsg] = useState('')
  const [storage, setStorage] = useState<{ usage?: number; quota?: number }>({})

  useEffect(() => {
    const load = () => {
      repo.listTextbooks().then(setTbs).catch(() => {})
      repo.listImages().then(setImgs).catch(() => {})
      navigator.storage?.estimate?.().then((e) => setStorage({ usage: e.usage, quota: e.quota })).catch(() => {})
    }
    load()
    const off = onRepoChange(load)
    return () => { off() }
  }, [])

  const majors = useMemo(() => Array.from(new Set(tbs.map((t) => t.major).filter(Boolean))), [tbs])
  const fTbs = tbs.filter((t) => t.title.toLowerCase().includes(q.toLowerCase()) && (!major || t.major === major))
  const fImgs = imgs.filter((i) => i.title.toLowerCase().includes(q.toLowerCase()))

  const importFile = async (file?: File) => {
    if (!file) return
    setMsg('')
    try {
      const tb = await importProjectFile(file)
      await repo.putTextbook(tb)
      setMsg(`“${tb.title}” 교재를 가져왔습니다.`)
    } catch (e) { setMsg(`가져오기 실패: ${(e as Error).message}`) }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">내 보관함</h1>
      <p className="mt-2 text-ink/80">이미지와 교재는 이 브라우저의 IndexedDB에 자동 저장됩니다. API Key는 저장하지 않습니다.</p>
      <div className="mt-3"><Notice tone="warn">브라우저의 사이트 데이터를 삭제하거나 다른 기기·브라우저를 사용하면 보관함 자료가 보이지 않습니다. 중요한 교재는 ‘프로젝트 내보내기(ZIP)’로 백업해 주세요.{storage.usage !== undefined && ` (현재 사용량 ${formatBytes(storage.usage)}${storage.quota ? ` / 허용 ${formatBytes(storage.quota)}` : ''})`}</Notice></div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Segmented label="보관함 종류" value={tab} onChange={setTab} options={[{ value: 'textbooks', label: `교재 프로젝트 (${tbs.length})` }, { value: 'images', label: `이미지 (${imgs.length})` }]} />
        <input className="input max-w-xs" placeholder="제목 검색" value={q} onChange={(e) => setQ(e.target.value)} aria-label="제목 검색" />
        {tab === 'textbooks' && <select className="input w-auto" value={major} onChange={(e) => setMajor(e.target.value)} aria-label="전공 필터"><option value="">모든 전공</option>{majors.map((m) => <option key={m}>{m}</option>)}</select>}
        {tab === 'textbooks' && <label className="btn-ghost btn-sm cursor-pointer"><FileUp size={12} />프로젝트 가져오기<input type="file" accept=".zip,.json" className="sr-only" onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = '' }} /></label>}
      </div>
      {msg && <p className="mt-2 text-sm text-teal-700" role="status">{msg}</p>}

      {tab === 'textbooks' ? (
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {fTbs.length === 0 && <p className="text-sm text-ink/60">교재가 없습니다. <Link className="underline" to="/builder">교재 제작소</Link>에서 만들어 보세요.</p>}
          {fTbs.map((t) => (
            <div key={t.id} className="card p-4">
              <p className="text-xs font-bold text-gold-600">{t.major || '전공 미지정'}</p>
              <p className="mt-1 font-bold text-navy">{t.title}</p>
              <p className="text-xs text-ink/60">장면 {t.scenes.length}개 · 최근 수정 {new Date(t.updatedAt).toLocaleString('ko-KR')}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button className="btn-primary btn-sm" onClick={() => nav(`/builder?id=${t.id}`)}><Pencil size={12} />수정</button>
                <button className="btn-ghost btn-sm" onClick={async () => { const c = { ...structuredClone(t), id: uid('tb'), title: `${t.title} (복제)`, createdAt: Date.now(), updatedAt: Date.now() }; await repo.putTextbook(c) }}><Copy size={12} />복제</button>
                <button className="btn-ghost btn-sm" onClick={async () => downloadBlob(await buildProjectZip(t, await loadPlayerJs()), `${t.title}_프로젝트.zip`)}><Download size={12} />내보내기</button>
                <button className="btn-ghost btn-sm text-red-700" onClick={() => confirm(`“${t.title}” 교재를 삭제할까요? 되돌릴 수 없습니다.`) && repo.deleteTextbook(t.id)}><Trash2 size={12} />삭제</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {fImgs.length === 0 && <p className="col-span-full text-sm text-ink/60">저장된 이미지가 없습니다.</p>}
          {fImgs.map((i) => (
            <div key={i.id} className="card overflow-hidden">
              <div className="checker aspect-square"><img src={i.src} alt={i.title} className="h-full w-full object-contain" /></div>
              <div className="space-y-1 p-2 text-xs">
                <p className="truncate font-semibold text-navy" title={i.title}>{i.title}</p>
                <ProvenanceBadge p={i.provenance} />
                <p className="text-ink/60">{i.width && `${i.width}×${i.height} · `}{i.bytes ? formatBytes(i.bytes) : ''}</p>
                <div className="flex gap-1">
                  <button className="btn-ghost btn-sm" onClick={() => nav(`/builder?image=${i.id}`)} title="이 이미지로 교재 만들기"><Pencil size={12} /></button>
                  <button className="btn-ghost btn-sm" onClick={() => downloadDataUrl(i.src, `${i.title}.${extFromMime(i.mimeType)}`)} aria-label="다운로드"><Download size={12} /></button>
                  <button className="btn-ghost btn-sm text-red-700" onClick={() => confirm('이미지를 삭제할까요?') && repo.deleteImage(i.id)} aria-label="삭제"><Trash2 size={12} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
