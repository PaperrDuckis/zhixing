import type { CharInfo, DictEntry, Grammar, LibItem, PlanUnit, Scenario, Unit, Word } from './types'
const cache = new Map<string, Promise<any>>()
export function load<T>(p: string): Promise<T> { let x = cache.get(p); if (!x) { x = fetch(`./content/${p}`).then(r => { if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json() }); x.catch(() => cache.delete(p)); cache.set(p, x) } return x }
export const C = { plan: [] as PlanUnit[], words: [] as Word[], byId: new Map<string, Word>(), byText: new Map<string, Word[]>(), grammar: [] as Grammar[], gById: new Map<string, Grammar>(), byUnit: new Map<string, Word[]>() }
export async function boot() {
  const [plan, words, grammar] = await Promise.all([load<PlanUnit[]>('plan.json'), load<Word[]>('lexicon.json'), load<Grammar[]>('grammar.json')])
  C.plan = plan; C.words = words; C.grammar = grammar
  for (const w of words) { C.byId.set(w.id, w); C.byText.set(w.w, [...(C.byText.get(w.w) ?? []), w]); C.byUnit.set(w.u, [...(C.byUnit.get(w.u) ?? []), w]) }
  for (const g of grammar) C.gById.set(g.id, g)
}
export const getUnit = (id: string) => load<Unit>(`units/${id}.json`)
export const getScenarios = () => load<Scenario[]>('scenarios.json')
export const getLibrary = () => load<LibItem[]>('library.json')
export const getChars = () => load<Record<string, CharInfo>>('chars.json')
let dict: Promise<Map<string, DictEntry>> | undefined
export const getDict = () => dict ??= load<DictEntry[]>('dict.json').then(d => new Map(d.map(e => [e[0], e])))
export async function strokeData(c: string) { const ch = (await getChars())[c]; if (!ch?.n) return null; return (await load<Record<string, any>>(`strokes-${ch.l}.json`))[c] ?? null }
export const LEVEL = (l: number): [string, string] => l === 0 ? ['Foundations', '基础'] : [`HSK ${l}`, `HSK ${l}`]
