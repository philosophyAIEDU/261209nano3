// 이미지 측정·변환 도구. 모두 브라우저에서만 처리하며 외부로 전송하지 않습니다.

export function toDataUrl(mime: string, base64: string): string {
  return `data:${mime};base64,${base64}`
}

export function splitDataUrl(dataUrl: string): { mime: string; data: string } {
  const m = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(dataUrl)
  if (!m) throw new Error('올바른 data URL이 아닙니다.')
  if (m[2]) return { mime: m[1], data: m[3] }
  return { mime: m[1], data: btoa(unescape(encodeURIComponent(decodeURIComponent(m[3])))) }
}

export function base64Bytes(base64: string): number {
  const pad = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  return Math.floor((base64.length * 3) / 4) - pad
}

export function dataUrlBytes(dataUrl: string): number {
  try {
    return base64Bytes(splitDataUrl(dataUrl).data)
  } catch {
    return 0
  }
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(2)} MB`
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(file)
  })
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('이미지를 불러오지 못했습니다.'))
    img.src = src
  })
}

export async function imageSize(src: string): Promise<{ width: number; height: number }> {
  const img = await loadImage(src)
  return { width: img.naturalWidth, height: img.naturalHeight }
}

export interface AlphaReport {
  /** 파일 형식이 알파 채널을 가질 수 있는가 (PNG/WebP 등) */
  formatSupportsAlpha: boolean
  /** 실제로 투명(alpha<255) 픽셀이 있는가 */
  hasTransparency: boolean
  transparentRatio: number // alpha==0 비율
  semiTransparentRatio: number // 0<alpha<255 비율
  opaqueRatio: number
  width: number
  height: number
  /** 체크무늬를 그려 넣은 ‘가짜 투명’일 가능성 (모든 픽셀 불투명 + 회색/흰색 격자 패턴) */
  looksLikePaintedChecker: boolean
}

/** RGBA 픽셀 배열에서 투명도 통계를 계산 (순수 함수, 테스트 대상) */
export function analyzeAlphaPixels(data: Uint8ClampedArray | Uint8Array, width: number, height: number): Omit<AlphaReport, 'formatSupportsAlpha'> {
  let transparent = 0
  let semi = 0
  let opaque = 0
  const total = width * height
  for (let i = 3; i < data.length; i += 4) {
    const a = data[i]
    if (a === 0) transparent++
    else if (a < 255) semi++
    else opaque++
  }
  // 가짜 체크무늬 감지: 불투명 이미지의 모서리 영역이 밝은 회색/흰색 두 색으로 교차하는지 확인
  let looksLikePaintedChecker = false
  if (transparent + semi === 0 && width >= 32 && height >= 32) {
    const colors = new Set<string>()
    let grayish = 0
    let samples = 0
    for (let y = 0; y < Math.min(32, height); y += 2) {
      for (let x = 0; x < Math.min(32, width); x += 2) {
        const p = (y * width + x) * 4
        const r = data[p], g = data[p + 1], b = data[p + 2]
        samples++
        if (Math.abs(r - g) < 8 && Math.abs(g - b) < 8 && r > 150) grayish++
        colors.add(`${r >> 4},${g >> 4},${b >> 4}`)
      }
    }
    looksLikePaintedChecker = grayish / samples > 0.9 && colors.size >= 2 && colors.size <= 4
  }
  return {
    hasTransparency: transparent + semi > 0,
    transparentRatio: total ? transparent / total : 0,
    semiTransparentRatio: total ? semi / total : 0,
    opaqueRatio: total ? opaque / total : 0,
    width,
    height,
    looksLikePaintedChecker,
  }
}

/** 이미지 파일의 알파 채널을 실제로 검사합니다. */
export async function inspectAlpha(dataUrl: string): Promise<AlphaReport> {
  const { mime } = splitDataUrl(dataUrl)
  const formatSupportsAlpha = /png|webp|gif|svg/.test(mime)
  const img = await loadImage(dataUrl)
  const w = img.naturalWidth
  const h = img.naturalHeight
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0)
  const pixels = ctx.getImageData(0, 0, w, h).data
  return { formatSupportsAlpha, ...analyzeAlphaPixels(pixels, w, h) }
}

/** 투명 픽셀이 아닌 영역의 경계 상자 (레이어 위치 파악용) */
export async function opaqueBounds(dataUrl: string): Promise<{ x: number; y: number; w: number; h: number; width: number; height: number } | null> {
  const img = await loadImage(dataUrl)
  const w = img.naturalWidth
  const h = img.naturalHeight
  const scale = Math.min(1, 512 / Math.max(w, h))
  const cw = Math.max(1, Math.round(w * scale))
  const ch = Math.max(1, Math.round(h * scale))
  const c = document.createElement('canvas')
  c.width = cw
  c.height = ch
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, cw, ch)
  const d = ctx.getImageData(0, 0, cw, ch).data
  let minX = cw, minY = ch, maxX = -1, maxY = -1
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++)
      if (d[(y * cw + x) * 4 + 3] > 16) {
        if (x < minX) minX = x
        if (y < minY) minY = y
        if (x > maxX) maxX = x
        if (y > maxY) maxY = y
      }
  if (maxX < 0) return null
  return { x: minX / cw, y: minY / ch, w: (maxX - minX + 1) / cw, h: (maxY - minY + 1) / ch, width: w, height: h }
}

/** 배경색 위에 합성한 PNG를 만듭니다. (투명 PNG → 배경색 적용 다운로드) */
export async function flattenOnColor(dataUrl: string, color: string): Promise<string> {
  const img = await loadImage(dataUrl)
  const c = document.createElement('canvas')
  c.width = img.naturalWidth
  c.height = img.naturalHeight
  const ctx = c.getContext('2d')!
  ctx.fillStyle = color
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.drawImage(img, 0, 0)
  return c.toDataURL('image/png')
}

/** 두 이미지의 픽셀 차이를 계산하고(마스크 밖 변경 확인용) 차이 지도를 만듭니다. */
export async function diffImages(aUrl: string, bUrl: string, maskUrl?: string): Promise<{ changedInside: number; changedOutside: number; heatmap: string }> {
  const [a, b] = await Promise.all([loadImage(aUrl), loadImage(bUrl)])
  const w = Math.min(a.naturalWidth, 768)
  const h = Math.round((a.naturalHeight / a.naturalWidth) * w)
  const draw = (img: HTMLImageElement) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(img, 0, 0, w, h)
    return ctx.getImageData(0, 0, w, h)
  }
  const da = draw(a).data
  const db = draw(b).data
  const dm = maskUrl ? draw(await loadImage(maskUrl)).data : null
  const out = new ImageData(w, h)
  let inChanged = 0, inTotal = 0, outChanged = 0, outTotal = 0
  for (let i = 0; i < da.length; i += 4) {
    const diff = (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])) / 3
    const changed = diff > 24
    const inside = dm ? dm[i] > 127 : false
    if (inside) {
      inTotal++
      if (changed) inChanged++
    } else {
      outTotal++
      if (changed) outChanged++
    }
    out.data[i] = changed ? 230 : da[i] * 0.3 + 160
    out.data[i + 1] = changed ? 60 : da[i + 1] * 0.3 + 160
    out.data[i + 2] = changed ? 60 : da[i + 2] * 0.3 + 160
    out.data[i + 3] = 255
  }
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  c.getContext('2d')!.putImageData(out, 0, 0)
  return { changedInside: inTotal ? inChanged / inTotal : 0, changedOutside: outTotal ? outChanged / outTotal : 0, heatmap: c.toDataURL('image/png') }
}

/** 큰 이미지를 긴 변 기준으로 축소 (업로드 용량 절약) */
export async function downscale(dataUrl: string, maxSide: number): Promise<string> {
  const img = await loadImage(dataUrl)
  const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
  if (s === 1) return dataUrl
  const c = document.createElement('canvas')
  c.width = Math.round(img.naturalWidth * s)
  c.height = Math.round(img.naturalHeight * s)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL(splitDataUrl(dataUrl).mime === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.92)
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  downloadDataUrl(url, filename)
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function extFromMime(mime: string): string {
  if (mime.includes('svg')) return 'svg'
  if (mime.includes('jpeg')) return 'jpg'
  if (mime.includes('webp')) return 'webp'
  return 'png'
}

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`
}

/** SVG 문자열을 PNG로 래스터화 */
export async function svgToPng(svg: string, width: number, height: number): Promise<string> {
  const img = await loadImage(svgToDataUrl(svg))
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  c.getContext('2d')!.drawImage(img, 0, 0, width, height)
  return c.toDataURL('image/png')
}
