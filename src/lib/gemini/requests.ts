// 공식 문서에 명시된 요청 형식만 조립하는 순수 함수들입니다. (테스트 대상)
// 근거: aistudio.google.com/docs/image-generation — Interactions API, v1beta
import type { Background, ImageBlock, ImageSize, InputBlock, InteractionRequest, ThinkingLevel } from './types'

export const NANO_BANANA_3 = 'gemini-nano-banana-3'

/**
 * 공식 문서 예시에서 직접 확인된 화면 비율만 제공합니다.
 * (문서에 전체 목록이 열거되어 있지 않으므로 추측한 비율은 넣지 않습니다.)
 */
export const ASPECT_RATIOS = ['1:1', '3:4', '5:4', '16:9', '1:4', '4:1', '1:8', '8:1'] as const

export function imageBlock(mime: string, base64: string, role?: 'base_image' | 'mask'): ImageBlock {
  const block: ImageBlock = { type: 'image', mime_type: mime, data: base64 }
  if (role) block.annotations = [{ type: 'image_metadata', reference_type: role }]
  return block
}

function withText(text: string, images: ImageBlock[]): InputBlock[] {
  return [...images, { type: 'text', text }]
}

export interface GenerateOpts {
  model?: string
  prompt: string
  references?: ImageBlock[]
  aspectRatio?: string
  imageSize?: ImageSize
  background?: Background
  thinking?: ThinkingLevel
  previousId?: string
}

/** 일반 이미지 생성 / 참조 이미지 기반 편집 / 대화형 이어서 편집 */
export function buildGenerate(o: GenerateOpts): InteractionRequest {
  const req: InteractionRequest = {
    model: o.model ?? NANO_BANANA_3,
    input: o.references && o.references.length ? withText(o.prompt, o.references) : o.prompt,
  }
  const rf: InteractionRequest['response_format'] = { type: 'image' }
  if (o.aspectRatio) rf.aspect_ratio = o.aspectRatio
  if (o.imageSize) rf.image_size = o.imageSize
  if (o.background && o.background !== 'auto') {
    rf.background = o.background
    if (o.background === 'transparent') rf.mime_type = 'image/png' // transparent는 PNG만 허용
  }
  req.response_format = rf
  if (o.thinking) req.generation_config = { thinking_level: o.thinking }
  if (o.previousId) req.previous_interaction_id = o.previousId
  return req
}

/** 투명 배경 객체 생성 (Nano Banana 3, background: transparent, PNG 필수) */
export function buildTransparent(o: { prompt: string; aspectRatio?: string; imageSize?: ImageSize; references?: ImageBlock[] }): InteractionRequest {
  return {
    model: NANO_BANANA_3,
    input: o.references?.length ? withText(o.prompt, o.references) : o.prompt,
    response_format: { type: 'image', background: 'transparent', mime_type: 'image/png', aspect_ratio: o.aspectRatio ?? '1:1', image_size: o.imageSize ?? '2K' },
  }
}

/** 장면 전체 레이어 분리: background 생략(AUTO), PNG, 원본 비율 유지 */
export function buildLayerDecomposition(o: { source: ImageBlock; prompt: string; aspectRatio?: string; imageSize?: ImageSize; thinking?: ThinkingLevel }): InteractionRequest {
  const rf: InteractionRequest['response_format'] = { type: 'image', mime_type: 'image/png', image_size: o.imageSize ?? '2K' }
  if (o.aspectRatio) rf.aspect_ratio = o.aspectRatio
  return {
    model: NANO_BANANA_3,
    input: withText(o.prompt, [o.source]),
    response_format: rf, // background를 보내지 않음 = auto. transparent를 넣으면 배경 레이어까지 투명해짐
    generation_config: { thinking_level: o.thinking ?? 'high' },
  }
}

