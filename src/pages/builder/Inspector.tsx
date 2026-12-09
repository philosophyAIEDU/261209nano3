import { Plus, Trash2 } from 'lucide-react'
import { ProvenanceBadge } from '../../components/common/ui'
import type { ObjectInfo, Provenance, Scene, ThinkingQuestion } from '../../lib/store/model'
import { TEXTBOOK_TYPES, uid } from '../../lib/store/model'

type Quiz = NonNullable<ObjectInfo['quiz']>

function Field({ label, value, onChange, area, placeholder }: { label: string; value?: string; onChange: (v: string) => void; area?: boolean; placeholder?: string }) {
  const id = `f-${label}`
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {area ? <textarea id={id} className="input min-h-16" value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        : <input id={id} className="input" value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}
    </div>
  )
}

export function QuizEditor({ quiz, onChange }: { quiz?: Quiz; onChange: (q?: Quiz) => void }) {
  if (!quiz) return <button className="btn-ghost btn-sm" onClick={() => onChange({ question: '', choices: ['', '', '', ''], answer: 0, explanation: '' })}><Plus size={12} />객관식 퀴즈 추가</button>
  return (
    <div className="space-y-2 rounded-lg border border-navy/10 bg-ivory p-2">
      <Field label="퀴즈 질문" value={quiz.question} onChange={(v) => onChange({ ...quiz, question: v })} />
      {quiz.choices.map((c, i) => (
        <label key={i} className="flex items-center gap-2 text-xs">
          <input type="radio" name={`ans-${quiz.question}`} checked={quiz.answer === i} onChange={() => onChange({ ...quiz, answer: i })} aria-label={`${i + 1}번을 정답으로`} />
          <input className="input py-1" value={c} placeholder={`보기 ${i + 1}`} onChange={(e) => onChange({ ...quiz, choices: quiz.choices.map((x, j) => (j === i ? e.target.value : x)) })} />
        </label>
      ))}
      <Field label="정답 및 해설" value={quiz.explanation} onChange={(v) => onChange({ ...quiz, explanation: v })} area />
      <button className="text-xs text-red-700 underline" onClick={() => onChange(undefined)}>퀴즈 삭제</button>
    </div>
  )
}

export function ObjectInspector({ info, onChange, provenance, isHotspot, onDelete, assemble, onAssemble }: { info: ObjectInfo; onChange: (i: ObjectInfo) => void; provenance?: Provenance; isHotspot?: boolean; onDelete: () => void; assemble?: boolean; onAssemble?: (v: boolean) => void }) {
  const set = (k: keyof ObjectInfo) => (v: string) => onChange({ ...info, [k]: v })
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><p className="text-sm font-bold text-navy">{isHotspot ? '핫스팟(클릭 영역) 정보' : '레이어 객체 정보'}</p><button className="text-red-700" onClick={onDelete} aria-label="삭제"><Trash2 size={16} /></button></div>
      {isHotspot ? <p className="rounded-lg bg-lavender p-2 text-xs">핫스팟은 그림 위에 지정한 클릭 영역이며, 실제로 분리된 이미지 객체가 아닙니다.</p> : provenance && <ProvenanceBadge p={provenance} />}
      {onAssemble && <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={!!assemble} onChange={(e) => onAssemble(e.target.checked)} />조립 모드에서 학생이 옮기는 부품으로 사용</label>}
      <Field label="객체 이름" value={info.name} onChange={set('name')} />
      <Field label="영어 명칭" value={info.englishName} onChange={set('englishName')} />
      <Field label="기본 설명" value={info.basic} onChange={set('basic')} area />
      <Field label="심화 설명" value={info.advanced} onChange={set('advanced')} area />
      <Field label="관련 개념" value={info.related} onChange={set('related')} />
      <Field label="참고자료 링크 (https://… 공백으로 구분)" value={info.links} onChange={set('links')} />
      <Field label="탐구 질문" value={info.inquiry} onChange={set('inquiry')} area />
      <Field label="주관식 질문" value={info.openQuestion} onChange={set('openQuestion')} area />
      <div><p className="label">객관식 퀴즈</p><QuizEditor quiz={info.quiz} onChange={(q) => onChange({ ...info, quiz: q })} /></div>
    </div>
  )
}

export function SceneInspector({ scene, onChange }: { scene: Scene; onChange: (s: Scene) => void }) {
  const setQ = (qs: ThinkingQuestion[]) => onChange({ ...scene, questions: qs })
  return (
    <div className="space-y-3">
      <p className="text-sm font-bold text-navy">장면 설정</p>
      <Field label="장면 제목" value={scene.title} onChange={(v) => onChange({ ...scene, title: v })} />
      <div><label className="label" htmlFor="scene-kind">교재 유형</label>
        <select id="scene-kind" className="input" value={scene.kind} onChange={(e) => onChange({ ...scene, kind: e.target.value as Scene['kind'] })}>{TEXTBOOK_TYPES.map((t) => <option key={t.kind} value={t.kind}>{t.letter}. {t.title}</option>)}</select></div>
      <Field label="장면 안내문 (학생에게 보이는 설명)" value={scene.narrative} onChange={(v) => onChange({ ...scene, narrative: v })} area />
      <div>
        <p className="label">사고력 질문 (자동 채점 없음)</p>
        {scene.questions.map((q, i) => (
          <div key={q.id} className="mb-2 space-y-1 rounded-lg border border-navy/10 bg-ivory p-2">
            <textarea className="input min-h-12" value={q.prompt} placeholder="예: 미토콘드리아의 기능이 저하되면 세포의 활동에는 어떤 변화가 나타날까요?" onChange={(e) => setQ(scene.questions.map((x, j) => (j === i ? { ...x, prompt: e.target.value } : x)))} aria-label="질문" />
            <input className="input py-1" value={q.hint ?? ''} placeholder="힌트 (선택)" onChange={(e) => setQ(scene.questions.map((x, j) => (j === i ? { ...x, hint: e.target.value } : x)))} aria-label="힌트" />
            <input className="input py-1" value={q.sampleAnswer ?? ''} placeholder="예시 답안 (학생이 답을 쓴 뒤 공개)" onChange={(e) => setQ(scene.questions.map((x, j) => (j === i ? { ...x, sampleAnswer: e.target.value } : x)))} aria-label="예시 답안" />
            <button className="text-xs text-red-700 underline" onClick={() => setQ(scene.questions.filter((_, j) => j !== i))}>삭제</button>
          </div>
        ))}
        <button className="btn-ghost btn-sm" onClick={() => setQ([...scene.questions, { id: uid('q'), prompt: '' }])}><Plus size={12} />질문 추가</button>
      </div>
      <div>
        <p className="label">장면 퀴즈</p>
        {scene.quiz.map((q, i) => <div key={i} className="mb-2"><QuizEditor quiz={q} onChange={(nq) => onChange({ ...scene, quiz: nq ? scene.quiz.map((x, j) => (j === i ? nq : x)) : scene.quiz.filter((_, j) => j !== i) })} /></div>)}
        <button className="btn-ghost btn-sm" onClick={() => onChange({ ...scene, quiz: [...scene.quiz, { question: '', choices: ['', '', '', ''], answer: 0, explanation: '' }] })}><Plus size={12} />퀴즈 추가</button>
      </div>
    </div>
  )
}
