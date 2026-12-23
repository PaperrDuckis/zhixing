import { beforeAll, describe, expect, it } from 'vitest'
import './setup'
import fs from 'node:fs'
import { boot, C, getUnit, strokeData } from '../src/lib/content'
import { grade, gradeText, sameSense, type Verdict } from '../src/lib/grade'
import { assessment, countdown, coverage, dailyPlan, nextStep, readCheck, skillMap, stepDrill, stepsOf } from '../src/lib/study'
import { FORMAT, paper, PAPERS } from '../src/lib/exam'
import { AREAS, block, decide, startUnit } from '../src/lib/placement'
import { grammarEx, inSentence, wordEx } from '../src/lib/exercises'
import { db, markProgress } from '../src/lib/db'
import type { Ex } from '../src/lib/types'
import { HAN, rng, samePinyin } from '../src/lib/util'
beforeAll(boot)
/** the answer an all-knowing learner gives; every generated item must accept it and offer distinct options */
function solve(x: Ex): Verdict { return grade(x, x.type === 'choice' ? x.answer : x.type === 'type' || x.type === 'pinyin' ? x.accept[0] : x.type === 'order' ? [x.accept[0]] : x.type === 'tone' ? x.tones : true) }
function sound(xs: Ex[]) { for (const x of xs) { if (!solve(x).ok) throw new Error('model answer rejected: ' + JSON.stringify(x).slice(0, 400)); if (x.type === 'choice') { expect(x.options[x.answer], x.key).toBeTruthy(); const o = x.options.map(o => o.text); if (new Set(o).size !== o.length) throw new Error('repeated option: ' + x.key + ' ' + o.join('|')) } if (x.type === 'order' && x.parts.length < 2) throw new Error('nothing to order: ' + x.key) } }
describe('generated practice', () => {
  it('is answerable for every step of every unit', async () => { for (const p of C.plan.filter(u => u.ready)) { const u = await getUnit(p.id); for (const [s] of stepsOf(u)) if (u.level) { const xs = stepDrill(u, s, rng(7)); expect(xs.length, `${u.id}:${s}`).toBeGreaterThanOrEqual(5); sound(xs) } sound(readCheck(u, rng(3))) } })
  it('accepts the right pinyin for every word', () => { expect(C.words.filter(w => samePinyin(w.py, w.py) !== 'yes').map(w => w.w)).toEqual([]); expect(samePinyin('ng4', 'ǹg')).toBe('yes'); expect(samePinyin('ng', 'ǹg')).toBe('tones') })
  it('is answerable for every grammar entry', () => { for (const g of C.grammar) sound(grammarEx(g, rng(1))) })
  it('tests without hints', async () => { const u = await getUnit('h1-05'); for (const x of assessment(u, rng(2))) expect((x as any).hint).toBeUndefined() })
})
describe('fairness', () => {
  it('never shows a blank it could not make', () => { let n = 0; for (const w of C.words) for (const v of [.8, .6]) { const x: any = wordEx(w, v === .8 ? 'rec' : 'rcl', () => v); if (x.blank) { n++; expect(x.t.some((t: any) => t[0] === x.blank), w.w).toBe(true) } else if (inSentence(w)) expect(x.zh ?? '', w.w).not.toBe(w.zh) } expect(n).toBeGreaterThan(3000) })
  it('always offers four options for word questions', () => { for (const w of C.words) for (const [k, v] of [['rec', .1], ['lis', .1]] as const) expect((wordEx(w, k, () => v) as any).options.length, w.w).toBe(4) })
  it('accepts every course word with the same gloss', () => { const w = C.words.find(w => w.w === '爸爸' || w.w === '爸')!, x: any = wordEx(w, 'rcl', () => 0); expect(x.accept).toContain(w.w); for (const a of x.accept) expect(grade(x, a).ok).toBe(true) })
  it('treats 他 她 它 alike by ear only', () => { expect(gradeText('她来了', ['他来了。'], true).ok).toBe(true); expect(gradeText('她来了', ['他来了。']).ok).toBe(false) })
})
describe('typed replies in conversations', () => { it('tells yes from no', () => { expect(sameSense('我要去', '我不要去。')).toBe(false); expect(sameSense('没问题，我去', '好，我去。')).toBe(true); expect(sameSense('你去不去？', '你去吗？')).toBe(true); expect(sameSense('我不能不去', '我一定去')).toBe(true) }) })
describe('practice exams', () => {
  it('has twenty', () => expect(PAPERS.length).toBe(20))
  for (const { id, level } of PAPERS) it(`paper ${id} is complete, solvable and stable`, async () => { const p = await paper(id), f = FORMAT[level]; for (const s of p.sections) { expect(s.items.length, s.id).toBe(f[s.id]); sound(s.items) } const keys = p.sections.flatMap(s => s.items.map(i => i.key)); expect(new Set(keys).size).toBe(keys.length); expect(JSON.stringify(await paper(id))).toBe(JSON.stringify(p)) })
  it('gives different papers at one level', async () => { const a = await paper('2-1'), b = await paper('2-2'), q = (p: any) => new Set(p.sections[1].items.map((i: any) => i.zh)); const sa = q(a), same = [...q(b)].filter(x => sa.has(x)).length; expect(same / sa.size).toBeLessThan(.35) })
})
describe('placement', () => {
  it('brackets the level', () => { const run = (truth: number, from: number) => { const r: Record<number, boolean> = {}; let l = from; for (let i = 0; i < 9; i++) { r[l] = l <= truth; const d = decide(r, l); if ('done' in d) return d.done; l = d.next } throw new Error('no end') }; for (const truth of [0, 1, 2, 3, 4]) for (const from of [1, 2, 3, 4]) expect(run(truth, from)).toBe(truth) })
  it('starts lower when recall lags recognition', () => { expect(startUnit({ rec: 3, rcl: 1, gra: 1, lis: 2 })).toMatch(/^h2/); expect(startUnit({ rec: 0, rcl: 0, gra: 0, lis: 0 })).toBe('f01'); expect(startUnit({ rec: 4, rcl: 4, gra: 4, lis: 4 })).toMatch(/^h4/) })
  it('has sound questions for each area and level', async () => { for (const a of AREAS) for (const l of [1, 2, 3, 4]) { const xs = await block(a.id, l, new Set()); expect(xs.length, a.id + l).toBeGreaterThan(1); sound(xs) } })
})
describe('plan and progress', () => {
  it('fits the chosen minutes', async () => { for (const m of [5, 10, 15, 30, 45, 60, 90]) { const b = await dailyPlan(m), s = b.reduce((a, x) => a + x.min, 0); expect(b.length).toBeGreaterThan(0); expect(s, m + ' min').toBeLessThanOrEqual(m * 1.35 + 5) } })
  it('moves on only after a pass', async () => { const a = (await nextStep('h1-01'))!; expect(a.unit.id + a.step).toBe('h1-01a'); await markProgress('h1-01:a', .5); expect((await nextStep('h1-01'))!.step).toBe('a'); await markProgress('h1-01:a', .9); expect((await nextStep('h1-01'))!.step).toBe('b') })
  it('counts nothing as known at the start', async () => { await db.cards.clear(); for (const c of coverage(await skillMap())) expect(Object.values(c.by).every(x => x === 0)).toBe(true) })
  it('schedules every remaining unit before departure', () => { const d = new Date(Date.now() + 200 * 864e5).toISOString().slice(0, 10), c = countdown(d, { rec: 2, rcl: 1, gra: 1 }, new Set()); expect(c.phases.flatMap(p => p.units).length).toBe(C.plan.filter(u => u.ready && u.level >= 1).length); expect(c.phases.at(-1)!.to).toBe(c.days) })
})
describe('content', () => {
  it('has strokes for every syllabus character', async () => { const cs = new Set(C.words.flatMap(w => [...w.w]).filter(c => HAN.test(c))); const miss = []; for (const c of cs) if (!await strokeData(c)) miss.push(c); expect(miss).toEqual([]) })
  it('links missions to real conversations', () => { const ids = new Set(JSON.parse(fs.readFileSync('public/content/scenarios.json', 'utf8')).map((s: any) => s.id)); for (const m of JSON.parse(fs.readFileSync('content/missions.json', 'utf8'))) for (const s of m.steps) { if (s.talk) expect(ids.has(s.talk), `${m.id} ${s.talk}`).toBe(true); else expect(s.ex?.length, m.id).toBeGreaterThan(0) } })
  it('can finish every conversation from every choice', () => { for (const s of JSON.parse(fs.readFileSync('public/content/scenarios.json', 'utf8'))) { const start = Object.keys(s.nodes)[0], seen = new Set<string>(), go = (id: string) => { if (id === 'end' || seen.has(id)) return; const n = s.nodes[id]; expect(n, `${s.id}/${id}`).toBeTruthy(); seen.add(id); for (const c of n.choices) if (c.next) go(c.next); if (n.next) go(n.next) }; go(start); expect(seen.size, s.id).toBe(Object.keys(s.nodes).length) } })
})
