// Living Textbook — Gemini API 선택형 중계 함수 (Netlify Functions)
//
// 기본 설정에서는 사용하지 않습니다. 사이트는 브라우저에서 Google API로 직접 요청합니다.
// 사용자가 ‘Netlify 경유’를 명시적으로 선택한 경우에만 이 함수가 호출됩니다.
//
// 보안 원칙
// - 허용 목록: generativelanguage.googleapis.com 의 GET v1beta/models, POST v1beta/interactions 두 가지뿐
// - 사용자의 API Key(x-goog-api-key 헤더)는 요청을 전달하는 동안에만 메모리에 있으며 저장·기록하지 않습니다.
// - console.log 등 어떤 로그도 남기지 않습니다.
// - 응답은 스트리밍으로 그대로 전달합니다. (Netlify 문서: 동기 실행 60초, 스트리밍 응답 20MB 제한)

const UPSTREAM = 'https://generativelanguage.googleapis.com/v1beta'
const ALLOWED: Record<string, 'GET' | 'POST'> = { models: 'GET', interactions: 'POST' }
const MAX_BODY = 4_500_000 // Netlify 버퍼 요청 한도(약 6MB, base64 오버헤드 고려)

function json(status: number, message: string) {
  return new Response(JSON.stringify({ error: { code: status, message, status: 'PROXY_REJECTED' } }), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

export default async (req: Request): Promise<Response> => {
  const url = new URL(req.url)
  const op = url.pathname.replace(/^\/api\/gemini\/?/, '')
  const method = ALLOWED[op]
  if (!method || req.method !== method) return json(404, 'This proxy only forwards models list and interactions.')

  const key = req.headers.get('x-goog-api-key')
  if (!key) return json(401, 'API key header missing.')

  let body: string | undefined
  if (method === 'POST') {
    body = await req.text()
    if (body.length > MAX_BODY) return json(413, 'Request payload too large for the Netlify proxy. Use direct mode.')
  }

  const target = op === 'models' ? `${UPSTREAM}/models?pageSize=1000` : `${UPSTREAM}/interactions`
  try {
    const upstream = await fetch(target, {
      method,
      body,
      headers: {
        'x-goog-api-key': key,
        'content-type': 'application/json',
        'api-revision': req.headers.get('api-revision') ?? '2026-05-20',
        // 키에 ‘웹사이트 제한’이 있을 때를 위해 브라우저가 보낸 사이트 주소(Referer)를 그대로 전달합니다.
        ...(req.headers.get('referer') ? { referer: req.headers.get('referer')! } : {}),
      },
    })
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { 'content-type': upstream.headers.get('content-type') ?? 'application/json', 'cache-control': 'no-store' },
    })
  } catch {
    // 오류 메시지에 키나 요청 내용이 포함되지 않도록 고정 문구만 반환합니다.
    return json(502, 'Upstream request failed.')
  }
}

export const config = { path: '/api/gemini/*' }
