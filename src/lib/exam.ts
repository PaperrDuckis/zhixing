import type { Ex, Unit } from './types'
import { C, getUnit } from './content'
import { grammarEx, inSentence, quizEx, sentenceOrder } from './exercises'
import { rng, sample, shuffle } from './util'
/* Section sizes and times follow third-party descriptions of the 2026 format (docs/SOURCES.md); the official outline could not be opened during development.
   The items are written for this course. They are not official questions and picture-matching parts are replaced by text. */
export const FORMAT: Record<number, { lis: number; rea: number; wri: number; min: [number, number, number] }> = { 1: { lis: 20, rea: 20, wri: 0, min: [15, 20, 0] }, 2: { lis: 25, rea: 25, wri: 10, min: [20, 25, 12] }, 3: { lis: 30, rea: 30, wri: 10, min: [25, 30, 20] }, 4: { lis: 32, rea: 32, wri: 6, min: [25, 35, 25] } }
export interface Paper { id: string; level: number; n: number; sections: { id: 'lis' | 'rea' | 'wri'; min: number; items: Ex[] }[] }
export const PAPERS = [1, 2, 3, 4].flatMap(level => [1, 2, 3, 4, 5].map(n => ({ id: `${level}-${n}`, level, n })))
export async function paper(id: string): Promise<Paper> {
  const [level, n] = id.split('-').map(Number), r = rng(level * 1000 + n), f = FORMAT[level], us = (await Promise.all(C.plan.filter(u => u.ready && u.level === level).map(u => getUnit(u.id)))), ws = shuffle(C.words.filter(w => w.l === level), rng(level * 77)), size = Math.floor(ws.length / 5)
  const mine = shuffle(ws.slice((n - 1) * size, n * size), r), pool = [...mine, ...shuffle(ws, r)] // each paper leans on its own fifth of the word list
  let k = 0; const next = () => pool[k++ % pool.length]
  const rot = (a: Unit[], m: number) => Array.from({ length: Math.min(m, a.length) }, (_, i) => a[(i * 5 + (n - 1) * 2 + i) % a.length]).filter((u, i, l) => l.indexOf(u) === i)
  const zhOpts = (right: string, wrong: string[]) => { const o = shuffle([right, ...wrong], r); return { options: o.map(text => ({ text })), answer: o.indexOf(right) } }
  // listening: which sentence was said, then questions about whole conversations
  const conv = rot(us, 4).flatMap(u => u.check.slice(0, 4).map((q, i) => quizEx(q, `x${id}/l${u.id}${i}`, r, { audio: u.story, skill: 'lis', cat: 'listening' } as any))).slice(0, Math.round(f.lis * .5)), heard: Ex[] = []
  while (heard.length < f.lis - conv.length) { const w = next(), near = [...C.words].filter(x => x.l === level && x.id !== w.id).sort((a, b) => sim(b.zh, w.zh) - sim(a.zh, w.zh)).slice(0, 3); heard.push({ key: `x${id}/h${heard.length}`, word: w.id, skill: 'lis', type: 'choice', label: ['Which sentence did you hear?', '你听到的是哪一句？'], say: w.zh, cat: 'listening', why: w.ex, ...zhOpts(w.zh, near.map(x => x.zh)) }) }
  // reading: words in context, grammar in context, passages
  const pas = rot([...us].reverse(), 4).flatMap(u => (u.reading?.check ?? []).map((q, i) => quizEx(q, `x${id}/r${u.id}${i}`, r, { passage: u.reading!.lines } as any))).slice(0, Math.round(f.rea * .4)), gr = sample(C.grammar.filter(g => g.level === level), Math.round(f.rea * .25), r).map(g => ({ ...sample(grammarEx(g, r).filter(x => x.type === 'choice' && x.options.length >= 3), 1, r)[0] })).filter(x => x.key), gap: Ex[] = []
  while (gap.length < f.rea - pas.length - gr.length) { const w = next(); if (!inSentence(w)) continue; const alike = C.words.filter(x => x.l === level && x.w !== w.w && [...x.w].length === [...w.w].length), others = [...new Set([...shuffle(alike.filter(x => x.pos === w.pos), r), ...shuffle(alike, r), ...shuffle(C.words, r)].map(x => x.w))].filter(x => x !== w.w).slice(0, 3); gap.push({ key: `x${id}/g${gap.length}`, word: w.id, skill: 'rea', type: 'choice', label: ['Choose the word that fits', '选词填空'], zh: w.zh, t: w.tk, blank: w.w, cat: 'vocabulary', why: w.ex, ...zhOpts(w.w, others) }) }
  const wri: Ex[] = []; const open = level === 4 ? 1 : 0
  while (wri.length < f.wri - open) { const w = next(), x = sentenceOrder(w, r); if (x.type === 'order' && x.parts.length >= 4 && x.parts.length <= 10) wri.push({ ...x, key: `x${id}/w${wri.length}`, en: undefined }) }
  if (open) { const five = sample(mine, 5, r); wri.push({ key: `x${id}/essay`, skill: 'wri', type: 'open', mode: 'write', label: ['Write at least 80 characters using all five words', '用下面五个词写一段话，不少于80字'], zh: five.map(w => w.w).join('　'), model: us[(n * 3) % us.length]?.write[0]?.zh ?? '', cat: 'vocabulary' }) }
  const fin = (a: Ex[]) => a.map(x => ({ ...x, hint: undefined, en: x.type === 'open' ? x.en : undefined, options: (x as any).options?.map((o: any) => ({ ...o, sub: undefined })) } as Ex))
  return { id, level, n, sections: [{ id: 'lis' as const, min: f.min[0], items: fin([...heard, ...conv]) }, { id: 'rea' as const, min: f.min[1], items: fin([...gap, ...gr, ...pas]) }, { id: 'wri' as const, min: f.min[2], items: fin(wri) }].filter(s => s.items.length) }
}
const sim = (a: string, b: string) => { const s = new Set(a); let n = 0; for (const c of new Set(b)) if (s.has(c)) n++; return n / Math.max(a.length, b.length) }
