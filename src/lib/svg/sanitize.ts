// 안전한 SVG 파싱·정리. AI가 만든 SVG나 사용자가 올린 SVG를 화면에 넣기 전에 반드시 통과시킵니다.
import DOMPurify from 'dompurify'

const SAFE_HREF = /^(#|data:image\/(png|jpeg|jpg|webp|gif);base64,)/i

/** 스크립트, 이벤트 핸들러, foreignObject, 외부 리소스 참조를 제거합니다. */
export function sanitizeSvg(svg: string): string {
  const purifier = DOMPurify()
  purifier.addHook('uponSanitizeAttribute', (_node, data) => {
    const name = data.attrName.toLowerCase()
    if (name.startsWith('on')) data.keepAttr = false
    if (name === 'href' || name === 'xlink:href' || name === 'src') {
      if (!SAFE_HREF.test(data.attrValue.trim())) data.keepAttr = false
    }
    if (name === 'style' && /url\s*\(\s*['"]?\s*(?!#|data:image\/)/i.test(data.attrValue)) data.keepAttr = false
  })
  purifier.addHook('uponSanitizeElement', (node, data) => {
    if (data.tagName === 'style' && node.textContent && /@import|url\s*\(\s*['"]?\s*(?!#|data:image\/)/i.test(node.textContent)) {
      node.textContent = ''
    }
  })
  const clean = purifier.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['script', 'foreignObject', 'iframe', 'embed', 'object', 'audio', 'video', 'animate', 'set', 'animateMotion', 'animateTransform'],
    ADD_TAGS: ['use'],
    ADD_ATTR: ['xlink:href', 'href', 'xml:space', 'text-anchor', 'dominant-baseline'],
    ALLOW_UNKNOWN_PROTOCOLS: false,
  })
  return String(clean)
}

export interface SvgTextNode {
  path: number[] // 루트로부터의 자식 인덱스 경로
  text: string
  fontSize?: string
  fill?: string
}

export interface SvgLayerNode {
  path: number[]
  tag: string
  label: string
  kind: 'text' | 'raster' | 'vector' | 'group'
  hidden: boolean
  transform?: string
}

function pathOf(el: Element, root: Element): number[] {
  const p: number[] = []
  let cur: Element | null = el
  while (cur && cur !== root) {
    const parent: Element | null = cur.parentElement
    if (!parent) break
    p.unshift(Array.prototype.indexOf.call(parent.children, cur))
    cur = parent
  }
  return p
}

export function elementAt(root: Element, path: number[]): Element | null {
  let cur: Element | null = root
  for (const i of path) {
    cur = cur?.children[i] ?? null
    if (!cur) return null
  }
  return cur
}

export function parseSvg(svg: string): { doc: Document; root: SVGSVGElement } {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  const root = doc.documentElement as unknown as SVGSVGElement
  if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.getElementsByTagName('parsererror').length) throw new Error('SVG를 해석할 수 없습니다.')
  return { doc, root }
}

/** 편집 가능한 텍스트 요소와 레이어(최상위 그룹/이미지)를 구분해 목록화 */
export function inspectSvg(svg: string): { texts: SvgTextNode[]; layers: SvgLayerNode[]; rasterCount: number; vectorCount: number; textCount: number } {
  const { root } = parseSvg(svg)
  const texts: SvgTextNode[] = Array.from(root.querySelectorAll('text')).map((t) => ({
    path: pathOf(t, root),
    text: t.textContent ?? '',
    fontSize: t.getAttribute('font-size') ?? undefined,
    fill: t.getAttribute('fill') ?? undefined,
  }))
  const kindOf = (el: Element): SvgLayerNode['kind'] => {
    const tag = el.tagName.toLowerCase()
    if (tag === 'text') return 'text'
    if (tag === 'image') return 'raster'
    if (tag === 'g') {
      const hasImg = el.querySelector('image')
      const hasText = el.querySelector('text')
      const hasVec = el.querySelector('path,rect,circle,ellipse,polygon,polyline,line')
      if (hasText && !hasImg && !hasVec) return 'text'
      if (hasImg && !hasText && !hasVec) return 'raster'
      if (hasVec && !hasImg && !hasText) return 'vector'
      return 'group'
    }
    return 'vector'
  }
  const layers: SvgLayerNode[] = Array.from(root.children)
    .filter((el) => !['defs', 'style', 'title', 'desc', 'metadata'].includes(el.tagName.toLowerCase()))
    .map((el, i) => ({
      path: [Array.prototype.indexOf.call(root.children, el)],
      tag: el.tagName.toLowerCase(),
      label: el.getAttribute('id') || el.getAttribute('data-name') || el.getAttribute('inkscape:label') || (el.tagName.toLowerCase() === 'text' ? `글자: ${(el.textContent ?? '').slice(0, 16)}` : `${el.tagName.toLowerCase()} ${i + 1}`),
      kind: kindOf(el),
      hidden: el.getAttribute('display') === 'none' || el.getAttribute('visibility') === 'hidden',
      transform: el.getAttribute('transform') ?? undefined,
    }))
  return {
    texts,
    layers,
    rasterCount: root.querySelectorAll('image').length,
    vectorCount: root.querySelectorAll('path,rect,circle,ellipse,polygon,polyline,line').length,
    textCount: texts.length,
  }
}

export function serializeSvg(doc: Document): string {
  return new XMLSerializer().serializeToString(doc)
}

export function svgViewSize(svg: string): { width: number; height: number } {
  const { root } = parseSvg(svg)
  const vb = root.getAttribute('viewBox')?.split(/[\s,]+/).map(Number)
  if (vb && vb.length === 4 && vb[2] > 0 && vb[3] > 0) return { width: vb[2], height: vb[3] }
  const w = parseFloat(root.getAttribute('width') ?? '')
  const h = parseFloat(root.getAttribute('height') ?? '')
  return { width: w || 800, height: h || 600 }
}
