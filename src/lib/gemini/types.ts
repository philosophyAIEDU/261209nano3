// Gemini Developer API (generativelanguage.googleapis.com) — Interactions API 타입
// 근거: https://ai.google.dev/gemini-api/docs/image-generation (→ aistudio.google.com/docs/image-generation)
// 자세한 검증 내용은 docs/API-SUPPORT.md 참고.

export type ImageSize = '1K' | '2K' | '4K' | '8K'
export type Background = 'auto' | 'transparent' | 'opaque'
export type ThinkingLevel = 'minimal' | 'medium' | 'high'
export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp'

export type ReferenceType = 'base_image' | 'mask'

export interface TextBlock {
  type: 'text'
  text: string
}

export interface ImageBlock {
  type: 'image'
  mime_type: string
  data: string // base64 (data: 접두어 없음)
  annotations?: { type: 'image_metadata'; reference_type: ReferenceType }[]
}

export type InputBlock = TextBlock | ImageBlock

export interface ResponseFormat {
  type: 'image'
  mime_type?: ImageMime
  aspect_ratio?: string
  image_size?: ImageSize
  background?: Background
}

export interface GenerationConfig {
  thinking_level?: ThinkingLevel
  image_config?: { task: 'upscale' | 'svg_layering' }
}

export interface InteractionRequest {
  model: string
  input: string | InputBlock[]
  response_format?: ResponseFormat
  generation_config?: GenerationConfig
  response_modalities?: ('text' | 'image')[]
  previous_interaction_id?: string
}

/** 앱 내부에서 다루는 생성 이미지 */
export interface GeneratedImage {
  mimeType: string
  data: string // base64
}

export type TaskKind =
  | 'generate'
  | 'edit'
  | 'transparent'
  | 'layer_decomposition'
  | 'segmentation'
  | 'mask_edit'
  | 'svg_layering'
  | 'upscale'
  | 'consistency'

export interface InteractionResult {
  id?: string
  model: string
  task: TaskKind
  images: GeneratedImage[]
  texts: string[]
  elapsedMs: number
  /** 응답에 포함된 경우에만 채워지는 공식 사용량 정보 (형식은 문서에 고정되어 있지 않아 원본 그대로 보관) */
  usage?: unknown
}

export type FeatureStatus =
  | 'disconnected' // 연결되지 않음
  | 'model_available' // 모델 접근 가능 (모델 목록에서 확인)
  | 'verified' // 기능 지원 확인 완료 (이번 세션에서 실제 호출 성공)
  | 'unverified' // 기능 지원 미확인
  | 'unsupported' // 현재 API에서 미지원
  | 'billing_required' // 결제 또는 권한 설정 필요