/** 객체 분할(세그멘테이션): 원본에서 특정 객체를 투명 배경으로 추출 */
export function buildSegmentation(o: { source: ImageBlock; prompt: string; imageSize?: ImageSize }): InteractionRequest {
  return {
    model: NANO_BANANA_3,
    input: withText(o.prompt, [o.source]),
    response_format: { type: 'image', background: 'transparent', mime_type: 'image/png', image_size: o.imageSize ?? '2K' },
    generation_config: { thinking_level: 'high' },
  }
}

/** 하드 마스크 편집: base_image + mask(PNG, 같은 크기, 흰색=편집) + 텍스트 */
export function buildMaskEdit(o: { base: { mime: string; data: string }; maskPngBase64: string; prompt: string; imageSize?: ImageSize }): InteractionRequest {
  return {
    model: NANO_BANANA_3,
    input: withText(o.prompt, [imageBlock(o.base.mime, o.base.data, 'base_image'), imageBlock('image/png', o.maskPngBase64, 'mask')]),
    response_modalities: ['text', 'image'],
    generation_config: { thinking_level: 'medium' },
    response_format: { type: 'image', mime_type: 'image/png', image_size: o.imageSize ?? '2K' },
  }
}

/** 직접 업스케일: 이미지만 입력(텍스트 금지), aspect_ratio 금지, 2K/4K/8K */
export function buildUpscale(o: { images: ImageBlock[]; imageSize: Exclude<ImageSize, '1K'> }): InteractionRequest {
  if (!o.images.length || o.images.length > 14) throw new Error('업스케일 입력 이미지는 1~14장이어야 합니다.')
  return {
    model: NANO_BANANA_3,
    input: o.images,
    generation_config: { image_config: { task: 'upscale' } },
    response_format: { type: 'image', image_size: o.imageSize, mime_type: 'image/png' },
  }
}

/** 레이어형 SVG: 단일 턴만 지원 (previous_interaction_id·tools 금지) */
export function buildSvgLayering(o: { prompt: string; source?: ImageBlock; aspectRatio?: string; imageSize?: ImageSize }): InteractionRequest {
  return {
    model: NANO_BANANA_3,
    input: o.source ? withText(o.prompt, [o.source]) : o.prompt,
    response_modalities: ['text', 'image'],
    generation_config: { image_config: { task: 'svg_layering' }, thinking_level: 'medium' },
    response_format: { type: 'image', aspect_ratio: o.aspectRatio ?? '3:4', image_size: o.imageSize ?? '2K' },
  }
}

/** 업스케일 입력 제한 검사 (문서: 각 변 16~16384px, 총 8192x8192 이하, 1:8~8:1, 8K는 2K급 이상 입력) */
export function checkUpscaleInput(w: number, h: number, target: '2K' | '4K' | '8K'): string | null {
  if (w < 16 || h < 16 || w > 16384 || h > 16384) return '이미지의 각 변은 16px 이상 16,384px 이하여야 합니다.'
  if (w * h > 8192 * 8192) return '이미지 전체 픽셀 수가 8192×8192를 넘을 수 없습니다.'
  const r = w / h
  if (r > 8 || r < 1 / 8) return '가로세로 비율은 1:8 ~ 8:1 사이여야 합니다.'
  if (target === '8K' && Math.max(w, h) < 2048) return '8K 업스케일은 2K급(긴 변 약 2048px) 이상의 입력이 필요합니다.'
  return null
}

/** 마스크 편집 기본 이미지 제한 (문서: 최소 512x512, 최대 8:1) */
export function checkMaskBase(w: number, h: number): string | null {
  if (w < 512 || h < 512) return '마스크 편집의 원본 이미지는 최소 512×512px 이상이어야 합니다.'
  const r = w / h
  if (r > 8 || r < 1 / 8) return '가로세로 비율은 8:1을 넘을 수 없습니다.'
  return null
}

/** 요청 본문을 사람이 읽기 좋게 보여줄 때 base64를 줄여 표시 */
export function summarizeRequest(req: InteractionRequest): string {
  return JSON.stringify(
    req,
    (k, v) => (k === 'data' && typeof v === 'string' ? `<base64 ${Math.round((v.length * 3) / 4 / 1024)}KB>` : v),
    2,
  )
}
