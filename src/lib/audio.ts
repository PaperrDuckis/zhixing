import { hash } from './util'
import { settings } from './store'
let have: Set<string> | null = null, packs: Record<string, string[]> = {}
export async function bootAudio() { try { const j = await (await fetch('./audio/index.json')).json(); packs = j.packs; have = new Set(Object.values(packs).flat()) } catch { have = new Set() } }
export const audioPacks = () => packs
/** narrator voice when no speaker is given */
export const clipId = (text: string, who = '') => hash(`${who}|${text}`)
export const clipUrl = (text: string, who = '') => { const a = clipId(text, who), b = clipId(text); return have?.has(a) ? `./audio/${a.slice(0, 2)}/${a}.mp3` : have?.has(b) ? `./audio/${b.slice(0, 2)}/${b}.mp3` : null }
const el = typeof Audio === 'undefined' ? null : new Audio()
let token = 0
export const stop = () => { token++; el?.pause(); try { speechSynthesis.cancel() } catch { } }
/** none = this device has nothing to play; blocked = the browser wants a tap first; stopped = something else took over */
export type Src = 'clip' | 'device' | 'none' | 'blocked' | 'stopped'
/** last moment audio was playing, so listening counts as study time */
export const activity = { at: 0 }
/** Media requests are partial, which caches refuse. Store the whole file once so a clip heard online works offline too. */
async function keep(url: string) { try { if (!('caches' in globalThis)) return; const c = await caches.open('zx-audio'), u = new URL(url, location.href).href; if (await c.match(u)) return; const r = await fetch(u); if (r.status === 200 && !(await c.match(u))) await c.put(u, r) } catch { } }
const zhVoice = () => { try { const v = speechSynthesis.getVoices().filter(v => /zh[-_](CN|Hans)/i.test(v.lang)); return v.find(x => /ting|premium|enhanced/i.test(x.name)) ?? v[0] } catch { return undefined } }
/** Plays the bundled clip, or the device's own Mandarin voice if there is no clip. Resolves when finished. */
export function play(text: string, o: { who?: string; rate?: number } = {}): Promise<Src> {
  stop(); const me = token, rate = o.rate ?? settings().rate, url = clipUrl(text, o.who)
  return new Promise(resolve => {
    let over = false; const iv = setInterval(() => { activity.at = Date.now(); if (token !== me) res('stopped') }, 100), res = (r: Src) => { if (over) return; over = true; clearInterval(iv); resolve(token === me ? r : 'stopped') }
    let fell = false; const device = () => { if (fell || over) return; fell = true; if (token !== me) return res('stopped'); const v = zhVoice(); if (!v) return res('none'); const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = rate; u.onend = () => res('device'); u.onerror = e => res(e.error === 'not-allowed' ? 'blocked' : 'none'); speechSynthesis.speak(u) }
    if (!url || !el) return device()
    el.onended = () => { res('clip'); keep(url) }; el.onerror = device; el.src = url; el.playbackRate = rate; (el as any).preservesPitch = true
    el.play().then(() => { el.playbackRate = rate }).catch(e => e?.name === 'NotAllowedError' ? res('blocked') : device())
  })
}
export async function download(ids: string[], onProgress: (n: number) => void, signal: AbortSignal) {
  const c = await caches.open('zx-audio'); let n = 0
  const queue = [...ids], work = async () => { for (let id; (id = queue.pop()) && !signal.aborted;) { const u = new URL(`./audio/${id.slice(0, 2)}/${id}.mp3`, location.href).href; if (!(await c.match(u))) { const r = await fetch(u, { signal }); if (r.ok) await c.put(u, r) } onProgress(++n) } }
  await Promise.all(Array.from({ length: 6 }, work))
}
/* ---- recording ---- */
export async function record(): Promise<{ stop: () => Promise<Blob>; cancel: () => void }> {
  const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true } }), type = ['audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)), m = new MediaRecorder(s, type ? { mimeType: type } : {}), parts: Blob[] = []
  m.ondataavailable = e => parts.push(e.data); m.start()
  const end = () => s.getTracks().forEach(t => t.stop())
  return { stop: () => new Promise(r => { m.onstop = () => { end(); r(new Blob(parts, { type: m.mimeType })) }; m.stop() }), cancel: () => { try { m.stop() } catch { } end() } }
}
export const canRecord = () => !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
export async function decode(src: Blob | string): Promise<{ x: Float32Array; sr: number }> { const b = typeof src === 'string' ? await (await fetch(src)).arrayBuffer() : await src.arrayBuffer(); const ac = new (window.AudioContext || (window as any).webkitAudioContext)(); const a = await ac.decodeAudioData(b); const x = a.getChannelData(0).slice(); await ac.close(); return { x, sr: a.sampleRate } }
/* ---- browser speech recognition, where the platform has it ---- */
export const canRecognize = () => typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)
export function recognize(): { result: Promise<string>; stop: () => void } { const R = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition, r = new R(); r.lang = 'zh-CN'; r.interimResults = false; r.maxAlternatives = 1; const result = new Promise<string>((ok, no) => { let got = ''; r.onresult = (e: any) => { got = [...e.results].map((x: any) => x[0].transcript).join('') }; r.onend = () => ok(got); r.onerror = (e: any) => no(new Error(e.error)) }); r.start(); return { result, stop: () => r.stop() } }
