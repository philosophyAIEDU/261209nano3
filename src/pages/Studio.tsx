// 공통 이미지 생성 스튜디오
import { Download, Trash2, Wand2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { AiAction } from '../components/common/AiAction'
import { Collapse, ImageDrop, Notice, ProvenanceBadge } from '../components/common/ui'
import { RatioPicker, SendToBuilder, SizePicker } from '../components/learn/helpers'
import { KNOWN_IMAGE_MODELS } from '../lib/gemini/client'
import { buildGenerate, imageBlock, NANO_BANANA_3 } from '../lib/gemini/requests'
import type { ImageSize } from '../lib/gemini/types'
import { dataUrlBytes, downloadDataUrl, extFromMime, formatBytes, imageSize, splitDataUrl, toDataUrl } from '../lib/image/image'
import type { Provenance } from '../lib/store/model'
import { useApi } from '../state/ApiContext'

const STYLES = ['교과서 일러스트', '3D 입체 모형', '인포그래픽', '기술 설계도', '분해도', '사실적인 이미지', '만화', '사용자 지정']
const LEVELS = ['대학교 1학년(입문)', '대학교 2~3학년(전공 기초)', '대학교 4학년(전공 심화)', '대학원', '일반 성인 학습자']

const EXAMPLE_PROMPT = '대학교 생명과학 입문 수업을 위한 동물세포 구조의 교육용 일러스트를 만들어 줘. 핵, 미토콘드리아, 골지체, 소포체, 리보솜, 리소좀, 세포막을 시각적으로 구분해 표현해 줘. 과학적 정확성을 우선하고 각 구성 요소를 나중에 개별 학습 요소로 활용하기 쉽도록 구성해 줘. 흰색 배경, 텍스트 없음, 고품질 교과서 일러스트 스타일.'

interface Result { src: string; w: number; h: number; bytes: number; prov: Provenance; id?: string }

export default function Studio() {
  const api = useApi()
  const [f, setF] = useState({ major: '생명과학', course: '일반생물학', topic: '동물세포의 구조', level: LEVELS[0], goal: '세포 소기관의 위치와 기능을 구분할 수 있다.', concept: '핵, 미토콘드리아, 골지체, 소포체, 리보솜, 리소좀, 세포막', style: STYLES[0], customStyle: '' })
  const [ratio, setRatio] = useState('5:4')
  const [size, setSize] = useState<ImageSize>('2K')
  const [model, setModel] = useState(NANO_BANANA_3)
  const [refs, setRefs] = useState<string[]>([])
  const [override, setOverride] = useState<string | null>(EXAMPLE_PROMPT)
  const [results, setResults] = useState<Result[]>([])
  const [followUp, setFollowUp] = useState('')

  const template = useMemo(() => {
    const style = f.style === '사용자 지정' ? f.customStyle || '사용자 지정 스타일' : f.style
    return `${f.level} 대상 ${f.major} ${f.course} 수업을 위한 “${f.topic}” 교육용 이미지를 만들어 줘. 학습 목표: ${f.goal} 다음 개념을 시각적으로 명확히 구분해 표현해 줘: ${f.concept}. 과학적·전문적 정확성을 우선하고, 각 구성 요소를 나중에 개별 학습 요소(클릭·분해)로 활용하기 쉽도록 서로 겹치지 않게 배치해 줘. 스타일: ${style}. 이미지 안에 글자는 넣지 말아 줘.`
  }, [f])
  const prompt = override ?? template
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { setF({ ...f, [k]: e.target.value }); setOverride(null) }
  const available = api.connection.models.map((m) => m.id)
  const modelChoices = KNOWN_IMAGE_MODELS.filter((m) => m.id === NANO_BANANA_3 || available.includes(m.id))
  const allowedSizes: ImageSize[] = model === NANO_BANANA_3 ? ['1K', '2K', '4K', '8K'] : ['1K', '2K', '4K']

  const onResult = (taskLabel: string) => async (res: { images: { mimeType: string; data: string }[]; model: string; elapsedMs: number; id?: string }, p: { request: { input: unknown } }) => {
    const out = await Promise.all(res.images.map(async (im) => {
      const src = toDataUrl(im.mimeType, im.data)
      const d = await imageSize(src)
      return { src, w: d.width, h: d.height, bytes: dataUrlBytes(src), id: res.id, prov: { kind: 'ai', model: res.model, task: taskLabel, prompt: typeof p.request.input === 'string' ? p.request.input : prompt, createdAt: Date.now(), elapsedMs: res.elapsedMs } as Provenance }
    }))
    setResults((r) => [...out, ...r])
  }

  const last = results[0]
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">이미지 생성 스튜디오</h1>
      <p className="mt-2 text-lg text-ink/80">교수님의 전공 지식을 학습 목표가 담긴 교육용 이미지로 만들어 보세요.</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="card space-y-3 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="s-major">전공</label><input id="s-major" className="input" value={f.major} onChange={set('major')} /></div>
            <div><label className="label" htmlFor="s-course">과목명</label><input id="s-course" className="input" value={f.course} onChange={set('course')} /></div>
            <div><label className="label" htmlFor="s-topic">학습 주제</label><input id="s-topic" className="input" value={f.topic} onChange={set('topic')} /></div>
            <div><label className="label" htmlFor="s-level">학생의 수준</label><select id="s-level" className="input" value={f.level} onChange={set('level')}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></div>
          </div>
          <div><label className="label" htmlFor="s-goal">학습 목표</label><input id="s-goal" className="input" value={f.goal} onChange={set('goal')} /></div>
          <div><label className="label" htmlFor="s-concept">표현하고 싶은 개념</label><textarea id="s-concept" className="input min-h-16" value={f.concept} onChange={set('concept')} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="s-style">이미지 스타일</label><select id="s-style" className="input" value={f.style} onChange={set('style')}>{STYLES.map((s) => <option key={s}>{s}</option>)}</select></div>
            {f.style === '사용자 지정' && <div><label className="label" htmlFor="s-cstyle">사용자 지정 스타일</label><input id="s-cstyle" className="input" value={f.customStyle} onChange={set('customStyle')} /></div>}
          </div>
          <div className="flex flex-wrap items-center gap-3"><span className="label mb-0">이미지 비율</span><RatioPicker value={ratio} onChange={setRatio} /><span className="label mb-0">해상도</span><SizePicker value={size} onChange={setSize} allowed={allowedSizes} /></div>
          <div>
            <p className="label">참고 이미지 (선택)</p>
            <div className="flex flex-wrap gap-2">{refs.map((r, i) => <div key={i} className="relative"><img src={r} alt={`참고 ${i + 1}`} className="h-16 rounded border" /><button className="absolute right-0 top-0 rounded bg-white/90 p-0.5" aria-label="삭제" onClick={() => setRefs(refs.filter((_, j) => j !== i))}><Trash2 size={10} /></button></div>)}
              {refs.length < 14 && <div className="w-48"><ImageDrop compact onImage={(d) => setRefs([...refs, d])} label="참고 이미지 추가" /></div>}</div>
          </div>
          <Collapse title="고급 옵션 — 모델 선택">
            <select className="input" value={model} onChange={(e) => setModel(e.target.value)} aria-label="모델">{modelChoices.map((m) => <option key={m.id} value={m.id}>{m.label} ({m.id})</option>)}</select>
            <p className="mt-2 text-xs text-ink/70">기본값은 Nano Banana 3입니다. 다른 모델은 연결 확인에서 이 키로 이용 가능하다고 확인된 경우에만 표시되며, 결과에는 실제 사용한 모델 이름이 기록됩니다.</p>
          </Collapse>
        </div>
        <div className="space-y-4">
          <div className="card space-y-3 p-5">
            <div className="flex items-center justify-between"><label className="label mb-0" htmlFor="s-prompt">최종 프롬프트 (직접 수정 가능)</label>
              <div className="flex gap-1"><button className="btn-ghost btn-sm" onClick={() => setOverride(null)}><Wand2 size={12} />입력값으로 다시 만들기</button><button className="btn-ghost btn-sm" onClick={() => setOverride(EXAMPLE_PROMPT)}>예제 프롬프트</button></div></div>
            <textarea id="s-prompt" className="input min-h-48" value={prompt} onChange={(e) => setOverride(e.target.value)} />
            <AiAction feature="generate" label="이미지 생성"
              plan={() => ({ request: buildGenerate({ model, prompt, aspectRatio: ratio, imageSize: size, references: refs.map((r) => { const { mime, data } = splitDataUrl(r); return imageBlock(mime, data) }) }), task: refs.length ? 'edit' : 'generate', action: refs.length ? `참고 이미지 ${refs.length}장을 활용한 이미지 생성` : '텍스트로 이미지 생성', expectedImages: '1장' })}
              onResult={onResult('generate')} />
          </div>
          {last?.id && last.prov.kind === 'ai' && (
            <div className="card space-y-2 p-5">
              <p className="text-sm font-bold text-navy">방금 결과를 이어서 수정하기 (대화형 편집)</p>
              <input className="input" value={followUp} placeholder="예: 미토콘드리아를 조금 더 크게, 배경은 그대로" onChange={(e) => setFollowUp(e.target.value)} />
              <AiAction feature="edit" label="이어서 수정" disabledReason={followUp.trim() ? undefined : '수정 요청을 입력해 주세요.'}
                plan={() => followUp.trim() ? { request: buildGenerate({ model: last.prov.kind === 'ai' ? last.prov.model : model, prompt: followUp, aspectRatio: ratio, imageSize: size, previousId: last.id }), task: 'edit', action: '이전 결과에 이어서 수정 (previous_interaction_id)', expectedImages: '1장' } : '수정 요청을 입력해 주세요.'}
                onResult={onResult('edit')} />
            </div>
          )}
        </div>
      </div>

      <h2 className="mb-3 mt-10 text-xl font-bold">생성 결과</h2>
      {!results.length && <Notice tone="info">아직 결과가 없습니다. API Key가 없다면 ‘예제 교재’에서 준비된 교재를 먼저 체험해 보세요.</Notice>}
      <div className="grid gap-4 md:grid-cols-2">
        {results.map((r, i) => (
          <div key={i} className="card space-y-3 p-4">
            <ProvenanceBadge p={r.prov} />
            <img src={r.src} alt={`생성 결과 ${i + 1}`} className="w-full rounded-lg border" />
            <p className="text-xs text-ink/70">{r.w}×{r.h}px · {formatBytes(r.bytes)} · {splitDataUrl(r.src).mime}{r.prov.kind === 'ai' && ` · 생성 ${(r.prov.elapsedMs! / 1000).toFixed(1)}초`}</p>
            <div className="flex flex-wrap gap-2">
              <button className="btn-ghost btn-sm" onClick={() => downloadDataUrl(r.src, `living-textbook-${i + 1}.${extFromMime(splitDataUrl(r.src).mime)}`)}><Download size={12} />다운로드</button>
              <SendToBuilder items={[{ src: r.src, title: f.topic }]} provenance={r.prov} title={f.topic} />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-6 text-xs text-ink/60">모든 생성 이미지에는 Google의 SynthID 워터마크가 포함됩니다(공식 문서). 생성 결과의 과학적 정확성은 교수님께서 직접 검토해 주세요.</p>
    </div>
  )
}
