// 교재·이미지 데이터 모델. API Key 필드는 어디에도 존재하지 않습니다.

/** 이미지의 출처를 항상 기록해 ‘실제 AI 결과’와 ‘설명용 예제’를 구분합니다. */
export type Provenance =
  | { kind: 'ai'; model: string; task: string; prompt?: string; createdAt: number; elapsedMs?: number }
  | { kind: 'example'; note: string } // 직접 제작한 설명용 예제
  | { kind: 'upload'; filename?: string } // 사용자가 올린 이미지
  | { kind: 'manual'; note: string } // 사용자가 직접 편집한 결과

export interface ObjectInfo {
  name: string
  englishName?: string
  basic?: string
  advanced?: string
  related?: string
  links?: string
  inquiry?: string
  openQuestion?: string
  quiz?: { question: string; choices: string[]; answer: number; explanation: string }
}

export function emptyInfo(name = '새 학습 요소'): ObjectInfo {
  return { name }
}

/** 실제 분리된 이미지 레이어 (알파 채널 보존) */
export interface Layer {
  id: string
  src: string // data URL
  /** 캔버스 기준 위치·변형 (0~1 정규화, 전체 캔버스 레이어면 x=y=0, w=h=1) */
  x: number
  y: number
  w: number
  h: number
  rotation: number
  visible: boolean
  /** 분해 시 이동 방향 (정규화 좌표) */
  explodeDx: number
  explodeDy: number
  /** 조립 모드의 목표 영역 사용 여부 */
  assemble: boolean
  isBackground?: boolean
  /** 원래(정답) 위치. 없으면 전체 캔버스(0,0,1,1) */
  home?: { x: number; y: number; w: number; h: number }
  provenance: Provenance
  info: ObjectInfo
}

/** 이미지 위에 지정한 클릭 영역 — 실제 분리된 이미지 객체가 아님 */
export interface Hotspot {
  id: string
  shape: 'rect' | 'circle' | 'polygon'
  /** rect/circle: [x,y,w,h] 정규화, polygon: [x1,y1,x2,y2,...] */
  points: number[]
  info: ObjectInfo
}

export interface ZoomNote {
  id: string
  x: number
  y: number
  scale: number
  title: string
  text: string
}

export type SceneKind = 'explore' | 'assemble' | 'compare' | 'story' | 'zoom' | 'quiz'

export interface ThinkingQuestion {
  id: string
  prompt: string
  hint?: string
  sampleAnswer?: string
}

export interface Scene {
  id: string
  title: string
  kind: SceneKind
  narrative?: string
  /** 무대 비율(너비/높이). 레이어만 있는 장면에서 사용 */
  aspect?: number
  base?: { src: string; provenance: Provenance; width?: number; height?: number }
  compare?: { src: string; provenance: Provenance; label?: string }
  layers: Layer[]
  hotspots: Hotspot[]
  zoomNotes: ZoomNote[]
  questions: ThinkingQuestion[]
  quiz: NonNullable<ObjectInfo['quiz']>[]
}

export const TEXTBOOK_TYPES: { kind: SceneKind; letter: string; title: string; desc: string }[] = [
  { kind: 'explore', letter: 'A', title: '클릭형 탐구 교재', desc: '그림 속 요소를 클릭하면 교수님의 설명이 나타납니다.' },
  { kind: 'assemble', letter: 'B', title: '분해·조립형 교재', desc: '실제 분리된 이미지 레이어로 구성 요소를 분해하고 조립합니다.' },
  { kind: 'compare', letter: 'C', title: '비교형 교재', desc: '원본과 수정본을 비교하며 차이를 분석합니다.' },
  { kind: 'story', letter: 'D', title: '스토리텔링 교재', desc: '같은 캐릭터가 등장하는 여러 장면으로 사례를 학습합니다.' },
  { kind: 'zoom', letter: 'E', title: '확대 탐구형 교재', desc: '고해상도 이미지의 특정 부분을 확대해 관찰합니다.' },
  { kind: 'quiz', letter: 'F', title: '사고력 퀴즈 교재', desc: '비교하고 추론하고 자신의 생각을 설명합니다.' },
]

export interface Textbook {
  id: string
  title: string
  major: string
  course?: string
  description?: string
  author?: string
  reviewNote?: string
  createdAt: number
  updatedAt: number
  scenes: Scene[]
  isExample?: boolean
}

export interface LibraryImage {
  id: string
  title: string
  src: string // data URL (SVG는 image/svg+xml data URL)
  mimeType: string
  width?: number
  height?: number
  bytes?: number
  major?: string
  tags?: string[]
  provenance: Provenance
  /** 레이어 분리 결과 묶음 */
  group?: string
  svgSource?: string
  createdAt: number
  updatedAt: number
}

export interface ChapterProgress {
  chapterId: string
  steps: Record<string, boolean> // 학습 단계 완료 여부
  quizCorrect?: boolean
  /** 실제 API 호출 성공 여부는 학습 완료와 별도로 기록 */
  apiSuccess?: boolean
  updatedAt: number
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

export function newScene(kind: SceneKind = 'explore', title = '새 장면'): Scene {
  return { id: uid('scene'), title, kind, layers: [], hotspots: [], zoomNotes: [], questions: [], quiz: [] }
}

export function newTextbook(partial: Partial<Textbook> = {}): Textbook {
  const now = Date.now()
  return {
    id: uid('tb'),
    title: '제목 없는 교재',
    major: '',
    createdAt: now,
    updatedAt: now,
    scenes: [newScene()],
    reviewNote: 'AI가 생성한 이미지와 설명은 교수님께서 전공 지식으로 직접 검토해 주세요.',
    ...partial,
  }
}

export function provenanceLabel(p: Provenance): string {
  switch (p.kind) {
    case 'ai':
      return `실제 AI 생성 · ${p.model} · ${p.task}`
    case 'example':
      return '설명용 예제 (AI 생성 아님)'
    case 'upload':
      return '직접 업로드한 이미지'
    case 'manual':
      return '직접 편집한 결과'
  }
}

export function homeOf(l: Pick<Layer, 'home'>) {
  return l.home ?? { x: 0, y: 0, w: 1, h: 1 }
}
