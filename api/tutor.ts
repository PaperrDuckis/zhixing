/* Optional AI tutor. Runs only on a server (Vercel function, or any host that passes a web Request).
   Needs ANTHROPIC_API_KEY and TUTOR_PASSCODE in the server's environment. The passcode stops strangers who find the URL from spending your credit. */
import Anthropic from '@anthropic-ai/sdk'
import { timingSafeEqual, createHash } from 'node:crypto'
export const config = { maxDuration: 60 }
export const MODEL = 'claude-opus-5-6'
const MODES: Record<string, string> = {
  gentle: 'Correct only mistakes that block understanding, and do it by naturally recasting the sentence in your reply. Praise nothing that is wrong.',
  standard: 'After your in-character reply, add one short line starting with "✎" that corrects the most important mistake and says why in a few words of English. Skip the line if there was no mistake.',
  strict: 'After your in-character reply, add "✎" lines for every error: grammar, word choice, measure words, particles, unnatural phrasing. Give the corrected sentence, then the reason in brief English.',
  immersion: 'Reply only in Chinese. If the learner is stuck, rephrase more simply in Chinese. Never use English or pinyin.',
}
const SYSTEM = `You are 李老师, a Mandarin tutor inside a study app. The learner is an American university student preparing for a semester in Shanghai with a Chinese-only language pledge, with an interest in international business. Their motto from you is 先说，再说对: speak first, then speak correctly.
Hold a real conversation: short turns (one to three sentences), one question at a time, mainland standard Mandarin in simplified characters, natural spoken phrasing rather than textbook phrasing.
Keep vocabulary at or just above the HSK level given. When you use a word above it, gloss it once in brackets in English, except in immersion mode.
If the learner writes English or pinyin, show them the Chinese for what they meant and carry on.
Be honest about uncertainty: if usage varies by region or you are not sure, say so. You receive typed text only, so never claim to judge pronunciation.
Plain text only, no Markdown.`
const same = (a: string, b: string) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest())
/* Only needed when the site and this function live on different hosts: TUTOR_ORIGIN=https://you.github.io */
const cors = (): Record<string, string> => process.env.TUTOR_ORIGIN ? { 'access-control-allow-origin': process.env.TUTOR_ORIGIN, 'access-control-allow-headers': 'content-type, x-tutor-passcode', 'access-control-allow-methods': 'GET, POST, OPTIONS', vary: 'origin' } : {}
const fail = (status: number, error: string) => Response.json({ error }, { status, headers: cors() })
export async function OPTIONS() { return new Response(null, { status: 204, headers: cors() }) }
export function parseBody(b: any): { mode: string; level: number; topic: string; words: string; messages: { role: 'user' | 'assistant'; content: string }[] } | null {
  if (!b || !Array.isArray(b.messages) || !b.messages.length || b.messages.length > 60) return null
  const messages = b.messages.map((m: any) => ({ role: m?.role, content: m?.content })); if (messages.some((m: any) => !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string' || !m.content || m.content.length > 4000) || messages[0].role !== 'user' || messages[messages.length - 1].role !== 'user') return null
  return { mode: b.mode in MODES ? b.mode : 'standard', level: Math.min(4, Math.max(1, Math.round(+b.level) || 1)), topic: String(b.topic ?? '').slice(0, 300), words: String(b.words ?? '').slice(0, 400), messages }
}
export async function GET() { return Response.json({ ready: !!(process.env.ANTHROPIC_API_KEY && process.env.TUTOR_PASSCODE) }, { headers: cors() }) }
export async function POST(req: Request) {
  const code = process.env.TUTOR_PASSCODE; if (!process.env.ANTHROPIC_API_KEY || !code) return fail(503, 'The AI tutor is not set up on this server.')
  if (!same(req.headers.get('x-tutor-passcode') ?? '', code)) return fail(401, 'Wrong passcode.')
  const b = parseBody(await req.json().catch(() => null)); if (!b) return fail(400, 'Bad request.')
  const client = new Anthropic(), stream = client.beta.messages.stream({
    model: MODEL, max_tokens: 6000, output_config: { effort: 'low' }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }, { type: 'text', text: `Learner level: about HSK ${b.level}.\nCorrection style: ${MODES[b.mode]}\n${b.topic ? `Topic or scene: ${b.topic}\n` : ''}${b.words ? `Work these words in where natural, the learner is reviewing them: ${b.words}` : ''}` }],
    messages: b.messages,
  } as any)
  req.signal?.addEventListener('abort', () => stream.abort())
  const enc = new TextEncoder()
  // wait for the first event so that auth, rate-limit and overload errors become real HTTP errors
  const it = (stream as any)[Symbol.asyncIterator](); let first: IteratorResult<any>
  try { first = await it.next() } catch (e) { return toError(e) }
  return new Response(new ReadableStream({
    async start(c) {
      try {
        for (let r = first; !r.done; r = await it.next()) if (r.value.type === 'content_block_delta' && r.value.delta.type === 'text_delta') c.enqueue(enc.encode(r.value.delta.text))
        const m = await stream.finalMessage(); if (m.stop_reason === 'refusal') c.enqueue(enc.encode('\n\n[The tutor can’t continue with this one. Try another topic.]')); else if (m.stop_reason === 'max_tokens') c.enqueue(enc.encode('…'))
      } catch { c.enqueue(enc.encode('\n\n[The connection dropped. Send your message again.]')) }
      c.close()
    }, cancel() { stream.abort() },
  }), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...cors() } })
}
function toError(e: unknown) {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return fail(503, 'The server’s API key was rejected.')
  if (e instanceof Anthropic.RateLimitError) return fail(429, 'The tutor is busy. Wait a minute and try again.')
  if (e instanceof Anthropic.APIConnectionError) return fail(502, 'The server couldn’t reach the AI service.')
  if (e instanceof Anthropic.APIError) return fail(502, `The AI service returned an error (${e.status}).`)
  return fail(500, 'Something went wrong on the server.')
}
