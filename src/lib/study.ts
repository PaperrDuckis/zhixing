import type { PlanUnit, Skill, Unit, Word, Ex } from './types'
import { db, getKv, setKv, type CardRow } from './db'
import { C, getUnit } from './content'
import { DAY, HAN, dayAgo, rng, sample, shuffle, today } from './util'
import { SKILLS, isKnown, strength } from './srs'
import { fixEx, grammarEx, quizEx, sentenceOrder, storyEx, transEx, wordDrill, wordEx } from './exercises'
import { settings } from './store'
export const STEPS: [string, string, string][] = [['a', 'Words and grammar', '生词与语法'], ['b', 'Story', '故事'], ['c', 'More words and practice', '生词与练习'], ['d', 'Use it', '运用']]
export const F_STEPS: [string, string, string][] = [['a', 'Learn', '学习'], ['b', 'Drill', '练习'], ['c', 'Use it', '运用']]
export const stepsOf = (u: { level: number }) => u.level ? STEPS : F_STEPS
export const PASS = 0.7
export const stepWords = (ws: Word[], step: string) => { const h = Math.ceil(ws.length / 2); return step === 'a' ? ws.slice(0, h) : step === 'c' ? ws.slice(h) : ws }
export interface Profile { at: number; levels: Record<string, number>; detail: Record<string, [number, number]>; start: string }
/** next unit+step in course order from the learner's starting point */
export async function nextStep(from?: string): Promise<{ unit: PlanUnit; step: string } | null> {
  const p = await getKv<Profile | null>('profile', null), done = new Set((await db.progress.toArray()).filter(r => r.best >= PASS).map(r => r.id)), ready = C.plan.filter(u => u.ready)
  const i = Math.max(0, ready.findIndex(u => u.id === (from ?? p?.start ?? 'h1-01')))
  for (const u of [...ready.slice(i), ...ready.slice(0, i)]) for (const [s] of stepsOf(u)) if (!done.has(`${u.id}:${s}`)) return { unit: u, step: s }
  return null
}
/* ---------------- daily plan ---------------- */
export interface Block { kind: 'review' | 'mistakes' | 'lesson' | 'listen' | 'read' | 'speak' | 'write'; min: number; href: string; title: [string, string]; note: [string, string] }
export async function dailyPlan(minutes: number): Promise<Block[]> {
  const now = Date.now(), due = await db.cards.where('due').below(now).count(), open = (await db.mistakes.toArray()).filter(m => !m.resolved && now - m.last > DAY / 3).length, nx = await nextStep(), path = settings().path
  const day = Math.floor(now / DAY), weak = await weakest(), out: Block[] = [], lv = nx?.unit.level || 1
  const w = path === 'recovery' ? { review: .4, lesson: .2, listen: .15, read: .1, speak: .15 } : path === 'immersion' ? { review: .2, lesson: .1, listen: .25, read: .2, speak: .25 } : { review: .25, lesson: .35, listen: .12, read: .13, speak: .15 }
  if (weak === 'lis') { w.listen += .08; w.review -= .08 } if (weak === 'rcl') { w.speak += .08; w.lesson -= .08 }
  const m = (x: number) => Math.max(2, Math.round(minutes * x)), pool = C.plan.filter(u => u.ready && u.level > 0 && u.level <= Math.max(1, lv)), pick = (k: number) => pool[(day * 7 + k * 3) % Math.max(1, pool.length)]
  if (due || !nx) out.push({ kind: 'review', min: m(w.review), href: `#/review?min=${m(w.review)}`, title: ['Review', '复习'], note: [`${due} due`, `${due} 张到期`] })
  if (open && minutes >= 10) out.push({ kind: 'mistakes', min: 3, href: '#/mistakes?go=1', title: ['Fix past mistakes', '改正错题'], note: [`${open} open`, `${open} 道未解决`] })
  if (nx && (minutes >= 10 || !due)) out.push({ kind: 'lesson', min: m(w.lesson), href: `#/unit/${nx.unit.id}/${nx.step}`, title: [nx.unit.en, nx.unit.zh], note: stepsOf(nx.unit).find(s => s[0] === nx.step)!.slice(1) as [string, string] })
  if (minutes >= 10 && pool.length) { const u = pick(1); out.push({ kind: 'listen', min: m(w.listen), href: `#/listen/${u.id}`, title: ['Listen', '听力'], note: [u.en, u.zh] }) }
  if (minutes >= 15 && pool.length) { const u = pick(2); out.push({ kind: 'read', min: m(w.read), href: `#/read/${u.id}`, title: ['Read', '阅读'], note: [u.reading?.en ?? u.en, u.reading?.zh ?? u.zh] }) }
  if (minutes >= 10) out.push({ kind: 'speak', min: m(w.speak), href: '#/speak', title: ['Speak', '口语'], note: ['Answer out loud, then compare', '先开口，再对比'] })
  if (minutes >= 45) out.push({ kind: 'write', min: 5, href: '#/write?due=1', title: ['Write by hand', '手写'], note: ['Characters due today', '今日汉字'] })
  return out
}
export async function todaysPlan(): Promise<{ day: string; min: number; path: string; blocks: Block[]; done: string[] }> {
  const s = settings(), k = await getKv<any>('today', null)
  if (k?.day === today() && k.min === s.goal && k.path === s.path) return k
  const v = { day: today(), min: s.goal, path: s.path, blocks: await dailyPlan(s.goal), done: k?.day === today() ? k.done : [] }; await setKv('today', v); return v
}
export async function finishBlock(kind: Block['kind']) { const k = await getKv<any>('today', null); if (k?.day === today() && k.blocks.some((b: Block) => b.kind === kind) && !k.done.includes(kind)) await setKv('today', { ...k, done: [...k.done, kind] }) }
/* ---------------- mastery ---------------- */
export type SkillMap = Map<string, Partial<Record<Skill, CardRow>>>
export async function skillMap(): Promise<SkillMap> { const m: SkillMap = new Map(); for (const c of await db.cards.toArray()) { const x = m.get(c.word) ?? {}; x[c.skill] = c; m.set(c.word, x) } return m }
/** share of a level's words with lasting evidence of recall, per skill. Seeded cards count only after a real review. */
export function coverage(m: SkillMap) { return [1, 2, 3, 4].map(l => { const ws = C.words.filter(w => w.l === l); return { l, n: ws.length, by: Object.fromEntries(SKILLS.map(k => [k, ws.filter(w => { const c = m.get(w.id)?.[k]; return c && !(c.seeded && c.reps <= 1) && isKnown(c) }).length])) as Record<Skill, number> } }) }
export async function weakest(): Promise<Skill | null> { const a = (await db.attempts.where('at').above(Date.now() - 21 * DAY).toArray()), s = SKILLS.map(k => { const x = a.filter(r => r.skill === k); return { k, n: x.length, acc: x.filter(r => r.ok).length / (x.length || 1) } }).filter(x => x.n >= 12).sort((a, b) => a.acc - b.acc); return s[0]?.k ?? null }
export async function streak(): Promise<number> { const t = new Map((await db.time.toArray()).map(r => [r.id, r.seconds])); let n = 0; for (let i = 0; ; i++) { if ((t.get(dayAgo(i)) ?? 0) >= 120) n++; else if (i > 0) return n } }
/* ---------------- session builders ---------------- */
export async function reviewQueue(limit: number, filter?: (c: CardRow) => boolean, r = Math.random): Promise<Ex[]> {
  const cs = (await db.cards.where('due').below(Date.now()).toArray()).filter(c => C.byId.has(c.word) && (!filter || filter(c))).sort((a, b) => strength(a) - strength(b)).slice(0, limit * 2)
  const seen = new Set<string>(), out: Ex[] = []
  for (const c of cs) { if (seen.has(c.word) || out.length >= limit) continue; seen.add(c.word); out.push(wordEx(C.byId.get(c.word)!, c.skill, r)) }
  return shuffle(out, r)
}
export const stepDrill = (u: Unit, step: string, r = Math.random): Ex[] => {
  const ws = stepWords(C.byUnit.get(u.id) ?? [], step), gs = u.grammar.map(g => C.gById.get(g)).filter(Boolean) as any[]
  if (step === 'a' || step === 'c') { const g = gs[step === 'a' ? 0 : 1 % Math.max(1, gs.length)]; return [...(u.mini?.[step]?.check ?? []).map((q, i) => quizEx(q, `${u.id}/${step}${i}`, r, { say: undefined })), ...wordDrill(ws, r), ...(g ? sample(grammarEx(g, r), 6, r) : []), ...(step === 'c' ? [...fixEx(u), ...transEx(u)] : [])] }
  if (step === 'b') return [...u.check.map((q, i) => quizEx(q, `${u.id}/q${i}`, r, { say: undefined })), ...storyEx(u, r)]
  return assessment(u, r)
}
/** end-of-unit test: every competency, no hints, fresh items */
export function assessment(u: Unit, r = Math.random): Ex[] {
  const ws = shuffle(C.byUnit.get(u.id) ?? [], r), n = ws.length, gs = u.grammar.map(g => C.gById.get(g)).filter(Boolean) as any[]
  return [...ws.slice(0, 5).map(w => wordEx(w, 'rec', r)), ...ws.slice(5 % n, 5 % n + 4).map(w => wordEx(w, 'lis', r)), ...ws.slice(9 % n, 9 % n + 5).map(w => wordEx(w, 'rcl', r)), ...ws.slice(2, 4).map(w => sentenceOrder(w, r)), ...gs.flatMap(g => sample(grammarEx(g, r), 3, r)), ...ws.filter(w => [...w.w].every(c => HAN.test(c)) && [...w.w].length <= 2).slice(0, 2).map(w => wordEx(w, 'wri', r))].map(x => ({ ...x, hint: undefined }))
}
export const readCheck = (u: { id: string; reading?: Unit['reading'] }, r = Math.random): Ex[] => (u.reading?.check ?? []).map((q, i) => quizEx(q, `${u.id}/r${i}`, r))
/* ---------------- departure countdown ---------------- */
export function countdown(departure: string, levels: Record<string, number>, done: Set<string>, now = Date.now()) {
  const days = Math.max(1, Math.ceil((+new Date(departure + 'T00:00') - now) / DAY)), lv = Math.min(levels.rec ?? 1, levels.rcl ?? 1, levels.gra ?? 1)
  const units = C.plan.filter(u => u.ready && u.level >= Math.max(1, lv) && !stepsOf(u).every(([s]) => done.has(`${u.id}:${s}`)))
  const immersion = Math.max(1, Math.round(days * .15)), study = Math.max(1, days - immersion), per = units.length * 4 / study, phases: { title: [string, string]; from: number; to: number; units: PlanUnit[] }[] = []
  let d = 0; for (const l of [1, 2, 3, 4]) { const us = units.filter(u => u.level === l); if (!us.length) continue; const len = study * us.length / units.length; phases.push({ title: l < lv + 1 && l <= (levels.rec ?? 0) ? [`Recover HSK ${l}`, `恢复 HSK ${l}`] : [`Learn HSK ${l}`, `学习 HSK ${l}`], from: d, to: d + len, units: us }); d += len }
  phases.push({ title: ['Shanghai simulations and full review', '上海情景模拟与总复习'], from: study, to: days, units: [] })
  return { days, per, phases }
}
export { getUnit, rng }
