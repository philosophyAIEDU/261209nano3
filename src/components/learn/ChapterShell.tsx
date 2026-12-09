// 모든 학습 챕터의 공통 구성 (A~J)
import { ArrowLeft, ArrowRight, BookOpenCheck, CheckCircle2, Circle, GraduationCap, Lightbulb, OctagonAlert, Sparkles } from 'lucide-react'
import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CHAPTERS, LEARNING_STEPS, type ChapterInfo } from '../../data/chapters'
import { useProgress } from '../../state/useProgress'
import { Collapse, Notice, SectionTitle, Term } from '../common/ui'
import { QuizCard } from './Quiz'

function useSeen(onSeen: () => void) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && onSeen(), { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [onSeen])
  return ref
}

export function ChapterShell({ ch, example, tryIt, results, toBuilder }: { ch: ChapterInfo; example: ReactNode; tryIt: ReactNode; results?: ReactNode; toBuilder?: ReactNode }) {
  const { progress, mark, update } = useProgress(ch.id)
  const idx = CHAPTERS.findIndex((c) => c.id === ch.id)
  const prev = CHAPTERS[idx - 1]
  const next = CHAPTERS[idx + 1]
  const seenUnderstand = useSeen(() => mark('understand'))
  const seenDiff = useSeen(() => mark('diff'))
  const seenMajor = useSeen(() => mark('major'))
  const required = ['understand', 'diff', 'example', 'major', 'quiz']
  const learned = required.every((s) => progress.steps[s])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link to="/learn" className="inline-flex items-center gap-1 text-sm font-semibold text-navy/70 hover:text-navy"><ArrowLeft size={14} />학습 챕터 목록</Link>
      <header className="mt-4 overflow-hidden rounded-xl2 bg-navy p-6 text-white sm:p-10" style={{ backgroundImage: `radial-gradient(circle at 90% 10%, ${ch.accent}55, transparent 45%)` }}>
        <p className="text-sm font-bold tracking-widest" style={{ color: ch.accent }}>CHAPTER {ch.no}</p>
        <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">{ch.easyTitle}</h1>
        <p className="mt-2 text-lg text-white/80">{ch.techTitle} — {ch.techKo}</p>
        <ol className="mt-6 flex flex-wrap gap-2" aria-label="학습 진행 상태">
          {LEARNING_STEPS.map((s) => (
            <li key={s.id} className={`chip ${progress.steps[s.id] ? 'bg-gold text-navy' : 'bg-white/10 text-white/70'}`}>
              {progress.steps[s.id] ? <CheckCircle2 size={12} /> : <Circle size={12} />}{s.label}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-white/60">
          학습 상태: {learned ? '완료' : '진행 중'} · 실제 API 호출: {progress.apiSuccess ? '성공한 적 있음' : '아직 없음 (예제 체험만으로도 학습을 완료할 수 있습니다)'}
        </p>
      </header>

      <div className="mt-8 space-y-10">
        <section ref={seenUnderstand} aria-labelledby="secA">
          <SectionTitle letter="A" title="오늘 배울 내용" />
          <p id="secA" className="text-lg leading-relaxed text-navy">{ch.today}</p>
        </section>

        <section>
          <SectionTitle letter="B" title="쉽게 이해하기" sub={ch.analogy.title} />
          <div className="card flex gap-4 p-5">
            <Lightbulb className="shrink-0 text-gold-600" />
            <div className="leading-relaxed">
              <p>{ch.analogy.body}</p>
              {ch.termId && <p className="mt-3 text-sm text-ink/70">실제 기술 용어: <Term id={ch.termId}>{ch.techTitle}</Term> ({ch.techKo}) — 밑줄 친 용어를 누르면 쉬운 설명이 나옵니다.</p>}
            </div>
          </div>
        </section>

        <section ref={seenDiff}>
          <SectionTitle letter="C" title="무엇이 달라졌을까요?" sub="실제로 비교 가능한 항목만 비교했습니다." />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] overflow-hidden rounded-xl border border-navy/10 bg-white text-sm">
              <thead className="bg-navy/5 text-left text-navy"><tr><th className="p-3">비교 항목</th><th className="p-3">기존 이미지 파일 / 방식</th><th className="p-3">Nano Banana 3 기능</th></tr></thead>
              <tbody>{ch.diff.map((d) => <tr key={d.aspect} className="border-t border-navy/10 align-top"><td className="p-3 font-semibold text-navy">{d.aspect}</td><td className="p-3">{d.before}</td><td className="p-3">{d.after}</td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section>
          <SectionTitle letter="D" title="API Key 없이 먼저 체험하기" sub="준비된 학습용 예제입니다 — 실시간 AI 생성 결과가 아닙니다." />
          <div className="mb-3"><span className="chip bg-gold-100 text-navy"><BookOpenCheck size={12} />설명용 예제 · 직접 제작한 일러스트 (AI 생성 아님)</span></div>
          <div onPointerDown={() => mark('example')} onKeyDown={() => mark('example')}>{example}</div>
        </section>

        <section>
          <SectionTitle letter="E" title="직접 만들어 보기" sub="본인의 Gemini API Key로 실제 Nano Banana 3 기능을 실행합니다." />
          <div className="mb-3"><span className="chip bg-teal text-white"><Sparkles size={12} />실제 AI 결과 영역</span></div>
          <TryBoundary onSuccess={() => { mark('try'); mark('result'); update({ apiSuccess: true }) }}>{tryIt}</TryBoundary>
        </section>

        {results && (
          <section>
            <SectionTitle letter="F" title="결과 자세히 살펴보기" sub="측정 가능한 정보만 표시합니다." />
            {results}
          </section>
        )}

        <section ref={seenMajor}>
          <SectionTitle letter="G" title="교수님의 수업에서는" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ch.majors.map((m) => (
              <div key={m.major + m.use} className="card p-4"><p className="flex items-center gap-1.5 text-sm font-bold text-navy"><GraduationCap size={16} className="text-gold-600" />{m.major}</p><p className="mt-1 text-sm">{m.use}</p></div>
            ))}
          </div>
        </section>

        <section>
          <SectionTitle letter="H" title="여기서 멈춤" sub="비용·정확성·개인정보·저작권을 확인하세요." />
          <Notice tone="stop">
            <ul className="space-y-1.5">
              {ch.cautions.map((c) => <li key={c} className="flex gap-2"><OctagonAlert size={16} className="mt-0.5 shrink-0" />{c}</li>)}
              <li className="flex gap-2"><OctagonAlert size={16} className="mt-0.5 shrink-0" />학생·환자의 개인정보, 비공개 연구자료, 저작권이 있는 교재 이미지는 업로드하지 마세요.</li>
            </ul>
          </Notice>
        </section>

        <section>
          <SectionTitle letter="I" title="배운 내용을 확인해 보세요" />
          <div className="space-y-3">{ch.quiz.map((q, i) => <QuizCard key={q.question} q={q} index={i} onAnswered={(ok) => { if (ok) { mark('quiz'); update({ quizCorrect: true }) } }} />)}</div>
        </section>

        <section>
          <SectionTitle letter="J" title="나만의 교재로 활용하기" />
          <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
            <p className="text-sm">이 챕터에서 만든 결과물을 교재 제작소로 보내 클릭·분해·조립·비교 활동으로 만들어 보세요.</p>
            {toBuilder ?? <Link to="/builder" className="btn-primary">교재 제작소로 가기 <ArrowRight size={16} /></Link>}
          </div>
        </section>

        <Collapse title="조금 더 깊이 공부하기 — 실제 API 요청 구조" icon={<BookOpenCheck size={16} />}>
          <ul className="list-disc space-y-1.5 pl-5 font-mono text-xs leading-relaxed">{ch.deep.map((d) => <li key={d}>{d}</li>)}</ul>
          <p className="mt-3 text-xs">근거 문서와 검증 상태는 저장소의 docs/API-SUPPORT.md에 정리되어 있습니다.</p>
        </Collapse>

        <nav className="flex justify-between gap-3" aria-label="챕터 이동">
          {prev ? <Link className="btn-ghost" to={prev.path}><ArrowLeft size={16} />CHAPTER {prev.no}</Link> : <span />}
          {next ? <Link className="btn-primary" to={next.path}>CHAPTER {next.no} <ArrowRight size={16} /></Link> : <Link className="btn-gold" to="/builder">FINAL PROJECT <ArrowRight size={16} /></Link>}
        </nav>
      </div>
    </div>
  )
}

const TryCtx = createContext<() => void>(() => {})
function TryBoundary({ onSuccess, children }: { onSuccess: () => void; children: ReactNode }) {
  return <TryCtx.Provider value={onSuccess}>{children}</TryCtx.Provider>
}
/** 챕터의 직접 만들어 보기 영역에서 실제 API 호출이 성공했을 때 호출 */
export const useTrySuccess = () => useContext(TryCtx)
