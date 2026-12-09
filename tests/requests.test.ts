import { describe, expect, it } from 'vitest'
import { buildGenerate, buildLayerDecomposition, buildMaskEdit, buildSegmentation, buildSvgLayering, buildTransparent, buildUpscale, checkMaskBase, checkUpscaleInput, imageBlock, NANO_BANANA_3 } from '../src/lib/gemini/requests'

const img = imageBlock('image/png', 'AAAA')

describe('공식 문서 형식에 맞는 요청 조립', () => {
  it('투명 이미지: background transparent + PNG 고정', () => {
    const r = buildTransparent({ prompt: '미토콘드리아' })
    expect(r.model).toBe(NANO_BANANA_3)
    expect(r.response_format).toMatchObject({ type: 'image', background: 'transparent', mime_type: 'image/png' })
  })

  it('일반 생성에서 transparent를 고르면 PNG로 강제, auto는 보내지 않음', () => {
    expect(buildGenerate({ prompt: 'x', background: 'transparent' }).response_format?.mime_type).toBe('image/png')
    expect(buildGenerate({ prompt: 'x', background: 'auto' }).response_format).not.toHaveProperty('background')
  })

  it('레이어 분리: background를 보내지 않고(AUTO) PNG, 이미지+텍스트 입력', () => {
    const r = buildLayerDecomposition({ source: img, prompt: '분리', aspectRatio: '3:4' })
    expect(r.response_format).not.toHaveProperty('background')
    expect(r.response_format).toMatchObject({ mime_type: 'image/png', aspect_ratio: '3:4' })
    expect(Array.isArray(r.input) && r.input.map((b) => b.type)).toEqual(['image', 'text'])
  })

  it('객체 분할: transparent PNG', () => {
    expect(buildSegmentation({ source: img, prompt: 'x' }).response_format).toMatchObject({ background: 'transparent', mime_type: 'image/png' })
  })

  it('마스크 편집: base_image, mask 주석과 mask PNG', () => {
    const r = buildMaskEdit({ base: { mime: 'image/jpeg', data: 'B' }, maskPngBase64: 'M', prompt: 'p' })
    const input = r.input as { type: string; mime_type?: string; annotations?: { reference_type: string }[] }[]
    expect(input[0].annotations?.[0].reference_type).toBe('base_image')
    expect(input[1].annotations?.[0].reference_type).toBe('mask')
    expect(input[1].mime_type).toBe('image/png')
    expect(input[2].type).toBe('text')
    expect(r.response_modalities).toEqual(['text', 'image'])
  })

  it('업스케일: 이미지만 입력, aspect_ratio 없음, task upscale', () => {
    const r = buildUpscale({ images: [img], imageSize: '4K' })
    expect((r.input as { type: string }[]).every((b) => b.type === 'image')).toBe(true)
    expect(r.response_format).not.toHaveProperty('aspect_ratio')
    expect(r.generation_config?.image_config?.task).toBe('upscale')
    expect(r.generation_config).not.toHaveProperty('thinking_level')
    expect(() => buildUpscale({ images: [], imageSize: '2K' })).toThrow()
  })

  it('SVG 레이어링: previous_interaction_id 없음, task svg_layering', () => {
    const r = buildSvgLayering({ prompt: 'p' })
    expect(r).not.toHaveProperty('previous_interaction_id')
    expect(r).not.toHaveProperty('tools')
    expect(r.generation_config?.image_config?.task).toBe('svg_layering')
  })

  it('입력 제한 검사', () => {
    expect(checkUpscaleInput(10, 100, '2K')).not.toBeNull()
    expect(checkUpscaleInput(1000, 100, '2K')).not.toBeNull() // 10:1
    expect(checkUpscaleInput(1024, 1024, '8K')).not.toBeNull()
    expect(checkUpscaleInput(2048, 2048, '8K')).toBeNull()
    expect(checkMaskBase(400, 800)).not.toBeNull()
    expect(checkMaskBase(1024, 768)).toBeNull()
  })
})
