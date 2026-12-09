import { afterEach, describe, expect, it, vi } from 'vitest'
import handler from '../netlify/functions/gemini-proxy.mts'

afterEach(() => vi.unstubAllGlobals())

describe('Netlify 중계 함수 허용 목록', () => {
  it('허용되지 않은 경로는 Google로 전달하지 않음', async () => {
    const f = vi.fn(); vi.stubGlobal('fetch', f)
    const r = await handler(new Request('https://site/api/gemini/files', { method: 'GET', headers: { 'x-goog-api-key': 'k' } }))
    expect(r.status).toBe(404)
    expect(f).not.toHaveBeenCalled()
  })
  it('키 헤더가 없으면 거절', async () => {
    const f = vi.fn(); vi.stubGlobal('fetch', f)
    const r = await handler(new Request('https://site/api/gemini/models'))
    expect(r.status).toBe(401)
    expect(f).not.toHaveBeenCalled()
  })
  it('허용된 요청만 generativelanguage.googleapis.com 으로 전달하고 키는 헤더로', async () => {
    const f = vi.fn(async () => new Response('{"models":[]}', { status: 200, headers: { 'content-type': 'application/json' } })); vi.stubGlobal('fetch', f)
    const r = await handler(new Request('https://site/api/gemini/models', { headers: { 'x-goog-api-key': 'secret' } }))
    expect(r.status).toBe(200)
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000')
    expect(url).not.toContain('secret')
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('secret')
  })
  it('업스트림 오류 시 키를 포함하지 않은 고정 메시지', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('boom secret') }))
    const r = await handler(new Request('https://site/api/gemini/interactions', { method: 'POST', body: '{}', headers: { 'x-goog-api-key': 'secret' } }))
    expect(r.status).toBe(502)
    expect(await r.text()).not.toContain('secret')
  })
})
