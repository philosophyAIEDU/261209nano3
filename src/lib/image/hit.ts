// 투명 레이어 클릭 판정: 실제 알파 채널을 읽어 ‘보이는 픽셀’을 눌렀을 때만 선택되게 합니다.
import type { Layer } from '../store/model'

const cache = new Map<string, { w: number; h: number; data: Uint8ClampedArray } | 'loading'>()

function load(src: string) {
  if (cache.has(src)) return
  cache.set(src, 'loading')
  const img = new Image()
  img.onload = () => {
    const s = Math.min(1, 256 / Math.max(img.naturalWidth || 256, img.naturalHeight || 256))
    const w = Math.max(1, Math.round((img.naturalWidth || 256) * s))
    const h = Math.max(1, Math.round((img.naturalHeight || 256) * s))
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(img, 0, 0, w, h)
    cache.set(src, { w, h, data: ctx.getImageData(0, 0, w, h).data })
  }
  img.onerror = () => cache.delete(src)
  img.src = src
}

export function preloadHit(layers: Layer[]) {
  layers.forEach((l) => load(l.src))
}

/** 정규화 좌표(px,py: 0~1)에서 보이는 최상위 레이어 id. explode: 0~1 */
export function hitLayer(layers: Layer[], px: number, py: number, explode: number, aspect: number, skipBackground = false): string | null {
  for (let i = layers.length - 1; i >= 0; i--) {
    const l = layers[i]
    if (!l.visible || (skipBackground && l.isBackground)) continue
    const cx = l.x + l.explodeDx * explode + l.w / 2
    const cy = l.y + l.explodeDy * explode + l.h / 2
    // 회전 역변환 (화면 비율을 고려해 픽셀 공간에서 회전)
    const rad = (-l.rotation * Math.PI) / 180
    const dx = (px - cx) * aspect
    const dy = py - cy
    const rx = (dx * Math.cos(rad) - dy * Math.sin(rad)) / aspect
    const ry = dx * Math.sin(rad) + dy * Math.cos(rad)
    const u = rx / l.w + 0.5
    const v = ry / l.h + 0.5
    if (u < 0 || v < 0 || u > 1 || v > 1) continue
    const c = cache.get(l.src)
    if (!c || c === 'loading') {
      continue
    }
    const x = Math.min(c.w - 1, Math.floor(u * c.w))
    const y = Math.min(c.h - 1, Math.floor(v * c.h))
    if (c.data[(y * c.w + x) * 4 + 3] > 24) return l.id
  }
  return null
}
