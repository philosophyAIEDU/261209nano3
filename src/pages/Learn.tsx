import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Notice } from '../components/common/ui'
import { CHAPTERS } from '../data/chapters'
import { useAllProgress } from '../state/useProgress'

export default function Learn() {
  const progress = useAllProgress()
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">나노 바나나 3 배우기</h1>
      <p className="mt-2 text-lg text-ink/80">사이트를 사용하는 과정 자체가 하나의 AI 교재입니다. 순서대로 따라오시면 여섯 가지 핵심 기능을 이해하게 됩니다.</p>
      <div className="mt-4"><Notice tone="gold" title="역할 구분">Nano Banana 3는 이미지 생성·편집·투명 이미지·레이어 분리·SVG 생성 등을 담당하고, 이 웹사이트는 클릭·드래그·분해 애니메이션·조립·퀴즈·저장·공유를 담당합니다.</Notice></div>
      <ol className="mt-8 space-y-3">
        {CHAPTERS.map((c) => {
          const p = progress.find((x) => x.chapterId === c.id)
          const learned = p && ['understand', 'diff', 'example', 'major', 'quiz'].every((s) => p.steps[s])
          return (
            <li key={c.id}>
              <Link to={c.path} className="card flex flex-wrap items-center gap-4 p-5 transition hover:shadow-lift">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-xl font-extrabold text-white" style={{ background: c.accent }}>{c.no}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold text-navy">{c.easyTitle}</span>
                  <span className="block text-sm text-ink/70">{c.techTitle} — {c.techKo}</span>
                </span>
                <span className="flex flex-wrap gap-1 text-xs">
                  <span className={`chip ${learned ? 'bg-gold text-navy' : 'bg-navy/10 text-navy/70'}`}>{learned ? <><CheckCircle2 size={12} />학습 완료</> : '학습 전/진행 중'}</span>
                  <span className={`chip ${p?.apiSuccess ? 'bg-teal text-white' : 'bg-navy/10 text-navy/70'}`}>{p?.apiSuccess ? '실제 API 실행 성공' : 'API 실행 기록 없음'}</span>
                </span>
                <ArrowRight className="text-navy/40" />
              </Link>
            </li>
          )
        })}
      </ol>
      <Link to="/builder" className="mt-6 block rounded-xl2 bg-navy p-6 text-white"><p className="text-sm font-bold text-gold">FINAL PROJECT</p><p className="mt-1 text-xl font-bold text-white">그림 한 장을 교육용 앱으로 만들어 보세요. →</p></Link>
    </div>
  )
}
