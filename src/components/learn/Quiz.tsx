import { CheckCircle2, XCircle } from 'lucide-react'
import { useState } from 'react'
import type { QuizItem } from '../../data/chapters'

export function QuizCard({ q, onAnswered, index }: { q: QuizItem; onAnswered?: (correct: boolean) => void; index?: number }) {
  const [picked, setPicked] = useState<number | null>(null)
  const done = picked !== null
  const correct = picked === q.answer
  return (
    <div className="rounded-xl border border-navy/10 bg-white p-4">
      <p className="font-semibold text-navy">{index !== undefined && <span className="mr-1 text-gold-600">Q{index + 1}.</span>}{q.question}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={q.question}>
        {q.choices.map((c, i) => {
          const state = !done ? '' : i === q.answer ? 'border-teal bg-teal-50' : i === picked ? 'border-red-300 bg-red-50' : 'opacity-60'
          return (
            <button key={c} role="radio" aria-checked={picked === i} disabled={done} onClick={() => { setPicked(i); onAnswered?.(i === q.answer) }}
              className={`rounded-lg border border-navy/15 px-3 py-2 text-left text-sm transition hover:border-gold ${state}`}>{c}</button>
          )
        })}
      </div>
      {done && (
        <div className={`mt-3 rounded-lg p-3 text-sm ${correct ? 'bg-teal-50 text-teal-700' : 'bg-orange-50 text-orange-900'}`} aria-live="polite">
          <p className="flex items-center gap-1 font-bold">{correct ? <><CheckCircle2 size={16} />정답입니다!</> : <><XCircle size={16} />정답: {q.choices[q.answer]}</>}</p>
          <p className="mt-1">{q.explanation}</p>
          {!correct && <button className="mt-2 text-xs font-semibold underline" onClick={() => setPicked(null)}>다시 풀어 보기</button>}
        </div>
      )}
    </div>
  )
}
