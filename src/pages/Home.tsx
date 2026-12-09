import { motion } from 'framer-motion'
import { ArrowRight, BookOpen, FlaskConical, GraduationCap, KeyRound, Sparkles, Wand2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CHAPTERS } from '../data/chapters'
import { cellLayers, cellOrder, svgUrl } from '../data/examples/art'
import { useAllProgress } from '../state/useProgress'

function HeroCell() {
  const [t, setT] = useState(0)
  useEffect(() => {
    let raf = 0
    const start = performance.now()
    const loop = (now: number) => {
      const p = ((now - start) / 5200) % 1
      setT(p < 0.35 ? p / 0.35 : p < 0.6 ? 1 : p < 0.95 ? 1 - (p - 0.6) / 0.35 : 0)
      raf = requestAnimationFrame(loop)
    }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  const e = t * t * (3 - 2 * t)
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden" aria-label="동물세포 그림이 여러 레이어로 분해되었다가 다시 조립되는 애니메이션" role="img">
      {cellOrder.map((o) => (
        <img key={o.key} src={svgUrl(cellLayers[o.key])} alt="" className="absolute inset-0 h-full w-full drop-shadow-sm" style={{ transform: `scale(${1 - 0.4 * e}) translate(${o.dx * e * 100}%, ${o.dy * e * 100}%)` }} />
      ))}
    </div>
  )
}

export default function Home() {
  const progress = useAllProgress()
  const doneOf = (id: string) => {
    const p = progress.find((x) => x.chapterId === id)
    return p ? ['understand', 'diff', 'example', 'major', 'quiz'].filter((s) => p.steps[s]).length / 5 : 0
  }
  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-b from-ivory to-lavender/60">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="chip bg-navy text-gold"><Sparkles size={12} />NANO BANANA 3 Education Studio</p>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl">교수님의 지식에<br />새로운 생명력을 더하다.</h1>
            <p className="mt-5 text-lg leading-relaxed text-ink/80">나노 바나나 3의 새로운 기능을 체험하고, 나만의 인터랙티브 교재를 만들어 보세요.</p>
            <p className="mt-2 text-base font-semibold text-teal-700">“그림 한 장이 교육용 앱이 된다면?”</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/learn" className="btn-primary px-5 py-3 text-base"><GraduationCap size={18} />나노 바나나 3 공부 시작하기</Link>
              <Link to="/examples" className="btn-gold px-5 py-3 text-base"><BookOpen size={18} />API Key 없이 예제 체험하기</Link>
              <Link to="/builder" className="btn-ghost px-5 py-3 text-base"><Wand2 size={18} />나만의 교재 만들기</Link>
            </div>
            <p className="mt-6 text-sm text-ink/60">AI에 사고를 맡기지 않고 AI로 사고를 확장합니다.</p>
          </motion.div>
          <div className="card p-4">
            <HeroCell />
            <p className="mt-2 text-center text-xs text-ink/60">설명용 예제 일러스트 — 한 장의 그림이 6개의 투명 레이어로 나뉘었다가 다시 합쳐집니다.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="text-2xl font-extrabold">여섯 개의 학습 챕터</h2>
        <p className="mt-1 text-ink/70">각 챕터는 ‘이해 → 비교 → 예제 체험 → 직접 사용 → 결과 확인 → 전공 적용 → 교재 활용’의 짧은 실습 강의입니다.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CHAPTERS.map((c, i) => (
            <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
              <Link to={c.path} className="card group flex h-full flex-col p-6 transition hover:-translate-y-1 hover:shadow-lift">
                <span className="text-xs font-bold tracking-widest" style={{ color: c.accent }}>CHAPTER {c.no}</span>
                <h3 className="mt-2 text-lg font-bold">{c.easyTitle}</h3>
                <p className="mt-1 text-sm text-ink/70">{c.techTitle} — {c.techKo}</p>
                <div className="mt-auto pt-5">
                  <div className="h-1.5 overflow-hidden rounded-full bg-navy/10"><div className="h-full rounded-full bg-gold transition-all" style={{ width: `${doneOf(c.id) * 100}%` }} /></div>
                  <p className="mt-1 flex items-center justify-between text-xs text-ink/60">학습 진행 {Math.round(doneOf(c.id) * 100)}% <ArrowRight size={14} className="transition group-hover:translate-x-1" /></p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
        <Link to="/builder" className="mt-6 block overflow-hidden rounded-xl2 bg-navy p-8 text-white transition hover:shadow-lift">
          <p className="text-sm font-bold tracking-widest text-gold">FINAL PROJECT</p>
          <h3 className="mt-2 text-2xl font-extrabold text-white">그림 한 장을 교육용 앱으로 만들어 보세요.</h3>
          <p className="mt-1 text-white/80">나만의 인터랙티브 교재 제작소 — 클릭형 · 분해·조립형 · 비교형 · 스토리텔링 · 확대 탐구형 · 사고력 퀴즈</p>
        </Link>
      </section>

      <section className="bg-white/70">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-14 md:grid-cols-3">
          {[
            { icon: <BookOpen />, t: 'API Key 없이 시작', d: '준비된 예제로 모든 기능의 원리를 먼저 체험합니다. 예제는 실제 AI 결과가 아닌 설명용 자료임을 항상 표시합니다.' },
            { icon: <KeyRound />, t: '내 키로 실제 실행', d: 'Google AI Studio에서 받은 본인의 API Key를 연결하면 실제 Nano Banana 3 기능을 실행합니다. 키는 저장하지 않습니다.' },
            { icon: <FlaskConical />, t: '측정 가능한 것만 표시', d: '해상도, 투명도, 레이어 수, 처리 시간처럼 실제로 측정한 정보만 보여드리고, 지원하지 않는 기능은 미지원으로 표시합니다.' },
          ].map((x) => (
            <div key={x.t} className="flex gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-100 text-navy">{x.icon}</span><div><p className="font-bold text-navy">{x.t}</p><p className="mt-1 text-sm text-ink/75">{x.d}</p></div></div>
          ))}
        </div>
        <div className="mx-auto max-w-7xl px-4 pb-14">
          <div className="rounded-xl2 border border-gold/40 bg-gold-100/40 p-6 text-center">
            <p className="text-lg font-bold text-navy">“AI는 교육적 판단을 대신하는 도구가 아니라 교수님의 전문성을 확장하는 도구입니다.”</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 text-sm"><Link to="/lab" className="btn-ghost btn-sm">모델 비교 실험실</Link><Link to="/guide" className="btn-ghost btn-sm">이용 가이드</Link><Link to="/guide#glossary" className="btn-ghost btn-sm">AI 용어 사전</Link></div>
          </div>
        </div>
      </section>
    </div>
  )
}
