import { afterEach, describe, expect, it } from 'vitest'
import { GET, parseBody, POST } from '../api/tutor'
const req = (body: any, code = 'pw') => new Request('https://x.example/api/tutor', { method: 'POST', headers: { 'x-tutor-passcode': code }, body: JSON.stringify(body) })
const ok = { mode: 'strict', level: 3, messages: [{ role: 'user', content: '你好' }] }
afterEach(() => { delete process.env.ANTHROPIC_API_KEY; delete process.env.TUTOR_PASSCODE })
describe('tutor endpoint', () => {
  it('is off until both secrets are set', async () => { expect(await (await GET()).json()).toEqual({ ready: false }); expect((await POST(req(ok))).status).toBe(503); process.env.ANTHROPIC_API_KEY = 'k'; expect((await POST(req(ok))).status).toBe(503) })
  it('refuses a wrong passcode and bad bodies before spending anything', async () => { process.env.ANTHROPIC_API_KEY = 'k'; process.env.TUTOR_PASSCODE = 'pw'; expect((await POST(req(ok, 'no'))).status).toBe(401); expect((await POST(req({ messages: [] }))).status).toBe(400) })
  it('drops anything the client should not control', () => { const b = parseBody({ ...ok, mode: 'evil', level: 99, model: 'x', system: 'x', messages: [{ role: 'user', content: 'hi', cache_control: 1 }] })!; expect(b).toEqual({ mode: 'standard', level: 4, topic: '', words: '', messages: [{ role: 'user', content: 'hi' }] }); expect(parseBody({ messages: [{ role: 'system', content: 'x' }] })).toBeNull(); expect(parseBody({ messages: [{ role: 'user', content: 'x'.repeat(4001) }] })).toBeNull(); expect(parseBody({ messages: [{ role: 'assistant', content: 'x' }] })).toBeNull() })
})
