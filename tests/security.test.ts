import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EXAMPLE_TEXTBOOKS } from '../src/data/examples/textbooks'
import { buildStudentHtml, parseTextbookJson } from '../src/lib/export/exporter'
import { analyzeAlphaPixels } from '../src/lib/image/image'
import { containsSecret } from '../src/lib/security'
import { sanitizeSvg } from '../src/lib/svg/sanitize'

const player = readFileSync('public/student-player.js', 'utf8')

describe('알파 채널 검사', () => {
  it('완전 불투명 vs 투명 픽셀 구분', () => {
    const opaque = new Uint8ClampedArray(4 * 4).fill(255)
    expect(analyzeAlphaPixels(opaque, 2, 2).hasTransparency).toBe(false)
    const t = new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 0, 128, 0, 0, 0, 255, 0, 0, 0, 255])
    const r = analyzeAlphaPixels(t, 2, 2)
    expect(r.hasTransparency).toBe(true)
    expect(r.transparentRatio).toBe(0.25)
    expect(r.semiTransparentRatio).toBe(0.25)
  })
  it('체크무늬를 그려 넣은 불투명 이미지를 감지', () => {
    const w = 64, h = 64, d = new Uint8ClampedArray(w * h * 4)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = (Math.floor(x / 8) + Math.floor(y / 8)) % 2 ? 229 : 255; const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255 }
    const r = analyzeAlphaPixels(d, w, h)
    expect(r.hasTransparency).toBe(false)
    expect(r.looksLikePaintedChecker).toBe(true)
  })
})

describe('API Key 유출 방지', () => {
  it('키 형태 문자열 감지, base64 이미지 데이터는 오탐하지 않음', () => {
    expect(containsSecret({ note: 'AIzaSyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' })).toBe(true)
    expect(containsSecret({ apiKey: 'x' })).toBe(true)
    expect(containsSecret({ src: 'data:image/png;base64,AIzaSyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' })).toBe(false)
  })
  it('학생용 HTML에는 키·키 입력·AI 호출 기능이 없음', () => {
    for (const tb of EXAMPLE_TEXTBOOKS) {
      const html = buildStudentHtml(tb, player)
      expect(containsSecret(html)).toBe(false)
      expect(html).not.toMatch(/generativelanguage\.googleapis\.com|x-goog-api-key/i)
      expect(html).toContain("connect-src 'none'")
    }
    expect(player).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|generativelanguage/)
  })
  it('설명에 키가 들어 있으면 내보내기를 중단', () => {
    const tb = structuredClone(EXAMPLE_TEXTBOOKS[0])
    tb.description = 'AIzaSyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
    expect(() => buildStudentHtml(tb, player)).toThrow()
  })
  it('교재 데이터의 </script>가 HTML을 깨뜨리지 않음', () => {
    const tb = structuredClone(EXAMPLE_TEXTBOOKS[0])
    tb.title = '</script><script>alert(1)</script>'
    const html = buildStudentHtml(tb, player)
    expect(html.match(/<\/script>/g)?.length).toBe(2) // 데이터 블록 + 플레이어 블록 닫는 태그만
  })
  it('가져오기: 허용되지 않은 이미지 주소 제거, 새 id 부여', () => {
    const src = structuredClone(EXAMPLE_TEXTBOOKS[0])
    src.scenes[0].layers[0].src = 'javascript:alert(1)'
    const tb = parseTextbookJson({ format: 'living-textbook/v1', textbook: src })
    expect(tb.id).not.toBe(src.id)
    expect(tb.scenes[0].layers.length).toBe(src.scenes[0].layers.length - 1)
    expect(() => parseTextbookJson({ foo: 1 })).toThrow()
  })
})

describe('SVG 안전 처리', () => {
  it('스크립트·이벤트 핸들러·외부 리소스 제거, 텍스트는 유지', () => {
    const dirty = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" onload="alert(1)">
      <script>alert(2)</script><text x="1" y="1" onclick="x()">제목</text>
      <image href="https://evil.example/x.png"/><image xlink:href="data:image/png;base64,AAAA"/>
      <a href="javascript:alert(3)"><rect width="1" height="1"/></a><foreignObject><div>x</div></foreignObject></svg>`
    const clean = sanitizeSvg(dirty)
    expect(clean).not.toMatch(/script|onload|onclick|evil\.example|javascript:|foreignObject/i)
    expect(clean).toContain('제목')
    expect(clean).toContain('data:image/png;base64,AAAA')
  })
})
