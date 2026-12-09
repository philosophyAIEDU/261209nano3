import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, BookOpen, ChevronDown, Info, Sparkles, Upload, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { termById } from '../../data/glossary'
import { describeError } from '../../lib/gemini/errors'
import { readFileAsDataUrl } from '../../lib/image/image'
import { provenanceLabel, type Provenance } from '../../lib/store/model'

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      prev?.focus()
    }
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/40 p-4 backdrop-blur-sm sm:p-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`card my-auto w-full ${wide ? 'max-w-4xl' : 'max-w-xl'} p-6 outline-none`} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }}>
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 className="text-xl font-bold">{title}</h2>
              <button className="rounded-lg p-1 text-navy/60 hover:bg-navy/5" onClick={onClose} aria-label="닫기"><X size={20} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** 용어 사전 팝오버: 기술 용어를 클릭하면 쉬운 설명을 보여줍니다. */
export function Term({ id, children }: { id: string; children?: ReactNode }) {
  const t = termById(id)
  const [open, setOpen] = useState(false)
  const pid = useId()
  if (!t) return <>{children}</>
  return (
    <span className="relative inline-block">
      <button type="button" className="border-b border-dashed border-gold-600 font-semibold text-navy hover:bg-gold-100" aria-expanded={open} aria-controls={pid} onClick={() => setOpen((o) => !o)} onBlur={() => setTimeout(() => setOpen(false), 150)}>
        {children ?? t.en}
      </button>
      {open && (
        <span id={pid} role="tooltip" className="absolute left-0 top-full z-40 mt-2 block w-72 rounded-xl border border-gold/50 bg-white p-3 text-left text-sm font-normal leading-relaxed text-ink shadow-lift">
          <span className="block text-xs font-bold text-gold-600">{t.en} · {t.ko}</span>
          <span className="mt-1 block font-semibold text-navy">{t.easy}</span>
          {t.more && <span className="mt-1 block text-ink/80">{t.more}</span>}
        </span>
      )}
    </span>
  )
}

export function ErrorBox({ error, onClose }: { error: unknown; onClose?: () => void }) {
  if (!error) return null
  const d = describeError(error)
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 shrink-0 text-red-600" size={18} />
        <div className="flex-1">
          <p className="font-bold text-red-800">{d.title}</p>
          <p className="mt-1 text-red-900/80">{d.help}</p>
          {d.detail && <p className="mt-2 break-all rounded bg-white/60 p-2 font-mono text-xs text-red-900/70">Google 응답: {d.detail}</p>}
        </div>
        {onClose && <button onClick={onClose} aria-label="오류 닫기" className="text-red-700"><X size={16} /></button>}
      </div>
    </div>
  )
}

export function Notice({ tone = 'info', title, children }: { tone?: 'info' | 'warn' | 'stop' | 'gold'; title?: string; children: ReactNode }) {
  const tones = {
    info: 'border-teal/30 bg-teal-50 text-teal-700',
    warn: 'border-orange-200 bg-orange-50 text-orange-900',
    stop: 'border-red-200 bg-red-50 text-red-900',
    gold: 'border-gold/40 bg-gold-100/60 text-navy',
  }
  return (
    <div className={`rounded-xl border p-4 text-sm leading-relaxed ${tones[tone]}`}>
      {title && <p className="mb-1 flex items-center gap-1.5 font-bold"><Info size={16} />{title}</p>}
      <div>{children}</div>
    </div>
  )
}

export function ProvenanceBadge({ p }: { p: Provenance }) {
  const cls = p.kind === 'ai' ? 'bg-teal text-white' : p.kind === 'example' ? 'bg-gold-100 text-navy' : 'bg-navy/10 text-navy'
  return (
    <span className={`chip ${cls}`} title={p.kind === 'ai' && p.prompt ? `프롬프트: ${p.prompt}` : undefined}>
      {p.kind === 'ai' ? <Sparkles size={12} /> : <BookOpen size={12} />}
      {provenanceLabel(p)}
    </span>
  )
}

export function Collapse({ title, children, defaultOpen = false, icon }: { title: string; children: ReactNode; defaultOpen?: boolean; icon?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="rounded-xl border border-navy/10 bg-white">
      <button className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold text-navy" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="flex items-center gap-2">{icon}{title}</span>
        <ChevronDown size={18} className={`transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="border-t border-navy/10 px-4 py-4 text-sm leading-relaxed">{children}</div>}
    </div>
  )
}

export function ImageDrop({ onImage, label = '이미지 올리기', accept = 'image/png,image/jpeg,image/webp', compact }: { onImage: (dataUrl: string, file: File) => void; label?: string; accept?: string; compact?: boolean }) {
  const [drag, setDrag] = useState(false)
  const [err, setErr] = useState('')
  const inputId = useId()
  const handle = async (f?: File | null) => {
    setErr('')
    if (!f) return
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type)) return setErr('PNG, JPEG, WebP 이미지만 올릴 수 있습니다.')
    if (f.size > 14 * 1024 * 1024) return setErr('파일 크기가 너무 큽니다. 14MB 이하 이미지를 사용해 주세요.')
    onImage(await readFileAsDataUrl(f), f)
  }
  return (
    <div>
      <label htmlFor={inputId} onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files?.[0]) }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed ${compact ? 'p-3' : 'p-6'} text-center text-sm transition ${drag ? 'border-gold bg-gold-100/50' : 'border-navy/20 bg-white hover:border-gold'}`}>
        <Upload size={compact ? 16 : 22} className="text-navy/60" />
        <span className="font-semibold text-navy">{label}</span>
        {!compact && <span className="text-xs text-ink/60">끌어다 놓거나 클릭하세요 · 학생·환자 개인정보가 담긴 사진은 올리지 마세요</span>}
      </label>
      <input id={inputId} type="file" accept={accept} className="sr-only" onChange={(e) => { handle(e.target.files?.[0]); e.target.value = '' }} />
      {err && <p className="mt-1 text-xs text-red-700">{err}</p>}
    </div>
  )
}

export function SectionTitle({ letter, title, sub }: { letter: string; title: string; sub?: string }) {
  return (
    <div className="mb-4 flex items-baseline gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy text-sm font-bold text-gold">{letter}</span>
      <div>
        <h3 className="text-lg font-bold">{title}</h3>
        {sub && <p className="text-sm text-ink/70">{sub}</p>}
      </div>
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string; disabled?: boolean }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-xl bg-navy/5 p-1">
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={value === o.value} disabled={o.disabled} onClick={() => onChange(o.value)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-40 ${value === o.value ? 'bg-white text-navy shadow-soft' : 'text-navy/70 hover:text-navy'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export const Spinner = ({ label = '처리 중' }: { label?: string }) => (
  <span className="inline-flex items-center gap-2" role="status"><span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />{label}</span>
)
