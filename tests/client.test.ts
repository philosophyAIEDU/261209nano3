import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_BASE, listModels, parseInteraction, runInteraction } from '../src/lib/gemini/client'
import { GeminiError, redactSecrets, toGeminiError } from '../src/lib/gemini/errors'
import { buildTransparent } from '../src/lib/gemini/requests'

const KEY = 'AIzaSyTESTKEY_not_real_0123456789abcd'

describe('응답 해석', () => {
  it('model_output 단계의 이미지·텍스트만 순서대로 추출', () => {
    const r = parseInteraction({
      id: 'int_1',
      steps: [
        { type: 'thought', content: [{ type: 'image', mime_type: 'image/png', data: 'THOUGHT' }] },
        { type: 'model_output', content: [{ type: 'text', text: '설명' }, { type: 'image', mime_type: 'image/png', data: 'L0' }, { type: 'image', mime_type: 'image/png', data: 'L1' }] },
        { type: 'model_output', content: [{ type: 'image', mime_type: 'image/svg+xml', data: 'SVG' }] },
      ],
    })
    expect(r.id).toBe('int_1')
    expect(r.images.map((i) => i.data)).toEqual(['L0', 'L1', 'SVG'])
    expect(r.texts).toEqual(['설명'])
  })
})

describe('오류 변환과 키 가리기', () => {
  it('실제로 확인한 잘못된 키 응답(API_KEY_INVALID)을 AUTH로', () => {
    const e = toGeminiError(400, { error: { code: 400, message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT', details: [{ reason: 'API_KEY_INVALID' }] } })
    expect(e.code).toBe('AUTH')
  })
  it('429 → RATE_LIMIT, 403 → PERMISSION, billing 문구 → BILLING', () => {
    expect(toGeminiError(429, {}).code).toBe('RATE_LIMIT')
    expect(toGeminiError(403, { error: { status: 'PERMISSION_DENIED', message: 'Permission denied' } }).code).toBe('PERMISSION')
    expect(toGeminiError(400, { error: { message: 'This model requires billing to be enabled' } }).code).toBe('BILLING')
  })
  it('403의 원인(웹사이트 제한·API 제한·API 꺼짐)을 구분하고 reason을 함께 보여 줌', () => {
    const e403 = (reason: string, message: string) => toGeminiError(403, { error: { code: 403, message, status: 'PERMISSION_DENIED', details: [{ reason }] } }, KEY)
    expect(e403('API_KEY_HTTP_REFERRER_BLOCKED', 'Requests from referer <empty> are blocked.').code).toBe('REFERRER_BLOCKED')
    expect(e403('API_KEY_SERVICE_BLOCKED', 'Requests to this API method are blocked.').code).toBe('API_RESTRICTED')
    expect(e403('SERVICE_DISABLED', 'Generative Language API has not been used in project 1 before or it is disabled.').code).toBe('SERVICE_DISABLED')
    const other = e403('SOMETHING_ELSE', 'Permission denied')
    expect(other.code).toBe('PERMISSION')
    expect(other.detail).toContain('SOMETHING_ELSE')
  })

  it('오류 메시지에서 API Key를 가림', () => {
    expect(redactSecrets(`bad key ${KEY} here`)).not.toContain(KEY)
    expect(redactSecrets('https://x?key=abc123&y=1')).toContain('key=[REDACTED]')
    const e = toGeminiError(400, { error: { message: `invalid ${KEY}` } }, KEY)
    expect(e.detail).not.toContain(KEY)
  })
})

describe('전송 방식', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('키는 헤더로만, URL에는 넣지 않음', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ models: [{ name: 'models/gemini-nano-banana-3' }] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const models = await listModels({ apiKey: KEY })
    expect(models[0].id).toBe('gemini-nano-banana-3')
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url.startsWith(`${API_BASE}/models`)).toBe(true)
    expect(url).not.toContain(KEY)
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe(KEY)
    expect(init.credentials).toBe('omit')
    expect(init.referrerPolicy).toBe('origin') // 웹사이트 제한 키를 위해 사이트 주소만 전송
  })

  it('직접 연결은 Google CORS가 허용하는 헤더(x-goog-api-key, content-type)만 보냄', async () => {
    // 실측: 사전 요청에 api-revision이 있으면 Google이 403을 돌려 브라우저가 'Failed to fetch'로 막음
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ models: [] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    await listModels({ apiKey: KEY })
    const names = Object.keys((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers as object).map((h) => h.toLowerCase()).sort()
    expect(names).toEqual(['content-type', 'x-goog-api-key'])
  })

  it('Netlify 경유는 같은 출처 /api/gemini 로 보내고 Api-Revision을 붙임', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ models: [] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    await listModels({ apiKey: KEY, transport: 'netlify' })
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url.startsWith('/api/gemini/models')).toBe(true)
    expect((init.headers as Record<string, string>)['Api-Revision']).toBeTruthy()
  })

  it('Netlify 경유에서 게이트웨이 시간 초과(504 timed out)는 60초 제한 안내로', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('Task timed out after 60.00 seconds', { status: 504 })))
    await expect(runInteraction(buildTransparent({ prompt: 'x' }), 'transparent', { apiKey: KEY, transport: 'netlify' })).rejects.toMatchObject({ code: 'PROXY_TIMEOUT' })
  })

  it('브라우저 쪽 시간 초과는 걸린 시간과 경로를 함께 알려 줌', async () => {
    vi.stubGlobal('fetch', vi.fn((_u: string, init: RequestInit) => new Promise((_r, rej) => init.signal!.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' }))))))
    await expect(runInteraction(buildTransparent({ prompt: 'x' }), 'transparent', { apiKey: KEY, timeoutMs: 20 })).rejects.toMatchObject({ code: 'TIMEOUT', detail: expect.stringContaining('직접 연결') })
  })

  it('키 없이 호출하면 네트워크 요청 없이 NO_KEY', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    await expect(runInteraction(buildTransparent({ prompt: 'x' }), 'transparent', { apiKey: '' })).rejects.toMatchObject({ code: 'NO_KEY' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('이미지가 없는 응답은 실패로 처리 (가짜 결과를 만들지 않음)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ steps: [{ type: 'model_output', content: [{ type: 'text', text: 'no' }] }] }), { status: 200 })))
    await expect(runInteraction(buildTransparent({ prompt: 'x' }), 'transparent', { apiKey: KEY })).rejects.toBeInstanceOf(GeminiError)
  })

  it('레이어가 1장뿐이면 레이어 분리 실패로 처리', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ steps: [{ type: 'model_output', content: [{ type: 'image', mime_type: 'image/png', data: 'A' }] }] }), { status: 200 })))
    await expect(runInteraction(buildTransparent({ prompt: 'x' }), 'layer_decomposition', { apiKey: KEY })).rejects.toMatchObject({ code: 'LAYER_FAILED' })
  })

  it('네트워크 오류 메시지에도 키가 남지 않음', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError(`failed for ${KEY}`) }))
    try {
      await listModels({ apiKey: KEY })
    } catch (e) {
      expect((e as GeminiError).code).toBe('NETWORK')
      expect(JSON.stringify(e) + String((e as GeminiError).detail)).not.toContain(KEY)
    }
  })
})
