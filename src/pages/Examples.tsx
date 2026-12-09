import { Download, Pencil, Play } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Modal, Notice } from '../components/common/ui'
import { EXAMPLE_TEXTBOOKS } from '../data/examples/textbooks'
import { buildPreviewHtml, buildStudentHtml, loadPlayerJs } from '../lib/export/exporter'
import { downloadBlob } from '../lib/image/image'
import type { Textbook } from '../lib/store/model'

const FEATURES: Record<string, string> = {
  'example-cell': '탐구, 분해, 조립, 퀴즈',
  'example-engine': '부품 분해, 조립, 작동 원리 학습',
  'example-building': '구조 요소별 탐구',
  'example-jacket': '부품 탐구, 디자인 비교',
  'example-store': '이미지 비교, 가설 수립, 토론 질문',
  'example-nursing': '스토리텔링, 사례 분석, 의사소통 토론',
}

export default function Examples() {
  const [open, setOpen] = useState<Textbook | null>(null)
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">예제 교재</h1>
      <p className="mt-2 text-lg text-ink/80">API Key 없이 학생의 입장에서 체험해 보고, 복사해서 나만의 교재로 고쳐 보세요.</p>
      <div className="mt-4"><Notice tone="gold" title="예제 자료 안내">모든 예제 이미지는 필로소피 AI 교육이 직접 제작한 설명용 SVG 일러스트이며 AI로 생성한 이미지가 아닙니다. 부품을 실제 레이어 분리 결과와 같은 ‘원본 캔버스에 정렬된 투명 레이어’ 형식으로 만들어, 분해·조립 원리를 체험할 수 있게 했습니다. 전공 내용은 수업에 쓰기 전에 교수님께서 검토해 주세요.</Notice></div>
      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {EXAMPLE_TEXTBOOKS.map((tb, i) => {
          const s = tb.scenes[0]
          const thumb = s.base?.src ?? s.layers[0]?.src
          return (
            <div key={tb.id} className="card flex flex-col overflow-hidden">
              <div className="relative aspect-[4/3] bg-[#F4F1EA]">
                {thumb && !s.layers.length && <img src={thumb} alt="" className="h-full w-full object-contain" />}
                {s.layers.map((l) => <img key={l.id} src={l.src} alt="" className="absolute inset-0 h-full w-full" />)}
                <span className="absolute left-2 top-2 chip bg-navy text-white">예제 {i + 1}</span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-bold text-gold-600">{tb.major}</p>
                <h2 className="mt-1 text-lg font-bold">{tb.title}</h2>
                <p className="mt-1 text-sm text-ink/75">{tb.description}</p>
                <p className="mt-2 text-xs text-ink/60">주요 기능: {FEATURES[tb.id]} · 장면 {tb.scenes.length}개</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <button className="btn-primary btn-sm" onClick={() => setOpen(tb)}><Play size={12} />학생 모드로 체험</button>
                  <Link className="btn-ghost btn-sm" to={`/builder?example=${tb.id}`}><Pencil size={12} />복사해서 수정</Link>
                  <button className="btn-ghost btn-sm" onClick={async () => downloadBlob(new Blob([buildStudentHtml(tb, await loadPlayerJs())], { type: 'text/html;charset=utf-8' }), `${tb.title}.html`)}><Download size={12} />HTML</button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? `${open.title} — 학생 모드` : ''} wide>
        {open && <iframe title="예제 교재 학생 모드" className="h-[75vh] w-full rounded-xl border" srcDoc={buildPreviewHtml(open)} sandbox="allow-scripts allow-downloads" />}
      </Modal>
    </div>
  )
}
