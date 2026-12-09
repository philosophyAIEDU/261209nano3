// 교재 내보내기·가져오기
// - 학생용 독립 실행 HTML: 이미지·학습 정보·퀴즈·스크립트·스타일을 한 파일에 담음 (AI 호출·API Key 입력 없음)
// - 프로젝트 ZIP: 교수님이 다시 편집할 수 있는 원본 + 학생용 정적 사이트(index.html)
import JSZip from 'jszip'
import { containsSecret } from '../security'
import { newScene, uid, type Scene, type Textbook } from '../store/model'

export const FORMAT = 'living-textbook/v1'

/** 내보낼 데이터만 골라냅니다(알 수 없는 필드 제거). */
export function cleanTextbook(tb: Textbook): Textbook {
  const pickInfo = (i: Textbook['scenes'][number]['layers'][number]['info']) => ({
    name: String(i?.name ?? ''), englishName: i?.englishName, basic: i?.basic, advanced: i?.advanced, related: i?.related, links: i?.links,
    inquiry: i?.inquiry, openQuestion: i?.openQuestion, quiz: i?.quiz,
  })
  return {
    id: tb.id, title: tb.title, major: tb.major, course: tb.course, description: tb.description, author: tb.author, reviewNote: tb.reviewNote,
    createdAt: tb.createdAt, updatedAt: tb.updatedAt,
    scenes: tb.scenes.map((s): Scene => ({
      id: s.id, title: s.title, kind: s.kind, narrative: s.narrative, aspect: s.aspect, base: s.base, compare: s.compare,
      layers: s.layers.map((l) => ({ ...l, info: pickInfo(l.info) })),
      hotspots: s.hotspots.map((h) => ({ id: h.id, shape: h.shape, points: h.points, info: pickInfo(h.info) })),
      zoomNotes: s.zoomNotes, questions: s.questions, quiz: s.quiz,
    })),
  }
}

function assertSafe(payload: unknown) {
  if (containsSecret(payload)) throw new Error('내보내기 중단: API Key로 보이는 값이 포함되어 있습니다. 교재 설명에 API Key를 적지 않았는지 확인해 주세요.')
}

const escapeJsonForScript = (json: string) => json.replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** 학생용 독립 실행 HTML (플레이어 스크립트 인라인) */
export function buildStudentHtml(tb: Textbook, playerJs: string): string {
  const data = cleanTextbook(tb)
  assertSafe(data)
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'" />
<meta name="generator" content="Living Textbook · 필로소피 AI 교육" />
<title>${escapeHtml(tb.title)} · 살아 움직이는 교재</title>
</head>
<body>
<noscript>이 교재는 자바스크립트를 사용합니다. 브라우저에서 자바스크립트를 켜 주세요.</noscript>
<script type="application/json" id="lt-data">${escapeJsonForScript(JSON.stringify(data))}</script>
<script>${playerJs.replace(/<\/script/gi, '<\\/script')}</script>
</body>
</html>`
}

/** 앱 안 미리보기용 (같은 출처의 /student-player.js를 사용 — 사이트 보안 정책 준수) */
export function buildPreviewHtml(tb: Textbook): string {
  const data = cleanTextbook(tb)
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>
<script type="application/json" id="lt-data">${escapeJsonForScript(JSON.stringify(data))}</script>
<script src="/student-player.js"></script></body></html>`
}

export async function loadPlayerJs(): Promise<string> {
  const res = await fetch('/student-player.js', { cache: 'no-cache' })
  if (!res.ok) throw new Error('학생용 플레이어 파일을 불러오지 못했습니다.')
  return res.text()
}

const NETLIFY_README = `살아 움직이는 교재 — 학생용 교재 배포 안내

1. student/index.html 파일을 더블클릭하면 인터넷 없이 바로 열립니다.
2. 학생들과 온라인으로 공유하려면:
   - https://app.netlify.com/drop 에 접속해 student 폴더를 끌어다 놓으면 정적 웹사이트로 배포됩니다.
   - 또는 GitHub 저장소에 student 폴더를 올리고 Netlify에서 해당 저장소를 연결합니다.
3. 학생용 교재에는 AI 호출 기능과 API Key 입력 기능이 없습니다.
4. 교재를 다시 편집하려면 Living Textbook의 ‘내 보관함 → 프로젝트 가져오기’에서 이 ZIP 파일을 선택하세요.

주의: AI가 생성한 이미지와 설명의 정확성은 교수님께서 직접 검토해 주세요.
학생의 답변은 각 학생의 브라우저에만 저장되며 서버로 전송되지 않습니다.
`

export async function buildProjectZip(tb: Textbook, playerJs: string): Promise<Blob> {
  const data = cleanTextbook(tb)
  assertSafe(data)
  const zip = new JSZip()
  zip.file('textbook.json', JSON.stringify({ format: FORMAT, exportedAt: new Date().toISOString(), textbook: data }, null, 2))
  zip.file('student/index.html', buildStudentHtml(tb, playerJs))
  zip.file('README.txt', NETLIFY_README)
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })
}

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

/** 가져온 JSON을 검증하고 새 id로 교재를 만듭니다. */
export function parseTextbookJson(json: unknown): Textbook {
  const root = isObj(json) && isObj(json.textbook) ? json.textbook : json
  if (!isObj(root) || !Array.isArray(root.scenes)) throw new Error('Living Textbook 프로젝트 파일이 아닙니다.')
  const safeSrc = (v: unknown) => (typeof v === 'string' && /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,/.test(v) ? v : undefined)
  const now = Date.now()
  const tb = cleanTextbook({ ...(root as unknown as Textbook), id: uid('tb'), createdAt: now, updatedAt: now, isExample: false })
  tb.title = String(tb.title || '가져온 교재')
  tb.major = String(tb.major || '')
  tb.scenes = tb.scenes.map((s) => {
    const base = newScene(s.kind, String(s.title || '장면'))
    return {
      ...base, ...s,
      base: s.base && safeSrc(s.base.src) ? s.base : undefined,
      compare: s.compare && safeSrc(s.compare.src) ? s.compare : undefined,
      layers: (s.layers ?? []).filter((l) => safeSrc(l.src)),
      hotspots: s.hotspots ?? [], zoomNotes: s.zoomNotes ?? [], questions: s.questions ?? [], quiz: s.quiz ?? [],
    }
  })
  return tb
}

export async function importProjectFile(file: File): Promise<Textbook> {
  if (file.name.toLowerCase().endsWith('.zip')) {
    const zip = await JSZip.loadAsync(file)
    const f = zip.file('textbook.json')
    if (!f) throw new Error('ZIP 안에 textbook.json이 없습니다.')
    return parseTextbookJson(JSON.parse(await f.async('string')))
  }
  return parseTextbookJson(JSON.parse(await file.text()))
}
